using System.Security.Claims;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Options;
using TioHub.Api.Common;
using TioHub.Api.Data;
using TioHub.Api.Modules.Access;

namespace TioHub.Api.Security;

public sealed class AuthOptions
{
    /// <summary>Windows mode only: ask the directory for an account's current groups in administrative checks. See <see cref="WindowsDirectoryGroupLookup"/>.</summary>
    public bool LiveDirectoryLookup { get; set; }
    /// <summary>Turns DOMAIN\name into name@suffix for the live lookup.</summary>
    public string? DirectoryUpnSuffix { get; set; }

    /// <summary>
    /// "Forms" (account name + password held by the hub), "Windows" (Negotiate through IIS), "Keycloak" (the VITIP.ONE browser
    /// sign-in: Keycloak access tokens, A131) or "Development" (Development/Testing only).
    /// </summary>
    public string Mode { get; set; } = "Windows";
    public bool IsForms => string.Equals(Mode, "Forms", StringComparison.OrdinalIgnoreCase);
    public bool IsKeycloak => string.Equals(Mode, "Keycloak", StringComparison.OrdinalIgnoreCase);
    /// <summary>Keycloak mode (A131): the realm, the hub's client and how a token becomes a hub account. See <see cref="KeycloakOptions"/>.</summary>
    public KeycloakOptions Keycloak { get; set; } = new();
    /// <summary>
    /// The hub's own password sign-in for this account: every account in Forms mode; in Keycloak mode only the reserved owner
    /// account (TioAdmin, A125), the break-glass entry while Keycloak is unavailable (A131).
    /// </summary>
    public bool PasswordSignInFor(string? account) =>
        IsForms || (IsKeycloak && string.Equals(account?.Trim(), OwnerClaimCode.AccountName, StringComparison.OrdinalIgnoreCase));
    /// <summary>Modes that seed the reserved owner account and keep its one-time claim code (password sign-in exists for it).</summary>
    public bool HasOwnerPasswordSignIn => IsForms || IsKeycloak;
    /// <summary>Forms: session lifetime, renewed while the user is active.</summary>
    public int SessionMinutes { get; set; } = 480;
    /// <summary>Forms: failed attempts before a temporary lock, and the lock duration.</summary>
    public int LockoutAttempts { get; set; } = 5;
    public int LockoutMinutes { get; set; } = 15;
    /// <summary>Forms: where the one-time first-administrator setup code is written (relative to the application folder).</summary>
    public string SetupCodeFile { get; set; } = "App_Data/setup-code.txt";
    /// <summary>Forms: where the one-time break-glass claim code for the reserved owner account (TioAdmin) is written (relative to the application folder).</summary>
    public string OwnerClaimCodeFile { get; set; } = "App_Data/owner-claim-code.txt";
    public string DevUser { get; set; } = "DEV\\manager";
    /// <summary>Accounts that receive only the Application Administrator role on first sign-in, so access can be set up. No business access.</summary>
    public string[] BootstrapAdministrators { get; set; } = [];
    public int CacheSeconds { get; set; } = 60;
}

/// <summary>
/// Development and automated-test sign-in. Program.cs refuses to start with it outside the Development and Testing environments.
/// Testing honours the X-Test-User / X-Test-Groups headers; Development honours the tiohub-dev-user cookie (fictional seeded accounts only).
/// </summary>
public sealed class DevAuthHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder,
    IOptions<AuthOptions> auth, IWebHostEnvironment env)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "Development";
    public const string GroupClaim = "tiohub:group";
    public const string DevUserCookie = "tiohub-dev-user";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!(env.IsDevelopment() || env.IsEnvironment("Testing")))
            return Task.FromResult(AuthenticateResult.Fail("Development sign-in is disabled."));
        string? user = null;
        string[] groups = [];
        if (env.IsEnvironment("Testing"))
        {
            user = Request.Headers["X-Test-User"].FirstOrDefault();
            groups = (Request.Headers["X-Test-Groups"].FirstOrDefault() ?? "").Split(';', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        }
        else if (Request.Cookies.TryGetValue(DevUserCookie, out var picked) && picked.StartsWith("DEV\\", StringComparison.OrdinalIgnoreCase))
        {
            user = picked;
        }
        user ??= auth.Value.DevUser;
        if (string.IsNullOrWhiteSpace(user)) return Task.FromResult(AuthenticateResult.NoResult());
        var claims = new List<Claim> { new(ClaimTypes.Name, user) };
        claims.AddRange(groups.Select(g => new Claim(GroupClaim, g)));
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, SchemeName));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName)));
    }
}

