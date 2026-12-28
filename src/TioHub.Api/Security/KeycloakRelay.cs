using System.Text;
using System.Text.Json.Nodes;
using Microsoft.Extensions.Options;

namespace TioHub.Api.Security;

/// <summary>
/// A139: the hub serves the realm's sign-in under its own address, so browsers never open Keycloak's untrusted certificate. The hub
/// calls Keycloak with the pinned-certificate check (A132) and passes on only what the browser sign-in needs: discovery, the OpenID
/// Connect endpoints, the sign-in forms and their theme files. The admin console, the account console and other realms are not reachable.
/// Tokens keep the realm's own issuer. Bodies are never logged. Switched with Auth:Keycloak:RelayThroughHub.
/// </summary>
public sealed class KeycloakRelayMiddleware
{
    private const int MaxRequestBytes = 128 * 1024;
    private static readonly HashSet<string> Endpoints = new(StringComparer.Ordinal)
        { "auth", "token", "logout", "certs", "userinfo", "revoke", "3p-cookies", "login-status-iframe.html" };
    private static readonly string[] RequestHeaders = ["Accept", "Accept-Language", "User-Agent", "Origin", "Authorization", "If-None-Match", "If-Modified-Since"];
    private static readonly string[] ResponseHeaders = ["Content-Type", "Content-Language", "Content-Encoding", "Cache-Control", "Pragma", "Expires", "ETag", "Last-Modified", "Vary", "WWW-Authenticate", "X-Robots-Tag"];
    /// <summary>Stricter than Keycloak's own policy, because its pages now run on the hub's origin. Its theme needs inline scripts.</summary>
    private const string Csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; "
        + "connect-src 'self'; frame-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

    private readonly RequestDelegate _next;
    private readonly ILogger<KeycloakRelayMiddleware> _log;
    private readonly HttpMessageInvoker _http;
    private readonly string _origin;
    private readonly string _realm;
    private readonly string _resources;

    [ActivatorUtilitiesConstructor]
    public KeycloakRelayMiddleware(RequestDelegate next, IOptions<AuthOptions> auth, ILogger<KeycloakRelayMiddleware> log)
        : this(next, auth.Value.Keycloak, log, CreateHandler(auth.Value.Keycloak)) { }

    public KeycloakRelayMiddleware(RequestDelegate next, KeycloakOptions kc, ILogger<KeycloakRelayMiddleware> log, HttpMessageHandler handler)
    {
        _next = next;
        _log = log;
        // HttpMessageInvoker, not IHttpClientFactory: its request logging would write sign-in query strings to the log.
        _http = new HttpMessageInvoker(handler);
        _origin = kc.Origin ?? throw new InvalidOperationException("Auth:Keycloak:Authority must be the realm address.");
        _realm = kc.RealmPath;
        _resources = _realm[..(_realm.LastIndexOf("/realms/", StringComparison.Ordinal) + 1)] + "resources/";
    }

    private static HttpMessageHandler CreateHandler(KeycloakOptions kc)
    {
        var handler = new SocketsHttpHandler { AllowAutoRedirect = false, UseCookies = false, ConnectTimeout = TimeSpan.FromSeconds(10), PooledConnectionLifetime = TimeSpan.FromMinutes(10) };
        if (kc.PinnedThumbprint is { } pin)
            handler.SslOptions.RemoteCertificateValidationCallback = (_, cert, _, errors) => KeycloakOptions.AcceptsCertificate(cert, errors, pin);
        return handler;
    }

