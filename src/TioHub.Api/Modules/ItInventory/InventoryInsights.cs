using Microsoft.EntityFrameworkCore;
using TioHub.Api.Common;
using TioHub.Api.Data;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Security;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>
/// A130: the Renewals page, the Inventory overview and the inventory reports. The inventory is small (hundreds to a few thousand records),
/// so the filtered records are read once and the windows, totals and groupings are worked out in memory with <see cref="InventoryRules"/>.
/// Amounts are never added across currencies, and cost and price appear only for holders of Inventory:FinancialView.
/// </summary>
public static class InventoryInsights
{
    /// <summary>One record with the names a screen or report needs.</summary>
    public sealed class Fact
    {
        public long Id { get; set; }
        public string Ref { get; set; } = "";
        public string Name { get; set; } = "";
        public InventoryKind Kind { get; set; }
        public string TypeCode { get; set; } = "";
        public string? CategoryCode { get; set; }
        public InventoryStatus Status { get; set; }
        public int Quantity { get; set; }
        public bool IsSerialized { get; set; }
        public string? Vendor { get; set; }
        public string? CountryCode { get; set; }
        public string? BranchCode { get; set; }
        public string? LocationDetails { get; set; }
        public string? PurchasingDepartmentCode { get; set; }
        public string? BeneficiaryDepartmentCode { get; set; }
        public List<string> OtherDepartments { get; set; } = [];
        public long? BeneficiaryClientId { get; set; }
        public List<long> OtherClientIds { get; set; } = [];
        public string? PurchasedBy { get; set; }
        public string? BusinessOwner { get; set; }
        public string? TechnicalOwner { get; set; }
        public long? TechnicalOwnerUserId { get; set; }
        public long? TechnicalTeamId { get; set; }
        public string? TechnicalTeam { get; set; }
        public string? RenewalOwner { get; set; }
        public long? RenewalOwnerUserId { get; set; }
        public List<string> Holders { get; set; } = [];
        public decimal? Cost { get; set; }
        public decimal? Price { get; set; }
        public string? CurrencyCode { get; set; }
        public BillingFrequency? BillingFrequency { get; set; }
        public bool RenewalRequired { get; set; }
        public RenewalStatus RenewalStatus { get; set; }
        public DateOnly? PurchaseDate { get; set; }
        public DateOnly? ActivationDate { get; set; }
        public DateOnly? ExpirationDate { get; set; }
        public DateOnly? NextRenewalDate { get; set; }
        public DateOnly? WarrantyExpiry { get; set; }
        public int? NoticeDays { get; set; }
        public bool AutoRenew { get; set; }
        public string? Model { get; set; }
        public string? SerialNumber { get; set; }
        public string? AssetTag { get; set; }
        public string? LicenseModelCode { get; set; }
        public int? PurchasedSeats { get; set; }
        public int? UnnamedSeatsInUse { get; set; }
        public int NamedSeats { get; set; }
        public string? SetupSteps { get; set; }
        public DateTimeOffset? ArchivedAt { get; set; }

        public InventoryItem Item => new()
        {
            Kind = Kind, Status = Status, RenewalRequired = RenewalRequired, RenewalStatus = RenewalStatus, ExpirationDate = ExpirationDate, NextRenewalDate = NextRenewalDate,
            WarrantyExpiry = WarrantyExpiry, NoticeDays = NoticeDays, ArchivedAt = ArchivedAt, IsSerialized = IsSerialized, LicenseModelCode = LicenseModelCode
        };
        public DateOnly? Due => InventoryRules.DueDate(Item);
        public DateOnly? Action => InventoryRules.ActionDate(Item);
        public bool Tracked => InventoryRules.TracksRenewal(Item);
        public bool Ended => InventoryRules.Ended.Contains(Status);
        public (int Assigned, int? Available) Seats => InventoryRules.Seats(PurchasedSeats, UnnamedSeatsInUse, NamedSeats);
        public bool HasHolder => Holders.Count > 0;
    }