/// <summary>
/// Turns the authenticated organization identity into an effective permission snapshot. Provisions a user on first sign-in only
/// when a group mapping or bootstrap entry admits them; refuses deactivated or unmapped accounts (ACC-01).
/// </summary>
public sealed class UserResolver(HubDbContext db, IMemoryCache cache, IOptions<AuthOptions> options, TimeProvider clock, ILogger<UserResolver> log, IDirectoryGroupLookup directory)
{
    private readonly AuthOptions _opt = options.Value;
    private const string GenerationKey = "access-generation";

    public static string CacheKey(string account, long generation) => $"user:{generation}:{account.ToUpperInvariant()}";

    /// <summary>Group identities are encoded without separator ambiguity before being hashed for the cache key.</summary>
    public static string GroupCacheKey(IEnumerable<string> groups)
    {
        var normalized = groups.Select(g => g.ToUpperInvariant()).Distinct(StringComparer.Ordinal).Order(StringComparer.Ordinal).ToArray();
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(normalized))));
    }

    // A snapshot is evidence from a particular authentication mode. Earlier formats
    // (including v3) did not identify Development vs Windows and must be refreshed.
    private const string FormsGroupSnapshot = "\0forms";
    private const string UnavailableGroupSnapshot = "\0unavailable";
    private const int StoredGroupLimit = 400;

    private static string? StoredGroupPrefix(string mode) => mode.ToUpperInvariant() switch
    {
        "WINDOWS" => "\0v4:w:",
        "DEVELOPMENT" => "\0v4:d:",
        "KEYCLOAK" => "\0v4:k:",
        _ => null
    };

    /// <summary>Store mode-specific last-observed groups; oversized snapshots fail closed.</summary>
    public static string EncodeStoredGroups(IEnumerable<string> groups, string mode)
    {
        var prefix = StoredGroupPrefix(mode) ?? throw new ArgumentException("A directory authentication mode is required.", nameof(mode));
        var names = groups.Distinct(StringComparer.OrdinalIgnoreCase).Order(StringComparer.OrdinalIgnoreCase).ToArray();
        if (names.Any(name => string.IsNullOrWhiteSpace(name) || name.Contains('\0'))) return UnavailableGroupSnapshot;
        var encoded = prefix + JsonSerializer.Serialize(names);
        return encoded.Length <= StoredGroupLimit ? encoded : UnavailableGroupSnapshot;
    }

    /// <summary>Only a fresh snapshot from the current authentication mode can support a security decision.</summary>
    public static bool TryDecodeStoredGroups(string? value, string mode, out string[] groups)
    {
        groups = [];
        var prefix = StoredGroupPrefix(mode);
        if (prefix is null || value is null || !value.StartsWith(prefix, StringComparison.Ordinal)) return false;
        try
        {
            var decoded = JsonSerializer.Deserialize<string[]>(value[prefix.Length..]);
            if (decoded is null || decoded.Any(name => string.IsNullOrWhiteSpace(name) || name.Contains('\0'))) return false;
            groups = decoded.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
            return true;
        }
        catch (JsonException) { return false; }
    }

    public static string[] RequireStoredGroups(string? value, string mode)
    {
        if (!TryDecodeStoredGroups(value, mode, out var groups))
            throw new ValidationException("groups", "This account's directory group snapshot is unavailable. An authenticated sign-in must refresh it before access can be changed.");
        return groups;
    }

    // Forms identities cannot have directory groups. Never persist their empty group set as
    // directory evidence: after a switch to Windows only a fresh directory sign-in suffices.
    public static bool TryGroupsForMode(string? value, string mode, out string[] groups)
    {
        if (string.Equals(mode, "Forms", StringComparison.OrdinalIgnoreCase)) { groups = []; return true; }
        return TryDecodeStoredGroups(value, mode, out groups);
    }
    public bool IsForms => _opt.IsForms;
    public bool TryGroups(string? value, out string[] groups) => TryGroupsForMode(value, _opt.Mode, out groups);
    public string[] Groups(string? value) => TryGroups(value, out var groups) ? groups : [];
    /// <summary>A stored snapshot that cannot be read blocks a change. An account that never signed in has none, exactly like one being created.</summary>
    public string[] RequireGroups(string? value) => _opt.IsForms || value is null || NotYetSignedInWithKeycloak(value, _opt.Mode) ? [] : RequireStoredGroups(value, _opt.Mode);

    /// <summary>
    /// A135 (owner decision, 8 Dec 2026): in Keycloak mode an account whose last sign-in was not through Keycloak (a password
    /// sign-in from before the switch, or an older snapshot format) is treated like one that never signed in: it can be edited
    /// now and its Keycloak roles apply from its next sign-in. A Keycloak snapshot too large to store still blocks the change.
    /// </summary>
    public static bool NotYetSignedInWithKeycloak(string value, string mode) =>
        string.Equals(mode, "Keycloak", StringComparison.OrdinalIgnoreCase)
        && value != UnavailableGroupSnapshot
        && !value.StartsWith(StoredGroupPrefix("Keycloak")!, StringComparison.Ordinal);
    public void MarkFormsSnapshot(User user) { if (_opt.IsForms) user.MappedGroups = FormsGroupSnapshot; }
    public HashSet<string> PrincipalGroups(ClaimsPrincipal principal) => _opt.IsForms ? new(StringComparer.OrdinalIgnoreCase) : GroupNames(principal);

    /// <summary>Access changes take effect for active sessions at once: every cached snapshot is dropped (Section 3).</summary>
    public static void InvalidateAll(IMemoryCache cache) => cache.Set(GenerationKey, cache.Get<long>(GenerationKey) + 1);

    public async Task<ResolvedUser?> ResolveAsync(ClaimsPrincipal principal, CancellationToken ct)
    {
        var account = principal.Identity?.Name;
        if (string.IsNullOrWhiteSpace(account)) return null;
        // One lightweight authoritative read per request prevents a second application instance from serving revoked grants.
        // Failure to read the generation fails the request closed; existing authenticated operations are not cancelled mid-flight.
        var databaseGeneration = await db.AuthorizationVersions.AsNoTracking().Where(v => v.Id == 1).Select(v => v.Version).SingleAsync(ct);
        var generation = cache.Get<long>(GenerationKey);
        var groups = PrincipalGroups(principal);
        var key = CacheKey(account, generation) + $"|db:{databaseGeneration}|" + GroupCacheKey(groups);
        if (cache.TryGetValue(key, out ResolvedUser? cached) && cached is not null) return cached;

        var mappings = await db.GroupMappings.AsNoTracking().Include(m => m.Scopes).Include(m => m.Roles).ToListAsync(ct);
        var matched = mappings.Where(m => !m.GroupName.Contains('\0') && groups.Contains(m.GroupName.Trim())).ToList();
        var isBootstrap = _opt.BootstrapAdministrators.Any(a => string.Equals(a.Trim(), account, StringComparison.OrdinalIgnoreCase));

        var user = await db.Users.Include(u => u.Roles).Include(u => u.Scopes).FirstOrDefaultAsync(u => u.AccountName == account, ct);
        if (user is { LoginEnabled: false })
        {
            log.LogWarning("Sign-in refused: account {UserId} has no sign-in access", user.Id);
            return null;
        }
        var now = clock.GetUtcNow();
        if (user is null)
        {
            // Forms sign-in never provisions: accounts are created by an administrator (or the one-time setup).
            if (_opt.IsForms || (matched.Count == 0 && !isBootstrap))
            {
                log.LogWarning("Sign-in refused: account has no hub access mapping");
                return null;
            }
            var zone = await db.Settings.Where(s => s.Key == Modules.Admin.SettingKeys.DefaultTimeZone).Select(s => s.Value).FirstOrDefaultAsync(ct);
            user = new User { AccountName = account, DisplayName = TokenDisplayName(principal) ?? DisplayNameOf(account), Email = TokenEmail(principal), IsActive = true, LastSignInAt = now, WorkingTimeZone = Zones.Find(zone) is not null ? zone! : "UTC" };
            if (isBootstrap)
            {
                user.AllClients = true;
                user.AllInternal = true;
                user.Roles.Add(new UserRole { AppRoleId = await RoleAccess.EnsureFullAccessRoleAsync(db, ct) });
            }
            db.Users.Add(user);
            try
            {
                await db.SaveChangesAsync(ct);
                log.LogInformation("Provisioned hub user {UserId} on first sign-in", user.Id);
            }
            catch (DbUpdateException ex) when (SqlErrors.IsUniqueViolation(ex))
            {
                // Another first request of the same session provisioned the account a moment earlier (rolled back here): use that row.
                db.ChangeTracker.Clear();
                user = await db.Users.Include(u => u.Roles).Include(u => u.Scopes).FirstAsync(u => u.AccountName == account, ct);
            }
        }
        else
        {
            await RecordSignInAsync(user, u =>
            {
                if (u.LastSignInAt is not null && now - u.LastSignInAt <= TimeSpan.FromMinutes(30)) return false;
                u.LastSignInAt = now;
                return true;
            }, ct);
        }

        // A131: Keycloak carries the person's name; replace only the name derived from the account at provisioning, never one an
        // administrator set, and fill a missing e-mail address.
        var tokenName = TokenDisplayName(principal);
        var tokenEmail = TokenEmail(principal);
        if (tokenName is not null || tokenEmail is not null)
        {
            var derived = DisplayNameOf(account);
            var (name, email) = (tokenName, tokenEmail);
            await RecordSignInAsync(user, u =>
            {
                var changed = false;
                if (name is not null && u.DisplayName == derived && name != derived) { u.DisplayName = name; changed = true; }
                if (email is not null && string.IsNullOrWhiteSpace(u.Email)) { u.Email = email; changed = true; }
                return changed;
            }, ct);
        }

        var matchedNames = _opt.IsForms ? FormsGroupSnapshot : EncodeStoredGroups(matched.Select(m => m.GroupName), _opt.Mode);
        await RecordSignInAsync(user, u =>
        {
            if (u.MappedGroups == matchedNames) return false;
            u.MappedGroups = matchedNames;
            return true;
        }, ct);
        var resolved = await AccessCalculator.ComputeAsync(db, user, matched, ct, now);
        if (user.IsActive && !resolved.HasAccess) return null;
        var cacheUntil = now.AddSeconds(Math.Max(5, _opt.CacheSeconds));
        if (resolved.NextRightExpiry is { } expiry && expiry < cacheUntil) cacheUntil = expiry;
        cache.Set(key, resolved, new MemoryCacheEntryOptions { AbsoluteExpiration = cacheUntil });
        return resolved;
    }

    /// <summary>
    /// Sign-in bookkeeping on the user row. A session's first requests run in parallel and each records the sign-in, so the one that
    /// saves second meets a changed row version. It reloads the row and applies the change again only if still needed; bookkeeping
    /// never turns a read into 412. <paramref name="apply"/> returns false when the row already holds the value.
    /// </summary>
    private async Task RecordSignInAsync(User user, Func<User, bool> apply, CancellationToken ct)
    {
        for (var attempt = 1; attempt <= 3 && apply(user); attempt++)
        {
            try
            {
                await db.SaveChangesAsync(ct);
                return;
            }
            catch (DbUpdateConcurrencyException)
            {
                await db.Entry(user).ReloadAsync(ct);
            }
        }
    }

    /// <summary>Effective access of any user from stored roles, scopes and last mapped groups (used for owner/assignee checks).</summary>
    /// <param name="directWhenGroupsUnknown">For naming someone (owner, recipient) and for read-only inspection, an unreadable snapshot means "direct
    /// assignments only" rather than "no access". Being named grants nothing. Delegation and authorization decisions leave this off and fail closed.</param>
    public async Task<ResolvedUser?> ForUserAsync(long userId, CancellationToken ct, bool directWhenGroupsUnknown = false)
    {
        var user = await db.Users.AsNoTracking().Include(u => u.Roles).Include(u => u.Scopes).FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is null) return null;
        // A live answer replaces the snapshot, including a stale or missing one; a failed lookup falls back to it and never adds access.
        var liveGroups = _opt.IsForms ? null : await directory.GroupsAsync(user.AccountName, ct);
        var storedGroups = liveGroups;
        if (storedGroups is null && user.MappedGroups is null) storedGroups = [];
        if (storedGroups is null)
        {
            if (TryGroups(user.MappedGroups, out var decoded)) storedGroups = decoded;
            else if (directWhenGroupsUnknown) storedGroups = [];
        }
        if (storedGroups is null)
            return new ResolvedUser(user.Id, user.AccountName, user.DisplayName, user.WorkingTimeZone, user.IsActive,
                [], [], false, [], [], [], [], false, [], AccessRestriction: "directory_groups_unavailable");
        var names = storedGroups.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var mappings = names.Count == 0 ? [] : await db.GroupMappings.AsNoTracking().Include(m => m.Scopes).Include(m => m.Roles).Where(m => names.Contains(m.GroupName)).ToListAsync(ct);
        return await AccessCalculator.ComputeAsync(db, user, mappings, ct, clock.GetUtcNow());
    }

    /// <summary>What an administrator's view of this account's directory groups rests on.</summary>
    public async Task<DirectoryEvidence> DirectoryEvidenceAsync(string accountName, string? stored, DateTimeOffset? lastSignIn, CancellationToken ct)
    {
        if (_opt.IsForms) return new(DirectoryEvidence.NotApplicable, null);
        if (await directory.GroupsAsync(accountName, ct) is not null) return new(DirectoryEvidence.Live, clock.GetUtcNow());
        return TryGroups(stored, out _) ? new(DirectoryEvidence.LastObserved, lastSignIn) : new(DirectoryEvidence.Unavailable, null);
    }

    /// <summary>Directory groups of the signed-in principal (Windows groups, Keycloak roles, or test/development group claims).</summary>
    public static HashSet<string> GroupNames(ClaimsPrincipal principal)
    {
        var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var c in principal.FindAll(DevAuthHandler.GroupClaim)) names.Add(c.Value);
        if (OperatingSystem.IsWindows() && principal.Identity is WindowsIdentity wi && wi.Groups is not null)
        {
            foreach (var sid in wi.Groups)
            {
                try { names.Add(sid.Translate(typeof(NTAccount)).Value); }
                catch (Exception) { /* SIDs from trusted domains that cannot be resolved are ignored */ }
            }
        }
        return names;
    }

    /// <summary>The person's name from a Keycloak token ("name", else given + family name); null for other sign-ins.</summary>
    public static string? TokenDisplayName(ClaimsPrincipal principal)
    {
        if (principal.FindFirst(KeycloakAuth.SourceClaim)?.Value != KeycloakAuth.SourceKeycloak) return null;
        var name = principal.FindFirst("name")?.Value;
        if (string.IsNullOrWhiteSpace(name))
            name = string.Join(' ', new[] { principal.FindFirst("given_name")?.Value, principal.FindFirst("family_name")?.Value }.Where(v => !string.IsNullOrWhiteSpace(v)).Select(v => v!.Trim()));
        name = name?.Trim();
        return string.IsNullOrEmpty(name) || name.Length > 150 || name.Any(char.IsControl) ? null : name;
    }

    /// <summary>The e-mail address from a Keycloak token when it looks like one; null for other sign-ins.</summary>
    public static string? TokenEmail(ClaimsPrincipal principal)
    {
        if (principal.FindFirst(KeycloakAuth.SourceClaim)?.Value != KeycloakAuth.SourceKeycloak) return null;
        var email = principal.FindFirst("email")?.Value?.Trim();
        return email is { Length: > 2 and <= 254 } && email.Contains('@') && !email.Any(c => char.IsControl(c) || char.IsWhiteSpace(c)) ? email : null;
    }

    private static string DisplayNameOf(string account)
    {
        var slash = account.LastIndexOf('\\');
        return slash >= 0 ? account[(slash + 1)..] : account;
    }
}

