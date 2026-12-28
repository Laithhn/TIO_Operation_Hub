using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;
using TioHub.Api.Security;

namespace TioHub.Tests;

/// <summary>Signs fictional Keycloak access tokens for the tests (no Keycloak is reached).</summary>
public static class TestKeycloak
{
    public const string Issuer = "https://keycloak.test/keycloak/realms/ViTIP";
    public const string Client = "tio-hub";
    public static readonly RsaSecurityKey Key = new(RSA.Create(2048)) { KeyId = "test-key" };
    private static readonly RsaSecurityKey OtherKey = new(RSA.Create(2048)) { KeyId = "test-key" };

    public static string Token(string user, string[]? clientRoles = null, string[]? realmRoles = null, string issuer = Issuer, string audience = Client,
        string azp = Client, DateTime? expires = null, bool foreignKey = false, bool withUser = true)
    {
        var claims = new Dictionary<string, object>
        {
            ["azp"] = azp,
            ["sub"] = Guid.NewGuid().ToString(),
            ["name"] = "Fictional " + user,
            ["email"] = user + "@example.test",
            ["resource_access"] = new Dictionary<string, object> { [Client] = new Dictionary<string, object> { ["roles"] = clientRoles ?? [] }, ["account"] = new Dictionary<string, object> { ["roles"] = new[] { "manage-account" } } },
            ["realm_access"] = new Dictionary<string, object> { ["roles"] = realmRoles ?? ["offline_access"] },
        };
        if (withUser) claims["preferred_username"] = user;
        var now = DateTime.UtcNow;
        return new JsonWebTokenHandler().CreateToken(new SecurityTokenDescriptor
        {
            Issuer = issuer, Audience = audience, Claims = claims,
            IssuedAt = now.AddMinutes(-10), NotBefore = now.AddMinutes(-10), Expires = expires ?? now.AddMinutes(5),
            SigningCredentials = new SigningCredentials(foreignKey ? OtherKey : Key, SecurityAlgorithms.RsaSha256),
        });
    }
}

