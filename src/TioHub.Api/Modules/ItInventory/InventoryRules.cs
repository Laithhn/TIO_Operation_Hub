using System.Linq.Expressions;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>A130: the module's business rules, free of the database so they are unit-tested directly.</summary>
public static class InventoryRules
{
    /// <summary>The operational statuses offered for each kind. The server refuses any other.</summary>
    public static readonly Dictionary<InventoryKind, InventoryStatus[]> Statuses = new()
    {
        [InventoryKind.Hardware] = [InventoryStatus.Planned, InventoryStatus.Ordered, InventoryStatus.Available, InventoryStatus.Assigned, InventoryStatus.UnderMaintenance, InventoryStatus.LostStolen, InventoryStatus.Retired, InventoryStatus.Disposed],
        [InventoryKind.Software] = [InventoryStatus.Planned, InventoryStatus.Ordered, InventoryStatus.Active, InventoryStatus.Suspended, InventoryStatus.Expired, InventoryStatus.Cancelled],
        [InventoryKind.Cloud] = [InventoryStatus.Planned, InventoryStatus.Ordered, InventoryStatus.Active, InventoryStatus.UnderMaintenance, InventoryStatus.Suspended, InventoryStatus.Expired, InventoryStatus.Retired, InventoryStatus.Cancelled],
        [InventoryKind.Service] = [InventoryStatus.Planned, InventoryStatus.Ordered, InventoryStatus.Active, InventoryStatus.Suspended, InventoryStatus.Expired, InventoryStatus.Cancelled]
    };

    /// <summary>Statuses in which an item is out of use for good: no renewal reminders, not counted as active.</summary>
    public static readonly InventoryStatus[] Ended = [InventoryStatus.Retired, InventoryStatus.Disposed, InventoryStatus.Cancelled, InventoryStatus.LostStolen];
    /// <summary>"Active assets" on the overview: in service, whatever the kind.</summary>
    public static readonly InventoryStatus[] InUse = [InventoryStatus.Active, InventoryStatus.Assigned, InventoryStatus.Available, InventoryStatus.UnderMaintenance];

    /// <summary>Renewal statuses a person may set; Expired and Upcoming are worked out from the dates.</summary>
    public static readonly RenewalStatus[] SettableRenewalStatuses = [RenewalStatus.Upcoming, RenewalStatus.PendingRenewal, RenewalStatus.Renewed, RenewalStatus.NotRenewing, RenewalStatus.Cancelled];

    /// <summary>Reminder thresholds in days before the due date (0 = on the date). Setting Inventory.ReminderDays.</summary>
    public static readonly int[] DefaultReminderDays = [90, 60, 30, 15, 7, 1, 0];

    public static int[] ParseReminderDays(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return DefaultReminderDays;
        var days = new List<int>();
        foreach (var part in value.Split([',', ';', ' '], StringSplitOptions.RemoveEmptyEntries))
        {
            if (!int.TryParse(part, out var d) || d < 0 || d > 365) return DefaultReminderDays;
            days.Add(d);
        }
        return days.Count == 0 ? DefaultReminderDays : days.Distinct().OrderByDescending(d => d).ToArray();
    }

    /// <summary>The date a renewal is due: the next renewal date, else the expiration date, else (hardware) the warranty expiry.</summary>
    public static DateOnly? DueDate(InventoryItem x) => x.NextRenewalDate ?? x.ExpirationDate ?? (x.Kind == InventoryKind.Hardware ? x.WarrantyExpiry : null);
    public static readonly Expression<Func<InventoryItem, DateOnly?>> DueDateExpr = x => x.NextRenewalDate ?? x.ExpirationDate ?? (x.Kind == InventoryKind.Hardware ? x.WarrantyExpiry : null);

    /// <summary>The last day to give notice when the vendor needs written notice before the due date; else null.</summary>
    public static DateOnly? NoticeDeadline(InventoryItem x) => DueDate(x) is { } d && x.NoticeDays is > 0 ? d.AddDays(-x.NoticeDays.Value) : null;
    /// <summary>The date that needs action: the notice deadline when there is one, else the due date. Reminders and renewal windows use it.</summary>
    public static DateOnly? ActionDate(InventoryItem x) => NoticeDeadline(x) ?? DueDate(x);

    /// <summary>Renewal still being tracked: required, not declined or cancelled, and the item not ended or archived.</summary>
    public static bool TracksRenewal(InventoryItem x) => x.RenewalRequired && x.ArchivedAt == null && !Ended.Contains(x.Status)
        && x.RenewalStatus is not (RenewalStatus.NotRenewing or RenewalStatus.Cancelled or RenewalStatus.NotApplicable);
    public static readonly Expression<Func<InventoryItem, bool>> TracksRenewalExpr = x => x.RenewalRequired && x.ArchivedAt == null
        && x.Status != InventoryStatus.Retired && x.Status != InventoryStatus.Disposed && x.Status != InventoryStatus.Cancelled && x.Status != InventoryStatus.LostStolen
        && x.RenewalStatus != RenewalStatus.NotRenewing && x.RenewalStatus != RenewalStatus.Cancelled && x.RenewalStatus != RenewalStatus.NotApplicable;