/// <summary>Resolves the hub user once per request and refuses access before any endpoint runs (ACC-01).</summary>
public sealed class UserContextMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext ctx, UserResolver resolver, UserContext user)
    {
        var path = ctx.Request.Path;
        if (!path.StartsWithSegments("/api") || path.StartsWithSegments("/api/health") || AuthEndpoints.AnonymousPaths.Any(p => path.Equals(p, StringComparison.OrdinalIgnoreCase)))
        {
            await next(ctx);
            return;
        }
        if (ctx.User.Identity?.IsAuthenticated != true)
        {
            await ctx.ChallengeAsync();
            return;
        }
        var resolved = await resolver.ResolveAsync(ctx.User, ctx.RequestAborted);
        if (resolved is null)
        {
            await ProblemWriter.WriteAsync(ctx, StatusCodes.Status403Forbidden, "No access",
                "Your account has no access to the TIO Operations Hub. Ask an Application Administrator.");
            return;
        }
        if (!resolved.IsActive)
        {
            await ProblemWriter.WriteAsync(ctx, StatusCodes.Status403Forbidden, "Account deactivated",
                "Your hub account is deactivated. Ask an Application Administrator if you need access again.");
            return;
        }
        // A temporary password must be replaced before anything else is possible.
        if (ctx.User.HasClaim(c => c.Type == AuthEndpoints.MustChangeClaim) && !AuthEndpoints.MustChangePaths.Any(p => path.Equals(p, StringComparison.OrdinalIgnoreCase)))
        {
            await ProblemWriter.WriteAsync(ctx, StatusCodes.Status403Forbidden, "Password change required", "Choose a new password before continuing.");
            return;
        }
        user.Set(resolved);
        await next(ctx);
    }
}

