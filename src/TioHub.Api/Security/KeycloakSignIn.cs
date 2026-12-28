using System.Net.Security;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace TioHub.Api.Security;

/// <summary>
/// Keycloak mode (A131), the VITIP.ONE browser sign-in: the SPA signs in at Keycloak (Authorization Code + PKCE, the framework's
/// auth client) and sends the access token as a Bearer token. Keycloak says who the person is and which roles they hold; the hub
/// keeps deciding what they may do (users, roles, rights, scopes, and group mappings whose names are Keycloak role names).
/// </summary>
public sealed class KeycloakOptions
{
    /// <summary>The realm as the browser reaches it and as the token's "iss" names it, e.g. https://hub.example/keycloak/realms/ViTIP.</summary>
    public string Authority { get; set; } = "";
    /// <summary>Optional server-side address of the realm's discovery document when the server cannot use the public one (internal network).</summary>
    public string? MetadataAddress { get; set; }
    /// <summary>The hub's Keycloak client (public, PKCE). Its client roles become hub "groups".</summary>
    public string ClientId { get; set; } = "tio-hub";
    /// <summary>Required "aud" value; the client's audience mapper adds it to the access token.</summary>
    public string Audience { get; set; } = "tio-hub";
    /// <summary>Put before preferred_username to form the hub account name, e.g. "VITRONIC\" gives VITRONIC\lhamdan (the Windows-mode form).</summary>
    public string AccountPrefix { get; set; } = "";
    /// <summary>Also treat the realm roles (realm_access.roles) as hub groups, besides the hub client's own roles.</summary>
    public bool IncludeRealmRoles { get; set; } = true;
    /// <summary>The framework's hidden-iframe SSO probe on page load (needs a trusted Keycloak certificate and framing allowed).</summary>
    public bool SilentSso { get; set; }
    /// <summary>Development only: allow an http:// realm or discovery address.</summary>
    public bool AllowHttpMetadata { get; set; }
    /// <summary>
    /// Development only: accept the realm's TLS certificate without validation when the server fetches its keys (a lab realm with a
    /// self-signed certificate). Tokens are still checked against the realm's signing keys. Refused outside Development and Testing.
    /// </summary>
    public bool AllowUntrustedCertificate { get; set; }
    /// <summary>
    /// Optional SHA-256 fingerprint (hex; colons and spaces ignored) of the realm's TLS certificate. When the server fetches the
    /// realm's discovery document and signing keys it accepts a certificate that normal validation refuses (self-signed, or not
    /// naming the address) only if it is exactly this one. Allowed in production; update it when Keycloak's certificate is renewed.
    /// </summary>
    public string? CertificateThumbprint { get; set; }
    /// <summary>
    /// A139: browsers sign in through the hub's own address and the hub passes the sign-in on to Keycloak, so they never meet
    /// Keycloak's untrusted certificate. Turn it off once Keycloak has a certificate browsers trust. See <see cref="KeycloakRelayMiddleware"/>.
    /// </summary>
    public bool RelayThroughHub { get; set; }

    /// <summary>The fingerprint in upper-case hex without separators, or null when none is set.</summary>
    public string? PinnedThumbprint => string.IsNullOrWhiteSpace(CertificateThumbprint) ? null
        : new string(CertificateThumbprint.Where(c => c is not (':' or ' ' or '-')).ToArray()).ToUpperInvariant();

