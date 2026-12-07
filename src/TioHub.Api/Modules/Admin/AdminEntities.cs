using TioHub.Api.Common;

namespace TioHub.Api.Modules.Admin;

/// <summary>Administrator-maintained reference list value (NFR-09). Retired values keep their historical meaning.</summary>
public class LookupValue : Entity
{
    public string ListName { get; set; } = "";
    public string Code { get; set; } = "";
    public string Label { get; set; } = "";
    public string? Description { get; set; }
    public int SortOrder { get; set; }
    public bool IsRetired { get; set; }
    /// <summary>A34: for type lists, the built-in category whose behaviour the value follows (for example a "Container host" server counts as Physical).</summary>
    public string? Category { get; set; }
}

public static class LookupLists
{
    public const string ComponentRole = "ComponentRole";
    public const string AssetRole = "AssetRole";
    public const string NetworkZone = "NetworkZone";
    public const string ProjectPhase = "ProjectPhase";

    public const string BoundaryArea = "BoundaryArea";
    public const string OsFamily = "OsFamily";
    public const string PriorityGuidance = "PriorityGuidance";

    // A34: configurable types; each value belongs to a built-in category.
    public const string EnvironmentType = "EnvironmentType";
    public const string AssetType = "AssetType";
    public const string ContractType = "ContractType";
    public const string CaseType = "CaseType";

    /// <summary>A37: roles offered for a client's project team.</summary>
    public const string TeamRole = "TeamRole";

    /// <summary>A41: the channels an escalation arrives or is raised through (e-mail, formal letter, verbal, Jira…).</summary>
    public const string EscalationChannel = "EscalationChannel";

    /// <summary>A53: roles of the members of an internal team (Teams), separate from the client project team roles.</summary>
    public const string TeamMemberRole = "TeamMemberRole";
    public const string ConditionLabel = "ConditionLabel";
    public const string CaseStatusLabel = "CaseStatusLabel";
    public const string OrganizationRelationshipType = "OrganizationRelationshipType";
    /// <summary>A124: work status and client approval of a contract payment milestone.</summary>
    public const string PaymentWorkStatus = "PaymentWorkStatus";
    public const string PaymentClientApproval = "PaymentClientApproval";
    /// <summary>A130: IT inventory lists. Type and category values carry the inventory kind (Hardware, Software, Cloud, Service) as their category.</summary>
    public const string InventoryType = "InventoryType";
    public const string InventoryCategory = "InventoryCategory";
    public const string InventoryCountry = "InventoryCountry";
    public const string InventoryBranch = "InventoryBranch";
    public const string Department = "Department";
    public const string Currency = "Currency";
    public const string InventoryCriticality = "InventoryCriticality";
    public const string InventoryEnvironment = "InventoryEnvironment";
    public const string LicenseModel = "LicenseModel";
    /// <summary>A130 (owner request): setup steps ticked per hardware item, such as O365 or MFA.</summary>
    public const string SetupStep = "SetupStep";
    public static bool IsFixedWorkflowLabel(string? list) => list is ConditionLabel;

    public static readonly string[] All = [ComponentRole, AssetRole, NetworkZone, ProjectPhase, BoundaryArea, OsFamily, PriorityGuidance, EnvironmentType, AssetType, ContractType, CaseType, TeamRole, EscalationChannel, TeamMemberRole, ConditionLabel, CaseStatusLabel, OrganizationRelationshipType,
        PaymentWorkStatus, PaymentClientApproval, InventoryType, InventoryCategory, InventoryCountry, InventoryBranch, Department, Currency, InventoryCriticality, InventoryEnvironment, LicenseModel, SetupStep];

