using System.Net;
using System.Text;
using System.Text.Json.Nodes;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using TioHub.Api.Security;

namespace TioHub.Tests;

/// <summary>A139: the hub passes Keycloak's sign-in on under its own address. A fake Keycloak answers; nothing leaves the test.</summary>
public class KeycloakRelayTests
{
    private const string Origin = "https://172.30.16.61";
    private const string Realm = "/realms/ViTIP";
    private const string Oidc = Realm + "/protocol/openid-connect";

    private sealed class FakeKeycloak(Func<HttpRequestMessage, HttpResponseMessage> answer) : HttpMessageHandler
    {
        public HttpRequestMessage? Seen;
        public string Body = "";
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Seen = request;
            if (request.Content is not null) Body = await request.Content.ReadAsStringAsync(ct);
            return answer(request);
        }
    }

    private static HttpResponseMessage Page(string body, string type = "text/html", HttpStatusCode status = HttpStatusCode.OK) =>
        new(status) { Content = new StringContent(body, Encoding.UTF8, type) };

    private static async Task<(HttpContext Ctx, string Body, FakeKeycloak Kc, bool Next)> Send(string method, string path, Func<HttpRequestMessage, HttpResponseMessage>? answer = null, Action<HttpContext>? setup = null)
    {
        var kc = new FakeKeycloak(answer ?? (_ => Page("ok")));
        var next = false;
        var relay = new KeycloakRelayMiddleware(_ => { next = true; return Task.CompletedTask; }, new KeycloakOptions { Authority = Origin + Realm, RelayThroughHub = true },
            NullLogger<KeycloakRelayMiddleware>.Instance, kc);
        var ctx = new DefaultHttpContext();
        ctx.Request.Method = method;
        ctx.Request.Scheme = "https";
        ctx.Request.Host = new HostString("hub.test");
        var q = path.IndexOf('?');
        ctx.Request.Path = q < 0 ? path : path[..q];
        if (q >= 0) ctx.Request.QueryString = new QueryString(path[q..]);
        ctx.Connection.RemoteIpAddress = IPAddress.Parse("10.1.2.3");
        var body = new MemoryStream();
        ctx.Response.Body = body;
        setup?.Invoke(ctx);
        await relay.InvokeAsync(ctx);
        return (ctx, Encoding.UTF8.GetString(body.ToArray()), kc, next);
    }

    [Fact]
    public async Task Discovery_moves_every_endpoint_to_the_hub_and_keeps_the_issuer()
    {
        var json = $$"""{"issuer":"{{Origin}}{{Realm}}","token_endpoint":"{{Origin}}{{Oidc}}/token","scopes_supported":["openid"],"mtls_endpoint_aliases":{"token_endpoint":"{{Origin}}{{Oidc}}/token"} }""";
        var r = await Send("GET", Realm + "/.well-known/openid-configuration", _ => Page(json, "application/json"));
        var doc = JsonNode.Parse(r.Body)!;
        Assert.Equal(Origin + Realm, doc["issuer"]!.GetValue<string>()); // tokens carry it
        Assert.Equal($"https://hub.test{Oidc}/token", doc["token_endpoint"]!.GetValue<string>());
        Assert.Equal($"https://hub.test{Oidc}/token", doc["mtls_endpoint_aliases"]!["token_endpoint"]!.GetValue<string>());
        Assert.Equal(r.Ctx.Response.ContentLength, Encoding.UTF8.GetByteCount(r.Body));
    }

    [Fact]
    public async Task The_sign_in_page_posts_back_to_the_hub_under_a_strict_policy()
    {
        var r = await Send("GET", Oidc + "/auth?client_id=tio-hub&state=a%2Fb", _ =>
        {
            var p = Page($"<form action=\"{Origin}{Realm}/login-actions/authenticate?code=1\"></form><script>x(\"https:\\/\\/172.30.16.61\\/realms\")</script>");
            p.Headers.TryAddWithoutValidation("Set-Cookie", "AUTH_SESSION_ID=s;Path=/realms/ViTIP/;Secure;HttpOnly");
            p.Headers.TryAddWithoutValidation("Set-Cookie", "TioHub.Session=forged;Path=/");
            p.Headers.TryAddWithoutValidation("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
            p.Headers.TryAddWithoutValidation("Access-Control-Allow-Origin", "https://other.test");
            return p;
        });
        Assert.Equal($"{Origin}{Oidc}/auth?client_id=tio-hub&state=a%2Fb", r.Kc.Seen!.RequestUri!.AbsoluteUri);
        Assert.Contains($"action=\"{Realm}/login-actions/authenticate?code=1\"", r.Body);
        Assert.DoesNotContain("172.30.16.61", r.Body);
        var h = r.Ctx.Response.Headers;
        Assert.Equal("AUTH_SESSION_ID=s;Path=/realms/ViTIP/;Secure;HttpOnly", h.SetCookie.ToString());
        Assert.False(h.ContainsKey("Strict-Transport-Security"));
        Assert.False(h.ContainsKey("Access-Control-Allow-Origin"));
        Assert.Contains("form-action 'self'", h.ContentSecurityPolicy.ToString());
        Assert.Contains("frame-ancestors 'self'", h.ContentSecurityPolicy.ToString());
    }

    [Fact]
    public async Task A_sign_in_post_carries_its_form_and_only_Keycloaks_cookies()
    {
        var r = await Send("POST", Realm + "/login-actions/authenticate?code=1", _ =>
        {
            var p = new HttpResponseMessage(HttpStatusCode.Found);
            p.Headers.TryAddWithoutValidation("Location", "https://hub.test/auth/callback?code=abc");
            return p;
        }, ctx =>
        {
            ctx.Request.ContentType = "application/x-www-form-urlencoded";
            ctx.Request.Body = new MemoryStream(Encoding.UTF8.GetBytes("username=fictional&password=not-real"));
            ctx.Request.Headers.Cookie = "TioHub.Session=secret; KC_RESTART=r; TioHub.Antiforgery=x; AUTH_SESSION_ID=s";
            ctx.Request.Headers["X-Forwarded-For"] = "1.1.1.1";
        });
        Assert.Equal("username=fictional&password=not-real", r.Kc.Body);
        Assert.Equal("application/x-www-form-urlencoded", r.Kc.Seen!.Content!.Headers.ContentType!.ToString());
        Assert.Equal("KC_RESTART=r; AUTH_SESSION_ID=s", string.Join("; ", r.Kc.Seen.Headers.GetValues("Cookie")));
        Assert.Equal("10.1.2.3", r.Kc.Seen.Headers.GetValues("X-Forwarded-For").Single()); // the real peer, never a claimed one
        Assert.Equal(302, r.Ctx.Response.StatusCode);
        Assert.Equal("https://hub.test/auth/callback?code=abc", r.Ctx.Response.Headers.Location.ToString());
    }

    [Fact]
    public async Task A_redirect_to_Keycloak_stays_on_the_hub_and_a_look_alike_host_is_not_rewritten()
    {
        Assert.Equal(Realm + "/login-actions/required-action?x=1", KeycloakRelayMiddleware.RewriteLocation(Origin + Realm + "/login-actions/required-action?x=1", Origin));
        Assert.Equal("https://172.30.16.61.evil.test/x", KeycloakRelayMiddleware.RewriteLocation("https://172.30.16.61.evil.test/x", Origin));
        var r = await Send("GET", Oidc + "/token", _ => Page("""{"error":"x"}""", "application/json", HttpStatusCode.BadRequest));
        Assert.Equal(400, r.Ctx.Response.StatusCode);
        Assert.Equal("""{"error":"x"}""", r.Body);
    }

    [Theory]
    [InlineData("GET", "/realms/master/protocol/openid-connect/auth", 404)]
    [InlineData("GET", "/realms/ViTIPOne/protocol/openid-connect/auth", 404)]
    [InlineData("GET", "/realms/ViTIP", 404)]
    [InlineData("GET", "/realms/ViTIP/account", 404)]
    [InlineData("POST", "/realms/ViTIP/clients-registrations/openid-connect", 404)]
    [InlineData("POST", "/realms/ViTIP/protocol/openid-connect/token/introspect/../../x", 404)]
    [InlineData("GET", "/realms/ViTIP/login-actions/../../../admin", 404)]
    [InlineData("GET", "/resources/..%2fadmin", 404)]
    [InlineData("PUT", "/realms/ViTIP/protocol/openid-connect/token", 405)]
    [InlineData("POST", "/resources/x/login.css", 405)]
    public async Task Everything_else_on_Keycloak_is_out_of_reach(string method, string path, int status)
    {
        var r = await Send(method, path);
        Assert.Equal(status, r.Ctx.Response.StatusCode);
        Assert.Null(r.Kc.Seen);
        Assert.False(r.Next);
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/api/v1/me")]
    [InlineData("/admin")]
    [InlineData("/auth/callback")]
    public async Task Hub_addresses_are_left_alone(string path)
    {
        var r = await Send("GET", path);
        Assert.True(r.Next);
        Assert.Null(r.Kc.Seen);
    }

    [Fact]
    public async Task An_oversized_post_and_an_unreachable_Keycloak_get_clear_answers()
    {
        var big = await Send("POST", Oidc + "/token", null, ctx => ctx.Request.Body = new MemoryStream(new byte[200 * 1024]));
        Assert.Equal(413, big.Ctx.Response.StatusCode);
        Assert.Null(big.Kc.Seen);
        var down = await Send("GET", Oidc + "/auth", _ => throw new HttpRequestException("refused"));
        Assert.Equal(502, down.Ctx.Response.StatusCode);
        Assert.Contains("cannot be reached", down.Body);
    }

    [Fact]
    public void The_page_and_its_policy_use_the_hub_address_only_while_the_relay_is_on()
    {
        var kc = new KeycloakOptions { Authority = Origin + Realm + "/", RelayThroughHub = true };
        var env = new Dictionary<string, string>();
        KeycloakAuth.AddRuntimeSettings(env, kc, "https://hub.test");
        Assert.Equal("https://hub.test" + Realm, env["KEYCLOAK_AUTHORITY"]);
        Assert.DoesNotContain(Origin, TioHub.Api.SecurityHeadersMiddleware.BuildCsp(new(), new AuthOptions { Mode = "Keycloak", Keycloak = kc }));
        kc.RelayThroughHub = false;
        KeycloakAuth.AddRuntimeSettings(env, kc, "https://hub.test");
        Assert.Equal(Origin + Realm, env["KEYCLOAK_AUTHORITY"]);
        Assert.Contains(Origin, TioHub.Api.SecurityHeadersMiddleware.BuildCsp(new(), new AuthOptions { Mode = "Keycloak", Keycloak = kc }));
    }
}
