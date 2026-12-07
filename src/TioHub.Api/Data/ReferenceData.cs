using Microsoft.EntityFrameworkCore;
using TioHub.Api.Common;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Modules.Quality;
using TioHub.Api.Modules.Work;

namespace TioHub.Api.Data;

/// <summary>
/// Insert-only reference data for every environment: reference lists, the two disconnected Jira instances (no host until an
/// administrator approves one), policy settings without unsafe defaults, and the BRD's pilot review intervals (OPS-04).
/// Values administrators changed or retired are left alone.
/// </summary>
public static class ReferenceData
{
    private static readonly Dictionary<string, (string Code, string? Description)[]> Lookups = new()
    {
        [LookupLists.OrganizationRelationshipType] = [("Client", null), ("Contractor", null), ("Subcontractor", null), ("Sub-subcontractor", null), ("Supplier", null), ("Partner", null), ("Consultant", null), ("Vendor", null), ("Service Provider", null), ("Other", null)],
        [LookupLists.ComponentRole] = [("Web", null), ("Application", null), ("Database", null), ("Import", null), ("Workflow", null), ("ANPR", null), ("Media", null), ("Reporting", null), ("Monitoring", null), ("Other", null)],
        [LookupLists.AssetRole] = [("Application server", null), ("Web server", null), ("Database server", null), ("Listener", null), ("Load balancer", null), ("Storage", null), ("Other", null)],
        [LookupLists.NetworkZone] = [("DMZ", null), ("Internal", null), ("Management", null), ("Client LAN", null)],
        [LookupLists.ProjectPhase] = [("Requested", null), ("Approved", null), ("Deployed", null)],
        [LookupLists.BoundaryArea] = [("Application", null), ("Database", null), ("Operating system", null), ("Network", null), ("Backup", null), ("Monitoring", null)],
        [LookupLists.OsFamily] = [("Windows Server", null), ("Linux", null), ("Other", null)],
        [LookupLists.TeamMemberRole] = [("Team lead", null), ("Senior engineer", null), ("Engineer", null), ("Support engineer", null), ("Developer", null), ("Analyst", null)],
        [LookupLists.PriorityGuidance] = [
            ("Critical", "Proposed: service down for a client; criteria to be agreed before the pilot."),
            ("High", "Proposed: significant degradation; criteria to be agreed before the pilot."),
            ("Normal", "Proposed: limited impact; criteria to be agreed before the pilot."),
            ("Low", "Proposed: no customer impact; criteria to be agreed before the pilot.")],
        [LookupLists.ConditionLabel] = [("Unknown", null), ("Healthy", null), ("Degraded", null), ("Unavailable", null)]
    };

    /// <summary>
    /// A130: IT inventory lists. Each list is filled only while it is empty, so administrators' later changes (renames, retirements,
    /// removals) are never undone. Codes are fixed; labels are what people see. Country labels match the client country names.
    /// </summary>
    public static readonly Dictionary<string, (string Code, string Label, string? Category)[]> InventoryLists = new()
    {
        [LookupLists.InventoryType] = [
            ("Hardware", "Hardware", nameof(Modules.ItInventory.InventoryKind.Hardware)), ("Software", "Software & Licenses", nameof(Modules.ItInventory.InventoryKind.Software)),
            ("Cloud", "Cloud Hosting & Infrastructure", nameof(Modules.ItInventory.InventoryKind.Cloud)), ("Service", "Other IT Services", nameof(Modules.ItInventory.InventoryKind.Service))],
        [LookupLists.InventoryCategory] = [
            .. Cat("Hardware", "Laptop", "Desktop", "Monitor", "Printer", "Physical server", "Network device", "Firewall", "Storage device", "Mobile device", "Accessories"),
            .. Cat("Software", "Jira licenses", "Microsoft 365 licenses", "SQL Server licenses", "Windows licenses", "Antivirus licenses", "Development tools", "SaaS subscriptions"),
            .. Cat("Cloud", "Cloud virtual machine", "Windows server", "Linux server", "Managed database", "Cloud storage", "Backup service", "Cloud networking service"),
            .. Cat("Service", "Internet lines", "Mobile lines and SIMs", "Domain names", "SSL certificates", "Support contracts", "Maintenance contracts", "Monitoring subscriptions", "Third-party IT services")],
        // Codes are the ISO country codes, which the subsidiary column of the owner's laptop register uses (AE, SA, MA, RW, AE-Iraq).
        [LookupLists.InventoryCountry] = [("AE", "United Arab Emirates", null), ("SA", "Saudi Arabia", null), ("JO", "Jordan", null), ("EG", "Egypt", null),
            ("MA", "Morocco", null), ("RW", "Rwanda", null), ("IQ", "Iraq", null), ("Other", "Other", null)],
        [LookupLists.InventoryBranch] = [("AE", "UAE Branch", null), ("SA", "KSA Branch", null), ("JO", "Jordan Branch", null), ("EG", "Egypt Branch", null),
            ("MA", "Morocco Branch", null), ("RW", "Rwanda Branch", null), ("HeadOffice", "Head Office", null), ("Remote", "Remote", null), ("Other", "Other", null)],
        [LookupLists.Department] = [("SoftwareOperations", "Software Operations", null), ("ServiceDepartment", "Service Department", null), ("IT", "IT", null), ("Finance", "Finance", null), ("Other", "Other", null)],
        [LookupLists.Currency] = [("AED", "AED", null), ("SAR", "SAR", null), ("USD", "USD", null), ("EUR", "EUR", null), ("GBP", "GBP", null), ("JOD", "JOD", null), ("EGP", "EGP", null)],
        [LookupLists.InventoryCriticality] = [("Low", "Low", null), ("Medium", "Medium", null), ("High", "High", null), ("Critical", "Critical", null)],
        [LookupLists.InventoryEnvironment] = [("Production", "Production", null), ("UAT", "UAT", null), ("Development", "Development", null), ("Testing", "Testing", null),
            ("DisasterRecovery", "Disaster Recovery", null), ("Other", "Other", null)],
        [LookupLists.LicenseModel] = [("PerUser", "Per user", null), ("PerDevice", "Per device", null), ("Concurrent", "Concurrent", null), ("Enterprise", "Enterprise", null),
            ("Subscription", "Subscription", null), ("Perpetual", "Perpetual", null), ("Other", "Other", null)],
        [LookupLists.SetupStep] = [("ExoMigration", "EXO Migration", null), ("O365", "O365", null), ("BarracudaVpn", "Barracuda VPN", null), ("Partition", "Partition", null),
            ("Driver", "Driver", null), ("Teams", "Teams", null), ("SoftwareCenter", "Software Center", null), ("MFA", "MFA", null), ("AX", "AX", null)]
    };

