using TioHub.Api.Common;
using TioHub.Api.Modules.Access;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>
/// A130: what the organization owns or subscribes to — hardware, software licences, cloud infrastructure and other IT services — with who bought it,
/// who benefits, who looks after it, where it is, what it costs (and is charged for) and when it must be renewed. One row per record for every kind;
/// the kind-specific fields are nullable columns so the list, form and audit trail stay one. Not the client servers of <c>Modules.Inventory</c>.
/// Cost and price are recorded information, never transactions, invoices or accounting.
/// </summary>
public class InventoryItem : Entity, IArchivable
{
    public string Ref { get; set; } = null!;
    public string Name { get; set; } = "";
    public InventoryKind Kind { get; set; }
    /// <summary>Code from the InventoryType list; its category is <see cref="Kind"/>.</summary>
    public string TypeCode { get; set; } = "";
    /// <summary>Code from the InventoryCategory list; the value's category says which kind it belongs to.</summary>
    public string? CategoryCode { get; set; }
    public string? Description { get; set; }
    public long? VendorId { get; set; }
    public InventoryVendor? Vendor { get; set; }
    public InventoryStatus Status { get; set; }
    public string? CriticalityCode { get; set; }
    /// <summary>1 for an individually tracked (serialized) asset; more for quantity-tracked items such as accessories.</summary>
    public int Quantity { get; set; } = 1;
    public bool IsSerialized { get; set; }

    public DateOnly? PurchaseDate { get; set; }
    public DateOnly? ActivationDate { get; set; }
    public DateOnly? ExpirationDate { get; set; }

    // ---- location (simple classification; no branch authorization) ----
    public string? CountryCode { get; set; }
    public string? BranchCode { get; set; }
    public string? LocationDetails { get; set; }

    // ---- ownership and responsibilities: independent of each other and of the location ----
    public long? PurchasedByUserId { get; set; }
    public User? PurchasedBy { get; set; }
    public string? PurchasingDepartmentCode { get; set; }
    public long? BusinessOwnerUserId { get; set; }
    public User? BusinessOwner { get; set; }
    public string? BusinessOwnerDepartmentCode { get; set; }
    public string? BeneficiaryDepartmentCode { get; set; }
    public long? BeneficiaryClientId { get; set; }
    /// <summary>Current holder of a serialized hardware asset, kept in step with the open assignment: a hub user, or a name (owner decision 7 Dec 2026).</summary>
    public long? AssignedUserId { get; set; }
    public User? AssignedUser { get; set; }
    public string? AssignedHolderName { get; set; }
    public long? TechnicalOwnerUserId { get; set; }
    public User? TechnicalOwner { get; set; }
    public long? TechnicalTeamId { get; set; }
    public long? RenewalOwnerUserId { get; set; }
    public User? RenewalOwner { get; set; }
    public long? ProductId { get; set; }
    public long? ProjectId { get; set; }
    public string? RelatedService { get; set; }

    // ---- cost and price: amounts for the billing frequency; for quantity records the total of the record ----
    public decimal? Cost { get; set; }
    public decimal? Price { get; set; }
    public string? CurrencyCode { get; set; }
    public BillingFrequency? BillingFrequency { get; set; }

    // ---- renewal (independent of the operational status) ----
    public bool RenewalRequired { get; set; }
    public DateOnly? NextRenewalDate { get; set; }
    public BillingFrequency? RenewalFrequency { get; set; }
    public bool AutoRenew { get; set; }
    /// <summary>Written notice the vendor needs before the renewal date to stop it (e.g. a cloud contract that continues automatically). Reminders count down to that deadline.</summary>
    public int? NoticeDays { get; set; }
    public RenewalStatus RenewalStatus { get; set; } = RenewalStatus.NotApplicable;
    public string? RenewalNotes { get; set; }

    // ---- hardware ----
    public string? Manufacturer { get; set; }
    public string? Model { get; set; }
    public string? SerialNumber { get; set; }
    public string? AssetTag { get; set; }
    public string? Specifications { get; set; }
    public string? Processor { get; set; }
    public string? Memory { get; set; }
    public string? StorageCapacity { get; set; }
    /// <summary>For example M.2, SSD, SATA.</summary>
    public string? StorageType { get; set; }
    public string? OperatingSystem { get; set; }
    public string? PhysicalCondition { get; set; }
    public DateOnly? WarrantyExpiry { get; set; }
    /// <summary>Codes of the SetupStep list that are done, as ";O365;MFA;" (delimited so a filter can match one step).</summary>
    public string? SetupSteps { get; set; }

