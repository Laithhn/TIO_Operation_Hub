using System.Text.Json.Serialization;
using TioHub.Api.Security;

namespace TioHub.Api.Modules.Access;

/// <summary>
/// The signed-in user's navigation menu, in the shape the VITIP.ONE framework renders (its <c>MenuNode</c>): the server decides
/// which entries a user sees, so the SPA bundle carries no page list of its own (framework rule, migration decision D-M2).
/// Visibility follows the same rights as the routes behind each entry (<see cref="RouteAccess"/>, A137); the menu is a hint only,
/// every endpoint still checks.
/// <c>label</c> is the English text; the SPA registers it under <c>labelKey</c> in its i18n namespace.
/// </summary>
public static class MenuCatalog
{
    public sealed record MenuNode(string Id, string LabelKey, string Label,
        [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Icon = null,
        [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Route = null,
        [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] string? Submenu = null,
        [property: JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)] MenuNode[]? Children = null);

    private sealed record Entry(string Id, string Label, string? Icon, string? Route, Func<UserContext, bool>? Show = null, Entry[]? Children = null);

    // A108 / A122: the audience dashboards in menu order (Management opens by its address only).
    private static readonly (string Path, string Label, string Icon, string Right)[] Dashboards =
    [
        ("client", "Client 360", "building-2", "ClientDashboard"),
        ("operational", "Operational", "activity", "OperationalDashboard"),
        ("payments", "Financial", "wallet", "PaymentsDashboard"),
        ("sla", "SLA & Contracts", "grid-3x3", "SlaContractsDashboard")
    ];

    private static bool Biz(UserContext m) => m.HasAccess;
    private static Func<UserContext, bool> Can(string resource, string action) => m => m.HasRight(resource, action);
    private static bool Tech(UserContext m) => Biz(m) && m.SeesTechnical;
    private static bool Admin(UserContext m) => m.IsAdministrator;
    private static bool Audit(UserContext m) => m.HasRight(RightKeys.Audit);
    private static bool AnyArchive(UserContext m) => m.EffectiveRights.Any(k => k.EndsWith(":" + RightKeys.ArchiveRestore, StringComparison.OrdinalIgnoreCase) && m.HasRight(k));
    private static bool Integrations(UserContext m) => Admin(m) && m.HasRight("AdminIntegrations", RightKeys.View);

    private static Entry[] Sections(string authMode) =>
    [
        new("dashboard", "Dashboard", "layout-dashboard", "/", Biz,
        [
            new("my-dashboard", "My dashboard", "user", "/my-dashboard"),
            .. Dashboards.Where(d => d.Path != "sla").Select(d => new Entry("dashboard-" + d.Path, d.Label, d.Icon, "/dashboards/" + d.Path, Can(d.Right, RightKeys.View))),
            // Managers start on the executive overview; others start on My dashboard, so the overview has its own address.
            new("overview-home", "Executive overview", "gauge", "/", m => m.HasRight(RightKeys.Structure, RightKeys.Coordinate) || !m.HasRight("MyDashboard", RightKeys.View)),
            new("overview", "Executive overview", "gauge", "/overview", m => !m.HasRight(RightKeys.Structure, RightKeys.Coordinate) && m.HasRight("MyDashboard", RightKeys.View)),
            .. Dashboards.Where(d => d.Path == "sla").Select(d => new Entry("dashboard-" + d.Path, d.Label, d.Icon, "/dashboards/" + d.Path, Can(d.Right, RightKeys.View))),
            new("map", "Client map", "map", "/map"),
            new("actions", "Action list", "list-checks", "/actions"),
            new("data-quality", "Data quality", "badge-check", "/data-quality"),
            new("audit-engineer", "Change history", "history", "/admin/audit", m => !Admin(m) && Audit(m))
        ]),
        new("clients", "Clients", "building-2", "/clients", Biz,
        [
            new("clients-all", "All clients", "building-2", "/clients"),
            new("projects", "Projects & contracts", "folder-kanban", "/projects", null,
            [
                new("projects-all", "All projects", null, "/projects"),
                new("contracts", "Contract register", null, "/contracts")
            ]),
            new("environments", "Environments", "server", "/environments", null,
            [
                new("environments-all", "All environments", null, "/environments"),
                new("versions", "Version matrix", null, "/versions"),
                new("assets", "Assets & totals", null, "/assets"),
                new("firewall-rules", "Firewall rules", null, "/firewall-rules", Tech)
            ]),
            new("clients-new", "New client", "plus", "/clients/new", Can(RightKeys.Structure, RightKeys.Create)),
            new("archived-clients", "Archived records", "archive", "/admin/archived", AnyArchive)
        ]),
        new("products", "Products", "package", "/products", Biz,
        [
            new("products-all", "All products", "package", "/products"),
            new("products-new", "New product", "plus", "/products/new", Can(RightKeys.Products, RightKeys.Create))
        ]),
        new("cases", "Tickets", "ticket", "/cases", Biz,
        [
            new("cases-all", "All tickets", "ticket", "/cases"),
            new("cases-dashboard", "Tickets dashboard", "chart-column", "/cases/dashboard", Can("TicketDashboard", RightKeys.View)),
            new("cases-new", "New ticket", "plus", "/cases/new", Can(RightKeys.Cases, RightKeys.Create))
        ]),
        new("commitments", "Commitments", "handshake", "/commitments", Biz,
        [
            new("commitments-all", "All commitments", "handshake", "/commitments"),
            new("commitments-external", "External reliability", "chart-column", "/commitments/external"),
            new("commitments-new", "New commitment", "plus", "/commitments/new", Can(RightKeys.Commitments, RightKeys.Create))
        ]),
        // A47: personal notes, for every signed-in user.
        new("notes", "Notes", "notebook-pen", "/notes", null,
        [
            new("notes-mine", "My notes", "notebook-pen", "/notes")
        ]),
        new("escalations", "Escalations", "siren", "/escalations", Biz,
        [
            new("escalations-all", "All escalations", "siren", "/escalations"),
            new("escalations-new", "New escalation", "plus", "/escalations/new", Can(RightKeys.Other, RightKeys.Create)),
            new("escalation-channels", "Escalation channels", "list", "/admin/config/escalation-channels", Admin)
        ]),
        // A130: IT inventory and asset management.
        new("inventory", "Inventory", "monitor-smartphone", "/inventory", m => Biz(m) && m.HasRight(RightKeys.Inventory, RightKeys.View),
        [
            // Its own address, so the sidebar does not mark Overview active on every /inventory/... page (prefix matching).
            new("inventory-overview", "Overview", "layout-dashboard", "/inventory/overview"),
            new("inventory-all", "All inventory", "list", "/inventory/items"),
            new("inventory-hardware", "Hardware", "laptop", "/inventory/hardware"),
            new("inventory-software", "Software & licenses", "key-round", "/inventory/software"),
            new("inventory-cloud", "Cloud & hosting", "cloud", "/inventory/cloud"),
            new("inventory-services", "Other IT services", "wrench", "/inventory/services"),
            new("inventory-renewals", "Renewals", "calendar-clock", "/inventory/renewals"),
            new("inventory-reports", "Reports", "file-chart-column", "/inventory/reports"),
            new("inventory-new", "New item", "plus", "/inventory/items/new", Can(RightKeys.Inventory, RightKeys.Create)),
            new("inventory-import", "Import", "upload", "/inventory/import", Can(RightKeys.Inventory, RightKeys.Create)),
            new("inventory-settings", "Settings", "settings", "/inventory/settings", Can(RightKeys.InventorySettings, RightKeys.View))
        ]),
        new("teams", "Teams", "users", "/teams", Biz,
        [
            new("teams-all", "Teams & coverage", "users", "/teams"),
            new("handovers", "Handovers", "arrow-right-left", "/handovers"),
            new("reassignment", "Reassignment queue", "user-cog", "/reassignment")
        ]),
        new("reporting", "Reporting Center", "file-chart-column", "/reporting-center", m => Biz(m) && m.HasRight(RightKeys.PlatformExport),
        [
            new("reporting-overview", "Overview", "layout-dashboard", "/reporting-center"),
            new("reporting-library", "Report library", "library", "/reporting-center/library"),
            new("reporting-builder", "Tickets report builder", "filter", "/reporting-center/builder/cases"),
            new("reporting-mine", "My reports", "list", "/reporting-center/my-reports"),
            new("reporting-schedules", "Scheduled reports", "calendar-clock", "/reporting-center/schedules"),
            new("reporting-history", "Export history", "history", "/reporting-center/history"),
            new("reporting-templates", "Templates", "copy", "/reporting-center/templates")
        ]),
        new("admin", "Administration", "settings", "/admin", Admin,
        [
            new("admin-users", "Users", "users", "/admin/users"),
            new("admin-roles", "Roles", "shield", "/admin/roles"),
            new("admin-rights", "Rights", "lock", "/admin/rights"),
            new("admin-access", "Access review", "lock-keyhole", "/admin/access"),
            new("admin-groups", "Group mappings", "key-round", "/admin/groups", _ => !string.Equals(authMode, "forms", StringComparison.OrdinalIgnoreCase)),
            new("admin-config", "Configuration", "sliders-horizontal", "/admin/config"),
            new("jira-connections", "Jira Connections", "plug", "/admin/integrations/jira", Integrations),
            new("jira-review", "Jira import review", "list", "/admin/integrations/jira/review", Integrations),
            new("jira-conflicts", "Jira conflicts", "triangle-alert", "/admin/integrations/jira/conflicts", Integrations),
            new("jira-monitoring", "Jira sync monitor", "history", "/admin/integrations/jira/monitoring", Integrations),
            new("admin-audit", "Change history", "history", "/admin/audit", m => Audit(m) || Admin(m)),
            new("admin-archived", "Archived records", "archive", "/admin/archived", AnyArchive)
        ])
    ];

    /// <summary>The entries <paramref name="me"/> may see; a section with no visible entry is left out.</summary>
    public static MenuNode[] For(UserContext me, string authMode) =>
        Sections(authMode).Select(s => Build(s, me, depth: 0)).OfType<MenuNode>().ToArray();

    private static MenuNode? Build(Entry e, UserContext me, int depth)
    {
        if (e.Show is { } show && !show(me)) return null;
        var children = e.Children?.Select(c => Build(c, me, depth + 1)).OfType<MenuNode>().ToArray();
        if (e.Children is not null && children!.Length == 0) return null;
        // A137: an entry is shown only when the SPA route guard would open its page, so the menu never offers an "Access denied" page.
        // A section or group whose own page is closed opens its first visible entry instead; its label grants nothing.
        var route = e.Route;
        if (route is not null && !RouteAccess.CanOpen(me, route))
        {
            if (children is not { Length: > 0 }) return null;
            route = children[0].Route;
        }
        // Top-level sections keep the hub's section sidebar (the framework's section rail).
        return new MenuNode(e.Id, "nav." + e.Id, e.Label, e.Icon, route, depth == 0 && children is { Length: > 0 } ? "sidebar" : null, children is { Length: > 0 } ? children : null);
    }
}