    public static async Task<List<Fact>> FactsAsync(IQueryable<InventoryItem> query, CancellationToken ct, HubDbContext? db = null)
    {
        var rows = await query.AsNoTracking().Select(x => new Fact
        {
            Id = x.Id, Ref = x.Ref, Name = x.Name, Kind = x.Kind, TypeCode = x.TypeCode, CategoryCode = x.CategoryCode, Status = x.Status, Quantity = x.Quantity, IsSerialized = x.IsSerialized,
            Vendor = x.Vendor == null ? null : x.Vendor.Name, CountryCode = x.CountryCode, BranchCode = x.BranchCode, LocationDetails = x.LocationDetails,
            PurchasingDepartmentCode = x.PurchasingDepartmentCode, BeneficiaryDepartmentCode = x.BeneficiaryDepartmentCode,
            OtherDepartments = x.Beneficiaries.Where(b => b.DepartmentCode != null).Select(b => b.DepartmentCode!).ToList(),
            BeneficiaryClientId = x.BeneficiaryClientId, OtherClientIds = x.Beneficiaries.Where(b => b.ClientId != null).Select(b => b.ClientId!.Value).ToList(),
            PurchasedBy = x.PurchasedBy == null ? null : x.PurchasedBy.DisplayName, BusinessOwner = x.BusinessOwner == null ? null : x.BusinessOwner.DisplayName,
            TechnicalOwner = x.TechnicalOwner == null ? null : x.TechnicalOwner.DisplayName, TechnicalOwnerUserId = x.TechnicalOwnerUserId, TechnicalTeamId = x.TechnicalTeamId,
            RenewalOwner = x.RenewalOwner == null ? null : x.RenewalOwner.DisplayName, RenewalOwnerUserId = x.RenewalOwnerUserId,
            Holders = x.Assignments.Where(a => a.ReturnedOn == null).Select(a => a.User != null ? a.User.DisplayName : a.HolderName!).ToList(),
            Cost = x.Cost, Price = x.Price, CurrencyCode = x.CurrencyCode, BillingFrequency = x.BillingFrequency,
            RenewalRequired = x.RenewalRequired, RenewalStatus = x.RenewalStatus, PurchaseDate = x.PurchaseDate, ActivationDate = x.ActivationDate, ExpirationDate = x.ExpirationDate,
            NextRenewalDate = x.NextRenewalDate, WarrantyExpiry = x.WarrantyExpiry, NoticeDays = x.NoticeDays, AutoRenew = x.AutoRenew, Model = x.Model, SerialNumber = x.SerialNumber,
            AssetTag = x.AssetTag, LicenseModelCode = x.LicenseModelCode, PurchasedSeats = x.PurchasedSeats, UnnamedSeatsInUse = x.UnnamedSeatsInUse,
            NamedSeats = x.Kind == InventoryKind.Software ? x.Assignments.Count(a => a.ReturnedOn == null) : 0, SetupSteps = x.SetupSteps, ArchivedAt = x.ArchivedAt
        }).ToListAsync(ct);
        if (db is not null)
        {
            var teamIds = rows.Where(r => r.TechnicalTeamId != null).Select(r => r.TechnicalTeamId!.Value).Distinct().ToList();
            var teams = await db.Teams.AsNoTracking().Where(t => teamIds.Contains(t.Id)).ToDictionaryAsync(t => t.Id, t => t.Name, ct);
            foreach (var r in rows) r.TechnicalTeam = r.TechnicalTeamId is { } t ? teams.GetValueOrDefault(t) : null;
        }
        return rows;
    }

    /// <summary>Renewal windows: overdue (action date passed), d7, d30, d60, d90 (exclusive bands), upcoming (0–90 days) and expired.</summary>
    public static bool InWindow(Fact x, string window, DateOnly today)
    {
        var days = x.Action is { } a ? a.DayNumber - today.DayNumber : (int?)null;
        return window switch
        {
            "overdue" => x.Tracked && days < 0,
            "d7" => x.Tracked && days is >= 0 and <= 7,
            "d30" => x.Tracked && days is >= 8 and <= 30,
            "d60" => x.Tracked && days is >= 31 and <= 60,
            "d90" => x.Tracked && days is >= 61 and <= 90,
            "upcoming" => x.Tracked && days is >= 0 and <= 90,
            "attention" => x.Tracked && days is <= 90,
            "expired" => Expired(x, today),
            _ => true
        };
    }

