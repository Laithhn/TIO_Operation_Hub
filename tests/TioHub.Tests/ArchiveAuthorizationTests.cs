using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using TioHub.Api.Common;
using TioHub.Api.Security;

namespace TioHub.Tests;

public sealed class ArchiveAuthorizationTests
{
    private static UserContext UserWithout(string permission)
    {
        var user = new UserContext();
        user.Set(new ResolvedUser(7, "test", "Test", "UTC", true, ["Custom"],
            RightsCatalog.AllKeys.Where(p => p != permission).ToArray(),
            true, [], [], [], [], true, []));
        return user;
    }

    private static UserContext UserWith(params string[] rights)
    {
        var user = new UserContext();
        user.Set(new ResolvedUser(8, "partial", "Partial", "UTC", true, ["Custom"], rights, true, [], [], [], [], true, []));
        return user;
    }

    [Fact]
    public void All_lists_only_the_archived_types_the_caller_may_read()
    {
        // A138 (owner report): a user without Projects:View got an error page for "All".
        var user = UserWithout("Projects:View");
        RightChecks.RequireArchivedRead(user, "");
        Assert.False(RightChecks.CanReadArchived(user, RecordTypes.Project));
        Assert.True(RightChecks.CanReadArchived(user, RecordTypes.Contract));
        Assert.Throws<ForbiddenException>(() => RightChecks.RequireArchivedRead(user, RecordTypes.Project));
    }

    [Fact]
    public void Archive_page_needs_a_type_the_caller_may_read_and_restore()
    {
        Assert.False(RightChecks.CanUseArchive(UserWith("Cases:View", "Cases:ArchiveRestore")));
        Assert.False(RightChecks.CanUseArchive(UserWith("Contracts:View")));
        Assert.True(RightChecks.CanUseArchive(UserWith("Contracts:View", "Contracts:ArchiveRestore")));
    }

    [Fact]
    public async Task Archive_filter_enforces_resource_and_client_section_permissions_before_handler()
    {
        var structure = RightKeys.Tab(RightKeys.Structure, "structure", "View");
        var contacts = RightKeys.Tab(RightKeys.Structure, "contacts", "View");
        var cases = new[]
        {
            (Query: "?recordType=Contract", User: UserWithout("Contracts:View")),
            (Query: "?recordType=Client", User: UserWithout(structure)),
            (Query: "?recordType=Region", User: UserWithout(structure)),
            (Query: "?recordType=Contact", User: UserWithout(contacts)),
            // A138: "All" is refused only when no archived record type may be read.
            (Query: "", User: UserWith("Cases:View", "Cases:ArchiveRestore"))
        };
        foreach (var (query, user) in cases)
        {
            var services = new ServiceCollection().AddLogging().AddSingleton(user).BuildServiceProvider();
            var http = new DefaultHttpContext { RequestServices = services };
            http.Request.Method = "GET";
            http.Request.Path = "/api/v1/admin/archived";
            http.SetEndpoint(new Microsoft.AspNetCore.Routing.RouteEndpoint(_ => Task.CompletedTask, Microsoft.AspNetCore.Routing.Patterns.RoutePatternFactory.Parse("/api/v1/admin/archived"), 0, null, null));
            http.Request.QueryString = new QueryString(query);
            var invoked = false;
            await Assert.ThrowsAsync<ForbiddenException>(async () => await new EndpointRightsFilter().InvokeAsync(
                new DefaultEndpointFilterInvocationContext(http), _ =>
                {
                    invoked = true;
                    return ValueTask.FromResult<object?>(Results.Ok());
                }));
            Assert.False(invoked);
        }
    }
}
