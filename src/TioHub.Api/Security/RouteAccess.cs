namespace TioHub.Api.Security;

/// <summary>
/// A137: whether a user may open an SPA page, the server's copy of the SPA route guard (<c>canAccessPath</c> and
/// <c>routePermissions</c> in src/web/src/rights.ts). The server-built menu uses it so it never offers a page the guard denies.
/// Keep both in step. It decides navigation only: every endpoint still checks its own rights.
/// </summary>
public static class RouteAccess
{
    private static readonly string[] BusinessResources =
    [
        RightKeys.Structure, RightKeys.Projects, RightKeys.Contracts, RightKeys.Environments, RightKeys.Servers, RightKeys.Installations,
        RightKeys.Products, RightKeys.Cases, RightKeys.Commitments, RightKeys.Teams, RightKeys.Other
    ];

    private static readonly Dictionary<string, string> Dashboards = new(StringComparer.OrdinalIgnoreCase)
    {
        ["client"] = "ClientDashboard", ["project"] = "ClientDashboard", ["operational"] = "OperationalDashboard",
        ["payments"] = "PaymentsDashboard", ["sla"] = "SlaContractsDashboard", ["management"] = "ManagementDashboard"
    };

    private static readonly Dictionary<string, string> RouteAreas = new(StringComparer.OrdinalIgnoreCase)
    {
        ["map"] = "ClientMap", ["actions"] = "ActionList", ["data-quality"] = "DataQuality", ["handovers"] = "Handovers", ["reassignment"] = "Reassignment"
    };

    private static readonly Dictionary<string, string> ReportingAreas = new(StringComparer.OrdinalIgnoreCase)
    {
        [""] = "ReportOverview", ["library"] = "ReportLibrary", ["builder"] = "ReportBuilder", ["my-reports"] = "SavedReports",
        ["schedules"] = "ReportSchedules", ["history"] = "ReportHistory", ["templates"] = "ReportTemplates"
    };

    private static readonly Dictionary<string, string> AdminAreas = new(StringComparer.OrdinalIgnoreCase)
    {
        ["integrations"] = "AdminIntegrations", [""] = "AdminUsers", ["users"] = "AdminUsers", ["roles"] = "AdminRoles", ["rights"] = "AdminRoles",
        ["groups"] = "AdminGroups", ["config"] = "AdminConfig", ["reference"] = "AdminConfig", ["network-zones"] = "AdminConfig",
        ["policies"] = "AdminConfig", ["jira"] = "AdminConfig", ["settings"] = "AdminSettings", ["audit"] = "AdminAudit"
    };

    private static readonly Dictionary<string, string> Paths = new(StringComparer.OrdinalIgnoreCase)
    {
        ["clients"] = RightKeys.Structure, ["regions"] = RightKeys.Structure, ["organizations"] = RightKeys.Structure, ["projects"] = RightKeys.Projects,
        ["contracts"] = RightKeys.Contracts, ["environments"] = RightKeys.Environments, ["assets"] = RightKeys.Servers, ["components"] = RightKeys.Servers,
        ["volumes"] = RightKeys.Servers, ["shared-storage"] = RightKeys.Servers, ["installations"] = RightKeys.Installations, ["versions"] = RightKeys.Installations,
        ["products"] = RightKeys.Products, ["microservices"] = RightKeys.Products, ["cases"] = RightKeys.Cases, ["commitments"] = RightKeys.Commitments,
        ["teams"] = RightKeys.Teams, ["handovers"] = RightKeys.Teams, ["reassignment"] = RightKeys.Teams, ["contacts"] = RightKeys.Other,
        ["boundaries"] = RightKeys.Other, ["firewall-rules"] = RightKeys.Other, ["escalations"] = RightKeys.Other
    };

    private static readonly HashSet<string> InventoryPages = new(StringComparer.OrdinalIgnoreCase)
        { "", "overview", "items", "hardware", "software", "cloud", "services", "renewals", "reports" };