    /// <summary>
    /// The renewal status shown: Not applicable without a renewal; declined and cancelled as recorded; Expired once the due date has passed;
    /// Upcoming inside the reminder window (a renewal recorded earlier then becomes the next upcoming one); otherwise as recorded.
    /// Never changes the operational status.
    /// </summary>
    public static RenewalStatus Effective(InventoryItem x, DateOnly today, int windowDays = 90)
    {
        if (!x.RenewalRequired) return RenewalStatus.NotApplicable;
        if (x.RenewalStatus is RenewalStatus.NotRenewing or RenewalStatus.Cancelled) return x.RenewalStatus;
        var due = DueDate(x);
        if (due is { } d && d < today) return RenewalStatus.Expired;
        if (x.RenewalStatus == RenewalStatus.PendingRenewal) return RenewalStatus.PendingRenewal;
        if (ActionDate(x) is { } w && w.DayNumber - today.DayNumber <= windowDays) return RenewalStatus.Upcoming;
        return x.RenewalStatus is RenewalStatus.NotApplicable or RenewalStatus.Expired ? RenewalStatus.Upcoming : x.RenewalStatus;
    }

    /// <summary>The reminder threshold reached today: the smallest configured day count not below the days left; null before the first one.</summary>
    public static int? Threshold(int daysLeft, IReadOnlyList<int> thresholds)
    {
        if (daysLeft < 0) return null;
        int? hit = null;
        foreach (var t in thresholds.OrderByDescending(t => t)) if (daysLeft <= t) hit = t;
        return hit;
    }

    /// <summary>Monthly equivalent of a recurring amount; null for one-time, other or no frequency (excluded from recurring totals).</summary>
    public static decimal? Monthly(decimal? amount, BillingFrequency? f) => amount is not { } a ? null : f switch
    {
        BillingFrequency.Monthly => a,
        BillingFrequency.Quarterly => a / 3m,
        BillingFrequency.SemiAnnual => a / 6m,
        BillingFrequency.Annual => a / 12m,
        _ => null
    };

    public static decimal? Annual(decimal? amount, BillingFrequency? f) => amount is not { } a ? null : f switch
    {
        BillingFrequency.Monthly => a * 12m,
        BillingFrequency.Quarterly => a * 4m,
        BillingFrequency.SemiAnnual => a * 2m,
        BillingFrequency.Annual => a,
        _ => null
    };

    /// <summary>Seats in use: named assignments plus seats recorded as in use without names. Available is null when no seat count was purchased.</summary>
    public static (int Assigned, int? Available) Seats(int? purchased, int? unnamed, int named)
    {
        var assigned = named + Math.Max(0, unnamed ?? 0);
        return (assigned, purchased is { } p ? p - assigned : null);
    }

    /// <summary>Licence models whose seat count is not a hard limit (enterprise or site-wide).</summary>
    public static bool UnlimitedModel(string? licenseModelCode) => licenseModelCode is "Enterprise";

    /// <summary>Kinds whose items can be assigned to employees: serialized hardware (one holder) and licences (one per seat).</summary>
    public static bool Assignable(InventoryItem x) => x.Kind == InventoryKind.Software || x.Kind == InventoryKind.Hardware && x.IsSerialized;

    public static string Label(InventoryStatus s) => s switch { InventoryStatus.UnderMaintenance => "Under maintenance", InventoryStatus.LostStolen => "Lost / stolen", _ => s.ToString() };

    /// <summary>Setup steps are stored as ";A;B;" so one step can be matched with a LIKE filter.</summary>
    public static string? JoinSteps(IEnumerable<string>? codes)
    {
        var list = (codes ?? []).Select(c => c.Trim()).Where(c => c.Length > 0 && !c.Contains(';')).Distinct(StringComparer.Ordinal).ToList();
        return list.Count == 0 ? null : ";" + string.Join(";", list) + ";";
    }
    public static string[] SplitSteps(string? stored) => (stored ?? "").Split(';', StringSplitOptions.RemoveEmptyEntries);

    /// <summary>The display name of a holder: the hub user's name, else the recorded name.</summary>
    public static string? Holder(string? userName, string? holderName) => userName ?? holderName;
    public static string Label(RenewalStatus s) => s switch
    {
        RenewalStatus.NotApplicable => "Not applicable", RenewalStatus.PendingRenewal => "Pending renewal", RenewalStatus.NotRenewing => "Not renewing", _ => s.ToString()
    };
    public static string Label(BillingFrequency f) => f switch
    {
        BillingFrequency.OneTime => "One-time", BillingFrequency.SemiAnnual => "Semi-annually", BillingFrequency.Annual => "Annually", _ => f.ToString()
    };
    public static string Label(InventoryKind k) => k switch
    {
        InventoryKind.Software => "Software & licences", InventoryKind.Cloud => "Cloud infrastructure", InventoryKind.Service => "Other IT services", _ => "Hardware"
    };
}