    // ---- software and licences ----
    public string? Publisher { get; set; }
    public string? LicenseModelCode { get; set; }
    public string? LicenseEdition { get; set; }
    public string? SubscriptionReference { get; set; }
    public int? PurchasedSeats { get; set; }
    /// <summary>Seats in use that are not tracked by name (for example "40 Jira users"); named assignments add to it.</summary>
    public int? UnnamedSeatsInUse { get; set; }
    public string? PortalUrl { get; set; }

    // ---- cloud hosting and infrastructure (country = hosting country) ----
    public string? ServiceType { get; set; }
    public string? AccountReference { get; set; }
    public string? ServerName { get; set; }
    public string? Hostname { get; set; }
    public string? VirtualCpu { get; set; }
    public string? PublicIp { get; set; }
    public string? PrivateIp { get; set; }
    public string? HostingRegion { get; set; }
    public string? EnvironmentCode { get; set; }
    public string? BackupStatus { get; set; }
    public string? MonitoringStatus { get; set; }
    public string? SupportReference { get; set; }

    // ---- other IT services ----
    public string? ServiceReference { get; set; }
    public string? ContractReference { get; set; }
    public string? ServiceUrl { get; set; }
    public string? SupportContact { get; set; }

    public string? Notes { get; set; }
    public DateTimeOffset? ArchivedAt { get; set; }
    public long? ArchivedById { get; set; }
    public string? ArchiveReason { get; set; }

    public List<InventoryBeneficiary> Beneficiaries { get; set; } = [];
    public List<InventoryAssignment> Assignments { get; set; } = [];
    public List<InventoryRenewal> Renewals { get; set; } = [];
}

/// <summary>An additional department or customer that benefits from a shared asset (the primary ones are on the item).</summary>
public class InventoryBeneficiary : Entity
{
    public long ItemId { get; set; }
    public string? DepartmentCode { get; set; }
    public long? ClientId { get; set; }
}

/// <summary>
/// One holder of a hardware asset or one named seat of a licence: a hub user or, for people who are not in the hub, a name.
/// Returning closes it; history is never rewritten.
/// </summary>
public class InventoryAssignment : Entity
{
    public long ItemId { get; set; }
    public long? UserId { get; set; }
    public User? User { get; set; }
    public string? HolderName { get; set; }
    public DateOnly AssignedOn { get; set; }
    public long? AssignedById { get; set; }
    public User? AssignedBy { get; set; }
    public DateOnly? ReturnedOn { get; set; }
    public long? ReturnedById { get; set; }
    public User? ReturnedBy { get; set; }
    public string? ConditionOnReturn { get; set; }
    public string? Notes { get; set; }
}

/// <summary>A completed renewal: the previous and the new period and amounts. Renewing never creates a second inventory item.</summary>
public class InventoryRenewal : Entity
{
    public long ItemId { get; set; }
    public DateTimeOffset RenewedAt { get; set; }
    public long? RenewedById { get; set; }
    public User? RenewedBy { get; set; }
    public DateOnly? PreviousStart { get; set; }
    public DateOnly? PreviousExpiration { get; set; }
    public DateOnly? PreviousNextRenewal { get; set; }
    public decimal? PreviousCost { get; set; }
    public decimal? PreviousPrice { get; set; }
    public DateOnly? NewStart { get; set; }
    public DateOnly? NewExpiration { get; set; }
    public DateOnly? NewNextRenewal { get; set; }
    public decimal? NewCost { get; set; }
    public decimal? NewPrice { get; set; }
    public string? CurrencyCode { get; set; }
    public string? Notes { get; set; }
}

/// <summary>A vendor or service provider with optional contact details. Not supplier or contract management.</summary>
public class InventoryVendor : Entity
{
    public string Name { get; set; } = "";
    public string? ContactPerson { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Website { get; set; }
    public string? SupportPortal { get; set; }
    public string? Notes { get; set; }
    public bool IsActive { get; set; } = true;
}

public enum InventoryKind { Hardware, Software, Cloud, Service }
public enum InventoryStatus { Planned, Ordered, Available, Assigned, Active, UnderMaintenance, Suspended, Expired, Retired, Disposed, Cancelled, LostStolen }
public enum RenewalStatus { NotApplicable, Upcoming, PendingRenewal, Renewed, NotRenewing, Expired, Cancelled }
public enum BillingFrequency { OneTime, Monthly, Quarterly, SemiAnnual, Annual, Other }