    /// <summary>True when the server should accept this realm certificate: it passes normal validation, or it is the pinned one.</summary>
    public static bool AcceptsCertificate(X509Certificate? certificate, SslPolicyErrors errors, string? pinnedThumbprint)
    {
        if (errors == SslPolicyErrors.None) return true;
        if (pinnedThumbprint is null || certificate is null) return false;
        var actual = Convert.ToHexString(SHA256.HashData(certificate.GetRawCertData()));
        return CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(actual), Encoding.ASCII.GetBytes(pinnedThumbprint));
    }

    /// <summary>The realm address without a trailing slash, as tokens carry it in "iss".</summary>
    public string Issuer => Authority.TrimEnd('/');

    /// <summary>The Keycloak origin when the browser reaches Keycloak on another origin than the hub (CSP connect-src/frame-src), else null.</summary>
    public string? Origin => Uri.TryCreate(Issuer, UriKind.Absolute, out var u) ? $"{u.Scheme}://{u.Authority}" : null;

    /// <summary>The realm's path, e.g. /realms/ViTIP; the relay serves it at the same path on the hub.</summary>
    public string RealmPath => new Uri(Issuer).AbsolutePath;

    /// <summary>Refuses to start with a configuration that would accept the wrong tokens or none at all.</summary>
    public void Validate(bool development)
    {
        if (!Uri.TryCreate(Issuer, UriKind.Absolute, out var issuer) || !issuer.AbsolutePath.Contains("/realms/", StringComparison.Ordinal))
            throw new InvalidOperationException("Auth:Keycloak:Authority must be the realm address, for example https://hub.example/keycloak/realms/ViTIP.");
        if (issuer.Scheme != Uri.UriSchemeHttps && !(development && AllowHttpMetadata))
            throw new InvalidOperationException("Auth:Keycloak:Authority must use https.");
        if (MetadataAddress is { Length: > 0 } m && (!Uri.TryCreate(m, UriKind.Absolute, out var meta) || meta.Scheme != Uri.UriSchemeHttps && !(development && AllowHttpMetadata)))
            throw new InvalidOperationException("Auth:Keycloak:MetadataAddress must be an https address.");
        if (string.IsNullOrWhiteSpace(ClientId) || string.IsNullOrWhiteSpace(Audience))
            throw new InvalidOperationException("Auth:Keycloak:ClientId and Auth:Keycloak:Audience are required.");
        if (AllowUntrustedCertificate && !development)
            throw new InvalidOperationException("Auth:Keycloak:AllowUntrustedCertificate is only allowed in the Development and Testing environments.");
        if (PinnedThumbprint is { } pin && (pin.Length != 64 || !pin.All(Uri.IsHexDigit)))
            throw new InvalidOperationException("Auth:Keycloak:CertificateThumbprint must be the certificate's SHA-256 fingerprint (64 hex characters).");
        if (AccountPrefix.Contains('\0') || AccountPrefix.Length > 64)
            throw new InvalidOperationException("Auth:Keycloak:AccountPrefix is not valid.");
    }
}

public static class KeycloakAuth
{
    /// <summary>Chooses the Keycloak token when the request carries one, otherwise the owner's break-glass cookie session.</summary>
    public const string PolicyScheme = "KeycloakOrOwner";
    /// <summary>Marks a principal that came from a Keycloak token (antiforgery does not apply: nothing is sent automatically).</summary>
    public const string SourceClaim = "tiohub:source";
    public const string SourceKeycloak = "keycloak";