/// <summary>Unit rules of Keycloak mode (A131): token to hub principal, settings validation, password sign-in scope, CSP.</summary>
public class KeycloakRuleTests
{
    private static readonly KeycloakOptions Kc = new() { Authority = TestKeycloak.Issuer + "/", AccountPrefix = @"TEST\" };
    private static JsonWebToken Parse(string jwt) => new(jwt);

    [Fact]
    public void A_token_becomes_the_prefixed_account_with_its_client_and_realm_roles_as_groups()
    {
        var p = KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("lhamdan", ["TioHub.User"], ["Supervisor"])), Kc)!;
        Assert.Equal(@"TEST\lhamdan", p.Identity!.Name);
        var groups = UserResolver.GroupNames(p);
        Assert.Contains("TioHub.User", groups);
        Assert.Contains("Supervisor", groups);
        Assert.DoesNotContain("manage-account", groups); // another client's roles never count
        Assert.True(p.HasClaim(KeycloakAuth.SourceClaim, KeycloakAuth.SourceKeycloak));
        var noRealm = KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("lhamdan", ["TioHub.User"], ["Supervisor"])), new KeycloakOptions { Authority = TestKeycloak.Issuer, IncludeRealmRoles = false })!;
        Assert.DoesNotContain("Supervisor", UserResolver.GroupNames(noRealm));
    }

    [Fact]
    public void The_display_name_and_email_come_from_the_token_only_for_Keycloak_sign_ins()
    {
        static System.Security.Claims.ClaimsPrincipal Principal(params (string Type, string Value)[] claims) =>
            new(new System.Security.Claims.ClaimsIdentity(claims.Select(c => new System.Security.Claims.Claim(c.Type, c.Value)), "test"));
        var kc = (KeycloakAuth.SourceClaim, KeycloakAuth.SourceKeycloak);
        Assert.Equal("Fictional lhamdan", UserResolver.TokenDisplayName(KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("lhamdan")), Kc)!));
        Assert.Equal("lhamdan@example.test", UserResolver.TokenEmail(KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("lhamdan")), Kc)!));
        Assert.Equal("Lina Haddad", UserResolver.TokenDisplayName(Principal(kc, ("given_name", "Lina"), ("family_name", "Haddad"))));
        Assert.Null(UserResolver.TokenDisplayName(Principal(kc, ("name", "  "))));
        Assert.Null(UserResolver.TokenDisplayName(Principal(kc, ("name", new string('x', 151)))));
        Assert.Null(UserResolver.TokenEmail(Principal(kc, ("email", "not an address"))));
        // A Windows or development principal never supplies these.
        Assert.Null(UserResolver.TokenDisplayName(Principal(("name", "Lina Haddad"))));
        Assert.Null(UserResolver.TokenEmail(Principal(("email", "lina@example.test"))));
    }

    [Fact]
    public void A_token_for_another_client_or_without_a_usable_account_name_is_refused()
    {
        Assert.Null(KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("lhamdan", azp: "ViTIPOne")), Kc));
        Assert.Null(KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("x", withUser: false)), Kc));
        Assert.Null(KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token(@"OTHER\admin")), Kc));
        Assert.Null(KeycloakAuth.ToHubPrincipal(Parse(TestKeycloak.Token("a\u0001b")), Kc));
    }

    [Fact]
    public void Settings_that_would_accept_the_wrong_tokens_stop_the_start()
    {
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions().Validate(false));
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = "https://keycloak.test/" }.Validate(false));
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = "http://keycloak.test/realms/ViTIP" }.Validate(false));
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = "http://keycloak.test/realms/ViTIP", AllowHttpMetadata = true }.Validate(false));
        new KeycloakOptions { Authority = "http://keycloak.test/realms/ViTIP", AllowHttpMetadata = true }.Validate(true);
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = TestKeycloak.Issuer, MetadataAddress = "http://internal/realms/ViTIP" }.Validate(false));
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = TestKeycloak.Issuer, Audience = " " }.Validate(false));
        new KeycloakOptions { Authority = TestKeycloak.Issuer }.Validate(false);
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = TestKeycloak.Issuer, AllowUntrustedCertificate = true }.Validate(false));
        new KeycloakOptions { Authority = TestKeycloak.Issuer, AllowUntrustedCertificate = true }.Validate(true);
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = TestKeycloak.Issuer, CertificateThumbprint = "AB:CD" }.Validate(false));
        Assert.Throws<InvalidOperationException>(() => new KeycloakOptions { Authority = TestKeycloak.Issuer, CertificateThumbprint = new string('G', 64) }.Validate(false));
        new KeycloakOptions { Authority = TestKeycloak.Issuer, CertificateThumbprint = string.Join(':', Enumerable.Repeat("ab", 32)) }.Validate(false);
    }

    [Fact]
    public void A134_the_shipped_settings_sign_in_with_the_production_Keycloak_and_start_in_production()
    {
        var dir = new DirectoryInfo(AppContext.BaseDirectory);
        while (dir is not null && !File.Exists(Path.Combine(dir.FullName, "Directory.Build.props"))) dir = dir.Parent;
        var shipped = new ConfigurationBuilder()
            .AddJsonFile(Path.Combine(dir!.FullName, "src", "TioHub.Api", "appsettings.json")).Build();
        Assert.Equal("Keycloak", shipped["Auth:Mode"]);
        var kc = new KeycloakOptions();
        shipped.GetSection("Auth:Keycloak").Bind(kc);
        kc.Validate(development: false);
        Assert.Equal("https://172.30.16.61/realms/ViTIP", kc.Issuer);
        Assert.Equal("", kc.AccountPrefix); // production accounts are plain user names (A133)
        Assert.Equal(64, kc.PinnedThumbprint!.Length);
        Assert.False(kc.AllowUntrustedCertificate);
        Assert.True(kc.RelayThroughHub); // A139
    }

    [Fact]
    public void A_pinned_certificate_is_accepted_only_when_it_is_exactly_the_pinned_one()
    {
        using var key = System.Security.Cryptography.ECDsa.Create();
        var request = new System.Security.Cryptography.X509Certificates.CertificateRequest("CN=keycloak", key, System.Security.Cryptography.HashAlgorithmName.SHA256);
        using var cert = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddDays(-1), DateTimeOffset.UtcNow.AddDays(30));
        using var other = request.CreateSelfSigned(DateTimeOffset.UtcNow.AddDays(-2), DateTimeOffset.UtcNow.AddDays(30));
        var fingerprint = string.Join(':', Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(cert.RawData)).ToLowerInvariant().Chunk(2).Select(c => new string(c)));
        var pin = new KeycloakOptions { CertificateThumbprint = fingerprint }.PinnedThumbprint;
        var refused = System.Net.Security.SslPolicyErrors.RemoteCertificateNameMismatch | System.Net.Security.SslPolicyErrors.RemoteCertificateChainErrors;

        Assert.True(KeycloakOptions.AcceptsCertificate(cert, refused, pin));
        Assert.False(KeycloakOptions.AcceptsCertificate(other, refused, pin));
        Assert.False(KeycloakOptions.AcceptsCertificate(cert, refused, null));
        Assert.False(KeycloakOptions.AcceptsCertificate(null, System.Net.Security.SslPolicyErrors.RemoteCertificateNotAvailable, pin));
        Assert.True(KeycloakOptions.AcceptsCertificate(other, System.Net.Security.SslPolicyErrors.None, pin));
        Assert.Null(new KeycloakOptions { CertificateThumbprint = " " }.PinnedThumbprint);
    }

    [Fact]
    public void Keycloak_mode_keeps_password_sign_in_for_the_owner_account_only()
    {
        var kc = new AuthOptions { Mode = "Keycloak" };
        Assert.True(kc.PasswordSignInFor("TioAdmin"));
        Assert.True(kc.PasswordSignInFor(" tioadmin "));
        Assert.False(kc.PasswordSignInFor("hub.admin"));
        Assert.False(kc.PasswordSignInFor(null));
        Assert.True(new AuthOptions { Mode = "Forms" }.PasswordSignInFor("hub.admin"));
        Assert.False(new AuthOptions { Mode = "Windows" }.PasswordSignInFor("TioAdmin"));
        Assert.True(kc.HasOwnerPasswordSignIn);
        Assert.False(new AuthOptions { Mode = "Windows" }.HasOwnerPasswordSignIn);
    }

    [Fact]
    public void Keycloak_group_snapshots_are_their_own_mode()
    {
        var stored = UserResolver.EncodeStoredGroups(["TioHub.User"], "Keycloak");
        Assert.True(UserResolver.TryDecodeStoredGroups(stored, "Keycloak", out var groups));
        Assert.Equal(["TioHub.User"], groups);
        Assert.False(UserResolver.TryDecodeStoredGroups(stored, "Windows", out _));
    }

    [Fact]
    public void A135_in_Keycloak_mode_an_account_last_signed_in_another_way_counts_as_not_signed_in_yet()
    {
        // A password sign-in from before the switch, another directory mode, or an older format: editable, like a new account.
        Assert.True(UserResolver.NotYetSignedInWithKeycloak("\0forms", "Keycloak"));
        Assert.True(UserResolver.NotYetSignedInWithKeycloak(UserResolver.EncodeStoredGroups(["Privileged"], "Windows"), "Keycloak"));
        Assert.True(UserResolver.NotYetSignedInWithKeycloak("v1:[\"Privileged\"]", "Keycloak"));
        // A Keycloak snapshot is real evidence and is read; one too large to store still blocks the change.
        Assert.False(UserResolver.NotYetSignedInWithKeycloak(UserResolver.EncodeStoredGroups(["TioHub.User"], "Keycloak"), "Keycloak"));
        Assert.False(UserResolver.NotYetSignedInWithKeycloak("\0unavailable", "Keycloak"));
        // Other modes keep their rule: only a fresh directory sign-in suffices.
        Assert.False(UserResolver.NotYetSignedInWithKeycloak("\0forms", "Windows"));
        Assert.False(UserResolver.NotYetSignedInWithKeycloak(UserResolver.EncodeStoredGroups(["Privileged"], "Development"), "Windows"));
    }

    [Fact]
    public void The_content_security_policy_allows_the_realm_and_blob_previews_only_in_keycloak_mode()
    {
        var app = new TioHub.Api.AppOptions();
        var forms = TioHub.Api.SecurityHeadersMiddleware.BuildCsp(app, new AuthOptions { Mode = "Forms" });
        Assert.DoesNotContain("blob:", forms);
        Assert.DoesNotContain("frame-src", forms);
        var kc = TioHub.Api.SecurityHeadersMiddleware.BuildCsp(app, new AuthOptions { Mode = "Keycloak", Keycloak = new KeycloakOptions { Authority = "https://sso.example/realms/ViTIP" } });
        Assert.Contains("connect-src 'self' https://sso.example;", kc);
        Assert.Contains("img-src 'self' data: blob:", kc);
        Assert.Contains("frame-src 'self' blob:;", kc);
        Assert.Contains("frame-ancestors 'none'", kc);
        var sso = TioHub.Api.SecurityHeadersMiddleware.BuildCsp(app, new AuthOptions { Mode = "Keycloak", Keycloak = new KeycloakOptions { Authority = "https://sso.example/realms/ViTIP", SilentSso = true } });
        Assert.Contains("frame-src 'self' blob: https://sso.example;", sso);
    }
}