    public async Task InvokeAsync(HttpContext ctx)
    {
        var path = ctx.Request.Path.Value ?? "";
        var resource = path.StartsWith(_resources, StringComparison.Ordinal);
        if (!resource && !path.StartsWith(_realm[..(_realm.LastIndexOf('/') + 1)], StringComparison.Ordinal)) { await _next(ctx); return; }

        ctx.Response.Headers.XContentTypeOptions = "nosniff";
        ctx.Response.Headers.XFrameOptions = "SAMEORIGIN";
        ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
        ctx.Response.Headers.ContentSecurityPolicy = Csp;

        var post = HttpMethods.IsPost(ctx.Request.Method);
        if (path.Contains("..") || path.Contains('\\') || path.Contains('%') || !(resource || Allowed(path))) { ctx.Response.StatusCode = 404; return; }
        if (!(HttpMethods.IsGet(ctx.Request.Method) || HttpMethods.IsHead(ctx.Request.Method) || (post && !resource))) { ctx.Response.StatusCode = 405; return; }

        using var limit = CancellationTokenSource.CreateLinkedTokenSource(ctx.RequestAborted);
        limit.CancelAfter(TimeSpan.FromSeconds(30));
        using var request = new HttpRequestMessage(new HttpMethod(ctx.Request.Method), _origin + ctx.Request.Path.ToUriComponent() + ctx.Request.QueryString.ToUriComponent());
        if (post)
        {
            if (await ReadBody(ctx.Request, limit.Token) is not { } body) { ctx.Response.StatusCode = 413; return; }
            request.Content = new ByteArrayContent(body);
            if (ctx.Request.ContentType is { } type) request.Content.Headers.TryAddWithoutValidation("Content-Type", type);
        }
        foreach (var name in RequestHeaders)
            if (ctx.Request.Headers.TryGetValue(name, out var v)) request.Headers.TryAddWithoutValidation(name, v.ToArray());
        // Theme files may stay compressed; pages may not, because their addresses are rewritten.
        if (resource && ctx.Request.Headers.TryGetValue("Accept-Encoding", out var encoding)) request.Headers.TryAddWithoutValidation("Accept-Encoding", encoding.ToArray());
        // Only Keycloak's own cookies: the hub's session and antiforgery cookies never leave the hub.
        var cookies = string.Join("; ", ctx.Request.Headers.Cookie.SelectMany(c => (c ?? "").Split(';', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)).Where(IsKeycloakCookie));
        if (cookies.Length > 0) request.Headers.TryAddWithoutValidation("Cookie", cookies);
        // Keycloak's sign-in events and lockout see the person's address, not the hub server's.
        if (ctx.Connection.RemoteIpAddress is { } ip) request.Headers.TryAddWithoutValidation("X-Forwarded-For", ip.ToString());

        try
        {
            using var response = await _http.SendAsync(request, limit.Token);
            var bytes = await response.Content.ReadAsByteArrayAsync(limit.Token);
            var media = response.Content.Headers.ContentType?.MediaType;
            if (!resource && path.EndsWith("/.well-known/openid-configuration", StringComparison.Ordinal) && response.IsSuccessStatusCode && bytes.Length > 0)
                bytes = Encoding.UTF8.GetBytes(RewriteDiscovery(Encoding.UTF8.GetString(bytes), _origin, $"{ctx.Request.Scheme}://{ctx.Request.Host}"));
            else if (!resource && media == "text/html")
                bytes = Encoding.UTF8.GetBytes(RewritePage(Encoding.UTF8.GetString(bytes), _origin));

            ctx.Response.StatusCode = (int)response.StatusCode;
            foreach (var name in ResponseHeaders)
                if (response.Headers.TryGetValues(name, out var v) || response.Content.Headers.TryGetValues(name, out v)) ctx.Response.Headers[name] = v.ToArray();
            if (response.Headers.TryGetValues("Location", out var location)) ctx.Response.Headers.Location = RewriteLocation(location.First(), _origin);
            if (response.Headers.TryGetValues("Set-Cookie", out var set)) ctx.Response.Headers.SetCookie = set.Where(IsKeycloakCookie).ToArray();
            if (HttpMethods.IsHead(ctx.Request.Method) || ctx.Response.StatusCode is 204 or 304) return;
            ctx.Response.ContentLength = bytes.Length;
            await ctx.Response.Body.WriteAsync(bytes, ctx.RequestAborted);
        }
        catch (OperationCanceledException) when (ctx.RequestAborted.IsCancellationRequested) { /* the browser left */ }
        catch (Exception e) when (e is HttpRequestException or OperationCanceledException or IOException && !ctx.Response.HasStarted)
        {
            _log.LogError(e, "The Keycloak sign-in relay could not reach {Origin}", _origin);
            ctx.Response.StatusCode = StatusCodes.Status502BadGateway;
            ctx.Response.Headers.CacheControl = "no-store";
            ctx.Response.ContentType = "text/plain; charset=utf-8";
            await ctx.Response.WriteAsync("The organization sign-in (Keycloak) cannot be reached from the hub server. Try again in a few minutes.", ctx.RequestAborted);
        }
    }

    private bool Allowed(string path)
    {
        if (!path.StartsWith(_realm + "/", StringComparison.Ordinal)) return false;
        var rest = path[(_realm.Length + 1)..];
        const string oidc = "protocol/openid-connect/";
        return rest == ".well-known/openid-configuration" || rest.StartsWith("login-actions/", StringComparison.Ordinal)
            || (rest.StartsWith(oidc, StringComparison.Ordinal) && Endpoints.Contains(rest[oidc.Length..].Split('/')[0]));
    }

    private static async Task<byte[]?> ReadBody(HttpRequest request, CancellationToken ct)
    {
        if (request.ContentLength > MaxRequestBytes) return null;
        using var buffer = new MemoryStream();
        var chunk = new byte[8192];
        for (int n; (n = await request.Body.ReadAsync(chunk, ct)) > 0;)
        {
            if (buffer.Length + n > MaxRequestBytes) return null;
            buffer.Write(chunk, 0, n);
        }
        return buffer.ToArray();
    }

    public static bool IsKeycloakCookie(string cookie) =>
        cookie.StartsWith("AUTH_SESSION_ID", StringComparison.Ordinal) || cookie.StartsWith("KC_", StringComparison.Ordinal) || cookie.StartsWith("KEYCLOAK_", StringComparison.Ordinal);

    /// <summary>Keycloak names its own address in pages (the form action); there it becomes a path on the hub.</summary>
    public static string RewritePage(string html, string origin) =>
        html.Replace(origin + "/", "/", StringComparison.OrdinalIgnoreCase)
            .Replace(origin.Replace("/", @"\/") + @"\/", @"\/", StringComparison.OrdinalIgnoreCase);

    public static string RewriteLocation(string location, string origin) =>
        location.StartsWith(origin + "/", StringComparison.OrdinalIgnoreCase) ? location[origin.Length..] : location;

    /// <summary>Every endpoint moves to the hub's address; the issuer stays the realm's own, as its tokens carry it.</summary>
    public static string RewriteDiscovery(string json, string origin, string hub)
    {
        var doc = JsonNode.Parse(json)!.AsObject();
        Walk(doc, true);
        return doc.ToJsonString();

        void Walk(JsonNode? node, bool top)
        {
            if (node is not JsonObject o) return;
            foreach (var (key, value) in o.ToList())
            {
                if (top && key == "issuer") continue;
                if (value is JsonObject) Walk(value, false);
                else if (value is JsonValue v && v.TryGetValue<string>(out var s) && s.StartsWith(origin + "/", StringComparison.OrdinalIgnoreCase)) o[key] = hub + s[origin.Length..];
            }
        }
    }
}