    public static bool HasBearer(HttpRequest request) =>
        request.Headers.Authorization.ToString() is { Length: > 7 } h && h.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase);

    public static void Configure(JwtBearerOptions o, KeycloakOptions kc, bool development)
    {
        o.Authority = kc.Issuer;
        if (kc.MetadataAddress is { Length: > 0 } meta) o.MetadataAddress = meta;
        o.RequireHttpsMetadata = !(development && kc.AllowHttpMetadata);
        o.MapInboundClaims = false;
        if (development && kc.AllowUntrustedCertificate)
            o.BackchannelHttpHandler = new HttpClientHandler { ServerCertificateCustomValidationCallback = HttpClientHandler.DangerousAcceptAnyServerCertificateValidator };
        else if (kc.PinnedThumbprint is { } pin)
            o.BackchannelHttpHandler = new HttpClientHandler { ServerCertificateCustomValidationCallback = (_, cert, _, errors) => KeycloakOptions.AcceptsCertificate(cert, errors, pin) };
        o.SaveToken = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = kc.Issuer,
            ValidateAudience = true,
            ValidAudience = kc.Audience,
            ValidateLifetime = true,
            RequireExpirationTime = true,
            RequireSignedTokens = true,
            ValidateIssuerSigningKey = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = ClaimTypes.Name,
        };
        o.Events = new JwtBearerEvents
        {
            OnTokenValidated = ctx =>
            {
                if (ctx.SecurityToken is not JsonWebToken token || ToHubPrincipal(token, kc) is not { } principal)
                {
                    ctx.Fail("The token does not name a Keycloak account for the hub.");
                    return Task.CompletedTask;
                }
                ctx.Principal = principal;
                return Task.CompletedTask;
            },
        };
    }

    /// <summary>
    /// The hub's view of a validated token: the account name (prefix + preferred_username) and the Keycloak roles as hub groups.
    /// Null when the token is for another client (azp) or names no account.
    /// </summary>
    public static ClaimsPrincipal? ToHubPrincipal(JsonWebToken token, KeycloakOptions kc)
    {
        // A token issued to another client of the realm that happens to carry our audience is still not the hub's sign-in.
        if (token.TryGetPayloadValue<string>("azp", out var azp) && !string.Equals(azp, kc.ClientId, StringComparison.Ordinal)) return null;
        if (!token.TryGetPayloadValue<string>("preferred_username", out var user) || !IsAccountName(user)) return null;
        var account = kc.AccountPrefix + user.Trim();
        List<Claim> claims = [new(ClaimTypes.Name, account), new(SourceClaim, SourceKeycloak)];
        if (token.TryGetPayloadValue<string>("sub", out var sub)) claims.Add(new("sub", sub));
        if (token.TryGetPayloadValue<string>("name", out var name) && !string.IsNullOrWhiteSpace(name)) claims.Add(new("name", name));
        if (token.TryGetPayloadValue<string>("given_name", out var given) && !string.IsNullOrWhiteSpace(given)) claims.Add(new("given_name", given));
        if (token.TryGetPayloadValue<string>("family_name", out var family) && !string.IsNullOrWhiteSpace(family)) claims.Add(new("family_name", family));
        if (token.TryGetPayloadValue<string>("email", out var email) && !string.IsNullOrWhiteSpace(email)) claims.Add(new("email", email));
        foreach (var role in Roles(token, kc)) claims.Add(new(DevAuthHandler.GroupClaim, role));
        return new ClaimsPrincipal(new ClaimsIdentity(claims, JwtBearerDefaults.AuthenticationScheme, ClaimTypes.Name, ClaimTypes.Role));
    }

    /// <summary>The hub client's roles (resource_access.{client}.roles) and, when enabled, the realm roles (realm_access.roles).</summary>
    public static IEnumerable<string> Roles(JsonWebToken token, KeycloakOptions kc)
    {
        var roles = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        if (token.TryGetPayloadValue<JsonElement>("resource_access", out var resource) && resource.ValueKind == JsonValueKind.Object
            && resource.TryGetProperty(kc.ClientId, out var client))
            AddRoles(client, roles);
        if (kc.IncludeRealmRoles && token.TryGetPayloadValue<JsonElement>("realm_access", out var realm)) AddRoles(realm, roles);
        return roles;
    }

    private static void AddRoles(JsonElement holder, HashSet<string> into)
    {
        if (holder.ValueKind != JsonValueKind.Object || !holder.TryGetProperty("roles", out var list) || list.ValueKind != JsonValueKind.Array) return;
        foreach (var r in list.EnumerateArray())
            if (r.ValueKind == JsonValueKind.String && r.GetString() is { Length: > 0 and <= 200 } name && !name.Contains('\0')) into.Add(name.Trim());
    }

    private static bool IsAccountName(string? user) =>
        user is { Length: > 0 and <= 120 } u && !string.IsNullOrWhiteSpace(u) && u.All(c => !char.IsControl(c) && c != '\\');

    /// <summary>The framework's runtime settings for Keycloak mode (/env.js). Public values only: the client has no secret.</summary>
    public static void AddRuntimeSettings(IDictionary<string, string> env, KeycloakOptions kc, string hubOrigin)
    {
        env["AUTH_MODE"] = "keycloak";
        env["KEYCLOAK_AUTHORITY"] = kc.RelayThroughHub ? hubOrigin + kc.RealmPath : kc.Issuer;
        env["KEYCLOAK_CLIENT_ID"] = kc.ClientId;
        env["AUTH_SILENT_SSO"] = kc.SilentSso ? "true" : "false";
    }
}