/// <summary>The real API in Keycloak mode (A131) against an empty database; tokens are signed by a local test key.</summary>
public sealed class KeycloakFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string Admin = "kc.admin";
    private readonly string _db = "TioHub_Keycloak_" + Guid.NewGuid().ToString("N")[..8];
    private static string SqlServer => Environment.GetEnvironmentVariable("TIOHUB_TEST_SQL") ?? @"(localdb)\MSSQLLocalDB";
    private static string SqlAuth => Environment.GetEnvironmentVariable("TIOHUB_TEST_SQL_AUTH") ?? "Trusted_Connection=True";
    public string ConnectionString => $"Server={SqlServer};Database={_db};{SqlAuth};TrustServerCertificate=True";
    public string OwnerClaimFile { get; } = Path.Combine(Path.GetTempPath(), $"tiohub-kc-owner-{Guid.NewGuid():N}.txt");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:TioHub", ConnectionString);
        builder.UseSetting("Auth:Mode", "Keycloak");
        builder.UseSetting("Auth:Keycloak:Authority", TestKeycloak.Issuer);
        builder.UseSetting("Auth:Keycloak:RelayThroughHub", "false"); // the shipped setting is on (A139, KeycloakRelayTests)
        builder.UseSetting("Auth:Keycloak:AccountPrefix", @"TEST\");
        builder.UseSetting("Auth:BootstrapAdministrators:0", @"TEST\" + Admin);
        builder.UseSetting("Auth:OwnerClaimCodeFile", OwnerClaimFile);
        builder.UseSetting("Auth:CacheSeconds", "5");
        builder.UseSetting("Database:ApplyMigrationsOnStartup", "true");
        builder.UseSetting("Database:SeedDevelopmentData", "false");
        builder.UseSetting("Quality:ScanMinutes", "0");
        builder.UseSetting("Serilog:MinimumLevel:Default", "Warning");
        builder.ConfigureServices(s => s.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme, o =>
        {
            // No discovery call: the realm's signing key is the local test key.
            var cfg = new OpenIdConnectConfiguration { Issuer = TestKeycloak.Issuer };
            cfg.SigningKeys.Add(TestKeycloak.Key);
            o.Configuration = cfg;
            o.ConfigurationManager = new Microsoft.IdentityModel.Protocols.StaticConfigurationManager<OpenIdConnectConfiguration>(cfg);
        }));
    }

    /// <summary>A client that sends the given Keycloak token as a Bearer token and no cookies.</summary>
    public HttpClient Bearer(string? token)
    {
        var c = CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false, AllowAutoRedirect = false });
        if (token is not null) c.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return c;
    }

    public async Task<long> Scalar(string sql)
    {
        await using var c = new SqlConnection(ConnectionString);
        await c.OpenAsync();
        await using var cmd = c.CreateCommand();
        cmd.CommandText = sql;
        return Convert.ToInt64(await cmd.ExecuteScalarAsync());
    }

    public Task InitializeAsync() => Task.CompletedTask;

    public new async Task DisposeAsync()
    {
        await base.DisposeAsync();
        if (File.Exists(OwnerClaimFile)) File.Delete(OwnerClaimFile);
        SqlConnection.ClearAllPools();
        await using var conn = new SqlConnection($"Server={SqlServer};Database=master;{SqlAuth};TrustServerCertificate=True");
        await conn.OpenAsync();
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = $"IF DB_ID('{_db}') IS NOT NULL BEGIN ALTER DATABASE [{_db}] SET SINGLE_USER WITH ROLLBACK IMMEDIATE; DROP DATABASE [{_db}]; END";
        await cmd.ExecuteNonQueryAsync();
    }
}

