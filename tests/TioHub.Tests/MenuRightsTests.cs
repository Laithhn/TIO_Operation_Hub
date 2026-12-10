using TioHub.Api.Modules.Access;
using TioHub.Api.Security;
using Xunit;

namespace TioHub.Tests;

/// <summary>A137: the server-built menu offers only pages the route guard opens (owner report, 8 Dec 2026).</summary>
public class MenuRightsTests
{
    private static UserContext User(params string[] rights)
    {
        var me = new UserContext();
        me.Set(new ResolvedUser(42, "menu.user", "Menu User", "UTC", true, ["Restricted"], rights, true, [], [], [], [], true, []));
        return me;
    }

    private static Dictionary<string, MenuCatalog.MenuNode> Sections(UserContext me) =>
        MenuCatalog.For(me, "Keycloak").ToDictionary(s => s.Id);

    private static string[] Entries(MenuCatalog.MenuNode section) => section.Children?.Select(c => c.Id).ToArray() ?? [];

    [Fact]
    public void Dashboard_pages_need_their_own_rights()
    {
        // Ticket rights only: no Dashboard, My dashboard, Client map, Action list or Data quality right.
        var menu = Sections(User("Cases:View", "Cases:Create"));
        Assert.False(menu.ContainsKey("dashboard"));
        Assert.Equal(["cases-all", "cases-new"], Entries(menu["cases"]));
    }

    [Fact]
    public void Dashboard_section_opens_at_the_first_page_it_may_open()
    {
        var menu = Sections(User("Cases:View", "MyDashboard:View"));
        Assert.Equal(["my-dashboard"], Entries(menu["dashboard"]));
        Assert.Equal("/my-dashboard", menu["dashboard"].Route);
    }

    [Fact]
    public void Dashboard_pages_appear_with_their_rights()
    {
        string[] business = ["ClientStructure", "Projects", "Contracts", "Environments", "Servers", "Installations", "Products", "Cases", "Commitments", "Teams", "OtherOperations"];
        var menu = Sections(User([.. business.Select(r => r + ":View"), "ClientStructure:Access", "Dashboard:View", "MyDashboard:View", "ClientMap:View", "DataQuality:View"]));
        var entries = Entries(menu["dashboard"]);
        Assert.Contains("map", entries);
        Assert.Contains("data-quality", entries);
        Assert.DoesNotContain("actions", entries);
        Assert.Contains("overview", entries);
    }

    [Fact]
    public void Administration_right_alone_shows_no_administration_menu()
    {
        var menu = Sections(User("Cases:View", "Platform:Administration"));
        Assert.False(menu.ContainsKey("admin"));
    }

    [Fact]
    public void Administration_menu_lists_only_granted_areas()
    {
        var menu = Sections(User("Cases:View", "Platform:Administration", "AdminConfig:View"));
        Assert.Equal(["admin-config"], Entries(menu["admin"]));
        Assert.Equal("/admin/config", menu["admin"].Route);
    }

    [Fact]
    public void Administration_with_only_archive_rights_is_not_offered()
    {
        // A138 (owner report): Administration opened Clients -> Archived records for a user without administration-area rights.
        var menu = Sections(User("Contracts:View", "Contracts:ArchiveRestore", "Platform:Administration"));
        Assert.False(menu.ContainsKey("admin"));
        Assert.Contains("archived-clients", Entries(menu["clients"]));
    }

    [Fact]
    public void Archived_records_needs_a_type_the_user_may_read_and_restore()
    {
        var menu = Sections(User("ClientStructure:Access", "ClientStructure:View", "Cases:View", "Cases:ArchiveRestore"));
        Assert.DoesNotContain("archived-clients", menu.TryGetValue("clients", out var clients) ? Entries(clients) : []);
    }

    [Theory]
    [InlineData("/map", false)]
    [InlineData("/admin/users", false)]
    [InlineData("/cases", true)]
    [InlineData("/cases/new", false)]
    [InlineData("/notes", true)]
    public void Route_access_follows_the_spa_route_guard(string path, bool open) =>
        Assert.Equal(open, RouteAccess.CanOpen(User("Cases:View", "PersonalNotes:View", "Platform:Administration"), path));
}