    /// <summary>The category enum of each type list.</summary>
    public static readonly Dictionary<string, Type> Categories = new()
    {
        [EnvironmentType] = typeof(Common.EnvironmentType), [AssetType] = typeof(Common.AssetType),
        [ContractType] = typeof(Common.ContractType), [CaseType] = typeof(Common.CaseType), [CaseStatusLabel] = typeof(Common.CaseStatusBehavior),
        [PaymentWorkStatus] = typeof(Common.MilestoneWorkState), [PaymentClientApproval] = typeof(Common.ClientApprovalState),
        [InventoryType] = typeof(ItInventory.InventoryKind), [InventoryCategory] = typeof(ItInventory.InventoryKind)
    };
}

/// <summary>Application policy values (approved link hosts, coverage policy, upcoming window). Changes are audited.</summary>
public class AppSetting : Entity
{
    public string Key { get; set; } = "";
    public string Value { get; set; } = "";
    public string? Description { get; set; }
}

public static class SettingKeys
{
    public const string ApprovedLinkHosts = "ApprovedLinkHosts";
    public const string CoverageCriticalities = "Coverage.EnvironmentCriticalities";
    public const string CoveragePriorities = "Coverage.CasePriorities";
    public const string UpcomingDays = "Dashboard.UpcomingDays";
    public const string DefaultTimeZone = "DefaultTimeZone";
    /// <summary>A49: how many days ahead a contract payment due date is announced in the notifications.</summary>
    public const string PaymentReminderDays = "Contracts.PaymentReminderDays";
    /// <summary>A61: when first responses began to be recorded; set once by the application.</summary>
    public const string SlaTrackingFrom = "Sla.FirstResponseTrackingFrom";
    public const string JiraContractsByDateFrom = "Jira.ContractsByDateFrom";
    public const string JiraPrioritiesFrom = "Jira.PrioritiesFollowJiraFrom";
    /// <summary>A108: a running SLA clock is "at risk" when this share of its target time (or less) is left.</summary>
    public const string SlaAtRiskPercent = "Dashboard.SlaAtRiskPercent";
    /// <summary>A108: the compliance objective the SLA dashboards compare measured rates with (the contracts record times, not a percentage).</summary>
    public const string SlaComplianceTargetPercent = "Dashboard.SlaComplianceTargetPercent";
    /// <summary>A109: a recorded client status older than this is shown as needing review (2.59.0 named it Dashboard.ProjectStatusMaxAgeDays).</summary>
    public const string ClientStatusMaxAgeDays = "Dashboard.ClientStatusMaxAgeDays";
    /// <summary>A114: a commitment whose dependencies leave less buffer than this (calendar days) is at risk.</summary>
    public const string DependencyWarningDays = "Commitments.DependencyWarningDays";
    /// <summary>A114: how many days ahead the follow-up owner of an External commitment is reminded of its due date.</summary>
    public const string ExternalReminderDays = "Commitments.ExternalReminderDays";
    /// <summary>A130: days before an inventory renewal or expiration date that its renewal and technical owners are reminded (0 = on the date).</summary>
    public const string InventoryReminderDays = "Inventory.ReminderDays";
}

/// <summary>Append-only audit (NFR-03). The application login has no UPDATE/DELETE permission on this table in production.</summary>
public class AuditEntry
{
    public long Id { get; set; }
    public DateTimeOffset At { get; set; }
    public long? UserId { get; set; }
    public string? UserName { get; set; }
    public string Action { get; set; } = "";
    public string Category { get; set; } = "Business";
    public string EntityType { get; set; } = "";
    public long? EntityId { get; set; }
    public string? EntityLabel { get; set; }
    public long? ClientId { get; set; }
    public long? TeamId { get; set; }
    public string? Reason { get; set; }
    public string? Changes { get; set; }
    public string? CorrelationId { get; set; }
}

/// <summary>NFR-10: who exported which report, with filters, time and row count.</summary>
public class ExportLog
{
    public long Id { get; set; }
    public long UserId { get; set; }
    public string Report { get; set; } = "";
    public string Filters { get; set; } = "";
    public int RowCount { get; set; }
    public DateTimeOffset At { get; set; }
}