    /// <summary>An expired subscription: a licence, cloud service or IT service whose period has ended (or is marked Expired), not one being renewed late.</summary>
    public static bool Expired(Fact x, DateOnly today) => x.Kind != InventoryKind.Hardware && x.ArchivedAt is null
        && x.Status is not (InventoryStatus.Cancelled or InventoryStatus.Retired)
        && (x.Status == InventoryStatus.Expired || x.ExpirationDate < today && !(x.Tracked && x.Action >= today));

    private static object Row(Fact x, DateOnly today, bool fin) => new
    {
        x.Id, x.Ref, x.Name, x.Kind, x.TypeCode, x.CategoryCode, x.Status, x.Vendor, x.CountryCode, x.BranchCode, x.BeneficiaryDepartmentCode, x.RenewalOwner, x.TechnicalOwner,
        technicalTeam = x.TechnicalTeam, renewalStatus = InventoryRules.Effective(x.Item, today), x.AutoRenew, x.NoticeDays, dueDate = x.Due, actionDate = x.Action,
        noticeDeadline = InventoryRules.NoticeDeadline(x.Item), daysLeft = x.Action is { } a ? a.DayNumber - today.DayNumber : (int?)null, x.ExpirationDate,
        cost = fin ? x.Cost : null, price = fin ? x.Price : null, currencyCode = fin ? x.CurrencyCode : null, billingFrequency = fin ? x.BillingFrequency : null
    };

    public static void MapItInventoryInsightEndpoints(this RouteGroupBuilder api)
    {
        var g = api.MapGroup("/inventory").WithTags("Inventory");

        g.MapGet("/renewals", async (HttpRequest req, DateOnly? from, DateOnly? to, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.View);
            var today = InventoryEndpoints.Today(clock);
            var fin = InventoryEndpoints.Fin(me);
            var facts = (await FactsAsync(InventoryFilter.From(req).Apply(db.InventoryItems), ct, db))
                .Where(x => (from is null || x.Action >= from) && (to is null || x.Action <= to)).OrderBy(x => x.Action).ToList();
            List<object> Of(string w) => facts.Where(x => InWindow(x, w, today)).Select(x => Row(x, today, fin)).ToList();
            var since = from?.ToDateTime(TimeOnly.MinValue) ?? today.AddDays(-90).ToDateTime(TimeOnly.MinValue);
            var until = (to ?? today).AddDays(1).ToDateTime(TimeOnly.MinValue);
            var ids = facts.Select(x => x.Id).ToList();
            var completed = await db.InventoryRenewals.AsNoTracking().Where(r => ids.Contains(r.ItemId) && r.RenewedAt >= new DateTimeOffset(since, TimeSpan.Zero) && r.RenewedAt < new DateTimeOffset(until, TimeSpan.Zero))
                .OrderByDescending(r => r.RenewedAt).Select(r => new
                {
                    r.Id, r.ItemId, r.RenewedAt, renewedBy = r.RenewedBy == null ? null : r.RenewedBy.DisplayName, r.PreviousExpiration, r.NewExpiration, r.NewNextRenewal,
                    previousCost = fin ? r.PreviousCost : null, newCost = fin ? r.NewCost : null, previousPrice = fin ? r.PreviousPrice : null, newPrice = fin ? r.NewPrice : null,
                    currencyCode = fin ? r.CurrencyCode : null, r.Notes
                }).ToListAsync(ct);
            var names = facts.ToDictionary(x => x.Id, x => new { x.Ref, x.Name });
            return Results.Ok(new
            {
                today, expired = Of("expired"), overdue = Of("overdue"), d7 = Of("d7"), d30 = Of("d30"), d60 = Of("d60"), d90 = Of("d90"),
                completed = completed.Select(c => new { c.Id, c.ItemId, itemRef = names[c.ItemId].Ref, itemName = names[c.ItemId].Name, c.RenewedAt, c.renewedBy, c.PreviousExpiration, c.NewExpiration,
                    c.NewNextRenewal, c.previousCost, c.newCost, c.previousPrice, c.newPrice, c.currencyCode, c.Notes }),
                financialHidden = !fin
            });
        });