    /// <summary>Whether <paramref name="me"/> may open the page at <paramref name="path"/> (a list or form address, without a query).</summary>
    public static bool CanOpen(UserContext me, string path)
    {
        var parts = path.Split('/', StringSplitOptions.RemoveEmptyEntries);
        string At(int i) => parts.Length > i ? parts[i] : "";
        var root = At(0);
        if (root.Equals("admin", StringComparison.OrdinalIgnoreCase))
        {
            var sub = At(1);
            if (sub is "" or "access") return me.HasRight("AdminUsers", RightKeys.View) || me.HasRight("AdminRoles", RightKeys.View);
            if (sub == "archived") return me.EffectiveRights.Any(k => k.EndsWith(":" + RightKeys.ArchiveRestore, StringComparison.OrdinalIgnoreCase) && me.HasRight(k));
            if (sub == "products") return me.HasRight(RightKeys.Products, RightKeys.View);
            return AdminAreas.TryGetValue(sub, out var area) && me.HasRight(area, RightKeys.View);
        }
        if (root is "reporting-center" or "reports")
            return me.HasRight(RightKeys.PlatformExport) && ReportingAreas.TryGetValue(At(1), out var area) && me.HasRight(area, RightKeys.View);
        if (root == "clients" && (parts.Length == 1 || IsId(At(1)) && parts.Length == 2))
        {
            if (!me.HasRight(RightKeys.ClientsAccess)) return false;
            var tabPrefix = $"tab.{RightKeys.Structure}.";
            return me.EffectiveRights.Any(k => k.StartsWith(tabPrefix, StringComparison.OrdinalIgnoreCase) && k.EndsWith(":" + RightKeys.View, StringComparison.OrdinalIgnoreCase) && me.HasRight(k))
                || me.HasRight(RightKeys.Structure, RightKeys.AttachmentsView) || me.HasRight(RightKeys.Structure, RightKeys.HistoryView);
        }
        if (root == "regions" && !me.HasRight(RightKeys.Tab(RightKeys.Structure, "structure"))) return false;
        if (RouteAreas.TryGetValue(root, out var routeArea) && !me.HasRight(routeArea, RightKeys.View)) return false;
        return Required(parts).All(me.HasRight);
    }

    private static bool IsId(string s) => s.Length > 0 && s.All(char.IsAsciiDigit);

    private static IEnumerable<string> Required(string[] parts)
    {
        string At(int i) => parts.Length > i ? parts[i] : "";
        var root = At(0);
        if (root == "my-dashboard") return ["MyDashboard:View"];
        if (root == "dashboards")
            return [At(1) == "" ? RightKeys.KeyOf(RightKeys.Dashboard, RightKeys.View) : Dashboards.TryGetValue(At(1), out var d) ? RightKeys.KeyOf(d, RightKeys.View) : "unregistered:View"];
        if (root is "" or "overview" or "map" or "actions" or "data-quality")
            return [RightKeys.KeyOf(RightKeys.Dashboard, RightKeys.View), .. BusinessResources.Select(r => RightKeys.KeyOf(r, RightKeys.View))];
        if (root == "notifications") return [RightKeys.KeyOf(RightKeys.Notifications, RightKeys.View)];
        if (root == "cases" && At(1) == "dashboard") return ["TicketDashboard:View"];
        if (root == "notes") return [RightKeys.KeyOf(RightKeys.PersonalNotes, RightKeys.View)];
        if (root == "inventory")
        {
            var sub = At(1);
            if (sub == "settings") return [RightKeys.KeyOf(RightKeys.InventorySettings, RightKeys.View)];
            if (sub == "import" || sub == "items" && At(2) == "new") return [RightKeys.KeyOf(RightKeys.Inventory, RightKeys.View), RightKeys.KeyOf(RightKeys.Inventory, RightKeys.Create)];
            if (IsId(sub))
                return At(2) == "edit"
                    ? [RightKeys.KeyOf(RightKeys.Inventory, RightKeys.View), RightKeys.KeyOf(RightKeys.Inventory, RightKeys.DetailsView), RightKeys.KeyOf(RightKeys.Inventory, RightKeys.Maintain)]
                    : [RightKeys.KeyOf(RightKeys.Inventory, RightKeys.View), RightKeys.KeyOf(RightKeys.Inventory, RightKeys.DetailsView)];
            return InventoryPages.Contains(sub) ? [RightKeys.KeyOf(RightKeys.Inventory, RightKeys.View)] : ["unregistered:Denied"];
        }
        if (!Paths.TryGetValue(root, out var resource)) return ["unregistered:Denied"];
        List<string> required = [RightKeys.KeyOf(resource, RightKeys.View)];
        if (At(1) == "new") required.Add(RightKeys.KeyOf(resource, RightKeys.Create));
        else if (At(2) == "edit") required.AddRange([RightKeys.KeyOf(resource, RightKeys.DetailsView), RightKeys.KeyOf(resource, RightKeys.Maintain)]);
        else if (IsId(At(1))) required.Add(RightKeys.KeyOf(resource, RightKeys.DetailsView));
        return required;
    }
}