public static class AccessCalculator
{
    public static async Task<ResolvedUser> ComputeAsync(HubDbContext db, User user, IReadOnlyCollection<GroupMapping> matched, CancellationToken ct, DateTimeOffset? asOf = null)
    {
        if (!user.IsActive)
            return new ResolvedUser(user.Id, user.AccountName, user.DisplayName, user.WorkingTimeZone, false,
                [], [], false, [], [], [], [], false, []);
        // The user's roles plus the roles of matched group mappings; rights are the union of those roles' rights.
        var mappedIds = matched.SelectMany(m => m.Roles.Select(r => r.AppRoleId)).Distinct().ToList();
        var roleIds = user.Roles.Select(r => r.AppRoleId).ToList();
        var held = roleIds.Count == 0 && mappedIds.Count == 0 ? []
            : await db.AppRoles.AsNoTracking().Include(r => r.Rights).Where(r => r.IsActive && (roleIds.Contains(r.Id) || mappedIds.Contains(r.Id))).ToListAsync(ct);
        if (RoleConflicts.Conflicts(held.Select(r => r.Id), await RoleConflicts.LoadAsync(db, ct)))
            return new ResolvedUser(user.Id, user.AccountName, user.DisplayName, user.WorkingTimeZone, user.IsActive,
                [], [], false, [], [], [], [], false, [], AccessRestriction: "incompatible_roles");
        var active = (await db.RightDefinitions.AsNoTracking().Where(p => p.IsActive).Select(p => p.Key).ToListAsync(ct)).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var roles = held.Select(r => r.Name).Order().ToArray();
        var roleRights = held.SelectMany(RoleAccess.KeysOf).Where(active.Contains).ToHashSet(StringComparer.OrdinalIgnoreCase);
        var administrator = RightExceptions.MakesAdministrator(roleRights);
        // A right with an absent prerequisite is assigned but ineffective. Return the same decision to UI,
        // background jobs and access inspection that UserContext enforces on the server.
        var now = asOf ?? DateTimeOffset.UtcNow;
        var exceptions = await db.UserRightExceptions.AsNoTracking().Where(o => o.UserId == user.Id && (o.ExpiresAt == null || o.ExpiresAt > now)).ToListAsync(ct);
        var rights = RightExceptions.ResolveForRoles(roleRights, exceptions, now, active);
        var assigned = RightExceptions.Assigned(roleRights, administrator ? exceptions.Where(o => !RightExceptions.IsAllow(o)) : exceptions, now).Where(active.Contains).ToArray();
        var nextExpiry = exceptions.Where(o => o.ExpiresAt != null).Select(o => o.ExpiresAt).Min();
        var scopes = user.Scopes.Select(s => (s.Kind, s.ClientId, s.ProjectId, s.TeamId))
            .Concat(matched.SelectMany(m => m.Scopes.Select(s => (s.Kind, s.ClientId, s.ProjectId, s.TeamId)))).ToList();
        var allClients = user.AllClients || matched.Any(m => m.AllClients);
        var allInternal = user.AllInternal || matched.Any(m => m.AllInternal);
        var clientIds = scopes.Where(s => s.Kind == ScopeKind.Client && s.ClientId is not null).Select(s => s.ClientId!.Value).Distinct().ToArray();
        var projectIds = scopes.Where(s => s.Kind == ScopeKind.Project && s.ProjectId is not null).Select(s => s.ProjectId!.Value).Distinct().ToArray();
        var teamIds = scopes.Where(s => s.Kind == ScopeKind.InternalTeam && s.TeamId is not null).Select(s => s.TeamId!.Value).Distinct().ToArray();
        long[] projectClientIds = [], projectEnvIds = [];
        if (projectIds.Length > 0)
        {
            projectClientIds = await db.Projects.IgnoreQueryFilters().Where(p => projectIds.Contains(p.Id)).Select(p => p.ClientId).Distinct().ToArrayAsync(ct);
            projectEnvIds = await db.Environments.IgnoreQueryFilters().Where(e => e.ProjectId != null && projectIds.Contains(e.ProjectId.Value)).Select(e => e.Id).ToArrayAsync(ct);
        }
        return new ResolvedUser(user.Id, user.AccountName, user.DisplayName, user.WorkingTimeZone, user.IsActive, roles, rights,
            allClients, clientIds, projectIds, projectClientIds, projectEnvIds, allInternal, teamIds, nextExpiry,
            AssignedRights: assigned, ScopedExceptions: RightExceptions.Scoped(exceptions, administrator, active));
    }
}