/// <summary>ACC-01 in Keycloak mode (A131): token checks, role mappings to hub roles, no antiforgery for Bearer calls, owner break-glass.</summary>
public class KeycloakSignInTests(KeycloakFactory hub) : IClassFixture<KeycloakFactory>
{
    private static async Task<(HttpStatusCode Status, JsonNode? Body)> Call(HttpClient c, HttpMethod m, string path, object? body = null)
    {
        var req = new HttpRequestMessage(m, "/api/v1" + path);
        if (body is not null) req.Content = JsonContent.Create(body);
        var res = await c.SendAsync(req);
        var text = await res.Content.ReadAsStringAsync();
        return (res.StatusCode, text.Length > 0 && (res.Content.Headers.ContentType?.MediaType?.Contains("json") ?? false) ? JsonNode.Parse(text) : null);
    }

    private static string[] Strings(JsonNode? n) => n?.AsArray().Select(x => x!.GetValue<string>()).ToArray() ?? [];

    [Fact]
    public async Task Only_valid_hub_tokens_sign_in()
    {
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(null), HttpMethod.Get, "/me")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer("not-a-token"), HttpMethod.Get, "/me")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin, foreignKey: true)), HttpMethod.Get, "/me")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin, audience: "account")), HttpMethod.Get, "/me")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin, issuer: "https://other.test/realms/ViTIP")), HttpMethod.Get, "/me")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin, expires: DateTime.UtcNow.AddMinutes(-5))), HttpMethod.Get, "/me")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin, azp: "ViTIPOne")), HttpMethod.Get, "/me")).Status);
        // A valid token whose account has no hub access mapping is known but has no access.
        var stranger = await Call(hub.Bearer(TestKeycloak.Token("kc.stranger", ["TioHub.Unmapped"])), HttpMethod.Get, "/me");
        Assert.Equal(HttpStatusCode.Forbidden, stranger.Status);
        Assert.Equal("No access", stranger.Body!["title"]!.GetValue<string>());
    }

    [Fact]
    public async Task Keycloak_roles_give_hub_roles_through_mappings_and_bearer_calls_need_no_antiforgery_token()
    {
        var admin = hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin));
        var me = await Call(admin, HttpMethod.Get, "/me");
        Assert.Equal(HttpStatusCode.OK, me.Status);
        Assert.Equal(@"TEST\" + KeycloakFactory.Admin, me.Body!["account"]!.GetValue<string>());
        Assert.Equal("Keycloak", me.Body["app"]!["authMode"]!.GetValue<string>());

        // A state-changing Bearer call without X-XSRF-TOKEN is accepted (nothing in it is sent by the browser on its own).
        var role = await Call(admin, HttpMethod.Post, "/admin/roles", new { name = "Keycloak viewers " + Guid.NewGuid().ToString("N")[..6], rights = new[] { "Cases:View" } });
        Assert.Equal(HttpStatusCode.Created, role.Status);
        var roleId = role.Body!["id"]!.GetValue<long>();
        var map = await Call(admin, HttpMethod.Post, "/admin/group-mappings", new { groupName = "TioHub.User", roleIds = new[] { roleId }, allClients = true, allInternal = true });
        Assert.Equal(HttpStatusCode.Created, map.Status);

        // A person holding the mapped Keycloak role is provisioned on first sign-in, with the hub role's rights.
        var user = await Call(hub.Bearer(TestKeycloak.Token("kc.user", ["TioHub.User"])), HttpMethod.Get, "/me");
        Assert.Equal(HttpStatusCode.OK, user.Status);
        Assert.Equal(@"TEST\kc.user", user.Body!["account"]!.GetValue<string>());
        Assert.Contains("Cases:View", Strings(user.Body["rights"]));
        Assert.Equal(1, await hub.Scalar(@"SELECT COUNT(*) FROM iam.[User] WHERE AccountName = N'TEST\kc.user' AND DisplayName = N'Fictional kc.user' AND Email = N'kc.user@example.test'"));

        // The person's name from Keycloak replaces a name derived from the account (as provisioned before), never one an administrator chose.
        Assert.Equal(HttpStatusCode.OK, (await Call(hub.Bearer(TestKeycloak.Token("kc.named", ["TioHub.User"])), HttpMethod.Get, "/me")).Status);
        await hub.Scalar(@"UPDATE iam.[User] SET DisplayName = N'kc.user', Email = NULL WHERE AccountName = N'TEST\kc.user';
            UPDATE iam.[User] SET DisplayName = N'Chosen by an administrator' WHERE AccountName = N'TEST\kc.named'; SELECT 1");
        await Task.Delay(TimeSpan.FromSeconds(6)); // past Auth:CacheSeconds
        Assert.Equal("Fictional kc.user", (await Call(hub.Bearer(TestKeycloak.Token("kc.user", ["TioHub.User"])), HttpMethod.Get, "/me")).Body!["displayName"]!.GetValue<string>());
        Assert.Equal("Chosen by an administrator", (await Call(hub.Bearer(TestKeycloak.Token("kc.named", ["TioHub.User"])), HttpMethod.Get, "/me")).Body!["displayName"]!.GetValue<string>());
        Assert.Equal(1, await hub.Scalar(@"SELECT COUNT(*) FROM iam.[User] WHERE AccountName = N'TEST\kc.user' AND Email = N'kc.user@example.test'"));

        // Without the role the same account no longer gets in; deactivated in the hub, a valid token is refused too.
        Assert.Equal(HttpStatusCode.Forbidden, (await Call(hub.Bearer(TestKeycloak.Token("kc.user", [])), HttpMethod.Get, "/me")).Status);
        await hub.Scalar(@"UPDATE iam.[User] SET IsActive = 0 WHERE AccountName = N'TEST\kc.user'; SELECT 1");
        await Task.Delay(TimeSpan.FromSeconds(6)); // past Auth:CacheSeconds
        var deactivated = await Call(hub.Bearer(TestKeycloak.Token("kc.user", ["TioHub.User"])), HttpMethod.Get, "/me");
        Assert.Equal(HttpStatusCode.Forbidden, deactivated.Status);

        // Without a token a change is still refused (no session), and a cookie-less anonymous POST gets no further than sign-in.
        Assert.Equal(HttpStatusCode.Unauthorized, (await Call(hub.Bearer(null), HttpMethod.Post, "/admin/roles", new { name = "x", rights = new[] { "Cases:View" } })).Status);
    }

    [Fact]
    public async Task Password_sign_in_is_only_the_owner_break_glass()
    {
        var anon = await hub.NewCookieSession();
        var cfg = await anon.Get("/auth/config");
        Assert.Equal("Keycloak", cfg.Body!["mode"]!.GetValue<string>());
        Assert.False(cfg.Body["setupRequired"]!.GetValue<bool>());
        Assert.True(cfg.Body["ownerClaimRequired"]!.GetValue<bool>());
        Assert.Equal(HttpStatusCode.NotFound, (await anon.Post("/auth/setup", new { setupCode = "x", accountName = "a.b", displayName = "A", password = "Correct horse battery 42" })).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.Login(@"TEST\" + KeycloakFactory.Admin, "Correct horse battery 42")).Status);

        // The owner claims the account with the server-local code and works with a cookie session; Keycloak accounts cannot use this door.
        var code = await File.ReadAllTextAsync(hub.OwnerClaimFile);
        Assert.Equal(HttpStatusCode.OK, (await anon.Post("/auth/claim-owner", new { code, password = "Owner break glass 2026!" })).Status);
        var me = await anon.Get("/me");
        Assert.Equal(HttpStatusCode.OK, me.Status);
        Assert.Equal("TioAdmin", me.Body!["account"]!.GetValue<string>());
        Assert.Equal(HttpStatusCode.NoContent, (await anon.Post("/auth/logout")).Status);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anon.Get("/me")).Status);
        var again = await hub.NewCookieSession();
        Assert.Equal(HttpStatusCode.OK, (await again.Login("TioAdmin", "Owner break glass 2026!")).Status);
        Assert.Equal(HttpStatusCode.OK, (await again.Get("/me")).Status);

        // A Keycloak user cannot set a hub password.
        var kcPassword = await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin)), HttpMethod.Post, "/auth/password", new { currentPassword = "x", newPassword = "Another long passphrase 1" });
        Assert.Equal(HttpStatusCode.NotFound, kcPassword.Status);
        Assert.Equal(HttpStatusCode.NotFound, (await Call(hub.Bearer(TestKeycloak.Token(KeycloakFactory.Admin)), HttpMethod.Get, "/admin/users/sign-in-status")).Status);
    }

    [Fact]
    public async Task The_page_receives_the_realm_settings_and_a_matching_content_security_policy()
    {
        var res = await hub.CreateClient().GetAsync("/env.js");
        var js = await res.Content.ReadAsStringAsync();
        Assert.True(js.Contains("\"AUTH_MODE\":\"keycloak\""), js);
        Assert.Contains("\"AUTH_MODE\":\"keycloak\"", js);
        Assert.Contains($"\"KEYCLOAK_AUTHORITY\":\"{TestKeycloak.Issuer}\"", js);
        Assert.Contains("\"KEYCLOAK_CLIENT_ID\":\"tio-hub\"", js);
        Assert.Contains("\"AUTH_SILENT_SSO\":\"false\"", js);
        var csp = res.Headers.GetValues("Content-Security-Policy").Single();
        var connect = csp.Split(';').Select(d => d.Trim()).Single(d => d.StartsWith("connect-src "));
        Assert.Contains("https://keycloak.test", connect.Split(' '));
        Assert.Contains("blob:", csp);
    }
}

public static class KeycloakFactoryExtensions
{
    /// <summary>A browser-like cookie session (the owner's break-glass sign-in), as <see cref="FormsFactory.NewSession"/>.</summary>
    public static async Task<Session> NewCookieSession(this KeycloakFactory hub)
    {
        var s = new Session(hub.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = true, AllowAutoRedirect = false }));
        await s.Send(HttpMethod.Get, "/auth/config");
        return s;
    }
}