    private static IEnumerable<(string Code, string Label, string? Category)> Cat(string kind, params string[] labels) =>
        labels.Select(l => (string.Concat(l.Split(' ', '&').Select(w => w.Length == 0 ? "" : char.ToUpperInvariant(w[0]) + w[1..])), l, (string?)kind));

    /// <summary>A124: typed lists (each value has a built-in category) of the payment milestone template.</summary>
    public static readonly Dictionary<string, (string Code, string Label, string Category)[]> MilestoneLists = new()
    {
        [LookupLists.PaymentWorkStatus] = [
            ("NotStarted", "Not started", nameof(MilestoneWorkState.NotStarted)), ("InProgress", "In progress", nameof(MilestoneWorkState.InProgress)),
            ("Done", "Done", nameof(MilestoneWorkState.Done))],
        [LookupLists.PaymentClientApproval] = [
            ("Pending", "Pending", nameof(ClientApprovalState.Pending)), ("Approved", "Approved", nameof(ClientApprovalState.Approved)),
            ("Rejected", "Rejected", nameof(ClientApprovalState.Rejected))]
    };

    private static readonly (string Key, string Value, string Description)[] Settings =
    [
        (SettingKeys.ApprovedLinkHosts, "", "Comma-separated HTTPS hosts approved for document links (open decision; empty = no links accepted)."),
        (SettingKeys.CoverageCriticalities, "Critical,High", "Environment criticalities that require an active backup owner (coverage policy)."),
        (SettingKeys.CoveragePriorities, "Critical", "Ticket priorities that require an active backup owner (coverage policy)."),
        (SettingKeys.UpcomingDays, "7", "Upcoming window for commitments, in calendar days (Section 7 proposed default)."),
        (SettingKeys.DefaultTimeZone, "UTC", "Default display time zone for new users."),
        (SettingKeys.PaymentReminderDays, "14", "Days before a contract payment is due that its owner and the managers are reminded (1–90)."),
        (SettingKeys.SlaAtRiskPercent, "25", "A running contractual SLA clock is shown as at risk when this percentage of its target time, or less, is left (5–50)."),
        (SettingKeys.SlaComplianceTargetPercent, "90", "Compliance objective in percent that the SLA and client dashboards compare measured rates with (50–100). An internal objective, not a contract term."),
        (SettingKeys.ClientStatusMaxAgeDays, "14", "A recorded client status older than this many days is shown as needing review (1–90)."),
        (SettingKeys.DependencyWarningDays, "2", "A commitment is at risk when its dependencies leave less than this many calendar days of buffer (0–30)."),
        (SettingKeys.ExternalReminderDays, "5", "Days before an External commitment is due that its follow-up owner is reminded (1–30)."),
        (SettingKeys.InventoryReminderDays, "90,60,30,15,7,1,0", "Days before an inventory renewal or expiration date that its renewal and technical owners are reminded, comma-separated (0 = on the date; 0–365).")
    ];

    /// <summary>A126: settings of removed features; their rows are deleted from existing databases so they no longer show under Settings.</summary>
    private static readonly string[] RetiredSettings = ["VaultReferencePrefix"];