        g.MapGet("/overview", async (HttpRequest req, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.View);
            var today = InventoryEndpoints.Today(clock);
            var fin = InventoryEndpoints.Fin(me);
            var all = await FactsAsync(InventoryFilter.From(req).Apply(db.InventoryItems), ct, db);
            var lookups = await LabelsAsync(db, ct);
            var hardware = all.Where(x => x.Kind == InventoryKind.Hardware).ToList();
            var software = all.Where(x => x.Kind == InventoryKind.Software).ToList();
            List<object> Count(IEnumerable<Fact> src, Func<Fact, IEnumerable<string?>> key, string list) => src.SelectMany(x => key(x).DefaultIfEmpty(null).Select(k => k ?? ""))
                .GroupBy(k => k).OrderByDescending(gr => gr.Count()).Select(gr => (object)new { key = gr.Key, label = gr.Key == "" ? "Not recorded" : lookups.Label(list, gr.Key), value = gr.Count() }).ToList();
            object Money(Func<Fact, decimal?> amount) => all.Where(x => !x.Ended && amount(x) is not null && x.CurrencyCode is not null).GroupBy(x => x.CurrencyCode!).OrderBy(gr => gr.Key)
                .Select(gr => new { currency = gr.Key, amount = decimal.Round(gr.Sum(x => amount(x)!.Value), 2), records = gr.Count() }).ToList();
            return Results.Ok(new
            {
                today,
                kpis = new
                {
                    total = all.Count,
                    hardware = hardware.Count, hardwareUnits = hardware.Sum(x => x.Quantity),
                    software = software.Count, seatsPurchased = software.Sum(x => x.PurchasedSeats ?? 0), seatsAssigned = software.Sum(x => x.Seats.Assigned),
                    cloud = all.Count(x => x.Kind == InventoryKind.Cloud), services = all.Count(x => x.Kind == InventoryKind.Service),
                    active = all.Count(x => InventoryRules.InUse.Contains(x.Status)),
                    availableHardware = hardware.Count(x => x.Status == InventoryStatus.Available), availableHardwareUnits = hardware.Where(x => x.Status == InventoryStatus.Available).Sum(x => x.Quantity),
                    assignedHardware = hardware.Count(x => x.Status == InventoryStatus.Assigned),
                    underMaintenance = all.Count(x => x.Status == InventoryStatus.UnderMaintenance),
                    expired = all.Count(x => Expired(x, today)), upcomingRenewals = all.Count(x => InWindow(x, "upcoming", today)), overdueRenewals = all.Count(x => InWindow(x, "overdue", today)),
                    withoutTechnicalOwner = all.Count(x => !x.Ended && x.TechnicalOwnerUserId is null && x.TechnicalTeamId is null),
                    withoutRenewalOwner = all.Count(x => x.Tracked && x.RenewalOwnerUserId is null)
                },
                costs = fin ? new
                {
                    oneTime = Money(x => x.BillingFrequency == BillingFrequency.OneTime ? x.Cost : null),
                    monthly = Money(x => InventoryRules.Monthly(x.Cost, x.BillingFrequency)),
                    annual = Money(x => InventoryRules.Annual(x.Cost, x.BillingFrequency)),
                    monthlyPrice = Money(x => InventoryRules.Monthly(x.Price, x.BillingFrequency)),
                    excluded = all.Count(x => !x.Ended && x.Cost is not null && x.BillingFrequency == BillingFrequency.Other)
                } : null,
                charts = new
                {
                    byKind = Enum.GetValues<InventoryKind>().Select(k => new { key = k.ToString(), label = InventoryRules.Label(k), value = all.Count(x => x.Kind == k) }),
                    byStatus = all.GroupBy(x => x.Status).OrderByDescending(gr => gr.Count()).Select(gr => new { key = gr.Key.ToString(), label = InventoryRules.Label(gr.Key), value = gr.Count() }),
                    byCountry = Count(all, x => [x.CountryCode], LookupLists.InventoryCountry),
                    byBranch = Count(all, x => [x.BranchCode], LookupLists.InventoryBranch),
                    byDepartment = Count(all, x => x.OtherDepartments.Prepend(x.BeneficiaryDepartmentCode).Where(d => d != null).Distinct(), LookupLists.Department),
                    renewals = new[] { "overdue", "d7", "d30", "d60", "d90" }.Select(w => new { key = w, label = WindowLabel(w), value = all.Count(x => InWindow(x, w, today)) }),
                    licenses = software.Where(x => x.PurchasedSeats is > 0 && !x.Ended).Select(x => new { x.Id, x.Ref, x.Name, purchased = x.PurchasedSeats!.Value, assigned = x.Seats.Assigned, available = x.Seats.Available })
                        .OrderByDescending(x => (double)x.assigned / x.purchased).Take(12)
                }
            });
        });

        g.MapGet("/reports/{key}", async (string key, HttpRequest req, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.View);
            var report = await BuildAsync(key, req, db, me, clock, ct);
            return Results.Ok(new { report.Key, report.Title, report.Columns, report.Rows, financialHidden = !InventoryEndpoints.Fin(me) });
        });

        g.MapGet("/reports/{key}/export", async (string key, string? format, HttpRequest req, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Export);
            var report = await BuildAsync(key, req, db, me, clock, ct);
            var now = clock.GetUtcNow();
            var filters = string.Join("; ", req.Query.Where(q => q.Key is not ("format")).Select(q => $"{q.Key}={q.Value}"));
            await db.AuditActionAsync("Export", "InventoryReport", null, report.Title, null, null, new { report = key, filters, rows = report.Rows.Count, format = format ?? "xlsx" }, ct);
            db.ExportLogs.Add(new ExportLog { UserId = me.UserId ?? 0, Report = "inventory-" + key, Filters = filters.Length == 0 ? "none" : filters[..Math.Min(filters.Length, 2000)], RowCount = report.Rows.Count, At = now });
            await db.SaveChangesAsync(ct);
            if (string.Equals(format, "csv", StringComparison.OrdinalIgnoreCase))
            {
                var columns = report.Columns.Select((c, n) => new CsvColumn<IReadOnlyList<object?>>(c, c, r => r[n])).ToList();
                var zone = Zones.Find(me.TimeZone) ?? TimeZoneInfo.Utc;
                return Results.File(Csv.Build(report.Title, me.DisplayName, filters, zone, now, columns, report.Rows), "text/csv; charset=utf-8", Csv.FileName("inventory-" + key, now));
            }
            var bytes = Xlsx.Build([new XlsxSheet(report.Title.Length > 31 ? report.Title[..31] : report.Title, report.Columns, report.Rows),
                new XlsxSheet("About", null, [["Report", report.Title], ["Generated", now.UtcDateTime.ToString("yyyy-MM-dd HH:mm") + " UTC"], ["Filters", filters.Length == 0 ? "none" : filters],
                    ["Note", "Recorded inventory information. Cost and price are informational amounts per billing period, never added across currencies; not accounting or invoicing."]])]);
            return Results.File(bytes, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", $"tio-hub-inventory-{key}-{now.UtcDateTime:yyyyMMdd-HHmm}.xlsx");
        });
    }

    public static string WindowLabel(string w) => w switch
    {
        "overdue" => "Overdue", "d7" => "Within 7 days", "d30" => "8–30 days", "d60" => "31–60 days", "d90" => "61–90 days", "expired" => "Expired", _ => w
    };

    public sealed record Report(string Key, string Title, IReadOnlyList<string> Columns, IReadOnlyList<IReadOnlyList<object?>> Rows);

    /// <summary>Labels of the inventory lists, so reports show "Saudi Arabia" rather than "SA".</summary>
    public sealed class Labels(List<LookupValue> values)
    {
        public string Label(string list, string? code) => code is null ? "" : values.FirstOrDefault(v => v.ListName == list && v.Code == code)?.Label ?? code;
    }
    public static async Task<Labels> LabelsAsync(HubDbContext db, CancellationToken ct) => new(await db.LookupValues.AsNoTracking().ToListAsync(ct));

    public static readonly (string Key, string Title, string Group)[] Catalog =
    [
        ("register", "Inventory register", "Inventory"),
        ("by-type", "Inventory by type and category", "Inventory"),
        ("by-country", "Inventory by country", "Location"),
        ("by-branch", "Inventory by branch", "Location"),
        ("by-department", "Inventory by department", "Ownership"),
        ("by-employee", "Inventory by assigned employee", "Ownership"),
        ("by-customer", "Inventory by beneficiary customer", "Ownership"),
        ("by-technical-owner", "Inventory by technical owner", "Ownership"),
        ("by-vendor", "Inventory by vendor", "Inventory"),
        ("unassigned-hardware", "Unassigned hardware", "Hardware"),
        ("warranty", "Hardware warranty expiration", "Hardware"),
        ("setup", "Hardware setup checklist", "Hardware"),
        ("license-utilization", "Software license utilization", "Software"),
        ("upcoming-renewals", "Upcoming renewals", "Renewals"),
        ("expired", "Expired subscriptions", "Renewals"),
        ("renewal-history", "Renewal history", "Renewals")
    ];

    public static async Task<Report> BuildAsync(string key, HttpRequest req, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct)
    {
        var entry = Catalog.FirstOrDefault(c => c.Key == key);
        if (entry.Key is null) throw new NotFoundException("The inventory report");
        var today = InventoryEndpoints.Today(clock);
        var fin = InventoryEndpoints.Fin(me);
        var l = await LabelsAsync(db, ct);
        var facts = await FactsAsync(InventoryFilter.From(req).Apply(db.InventoryItems), ct, db);
        var clientIds = facts.SelectMany(f => f.OtherClientIds.Append(f.BeneficiaryClientId ?? 0)).Distinct().ToList();
        var clients = await db.Clients.AsNoTracking().Where(c => clientIds.Contains(c.Id)).ToDictionaryAsync(c => c.Id, c => c.Code + " · " + c.Name, ct);
        string ClientName(long id) => clients.GetValueOrDefault(id, "(restricted client)");
        string Freq(BillingFrequency? f) => f is { } v ? InventoryRules.Label(v) : "";

        string[] baseCols = ["Inventory ID", "Asset name", "Type", "Category", "Vendor", "Country", "Branch", "Location", "Beneficiary department", "Holder", "Technical owner", "Renewal owner", "Status",
            "Quantity", "Serial number", "Next renewal / due", "Renewal status"];
        string[] moneyCols = fin ? ["Cost", "Price", "Currency", "Billing frequency"] : [];
        IReadOnlyList<object?> Base(Fact x) => [x.Ref, x.Name, l.Label(LookupLists.InventoryType, x.TypeCode), l.Label(LookupLists.InventoryCategory, x.CategoryCode), x.Vendor,
            l.Label(LookupLists.InventoryCountry, x.CountryCode), l.Label(LookupLists.InventoryBranch, x.BranchCode), x.LocationDetails, l.Label(LookupLists.Department, x.BeneficiaryDepartmentCode),
            string.Join(", ", x.Holders), x.TechnicalOwner ?? x.TechnicalTeam, x.RenewalOwner, InventoryRules.Label(x.Status), x.Quantity, x.SerialNumber, D(x.Due),
            InventoryRules.Label(InventoryRules.Effective(x.Item, today)),
            .. (fin ? new object?[] { x.Cost, x.Price, x.CurrencyCode, Freq(x.BillingFrequency) } : [])];
        Report Grouped(string groupHeader, Func<Fact, IEnumerable<string>> groups) =>
            new(key, entry.Title, [groupHeader, .. baseCols, .. moneyCols],
                facts.SelectMany(x => groups(x).DefaultIfEmpty("Not recorded").Select(gk => (gk, x))).OrderBy(p => p.gk == "Not recorded").ThenBy(p => p.gk).ThenBy(p => p.x.Ref)
                    .Select(p => (IReadOnlyList<object?>)[p.gk, .. Base(p.x)]).ToList());
        static IEnumerable<string> One(string? v) => string.IsNullOrEmpty(v) ? [] : [v];

        return key switch
        {
            "register" => new(key, entry.Title, [.. baseCols, .. moneyCols, "Purchase date", "Activation date", "Expiration date", "Model"],
                facts.OrderBy(x => x.Ref).Select(x => (IReadOnlyList<object?>)[.. Base(x), D(x.PurchaseDate), D(x.ActivationDate), D(x.ExpirationDate), x.Model]).ToList()),
            "by-type" => Grouped("Type / category", x => [$"{l.Label(LookupLists.InventoryType, x.TypeCode)} / {l.Label(LookupLists.InventoryCategory, x.CategoryCode)}"]),
            "by-country" => Grouped("Country", x => One(l.Label(LookupLists.InventoryCountry, x.CountryCode))),
            "by-branch" => Grouped("Branch", x => One(l.Label(LookupLists.InventoryBranch, x.BranchCode))),
            "by-department" => Grouped("Beneficiary department", x => x.OtherDepartments.Prepend(x.BeneficiaryDepartmentCode).Where(d => d != null).Distinct().Select(d => l.Label(LookupLists.Department, d))),
            "by-employee" => Grouped("Assigned employee", x => x.Holders),
            "by-customer" => Grouped("Beneficiary customer", x => x.OtherClientIds.Prepend(x.BeneficiaryClientId ?? 0).Where(c => c != 0).Distinct().Select(ClientName)),
            "by-technical-owner" => Grouped("Technical owner", x => One(x.TechnicalOwner).Concat(One(x.TechnicalTeam is null ? null : "Team: " + x.TechnicalTeam))),
            "by-vendor" => Grouped("Vendor", x => One(x.Vendor)),
            "unassigned-hardware" => new(key, entry.Title, [.. baseCols, .. moneyCols],
                facts.Where(x => x.Kind == InventoryKind.Hardware && !x.Ended && !x.HasHolder && x.Status is InventoryStatus.Available or InventoryStatus.UnderMaintenance or InventoryStatus.Ordered or InventoryStatus.Planned)
                    .OrderBy(x => x.Ref).Select(Base).ToList()),
            "warranty" => new(key, entry.Title, ["Inventory ID", "Asset name", "Model", "Serial number", "Holder", "Country", "Branch", "Status", "Warranty expiry", "Days left"],
                facts.Where(x => x.Kind == InventoryKind.Hardware && x.WarrantyExpiry is not null && !x.Ended).OrderBy(x => x.WarrantyExpiry)
                    .Select(x => (IReadOnlyList<object?>)[x.Ref, x.Name, x.Model, x.SerialNumber, string.Join(", ", x.Holders), l.Label(LookupLists.InventoryCountry, x.CountryCode),
                        l.Label(LookupLists.InventoryBranch, x.BranchCode), InventoryRules.Label(x.Status), D(x.WarrantyExpiry), x.WarrantyExpiry!.Value.DayNumber - today.DayNumber]).ToList()),
            "setup" => await SetupAsync(),
            "license-utilization" => new(key, entry.Title, ["Inventory ID", "Licence", "Vendor", "Licence model", "Purchased seats", "Seats in use", "Available seats", "Utilization %", "Status", "Next renewal / due", .. moneyCols],
                facts.Where(x => x.Kind == InventoryKind.Software).OrderBy(x => x.Name).Select(x => (IReadOnlyList<object?>)[x.Ref, x.Name, x.Vendor, l.Label(LookupLists.LicenseModel, x.LicenseModelCode),
                    x.PurchasedSeats, x.Seats.Assigned, x.Seats.Available, x.PurchasedSeats is > 0 ? Math.Round(100m * x.Seats.Assigned / x.PurchasedSeats.Value, 1) : null,
                    InventoryRules.Label(x.Status), D(x.Due), .. (fin ? new object?[] { x.Cost, x.Price, x.CurrencyCode, Freq(x.BillingFrequency) } : [])]).ToList()),
            "upcoming-renewals" => new(key, entry.Title, ["Window", "Action date", "Notice deadline", "Days left", .. baseCols, .. moneyCols],
                facts.Where(x => InWindow(x, "attention", today)).OrderBy(x => x.Action).Select(x => (IReadOnlyList<object?>)[
                    WindowLabel(new[] { "overdue", "d7", "d30", "d60", "d90" }.First(w => InWindow(x, w, today))), D(x.Action), D(InventoryRules.NoticeDeadline(x.Item)),
                    x.Action!.Value.DayNumber - today.DayNumber, .. Base(x)]).ToList()),
            "expired" => new(key, entry.Title, ["Expired on", .. baseCols, .. moneyCols],
                facts.Where(x => Expired(x, today)).OrderBy(x => x.ExpirationDate).Select(x => (IReadOnlyList<object?>)[D(x.ExpirationDate), .. Base(x)]).ToList()),
            "renewal-history" => await HistoryAsync(),
            _ => throw new NotFoundException("The inventory report")
        };

        async Task<Report> SetupAsync()
        {
            var steps = await db.LookupValues.AsNoTracking().Where(v => v.ListName == LookupLists.SetupStep).OrderBy(v => v.SortOrder).ToListAsync(ct);
            var hw = facts.Where(x => x.Kind == InventoryKind.Hardware && !x.Ended).OrderBy(x => x.Ref).ToList();
            return new(key, entry.Title, ["Inventory ID", "Asset name", "Model", "Serial number", "Holder", "Branch", .. steps.Select(s => s.Label), "Steps done"],
                hw.Select(x =>
                {
                    var done = InventoryRules.SplitSteps(x.SetupSteps);
                    return (IReadOnlyList<object?>)[x.Ref, x.Name, x.Model, x.SerialNumber, string.Join(", ", x.Holders), l.Label(LookupLists.InventoryBranch, x.BranchCode),
                        .. steps.Select(s => (object?)(done.Contains(s.Code) ? "Done" : "")), $"{steps.Count(s => done.Contains(s.Code))} of {steps.Count}"];
                }).ToList());
        }

        async Task<Report> HistoryAsync()
        {
            var ids = facts.Select(f => f.Id).ToList();
            var byId = facts.ToDictionary(f => f.Id);
            var rows = await db.InventoryRenewals.AsNoTracking().Where(r => ids.Contains(r.ItemId)).OrderByDescending(r => r.RenewedAt)
                .Select(r => new { r.ItemId, r.RenewedAt, by = r.RenewedBy == null ? null : r.RenewedBy.DisplayName, r.PreviousExpiration, r.NewStart, r.NewExpiration, r.NewNextRenewal,
                    r.PreviousCost, r.NewCost, r.PreviousPrice, r.NewPrice, r.CurrencyCode, r.Notes }).ToListAsync(ct);
            return new(key, entry.Title, ["Inventory ID", "Asset name", "Renewed on", "Renewed by", "Previous expiration", "New start", "New expiration", "Next renewal",
                    .. (fin ? new[] { "Previous cost", "New cost", "Previous price", "New price", "Currency" } : []), "Notes"],
                rows.Select(r => (IReadOnlyList<object?>)[byId[r.ItemId].Ref, byId[r.ItemId].Name, r.RenewedAt, r.by, D(r.PreviousExpiration), D(r.NewStart), D(r.NewExpiration), D(r.NewNextRenewal),
                    .. (fin ? new object?[] { r.PreviousCost, r.NewCost, r.PreviousPrice, r.NewPrice, r.CurrencyCode } : []), r.Notes]).ToList());
        }
    }

    private static string? D(DateOnly? d) => d?.ToString("yyyy-MM-dd");
}