    // OPS-04 pilot defaults; condition evidence interval is an implementation assumption (BRD gives no figure).
    private static readonly (string Type, ReviewScope Scope, int? Days, bool Next, string Notes)[] Policies =
    [
        (RecordTypes.Case, ReviewScope.Record, 2, true, "Active tickets every 2 calendar days and by the explicit next-review time (pilot default)."),
        (RecordTypes.Client, ReviewScope.Record, 90, true, "Client records every 90 days and after material change (pilot default)."),
        (RecordTypes.Contact, ReviewScope.Record, 90, false, "Contact records every 90 days (pilot default)."),
        (RecordTypes.Environment, ReviewScope.Inventory, 30, true, "Environment inventory every 30 days and after material change (pilot default)."),
        (RecordTypes.Environment, ReviewScope.Condition, 7, false, "Condition evidence older than 7 days shows Needs verification (assumption; confirm with owners)."),
        (RecordTypes.Commitment, ReviewScope.Record, null, true, "Commitments are reviewed on material change and by their next-review date.")
    ];

    public static async Task SeedAsync(HubDbContext db, CancellationToken ct = default)
    {
        var have = (await db.LookupValues.Select(l => new { l.ListName, l.Code }).ToListAsync(ct)).Select(x => (x.ListName, x.Code)).ToHashSet();
        foreach (var (list, values) in Lookups)
            for (var i = 0; i < values.Length; i++)
                if (!have.Contains((list, values[i].Code)))
                    db.LookupValues.Add(new LookupValue { ListName = list, Code = values[i].Code, Label = values[i].Code, Description = values[i].Description, SortOrder = (i + 1) * 10 });
        // A77: only an empty list is filled, because administrators may remove these statuses.
        if (!have.Any(x => x.ListName == LookupLists.CaseStatusLabel))
            foreach (var (s, i) in Modules.Work.CaseStatuses.Initial.Select((s, i) => (s, i)))
                db.LookupValues.Add(new LookupValue { ListName = LookupLists.CaseStatusLabel, Code = s.Code, Label = s.Label, Category = s.Behavior.ToString(), SortOrder = (i + 1) * 10 });
        // A124: payment milestone work status and client approval; only an empty list is filled, so administrators' changes stay.
        foreach (var (list, values) in MilestoneLists)
            if (!have.Any(x => x.ListName == list))
                foreach (var (v, i) in values.Select((v, i) => (v, i)))
                    db.LookupValues.Add(new LookupValue { ListName = list, Code = v.Code, Label = v.Label, Category = v.Category, SortOrder = (i + 1) * 10 });
        // A130: inventory lists; only an empty list is filled, so administrators' changes stay.
        foreach (var (list, values) in InventoryLists)
            if (!have.Any(x => x.ListName == list))
                foreach (var (v, i) in values.Select((v, i) => (v, i)))
                    db.LookupValues.Add(new LookupValue { ListName = list, Code = v.Code, Label = v.Label, Category = v.Category, SortOrder = (i + 1) * 10 });
        // A53: team roles typed before the list existed become list values, so they can still be chosen.
        var typed = await db.TeamMembers.Where(m => m.TeamRole != null).Select(m => m.TeamRole!).Distinct().ToListAsync(ct);
        foreach (var (role, i) in typed.Where(r => !have.Contains((LookupLists.TeamMemberRole, r)) && !Lookups[LookupLists.TeamMemberRole].Any(v => v.Code == r)).Select((r, i) => (r, i)))
            db.LookupValues.Add(new LookupValue { ListName = LookupLists.TeamMemberRole, Code = role, Label = role, SortOrder = 100 + i * 10 });

        if (!await db.JiraInstances.AnyAsync(ct))
        {
            db.JiraInstances.Add(new JiraInstance { Name = "Customer Cloud Jira", Kind = JiraInstanceKind.CustomerCloud, ApprovedHost = "" });
            db.JiraInstances.Add(new JiraInstance { Name = "Internal On-prem Jira", Kind = JiraInstanceKind.InternalOnPrem, ApprovedHost = "" });
        }

        var keys = await db.Settings.Select(s => s.Key).ToListAsync(ct);
        foreach (var s in Settings.Where(s => !keys.Contains(s.Key)))
            db.Settings.Add(new AppSetting { Key = s.Key, Value = s.Value, Description = s.Description });
        db.Settings.RemoveRange(await db.Settings.Where(s => RetiredSettings.Contains(s.Key)).ToListAsync(ct));

        if (!await db.ReviewPolicies.AnyAsync(ct))
            foreach (var p in Policies)
                db.ReviewPolicies.Add(new ReviewPolicy { RecordType = p.Type, Scope = p.Scope, MaxAgeDays = p.Days, UsesNextReviewDate = p.Next, Notes = p.Notes, EffectiveFrom = new DateOnly(2026, 10, 16) });

        await db.SaveChangesAsync(ct);
    }
}
