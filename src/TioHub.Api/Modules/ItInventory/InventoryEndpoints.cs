using System.Linq.Expressions;
using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using TioHub.Api.Common;
using TioHub.Api.Data;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Modules.Shared;
using TioHub.Api.Security;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>Filters shared by the list, reports, renewals page and overview.</summary>
public sealed record InventoryFilter(InventoryKind? Kind = null, string? Type = null, string? Category = null, InventoryStatus? Status = null, string? Country = null, string? Branch = null,
    long? VendorId = null, string? Department = null, long? TechnicalOwnerId = null, long? TechnicalTeamId = null, long? RenewalOwnerId = null, long? HolderUserId = null,
    string? Holder = null, long? ClientId = null, string? MissingStep = null, string? Q = null, bool Archived = false)
{
    public static InventoryFilter From(HttpRequest r)
    {
        string? S(string k) => Text.Clean(r.Query[k].ToString());
        long? L(string k) => long.TryParse(r.Query[k], out var v) ? v : null;
        return new(Enum.TryParse<InventoryKind>(S("kind"), true, out var k) ? k : null, S("type"), S("category"),
            Enum.TryParse<InventoryStatus>(S("status"), true, out var st) ? st : null, S("country"), S("branch"), L("vendorId"), S("department"), L("technicalOwnerId"),
            L("technicalTeamId"), L("renewalOwnerId"), L("holderUserId"), S("holder"), L("clientId"), S("missingStep"), S("q"), S("archived") is "true" or "1");
    }

    public IQueryable<InventoryItem> Apply(IQueryable<InventoryItem> q)
    {
        if (Archived) q = q.IgnoreQueryFilters([HubDbContext.ArchiveFilter]).Where(x => x.ArchivedAt != null);
        if (Kind is { } k) q = q.Where(x => x.Kind == k);
        if (Type is not null) q = q.Where(x => x.TypeCode == Type);
        if (Category is not null) q = q.Where(x => x.CategoryCode == Category);
        if (Status is { } s) q = q.Where(x => x.Status == s);
        if (Country is not null) q = Country == "none" ? q.Where(x => x.CountryCode == null) : q.Where(x => x.CountryCode == Country);
        if (Branch is not null) q = Branch == "none" ? q.Where(x => x.BranchCode == null) : q.Where(x => x.BranchCode == Branch);
        if (VendorId is { } v) q = q.Where(x => x.VendorId == v);
        if (Department is not null) q = q.Where(x => x.BeneficiaryDepartmentCode == Department || x.Beneficiaries.Any(b => b.DepartmentCode == Department));
        if (TechnicalOwnerId is { } t) q = q.Where(x => x.TechnicalOwnerUserId == t);
        if (TechnicalTeamId is { } tt) q = q.Where(x => x.TechnicalTeamId == tt);
        if (RenewalOwnerId is { } ro) q = q.Where(x => x.RenewalOwnerUserId == ro);
        if (HolderUserId is { } h) q = q.Where(x => x.Assignments.Any(a => a.ReturnedOn == null && a.UserId == h));
        if (Holder is not null) q = q.Where(x => x.Assignments.Any(a => a.ReturnedOn == null && (a.HolderName != null && a.HolderName.Contains(Holder) || a.User != null && a.User.DisplayName.Contains(Holder))));
        if (ClientId is { } c) q = q.Where(x => x.BeneficiaryClientId == c || x.Beneficiaries.Any(b => b.ClientId == c));
        if (MissingStep is not null)
        {
            var token = ";" + MissingStep + ";";
            q = q.Where(x => x.Kind == InventoryKind.Hardware && (x.SetupSteps == null || !x.SetupSteps.Contains(token)));
        }
        if (Q is not null)
            q = q.Where(x => x.Name.Contains(Q) || x.Ref.Contains(Q) || (x.SerialNumber != null && x.SerialNumber.Contains(Q)) || (x.AssetTag != null && x.AssetTag.Contains(Q))
                || (x.Model != null && x.Model.Contains(Q)) || (x.Hostname != null && x.Hostname.Contains(Q)) || (x.ServerName != null && x.ServerName.Contains(Q))
                || (x.SubscriptionReference != null && x.SubscriptionReference.Contains(Q)) || (x.AssignedHolderName != null && x.AssignedHolderName.Contains(Q))
                || (x.AssignedUser != null && x.AssignedUser.DisplayName.Contains(Q)) || (x.Vendor != null && x.Vendor.Name.Contains(Q)));
        return q;
    }
}

/// <summary>A130: inventory records, assignments, renewals, activity, options and vendors. Every action checks its Inventory right.</summary>
public static class InventoryEndpoints
{
    public sealed class ItemInput
    {
        public string? Name { get; init; }
        public string? TypeCode { get; init; }
        public string? CategoryCode { get; init; }
        public string? Description { get; init; }
        public long? VendorId { get; init; }
        public InventoryStatus? Status { get; init; }
        public string? CriticalityCode { get; init; }
        public int? Quantity { get; init; }
        public bool? IsSerialized { get; init; }
        public DateOnly? PurchaseDate { get; init; }
        public DateOnly? ActivationDate { get; init; }
        public DateOnly? ExpirationDate { get; init; }
        public string? CountryCode { get; init; }
        public string? BranchCode { get; init; }
        public string? LocationDetails { get; init; }
        public long? PurchasedByUserId { get; init; }
        public string? PurchasingDepartmentCode { get; init; }
        public long? BusinessOwnerUserId { get; init; }
        public string? BusinessOwnerDepartmentCode { get; init; }
        public string? BeneficiaryDepartmentCode { get; init; }
        public long? BeneficiaryClientId { get; init; }
        public string[]? OtherBeneficiaryDepartments { get; init; }
        public long[]? OtherBeneficiaryClientIds { get; init; }
        public long? TechnicalOwnerUserId { get; init; }
        public long? TechnicalTeamId { get; init; }
        public long? RenewalOwnerUserId { get; init; }
        public long? ProductId { get; init; }
        public long? ProjectId { get; init; }
        public string? RelatedService { get; init; }
        public decimal? Cost { get; init; }
        public decimal? Price { get; init; }
        public string? CurrencyCode { get; init; }
        public BillingFrequency? BillingFrequency { get; init; }
        public bool? RenewalRequired { get; init; }
        public DateOnly? NextRenewalDate { get; init; }
        public BillingFrequency? RenewalFrequency { get; init; }
        public bool? AutoRenew { get; init; }
        public int? NoticeDays { get; init; }
        public string? RenewalNotes { get; init; }
        public string? Manufacturer { get; init; }
        public string? Model { get; init; }
        public string? SerialNumber { get; init; }
        public string? AssetTag { get; init; }
        public string? Specifications { get; init; }
        public string? Processor { get; init; }
        public string? Memory { get; init; }
        public string? StorageCapacity { get; init; }
        public string? StorageType { get; init; }
        public string? OperatingSystem { get; init; }
        public string? PhysicalCondition { get; init; }
        public DateOnly? WarrantyExpiry { get; init; }
        public string[]? SetupSteps { get; init; }
        public string? Publisher { get; init; }
        public string? LicenseModelCode { get; init; }
        public string? LicenseEdition { get; init; }
        public string? SubscriptionReference { get; init; }
        public int? PurchasedSeats { get; init; }
        public int? UnnamedSeatsInUse { get; init; }
        public string? PortalUrl { get; init; }
        public string? ServiceType { get; init; }
        public string? AccountReference { get; init; }
        public string? ServerName { get; init; }
        public string? Hostname { get; init; }
        public string? VirtualCpu { get; init; }
        public string? PublicIp { get; init; }
        public string? PrivateIp { get; init; }
        public string? HostingRegion { get; init; }
        public string? EnvironmentCode { get; init; }
        public string? BackupStatus { get; init; }
        public string? MonitoringStatus { get; init; }
        public string? SupportReference { get; init; }
        public string? ServiceReference { get; init; }
        public string? ContractReference { get; init; }
        public string? ServiceUrl { get; init; }
        public string? SupportContact { get; init; }
        public string? Notes { get; init; }
    }

    public sealed record StatusInput(InventoryStatus? Status, string? Note);
    public sealed record AssignInput(long? UserId, string? HolderName, DateOnly? On, string? Notes, string? CountryCode, string? BranchCode, string? LocationDetails, bool? UpdateLocation);
    public sealed record ReturnInput(DateOnly? On, string? Condition, string? Notes, InventoryStatus? Status);
    public sealed record ReassignInput(long? UserId, string? HolderName, DateOnly? On, string? Condition, string? Notes, string? CountryCode, string? BranchCode, string? LocationDetails, bool? UpdateLocation);
    public sealed record RenewInput(DateOnly? NewStart, DateOnly? NewExpiration, DateOnly? NextRenewal, decimal? Cost, decimal? Price, string? Notes);
    public sealed record RenewalStatusInput(RenewalStatus? Status, string? Note);
    public sealed record VendorInput(string? Name, string? ContactPerson, string? Email, string? Phone, string? Website, string? SupportPortal, string? Notes, bool? IsActive);

    public const decimal MaxAmount = 1_000_000_000_000m;
    public static readonly string[] FinancialFields = ["Cost", "Price", "PreviousCost", "PreviousPrice", "NewCost", "NewPrice"];
    public static readonly string[] AuditTypes = ["InventoryItem", "InventoryAssignment", "InventoryRenewal", "InventoryBeneficiary", "InventoryVendor"];

    internal static bool Fin(UserContext me) => me.HasRight(RightKeys.Inventory, RightKeys.FinancialView);
    internal static DateOnly Today(TimeProvider clock) => DateOnly.FromDateTime(clock.GetUtcNow().UtcDateTime);

    public static void MapItInventoryEndpoints(this RouteGroupBuilder api)
    {
        var g = api.MapGroup("/inventory").WithTags("Inventory");

        g.MapGet("/items", async (HttpRequest req, string? renewal, string? sort, int? page, int? pageSize, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.View);
            var f = InventoryFilter.From(req);
            var today = Today(clock);
            var query = f.Apply(db.InventoryItems.AsNoTracking());
            if (Text.Clean(renewal) is { } window)
            {
                var ids = (await InventoryInsights.FactsAsync(query, ct)).Where(x => InventoryInsights.InWindow(x, window, today)).Select(x => x.Id).ToList();
                query = query.Where(x => ids.Contains(x.Id));
            }
            var fin = Fin(me);
            var keys = new Dictionary<string, Expression<Func<InventoryItem, object?>>>
            {
                ["ref"] = x => x.Id, ["name"] = x => x.Name, ["type"] = x => x.TypeCode, ["category"] = x => x.CategoryCode, ["vendor"] = x => x.Vendor!.Name,
                ["country"] = x => x.CountryCode, ["branch"] = x => x.BranchCode, ["department"] = x => x.BeneficiaryDepartmentCode,
                ["holder"] = x => x.AssignedUser != null ? x.AssignedUser.DisplayName : x.AssignedHolderName, ["technicalOwner"] = x => x.TechnicalOwner!.DisplayName,
                ["cost"] = x => fin ? x.Cost : null, ["price"] = x => fin ? x.Price : null, ["currency"] = x => x.CurrencyCode, ["frequency"] = x => x.BillingFrequency,
                ["due"] = x => x.NextRenewalDate ?? x.ExpirationDate, ["status"] = x => x.Status, ["created"] = x => x.CreatedAt
            };
            var paged = await query.SortBy(sort, keys, "-ref").Select(x => new ListRow
            {
                Id = x.Id, Ref = x.Ref, Name = x.Name, Kind = x.Kind, TypeCode = x.TypeCode, CategoryCode = x.CategoryCode, VendorId = x.VendorId, Vendor = x.Vendor == null ? null : x.Vendor.Name,
                CountryCode = x.CountryCode, BranchCode = x.BranchCode, BeneficiaryDepartmentCode = x.BeneficiaryDepartmentCode,
                Holder = x.AssignedUser != null ? x.AssignedUser.DisplayName : x.AssignedHolderName, HolderUserId = x.AssignedUserId,
                NamedSeats = x.Kind == InventoryKind.Software ? x.Assignments.Count(a => a.ReturnedOn == null) : 0, PurchasedSeats = x.PurchasedSeats, UnnamedSeatsInUse = x.UnnamedSeatsInUse,
                TechnicalOwner = x.TechnicalOwner == null ? null : x.TechnicalOwner.DisplayName, TechnicalTeam = db.Teams.Where(t => t.Id == x.TechnicalTeamId).Select(t => t.Name).FirstOrDefault(),
                Cost = fin ? x.Cost : null, Price = fin ? x.Price : null, CurrencyCode = fin ? x.CurrencyCode : null, BillingFrequency = fin ? x.BillingFrequency : null,
                Status = x.Status, Quantity = x.Quantity, SerialNumber = x.SerialNumber, Model = x.Model,
                RenewalRequired = x.RenewalRequired, RenewalStatus = x.RenewalStatus, NextRenewalDate = x.NextRenewalDate, ExpirationDate = x.ExpirationDate, WarrantyExpiry = x.WarrantyExpiry,
                NoticeDays = x.NoticeDays, ArchivedAt = x.ArchivedAt
            }).ToPagedAsync(PageQuery.From(page, pageSize), ct);
            foreach (var r in paged.Items) r.Complete(today);
            return Results.Ok(new { paged.Items, paged.Page, paged.PageSize, paged.TotalCount, financialHidden = !fin });
        });

        g.MapGet("/items/{id:long}", async (long id, HttpContext ctx, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.DetailsView);
            var x = await db.InventoryItems.AsNoTracking().IgnoreQueryFilters([HubDbContext.ArchiveFilter])
                .Include(i => i.Vendor).Include(i => i.PurchasedBy).Include(i => i.BusinessOwner).Include(i => i.TechnicalOwner).Include(i => i.RenewalOwner).Include(i => i.AssignedUser)
                .Include(i => i.Beneficiaries).FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            var fin = Fin(me);
            var today = Today(clock);
            var assignments = await db.InventoryAssignments.AsNoTracking().Where(a => a.ItemId == id).OrderByDescending(a => a.ReturnedOn == null).ThenByDescending(a => a.AssignedOn).ThenByDescending(a => a.Id)
                .Select(a => new
                {
                    a.Id, a.UserId, holder = a.User != null ? a.User.DisplayName : a.HolderName, holderIsUser = a.UserId != null, a.AssignedOn, assignedBy = a.AssignedBy == null ? null : a.AssignedBy.DisplayName,
                    a.ReturnedOn, returnedBy = a.ReturnedBy == null ? null : a.ReturnedBy.DisplayName, a.ConditionOnReturn, a.Notes, open = a.ReturnedOn == null
                }).ToListAsync(ct);
            var canRenew = me.HasRight(RightKeys.Inventory, RightKeys.Renew);
            var renewals = await db.InventoryRenewals.AsNoTracking().Where(r => r.ItemId == id).OrderByDescending(r => r.RenewedAt)
                .Select(r => new
                {
                    r.Id, r.RenewedAt, renewedBy = r.RenewedBy == null ? null : r.RenewedBy.DisplayName, r.PreviousStart, r.PreviousExpiration, r.PreviousNextRenewal, r.NewStart, r.NewExpiration, r.NewNextRenewal,
                    previousCost = fin ? r.PreviousCost : null, previousPrice = fin ? r.PreviousPrice : null, newCost = fin ? r.NewCost : null, newPrice = fin ? r.NewPrice : null,
                    currencyCode = fin ? r.CurrencyCode : null, r.Notes
                }).ToListAsync(ct);
            var team = x.TechnicalTeamId is null ? null : await db.Teams.AsNoTracking().Where(t => t.Id == x.TechnicalTeamId).Select(t => new { t.Id, t.Name }).FirstOrDefaultAsync(ct);
            var clientIds = x.Beneficiaries.Where(b => b.ClientId != null).Select(b => b.ClientId!.Value).Append(x.BeneficiaryClientId ?? 0).ToList();
            var clients = await db.Clients.AsNoTracking().Where(c => clientIds.Contains(c.Id)).Select(c => new { c.Id, c.Code, c.Name }).ToListAsync(ct);
            object? Client(long? cid) => cid is null ? null : (object?)clients.FirstOrDefault(c => c.Id == cid) ?? new { Id = cid.Value, Code = "(restricted)", Name = "Client outside your access" };
            var product = x.ProductId is null ? null : await db.Products.AsNoTracking().Where(p => p.Id == x.ProductId).Select(p => new { p.Id, p.Code, p.Name }).FirstOrDefaultAsync(ct);
            var project = x.ProjectId is null ? null : await db.Projects.AsNoTracking().Where(p => p.Id == x.ProjectId).Select(p => new { p.Id, p.Code, p.Name }).FirstOrDefaultAsync(ct);
            var named = assignments.Count(a => a.open);
            var (assignedSeats, availableSeats) = InventoryRules.Seats(x.PurchasedSeats, x.UnnamedSeatsInUse, named);
            var archived = x.ArchivedAt is not null;
            var ended = InventoryRules.Ended.Contains(x.Status);
            var assignable = InventoryRules.Assignable(x) && !archived && !ended;
            var openHardware = x.Kind == InventoryKind.Hardware ? assignments.FirstOrDefault(a => a.open) : null;
            return ctx.WithETag(x, new
            {
                x.Id, x.Ref, x.Name, x.Kind, x.TypeCode, x.CategoryCode, x.Description, vendor = x.Vendor == null ? null : new { x.Vendor.Id, x.Vendor.Name, x.Vendor.ContactPerson, x.Vendor.Email, x.Vendor.Phone, x.Vendor.Website, x.Vendor.SupportPortal },
                x.Status, x.CriticalityCode, x.Quantity, x.IsSerialized, x.PurchaseDate, x.ActivationDate, x.ExpirationDate, x.CountryCode, x.BranchCode, x.LocationDetails,
                purchasedBy = Ref(x.PurchasedBy), x.PurchasingDepartmentCode, businessOwner = Ref(x.BusinessOwner), x.BusinessOwnerDepartmentCode, x.BeneficiaryDepartmentCode,
                beneficiaryClient = Client(x.BeneficiaryClientId),
                otherBeneficiaryDepartments = x.Beneficiaries.Where(b => b.DepartmentCode != null).Select(b => b.DepartmentCode!).ToList(),
                otherBeneficiaryClients = x.Beneficiaries.Where(b => b.ClientId != null).Select(b => Client(b.ClientId)).ToList(),
                holder = x.AssignedUser != null ? x.AssignedUser.DisplayName : x.AssignedHolderName, holderUserId = x.AssignedUserId,
                technicalOwner = Ref(x.TechnicalOwner), technicalTeam = team, renewalOwner = Ref(x.RenewalOwner), product, project, x.RelatedService,
                cost = fin ? x.Cost : null, price = fin ? x.Price : null, currencyCode = fin ? x.CurrencyCode : null, billingFrequency = fin ? x.BillingFrequency : null, financialHidden = !fin,
                x.RenewalRequired, x.NextRenewalDate, x.RenewalFrequency, x.AutoRenew, x.NoticeDays, storedRenewalStatus = x.RenewalStatus, renewalStatus = InventoryRules.Effective(x, today),
                x.RenewalNotes, dueDate = InventoryRules.DueDate(x), noticeDeadline = InventoryRules.NoticeDeadline(x), actionDate = InventoryRules.ActionDate(x),
                daysLeft = InventoryRules.ActionDate(x) is { } ad ? ad.DayNumber - today.DayNumber : (int?)null,
                x.Manufacturer, x.Model, x.SerialNumber, x.AssetTag, x.Specifications, x.Processor, x.Memory, x.StorageCapacity, x.StorageType, x.OperatingSystem, x.PhysicalCondition, x.WarrantyExpiry,
                setupSteps = InventoryRules.SplitSteps(x.SetupSteps),
                x.Publisher, x.LicenseModelCode, x.LicenseEdition, x.SubscriptionReference, x.PurchasedSeats, x.UnnamedSeatsInUse, namedSeats = named, assignedSeats, availableSeats, x.PortalUrl,
                x.ServiceType, x.AccountReference, x.ServerName, x.Hostname, x.VirtualCpu, x.PublicIp, x.PrivateIp, x.HostingRegion, x.EnvironmentCode, x.BackupStatus, x.MonitoringStatus, x.SupportReference,
                x.ServiceReference, x.ContractReference, x.ServiceUrl, x.SupportContact, x.Notes, x.ArchivedAt, x.ArchiveReason, x.CreatedAt, x.UpdatedAt,
                createdBy = await NameAsync(db, x.CreatedById, ct), updatedBy = await NameAsync(db, x.UpdatedById, ct),
                assignments, renewals = canRenew || me.HasRight(RightKeys.Inventory, RightKeys.DetailsView) ? renewals : [],
                statuses = InventoryRules.Statuses[x.Kind].Where(s => s != InventoryStatus.Assigned).ToArray(),
                permissions = new
                {
                    canEdit = !archived && me.HasRight(RightKeys.Inventory, RightKeys.Maintain),
                    canAssign = assignable && me.HasRight(RightKeys.Inventory, RightKeys.Coordinate) && (x.Kind == InventoryKind.Software ? availableSeats is null or > 0 || InventoryRules.UnlimitedModel(x.LicenseModelCode) : openHardware is null),
                    canReassign = assignable && openHardware is not null && me.HasRight(RightKeys.Inventory, RightKeys.Coordinate),
                    canReturn = !archived && named > 0 && me.HasRight(RightKeys.Inventory, RightKeys.Coordinate),
                    canRenew = !archived && x.RenewalRequired && canRenew,
                    canArchive = !archived && me.HasRight(RightKeys.Inventory, RightKeys.ArchiveRestore),
                    canRestore = archived && me.HasRight(RightKeys.Inventory, RightKeys.ArchiveRestore),
                    canHistory = me.HasRight(RightKeys.Inventory, RightKeys.HistoryView),
                    canSeeFinancial = fin
                }
            });
        });

        g.MapPost("/items", async (ItemInput input, HubDbContext db, UserContext me, LookupService lookups, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Create);
            var x = new InventoryItem();
            await ApplyAsync(x, input, null, db, me, lookups, ct);
            db.InventoryItems.Add(x);
            await SaveUniqueAsync(db, ct);
            return Results.Created($"/api/v1/inventory/items/{x.Id}", new { x.Id, x.Ref });
        });

        g.MapPut("/items/{id:long}", async (long id, ItemInput input, HttpContext ctx, HubDbContext db, UserContext me, LookupService lookups, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Maintain);
            var x = await db.InventoryItems.Include(i => i.Beneficiaries).FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            db.ExpectVersion(ctx, x);
            var snapshot = new InventoryItem { Kind = x.Kind, TypeCode = x.TypeCode, CategoryCode = x.CategoryCode, Status = x.Status, CriticalityCode = x.CriticalityCode, CountryCode = x.CountryCode,
                BranchCode = x.BranchCode, PurchasingDepartmentCode = x.PurchasingDepartmentCode, BusinessOwnerDepartmentCode = x.BusinessOwnerDepartmentCode, BeneficiaryDepartmentCode = x.BeneficiaryDepartmentCode,
                CurrencyCode = x.CurrencyCode, LicenseModelCode = x.LicenseModelCode, EnvironmentCode = x.EnvironmentCode, PurchasedByUserId = x.PurchasedByUserId, BusinessOwnerUserId = x.BusinessOwnerUserId,
                TechnicalOwnerUserId = x.TechnicalOwnerUserId, RenewalOwnerUserId = x.RenewalOwnerUserId, VendorId = x.VendorId, TechnicalTeamId = x.TechnicalTeamId, BeneficiaryClientId = x.BeneficiaryClientId,
                ProductId = x.ProductId, ProjectId = x.ProjectId, Cost = x.Cost, Price = x.Price, BillingFrequency = x.BillingFrequency, AssignedUserId = x.AssignedUserId, AssignedHolderName = x.AssignedHolderName,
                RenewalStatus = x.RenewalStatus, RenewalRequired = x.RenewalRequired, SetupSteps = x.SetupSteps, Beneficiaries = [.. x.Beneficiaries] };
            await ApplyAsync(x, input, snapshot, db, me, lookups, ct);
            await SaveUniqueAsync(db, ct);
            return Results.NoContent();
        });

        g.MapPost("/items/{id:long}/status", async (long id, StatusInput input, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Maintain);
            var x = await db.InventoryItems.FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            var check = new Check().When(input.Status is null, "status", "Select the new status.").Text("note", input.Note, 1000, "Note");
            if (input.Status is { } s) CheckStatus(check, x, s, x.Status);
            check.ThrowIfAny();
            x.Status = input.Status!.Value;
            db.AuditReason = Text.Clean(input.Note);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        g.MapPost("/items/{id:long}/archive", async (long id, ArchiveInput input, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.ArchiveRestore);
            var x = await db.InventoryItems.FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            var reason = Rules.RequireReason(input.Reason);
            if (await db.InventoryAssignments.AnyAsync(a => a.ItemId == id && a.ReturnedOn == null, ct))
                throw new ValidationException("reason", "Return the item from its holders before archiving it, so the assignment history stays complete.");
            Rules.Archive(x, me, clock.GetUtcNow(), reason);
            db.AuditReason = reason;
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        g.MapPost("/items/{id:long}/restore", async (long id, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.ArchiveRestore);
            var x = await db.InventoryItems.IgnoreQueryFilters([HubDbContext.ArchiveFilter]).FirstOrDefaultAsync(i => i.Id == id && i.ArchivedAt != null, ct)
                ?? throw new NotFoundException("The archived inventory item");
            if (x.SerialNumber is not null && await db.InventoryItems.AnyAsync(i => i.SerialNumber == x.SerialNumber, ct))
                throw new ConflictException("Another active record has this serial number. Archive or correct it first.");
            if (x.AssetTag is not null && await db.InventoryItems.AnyAsync(i => i.AssetTag == x.AssetTag, ct))
                throw new ConflictException("Another active record has this asset tag. Archive or correct it first.");
            Rules.Restore(x);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // ---- assignments ----
        g.MapPost("/items/{id:long}/assign", async (long id, AssignInput input, HubDbContext db, UserContext me, LookupService lookups, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Coordinate);
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            await LockAsync(db, id, ct);
            var x = await db.InventoryItems.FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            var check = new Check();
            var (userId, name) = await HolderAsync(check, input.UserId, input.HolderName, db, ct);
            var on = input.On ?? Today(clock);
            check.Text("notes", input.Notes, 1000, "Notes").When(on > Today(clock).AddDays(1), "on", "The assignment date cannot be in the future.");
            await CheckAssignableAsync(check, x, userId, name, db, ct);
            if (input.UpdateLocation == true) await LocationAsync(check, x, input.CountryCode, input.BranchCode, input.LocationDetails, lookups, ct);
            check.ThrowIfAny();
            Open(db, x, userId, name, on, input.Notes, me);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        });

        g.MapPost("/items/{id:long}/reassign", async (long id, ReassignInput input, HubDbContext db, UserContext me, LookupService lookups, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Coordinate);
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            await LockAsync(db, id, ct);
            var x = await db.InventoryItems.FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            if (x.Kind != InventoryKind.Hardware) throw new ValidationException("userId", "Licence seats are reassigned by returning one seat and assigning another.");
            var current = await db.InventoryAssignments.FirstOrDefaultAsync(a => a.ItemId == id && a.ReturnedOn == null, ct)
                ?? throw new ValidationException("userId", "The item has no current holder. Use Assign.");
            var check = new Check();
            var (userId, name) = await HolderAsync(check, input.UserId, input.HolderName, db, ct);
            var on = input.On ?? Today(clock);
            check.Text("notes", input.Notes, 1000, "Notes").Text("condition", input.Condition, 200, "Condition")
                .When(on < current.AssignedOn, "on", "The reassignment cannot be before the current assignment began.")
                .When(on > Today(clock).AddDays(1), "on", "The date cannot be in the future.")
                .When(userId is not null && userId == current.UserId || name is not null && name == current.HolderName, "userId", "The item is already with this holder.");
            if (input.UpdateLocation == true) await LocationAsync(check, x, input.CountryCode, input.BranchCode, input.LocationDetails, lookups, ct);
            check.ThrowIfAny();
            Close(current, on, input.Condition, null, me);
            x.AssignedUserId = null; x.AssignedHolderName = null;
            Open(db, x, userId, name, on, input.Notes, me);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        });

        g.MapPost("/items/{id:long}/assignments/{assignmentId:long}/return", async (long id, long assignmentId, ReturnInput input, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Coordinate);
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            await LockAsync(db, id, ct);
            var x = await db.InventoryItems.IgnoreQueryFilters([HubDbContext.ArchiveFilter]).FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            var a = await db.InventoryAssignments.FirstOrDefaultAsync(z => z.Id == assignmentId && z.ItemId == id && z.ReturnedOn == null, ct) ?? throw new NotFoundException("The open assignment");
            var on = input.On ?? Today(clock);
            var check = new Check().Text("notes", input.Notes, 1000, "Notes").Text("condition", input.Condition, 200, "Condition")
                .When(on < a.AssignedOn, "on", "The return cannot be before the assignment began.").When(on > Today(clock).AddDays(1), "on", "The date cannot be in the future.");
            var next = x.Status;
            if (x.Kind == InventoryKind.Hardware)
            {
                next = input.Status ?? InventoryStatus.Available;
                if (next == InventoryStatus.Assigned) check.Add("status", "Choose the status after the return, for example Available.");
                else CheckStatus(check, x, next, x.Status, returning: true);
            }
            check.ThrowIfAny();
            Close(a, on, input.Condition, input.Notes, me);
            if (x.Kind == InventoryKind.Hardware)
            {
                x.AssignedUserId = null; x.AssignedHolderName = null; x.Status = next;
                if (Text.Clean(input.Condition) is { } c) x.PhysicalCondition = c;
            }
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.NoContent();
        });

        // ---- renewals ----
        g.MapPost("/items/{id:long}/renew", async (long id, RenewInput input, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Renew);
            var x = await db.InventoryItems.FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            var fin = Fin(me);
            var check = new Check().Text("notes", input.Notes, 2000, "Renewal notes")
                .When(!x.RenewalRequired, "newExpiration", "This item is not marked as needing renewal. Edit it and tick Renewal required first.")
                .When(input.NewExpiration is null, "newExpiration", "Enter the new expiration date.")
                .When(input.NewStart is not null && input.NewExpiration < input.NewStart, "newExpiration", "The new period cannot end before it starts.")
                .When(input.NextRenewal is not null && input.NewStart is not null && input.NextRenewal < input.NewStart, "nextRenewal", "The next renewal cannot be before the new period starts.")
                .When(InventoryRules.DueDate(x) is { } due && input.NewExpiration <= due && input.NextRenewal is null, "newExpiration", "The new expiration must be after the current one.");
            if (fin) CheckMoney(check, input.Cost, input.Price, x.CurrencyCode, x.BillingFrequency);
            else if (input.Cost is not null || input.Price is not null) check.Add("cost", "Changing cost or price needs the right to see cost and price.");
            check.ThrowIfAny();
            var useWarranty = x.Kind == InventoryKind.Hardware && x.ExpirationDate is null && x.NextRenewalDate is null && x.WarrantyExpiry is not null;
            var r = new InventoryRenewal
            {
                ItemId = id, RenewedAt = clock.GetUtcNow(), RenewedById = me.UserId, PreviousStart = x.ActivationDate, PreviousExpiration = useWarranty ? x.WarrantyExpiry : x.ExpirationDate,
                PreviousNextRenewal = x.NextRenewalDate, PreviousCost = x.Cost, PreviousPrice = x.Price, CurrencyCode = x.CurrencyCode, Notes = Text.Clean(input.Notes)
            };
            if (input.NewStart is { } start) x.ActivationDate = start;
            if (useWarranty) x.WarrantyExpiry = input.NewExpiration; else x.ExpirationDate = input.NewExpiration;
            x.NextRenewalDate = input.NextRenewal ?? (x.NextRenewalDate is null ? null : input.NewExpiration);
            if (fin && input.Cost is not null) x.Cost = input.Cost;
            if (fin && input.Price is not null) x.Price = input.Price;
            x.RenewalStatus = RenewalStatus.Renewed;
            if (x.Status == InventoryStatus.Expired) x.Status = InventoryStatus.Active;
            r.NewStart = x.ActivationDate; r.NewExpiration = input.NewExpiration; r.NewNextRenewal = x.NextRenewalDate; r.NewCost = x.Cost; r.NewPrice = x.Price;
            db.InventoryRenewals.Add(r);
            db.AuditReason = r.Notes ?? "Renewed";
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { renewalId = r.Id });
        });

        g.MapPost("/items/{id:long}/renewal-status", async (long id, RenewalStatusInput input, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Renew);
            var x = await db.InventoryItems.FirstOrDefaultAsync(i => i.Id == id, ct) ?? throw new NotFoundException("The inventory item");
            new Check().When(input.Status is not { } s || !InventoryRules.SettableRenewalStatuses.Contains(s), "status", "Choose Upcoming, Pending renewal, Renewed, Not renewing or Cancelled.")
                .When(!x.RenewalRequired, "status", "This item is not marked as needing renewal.").Text("note", input.Note, 2000, "Note").ThrowIfAny();
            x.RenewalStatus = input.Status!.Value;
            if (Text.Clean(input.Note) is { } note) x.RenewalNotes = note;
            db.AuditReason = Text.Clean(input.Note);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });

        // ---- activity: the item's audit history with its assignments, renewals, beneficiaries and files ----
        g.MapGet("/items/{id:long}/activity", async (long id, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.HistoryView);
            if (!await db.InventoryItems.IgnoreQueryFilters([HubDbContext.ArchiveFilter]).AnyAsync(i => i.Id == id, ct)) throw new NotFoundException("The inventory item");
            var assignmentIds = await db.InventoryAssignments.Where(a => a.ItemId == id).Select(a => a.Id).ToListAsync(ct);
            var renewalIds = await db.InventoryRenewals.Where(a => a.ItemId == id).Select(a => a.Id).ToListAsync(ct);
            var beneficiaryIds = await db.InventoryBeneficiaries.Where(a => a.ItemId == id).Select(a => a.Id).ToListAsync(ct);
            var fileIds = await db.Attachments.Where(a => a.RecordType == "InventoryItem" && a.RecordId == id || a.RecordType == "InventoryRenewal" && renewalIds.Contains(a.RecordId)).Select(a => a.Id).ToListAsync(ct);
            var rows = await db.AuditEntries.AsNoTracking().Where(a =>
                    a.EntityType == "InventoryItem" && a.EntityId == id
                    || a.EntityType == "InventoryAssignment" && assignmentIds.Contains(a.EntityId!.Value)
                    || a.EntityType == "InventoryRenewal" && renewalIds.Contains(a.EntityId!.Value)
                    || a.EntityType == "InventoryBeneficiary" && beneficiaryIds.Contains(a.EntityId!.Value)
                    || a.EntityType == "Attachment" && fileIds.Contains(a.EntityId!.Value))
                .OrderByDescending(a => a.At).ThenByDescending(a => a.Id).Take(500)
                .Select(a => new { a.Id, a.At, a.UserName, a.Action, a.EntityType, a.EntityId, a.EntityLabel, a.Reason, a.Changes }).ToListAsync(ct);
            var fin = Fin(me);
            return Results.Ok(rows.Select(a => new { a.Id, a.At, a.UserName, a.Action, a.EntityType, a.EntityId, a.EntityLabel, a.Reason, changes = MaskFinancial(a.Changes, fin) }));
        });

        // ---- options for the form and filters (names only) ----
        g.MapGet("/options", async (HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.View);
            var people = await db.Users.AsNoTracking().Where(u => u.IsActive).OrderBy(u => u.DisplayName).Select(u => new { u.Id, name = u.DisplayName, account = u.AccountName }).ToListAsync(ct);
            var teams = await db.Teams.AsNoTracking().Where(t => t.IsActive && t.ArchivedAt == null).OrderBy(t => t.Name).Select(t => new { t.Id, t.Name }).ToListAsync(ct);
            var vendors = await db.InventoryVendors.AsNoTracking().OrderBy(v => v.Name).Select(v => new { v.Id, v.Name, v.IsActive }).ToListAsync(ct);
            var clients = await db.Clients.AsNoTracking().OrderBy(c => c.Code).Select(c => new { c.Id, c.Code, c.Name }).ToListAsync(ct);
            var products = me.HasRight(RightKeys.Products, RightKeys.View)
                ? await db.Products.AsNoTracking().OrderBy(p => p.Code).Select(p => new { p.Id, p.Code, p.Name }).ToListAsync(ct) : [];
            var projects = me.HasRight(RightKeys.Projects, RightKeys.View)
                ? await db.Projects.AsNoTracking().OrderBy(p => p.Code).Select(p => new { p.Id, p.Code, p.Name }).ToListAsync(ct) : [];
            return Results.Ok(new { people, teams, vendors, clients, products, projects, statuses = InventoryRules.Statuses, financial = Fin(me) });
        });

        // ---- vendors (Inventory → Settings) ----
        g.MapGet("/vendors", async (HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.InventorySettings, RightKeys.View);
            return Results.Ok(await db.InventoryVendors.AsNoTracking().OrderBy(v => v.Name).Select(v => new
            {
                v.Id, v.Name, v.ContactPerson, v.Email, v.Phone, v.Website, v.SupportPortal, v.Notes, v.IsActive, items = db.InventoryItems.Count(i => i.VendorId == v.Id),
                version = Convert.ToBase64String(v.RowVersion)
            }).ToListAsync(ct));
        });
        g.MapPost("/vendors", async (VendorInput input, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            // A140: whoever records or edits items may add a missing vendor from the item form; changing one stays with Inventory settings.
            if (!me.HasRight(RightKeys.Inventory, RightKeys.Create) && !me.HasRight(RightKeys.Inventory, RightKeys.Maintain)) me.RequireRight(RightKeys.InventorySettings, RightKeys.Maintain);
            var v = new InventoryVendor();
            await ApplyVendorAsync(v, input, db, ct);
            db.InventoryVendors.Add(v);
            await db.SaveChangesAsync(ct);
            return Results.Created($"/api/v1/inventory/vendors/{v.Id}", new { v.Id });
        });
        g.MapPut("/vendors/{id:long}", async (long id, VendorInput input, HttpContext ctx, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.InventorySettings, RightKeys.Maintain);
            var v = await db.InventoryVendors.FirstOrDefaultAsync(x => x.Id == id, ct) ?? throw new NotFoundException("The vendor");
            db.ExpectVersion(ctx, v);
            await ApplyVendorAsync(v, input, db, ct);
            await db.SaveChangesAsync(ct);
            return Results.NoContent();
        });
    }

    public sealed class ListRow
    {
        public long Id { get; set; }
        public string Ref { get; set; } = "";
        public string Name { get; set; } = "";
        public InventoryKind Kind { get; set; }
        public string TypeCode { get; set; } = "";
        public string? CategoryCode { get; set; }
        public long? VendorId { get; set; }
        public string? Vendor { get; set; }
        public string? CountryCode { get; set; }
        public string? BranchCode { get; set; }
        public string? BeneficiaryDepartmentCode { get; set; }
        public string? Holder { get; set; }
        public long? HolderUserId { get; set; }
        public int NamedSeats { get; set; }
        public int? PurchasedSeats { get; set; }
        public int? UnnamedSeatsInUse { get; set; }
        public int AssignedSeats { get; set; }
        public int? AvailableSeats { get; set; }
        public string? TechnicalOwner { get; set; }
        public string? TechnicalTeam { get; set; }
        public decimal? Cost { get; set; }
        public decimal? Price { get; set; }
        public string? CurrencyCode { get; set; }
        public BillingFrequency? BillingFrequency { get; set; }
        public InventoryStatus Status { get; set; }
        public int Quantity { get; set; }
        public string? SerialNumber { get; set; }
        public string? Model { get; set; }
        public bool RenewalRequired { get; set; }
        public RenewalStatus RenewalStatus { get; set; }
        public DateOnly? NextRenewalDate { get; set; }
        public DateOnly? ExpirationDate { get; set; }
        public DateOnly? WarrantyExpiry { get; set; }
        public int? NoticeDays { get; set; }
        public DateOnly? DueDate { get; set; }
        public DateOnly? ActionDate { get; set; }
        public int? DaysLeft { get; set; }
        public DateTimeOffset? ArchivedAt { get; set; }

        public void Complete(DateOnly today)
        {
            var item = new InventoryItem { Kind = Kind, NextRenewalDate = NextRenewalDate, ExpirationDate = ExpirationDate, WarrantyExpiry = WarrantyExpiry, NoticeDays = NoticeDays,
                RenewalRequired = RenewalRequired, RenewalStatus = RenewalStatus, Status = Status };
            DueDate = InventoryRules.DueDate(item);
            ActionDate = InventoryRules.ActionDate(item);
            DaysLeft = ActionDate is { } a ? a.DayNumber - today.DayNumber : null;
            RenewalStatus = InventoryRules.Effective(item, today);
            (AssignedSeats, AvailableSeats) = InventoryRules.Seats(PurchasedSeats, UnnamedSeatsInUse, NamedSeats);
        }
    }

    private static object? Ref(Access.User? u) => u is null ? null : new UserRef(u.Id, u.DisplayName, u.IsActive);
    private static async Task<string?> NameAsync(HubDbContext db, long? id, CancellationToken ct) =>
        id is null ? null : await db.Users.AsNoTracking().Where(u => u.Id == id).Select(u => u.DisplayName).FirstOrDefaultAsync(ct);

    /// <summary>Cost and price are hidden from the history of a reader without the right to see them.</summary>
    public static string? MaskFinancial(string? changes, bool fin)
    {
        if (changes is null || fin) return changes;
        var dict = JsonSerializer.Deserialize<Dictionary<string, JsonElement>>(changes);
        if (dict is null) return changes;
        foreach (var k in dict.Keys.Where(k => FinancialFields.Contains(k, StringComparer.OrdinalIgnoreCase)).ToList())
            dict[k] = JsonSerializer.SerializeToElement(new[] { "(restricted)", "(restricted)" });
        return JsonSerializer.Serialize(dict);
    }

    private static Task LockAsync(HubDbContext db, long id, CancellationToken ct)
    {
        var resource = $"TioHub:InventoryItem:{id}";
        return db.Database.ExecuteSqlInterpolatedAsync($"""
            DECLARE @result int;
            EXEC @result = sys.sp_getapplock @Resource={resource}, @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000;
            IF @result < 0 THROW 51000, 'The inventory item is busy. Retry the operation.', 1;
            """, ct);
    }

    private static async Task<(long? UserId, string? Name)> HolderAsync(Check check, long? userId, string? holderName, HubDbContext db, CancellationToken ct)
    {
        var name = Text.Clean(holderName);
        check.Text("holderName", name, 150, "the holder's name");
        if (userId is null && name is null) { check.Add("userId", "Select a hub user or type the holder's name."); return (null, null); }
        if (userId is not null && name is not null) { check.Add("holderName", "Choose a hub user or type a name, not both."); return (null, null); }
        if (userId is { } u && !await db.Users.AnyAsync(x => x.Id == u && x.IsActive, ct)) check.Add("userId", "Select an active hub user.");
        return (userId, name);
    }

    private static async Task CheckAssignableAsync(Check check, InventoryItem x, long? userId, string? name, HubDbContext db, CancellationToken ct)
    {
        if (!InventoryRules.Assignable(x)) { check.Add("userId", x.Kind == InventoryKind.Hardware ? "Only individually tracked (serialized) hardware is assigned to a person." : "Only hardware and licences are assigned to people."); return; }
        if (InventoryRules.Ended.Contains(x.Status)) { check.Add("userId", $"An item that is {InventoryRules.Label(x.Status).ToLowerInvariant()} cannot be assigned."); return; }
        var open = await db.InventoryAssignments.Where(a => a.ItemId == x.Id && a.ReturnedOn == null).Select(a => new { a.UserId, a.HolderName }).ToListAsync(ct);
        if (x.Kind == InventoryKind.Hardware && open.Count > 0) { check.Add("userId", "The item already has a holder. Use Reassign, or return it first."); return; }
        if (open.Any(a => userId is not null && a.UserId == userId || name is not null && string.Equals(a.HolderName, name, StringComparison.OrdinalIgnoreCase)))
            check.Add("userId", "This person already holds a seat of this licence.");
        var (_, available) = InventoryRules.Seats(x.PurchasedSeats, x.UnnamedSeatsInUse, open.Count);
        if (x.Kind == InventoryKind.Software && available is <= 0 && !InventoryRules.UnlimitedModel(x.LicenseModelCode))
            check.Add("userId", $"All {x.PurchasedSeats} purchased seats are in use. Return a seat or record more purchased seats first.");
    }

    internal static void Open(HubDbContext db, InventoryItem x, long? userId, string? name, DateOnly on, string? notes, UserContext me)
    {
        db.InventoryAssignments.Add(new InventoryAssignment { ItemId = x.Id, UserId = userId, HolderName = name, AssignedOn = on, AssignedById = me.UserId, Notes = Text.Clean(notes) });
        if (x.Kind != InventoryKind.Hardware) return;
        x.AssignedUserId = userId;
        x.AssignedHolderName = name;
        if (x.Status != InventoryStatus.UnderMaintenance) x.Status = InventoryStatus.Assigned;
    }

    private static void Close(InventoryAssignment a, DateOnly on, string? condition, string? notes, UserContext me)
    {
        a.ReturnedOn = on;
        a.ReturnedById = me.UserId;
        a.ConditionOnReturn = Text.Clean(condition);
        if (Text.Clean(notes) is { } n) a.Notes = a.Notes is null ? n : $"{a.Notes}\nReturn: {n}";
    }

    private static async Task LocationAsync(Check check, InventoryItem x, string? country, string? branch, string? details, LookupService lookups, CancellationToken ct)
    {
        check.Text("locationDetails", details, 500, "Location details");
        x.CountryCode = await lookups.CheckAsync(check, "countryCode", LookupLists.InventoryCountry, country, "the country", x.CountryCode, ct);
        x.BranchCode = await lookups.CheckAsync(check, "branchCode", LookupLists.InventoryBranch, branch, "the branch", x.BranchCode, ct);
        x.LocationDetails = Text.Clean(details);
    }

    private static void CheckStatus(Check check, InventoryItem x, InventoryStatus to, InventoryStatus from, bool returning = false)
    {
        if (!InventoryRules.Statuses[x.Kind].Contains(to)) { check.Add("status", $"{InventoryRules.Label(to)} is not a status of {InventoryRules.Label(x.Kind).ToLowerInvariant()}."); return; }
        if (x.Kind != InventoryKind.Hardware || to == from) return;
        var held = !returning && (x.AssignedUserId is not null || x.AssignedHolderName is not null);
        if (to == InventoryStatus.Assigned) check.Add("status", "Use Assign to give the item to someone.");
        else if (held && to is not InventoryStatus.UnderMaintenance) check.Add("status", "The item has a holder. Return it first, or choose Under maintenance.");
    }

    private static void CheckMoney(Check check, decimal? cost, decimal? price, string? currency, BillingFrequency? frequency)
    {
        check.When(cost < 0, "cost", "The cost cannot be negative.").When(price < 0, "price", "The price cannot be negative.")
            .When(cost >= MaxAmount, "cost", "The cost is too large.").When(price >= MaxAmount, "price", "The price is too large.")
            .When(cost is not null && decimal.Round(cost.Value, 2) != cost, "cost", "Use at most two decimals.")
            .When(price is not null && decimal.Round(price.Value, 2) != price, "price", "Use at most two decimals.");
        if (cost is null && price is null) return;
        check.When(currency is null, "currencyCode", "Select the currency of the amounts.").When(frequency is null, "billingFrequency", "Select what period the amounts are for.");
    }

    private static string? Url(Check check, string field, string? value, string label)
    {
        var v = Text.Clean(value);
        check.Text(field, v, 500, label);
        if (v is not null && (!Uri.TryCreate(v, UriKind.Absolute, out var u) || u.Scheme is not ("https" or "http") || !string.IsNullOrEmpty(u.UserInfo)))
            check.Add(field, $"Enter {label.ToLowerInvariant()} as a web address starting with https://, without a user name or password.");
        return v;
    }

    private static string? Ip(Check check, string field, string? value, string label)
    {
        var v = Text.Clean(value);
        if (v is not null && !v.Split([',', ' '], StringSplitOptions.RemoveEmptyEntries).All(p => IPAddress.TryParse(p, out _)))
            check.Add(field, $"Enter {label.ToLowerInvariant()} as an IPv4 or IPv6 address (several separated by commas).");
        check.Text(field, v, 64, label);
        return v;
    }

    private static async Task<long?> PersonAsync(Check check, string field, long? id, long? unchanged, string label, HubDbContext db, CancellationToken ct)
    {
        if (id is null || id == unchanged) return id;
        if (!await db.Users.AnyAsync(u => u.Id == id && u.IsActive, ct)) check.Add(field, $"Select an active hub user as {label}.");
        return id;
    }

    internal static async Task ApplyAsync(InventoryItem x, ItemInput i, InventoryItem? old, HubDbContext db, UserContext me, LookupService lookups, CancellationToken ct)
    {
        var check = new Check()
            .Text("name", i.Name, 200, "the asset name", required: true).Text("description", i.Description, 4000, "Description").Text("locationDetails", i.LocationDetails, 500, "Location details")
            .Text("relatedService", i.RelatedService, 200, "Related application or service").Text("renewalNotes", i.RenewalNotes, 2000, "Renewal notes").Text("notes", i.Notes, 4000, "Notes")
            .Text("manufacturer", i.Manufacturer, 150, "Manufacturer").Text("model", i.Model, 150, "Model").Text("serialNumber", i.SerialNumber, 100, "Serial number").Text("assetTag", i.AssetTag, 100, "Asset tag")
            .Text("specifications", i.Specifications, 2000, "Specifications").Text("processor", i.Processor, 150, "Processor").Text("memory", i.Memory, 50, "RAM")
            .Text("storageCapacity", i.StorageCapacity, 150, "Storage capacity").Text("storageType", i.StorageType, 50, "Storage type").Text("operatingSystem", i.OperatingSystem, 150, "Operating system")
            .Text("physicalCondition", i.PhysicalCondition, 200, "Physical condition").Text("publisher", i.Publisher, 150, "Publisher").Text("licenseEdition", i.LicenseEdition, 150, "Edition")
            .Text("subscriptionReference", i.SubscriptionReference, 150, "Subscription reference").Text("serviceType", i.ServiceType, 150, "Service type")
            .Text("accountReference", i.AccountReference, 150, "Account reference").Text("serverName", i.ServerName, 150, "Server name").Text("hostname", i.Hostname, 255, "Hostname")
            .Text("virtualCpu", i.VirtualCpu, 50, "CPU / vCPU").Text("hostingRegion", i.HostingRegion, 150, "Hosting region or data center").Text("backupStatus", i.BackupStatus, 150, "Backup status")
            .Text("monitoringStatus", i.MonitoringStatus, 150, "Monitoring status").Text("supportReference", i.SupportReference, 150, "Support reference")
            .Text("serviceReference", i.ServiceReference, 150, "Service reference").Text("contractReference", i.ContractReference, 150, "Contract reference")
            .Text("supportContact", i.SupportContact, 300, "Support contact")
            .When(i.Quantity is < 1 or > 1_000_000, "quantity", "The quantity is a whole number from 1 to 1,000,000.")
            .When(i.NoticeDays is < 0 or > 730, "noticeDays", "The notice period is 0 to 730 days.")
            .When(i.PurchasedSeats is < 0 or > 1_000_000, "purchasedSeats", "Purchased seats are 0 to 1,000,000.")
            .When(i.UnnamedSeatsInUse is < 0 or > 1_000_000, "unnamedSeatsInUse", "Seats in use are 0 to 1,000,000.")
            .When(i.ActivationDate is not null && i.PurchaseDate is not null && i.ActivationDate < i.PurchaseDate, "activationDate", "Activation cannot be before purchase.")
            .When(i.ExpirationDate is not null && i.ActivationDate is not null && i.ExpirationDate < i.ActivationDate, "expirationDate", "Expiration cannot be before activation.");

        var (typeCode, kind) = await lookups.TypeAsync<InventoryKind>(check, "typeCode", LookupLists.InventoryType, i.TypeCode, "the inventory type", old?.TypeCode, ct);
        if (old is not null && !check.Has("typeCode") && kind != old.Kind) check.Add("typeCode", "A record keeps its kind (hardware, software, cloud or service). Choose a type of the same kind, or create a new record.");
        if (old is not null) kind = old.Kind;
        // A category belongs to a kind (its Category column).
        var category = Text.Clean(i.CategoryCode);
        if (category is null) check.Add("categoryCode", "Select the category.");
        else if (category != old?.CategoryCode && !await db.LookupValues.AnyAsync(l => l.ListName == LookupLists.InventoryCategory && l.Code == category && !l.IsRetired && l.Category == kind.ToString(), ct))
            check.Add("categoryCode", "Select a category of this inventory type.");

        var status = i.Status ?? old?.Status ?? (kind == InventoryKind.Hardware ? InventoryStatus.Available : InventoryStatus.Active);
        if (old is null)
        {
            if (!InventoryRules.Statuses[kind].Contains(status)) check.Add("status", $"{InventoryRules.Label(status)} is not a status of {InventoryRules.Label(kind).ToLowerInvariant()}.");
            else if (status == InventoryStatus.Assigned) check.Add("status", "Save the item first, then use Assign to give it to someone.");
        }
        else if (status != old.Status) CheckStatus(check, x, status, old.Status);

        var serialized = kind == InventoryKind.Hardware && (i.IsSerialized ?? old?.IsSerialized ?? true);
        var quantity = serialized ? 1 : i.Quantity ?? 1;
        if (serialized && i.Quantity is > 1) check.Add("quantity", "An individually tracked asset has a quantity of 1. Untick Individually tracked to record a quantity.");
        var serial = kind == InventoryKind.Hardware ? Text.Clean(i.SerialNumber) : null;
        var tag = kind == InventoryKind.Hardware ? Text.Clean(i.AssetTag) : null;
        if (serialized && serial is null && tag is null && status is not (InventoryStatus.Planned or InventoryStatus.Ordered))
            check.Add("serialNumber", "Enter the serial number or the asset tag, so the asset can be identified.");
        if (serial is not null && await db.InventoryItems.AnyAsync(z => z.SerialNumber == serial && z.Id != x.Id, ct)) check.Add("serialNumber", "Another record already has this serial number.");
        if (tag is not null && await db.InventoryItems.AnyAsync(z => z.AssetTag == tag && z.Id != x.Id, ct)) check.Add("assetTag", "Another record already has this asset tag.");
        if (old is not null && kind == InventoryKind.Hardware && !serialized && (old.AssignedUserId is not null || old.AssignedHolderName is not null))
            check.Add("isSerialized", "The item has a holder. Return it before tracking it by quantity.");

        var fin = Fin(me);
        decimal? cost = old?.Cost, price = old?.Price;
        string? currency = old?.CurrencyCode;
        BillingFrequency? frequency = old?.BillingFrequency;
        if (fin)
        {
            cost = i.Cost; price = i.Price; frequency = i.BillingFrequency;
            // A140: the same fixed currencies as contracts and payments. A code recorded before that is kept while it is unchanged.
            var recorded = Text.Clean(i.CurrencyCode);
            currency = recorded is not null && recorded == old?.CurrencyCode ? recorded : CurrencyCode.Clean(recorded);
            if (currency is not null && currency != old?.CurrencyCode && !CurrencyCode.IsValid(currency)) check.Add("currencyCode", CurrencyCode.Message);
            CheckMoney(check, cost, price, currency, frequency);
        }

        var renewal = i.RenewalRequired ?? old?.RenewalRequired ?? false;
        var renewalOwner = await PersonAsync(check, "renewalOwnerUserId", i.RenewalOwnerUserId, old?.RenewalOwnerUserId, "renewal owner", db, ct);
        if (renewal)
        {
            check.When(renewalOwner is null, "renewalOwnerUserId", "Select the renewal owner, who is reminded before the date.");
            var due = i.NextRenewalDate ?? i.ExpirationDate ?? (kind == InventoryKind.Hardware ? i.WarrantyExpiry : null);
            check.When(due is null, "nextRenewalDate", kind == InventoryKind.Hardware ? "Enter the next renewal, expiration or warranty expiry date." : "Enter the next renewal or the expiration date.");
        }

        var technicalOwner = await PersonAsync(check, "technicalOwnerUserId", i.TechnicalOwnerUserId, old?.TechnicalOwnerUserId, "technical owner", db, ct);
        var purchasedBy = await PersonAsync(check, "purchasedByUserId", i.PurchasedByUserId, old?.PurchasedByUserId, "the purchaser", db, ct);
        var businessOwner = await PersonAsync(check, "businessOwnerUserId", i.BusinessOwnerUserId, old?.BusinessOwnerUserId, "business owner", db, ct);
        if (i.TechnicalTeamId is { } team && team != old?.TechnicalTeamId && !await db.Teams.AnyAsync(t => t.Id == team && t.IsActive, ct)) check.Add("technicalTeamId", "Select an active team.");
        if (i.VendorId is { } vendor && vendor != old?.VendorId && !await db.InventoryVendors.AnyAsync(v => v.Id == vendor && v.IsActive, ct)) check.Add("vendorId", "Select an active vendor.");
        if (i.BeneficiaryClientId is { } client && client != old?.BeneficiaryClientId && !await db.Clients.AnyAsync(c => c.Id == client, ct)) check.Add("beneficiaryClientId", "Select a client you can access.");
        if (i.ProductId is { } product && product != old?.ProductId && !await db.Products.AnyAsync(p => p.Id == product, ct)) check.Add("productId", "Select a product.");
        if (i.ProjectId is { } project && project != old?.ProjectId && !await db.Projects.AnyAsync(p => p.Id == project, ct)) check.Add("projectId", "Select a project you can access.");

        var country = await lookups.CheckAsync(check, "countryCode", LookupLists.InventoryCountry, i.CountryCode, "the country", old?.CountryCode, ct);
        var branch = await lookups.CheckAsync(check, "branchCode", LookupLists.InventoryBranch, i.BranchCode, "the branch", old?.BranchCode, ct);
        var criticality = await lookups.CheckAsync(check, "criticalityCode", LookupLists.InventoryCriticality, i.CriticalityCode, "the criticality", old?.CriticalityCode, ct);
        var purchasingDept = await lookups.CheckAsync(check, "purchasingDepartmentCode", LookupLists.Department, i.PurchasingDepartmentCode, "the purchasing department", old?.PurchasingDepartmentCode, ct);
        var ownerDept = await lookups.CheckAsync(check, "businessOwnerDepartmentCode", LookupLists.Department, i.BusinessOwnerDepartmentCode, "the business owner department", old?.BusinessOwnerDepartmentCode, ct);
        var beneficiaryDept = await lookups.CheckAsync(check, "beneficiaryDepartmentCode", LookupLists.Department, i.BeneficiaryDepartmentCode, "the beneficiary department", old?.BeneficiaryDepartmentCode, ct);
        var license = kind == InventoryKind.Software ? await lookups.CheckAsync(check, "licenseModelCode", LookupLists.LicenseModel, i.LicenseModelCode, "the licence model", old?.LicenseModelCode, ct) : null;
        var environment = kind == InventoryKind.Cloud ? await lookups.CheckAsync(check, "environmentCode", LookupLists.InventoryEnvironment, i.EnvironmentCode, "the environment", old?.EnvironmentCode, ct) : null;

        var steps = new List<string>();
        if (kind == InventoryKind.Hardware)
        {
            var known = await db.LookupValues.Where(l => l.ListName == LookupLists.SetupStep).Select(l => new { l.Code, l.IsRetired }).ToListAsync(ct);
            var had = InventoryRules.SplitSteps(old?.SetupSteps);
            foreach (var s in (i.SetupSteps ?? []).Select(s => s.Trim()).Where(s => s.Length > 0).Distinct())
                if (known.Any(k => k.Code == s && (!k.IsRetired || had.Contains(s)))) steps.Add(s);
                else check.Add("setupSteps", $"\"{s}\" is not a setup step. Steps are configured under Administration → Configuration.");
        }

        var extraDepts = (i.OtherBeneficiaryDepartments ?? []).Select(d => d.Trim()).Where(d => d.Length > 0 && d != beneficiaryDept).Distinct().ToList();
        foreach (var d in extraDepts)
            if (!old?.Beneficiaries.Any(b => b.DepartmentCode == d) ?? true)
                await lookups.CheckAsync(check, "otherBeneficiaryDepartments", LookupLists.Department, d, "a department", null, ct);
        var extraClients = (i.OtherBeneficiaryClientIds ?? []).Where(c => c != i.BeneficiaryClientId).Distinct().ToList();
        foreach (var c in extraClients.Where(c => !(old?.Beneficiaries.Any(b => b.ClientId == c) ?? false)))
            if (!await db.Clients.AnyAsync(z => z.Id == c, ct)) check.Add("otherBeneficiaryClientIds", "Select clients you can access.");

        if (kind == InventoryKind.Software && i.PurchasedSeats is { } purchased && !InventoryRules.UnlimitedModel(license))
        {
            var named = x.Id == 0 ? 0 : await db.InventoryAssignments.CountAsync(a => a.ItemId == x.Id && a.ReturnedOn == null, ct);
            var (assigned, _) = InventoryRules.Seats(purchased, i.UnnamedSeatsInUse, named);
            if (assigned > purchased) check.Add("unnamedSeatsInUse", $"{assigned} seats would be in use but only {purchased} are purchased.");
        }

        var portal = Url(check, "portalUrl", i.PortalUrl, "the portal address");
        var serviceUrl = Url(check, "serviceUrl", i.ServiceUrl, "the service address");
        var publicIp = kind == InventoryKind.Cloud ? Ip(check, "publicIp", i.PublicIp, "Public IP") : null;
        var privateIp = kind == InventoryKind.Cloud ? Ip(check, "privateIp", i.PrivateIp, "Private IP") : null;
        check.ThrowIfAny();

        x.Name = i.Name!.Trim(); x.Kind = kind; x.TypeCode = typeCode; x.CategoryCode = category; x.Description = Text.Clean(i.Description); x.VendorId = i.VendorId;
        x.Status = status; x.CriticalityCode = criticality; x.Quantity = quantity; x.IsSerialized = serialized;
        x.PurchaseDate = i.PurchaseDate; x.ActivationDate = i.ActivationDate; x.ExpirationDate = i.ExpirationDate;
        x.CountryCode = country; x.BranchCode = branch; x.LocationDetails = Text.Clean(i.LocationDetails);
        x.PurchasedByUserId = purchasedBy; x.PurchasingDepartmentCode = purchasingDept; x.BusinessOwnerUserId = businessOwner; x.BusinessOwnerDepartmentCode = ownerDept;
        x.BeneficiaryDepartmentCode = beneficiaryDept; x.BeneficiaryClientId = i.BeneficiaryClientId; x.TechnicalOwnerUserId = technicalOwner; x.TechnicalTeamId = i.TechnicalTeamId;
        x.RenewalOwnerUserId = renewalOwner; x.ProductId = i.ProductId; x.ProjectId = i.ProjectId; x.RelatedService = Text.Clean(i.RelatedService);
        x.Cost = cost; x.Price = price; x.CurrencyCode = cost is null && price is null ? null : currency; x.BillingFrequency = cost is null && price is null ? null : frequency;
        x.RenewalRequired = renewal; x.NextRenewalDate = renewal ? i.NextRenewalDate : null; x.RenewalFrequency = renewal ? i.RenewalFrequency : null; x.AutoRenew = renewal && i.AutoRenew == true;
        x.NoticeDays = renewal && i.NoticeDays is > 0 ? i.NoticeDays : null; x.RenewalNotes = Text.Clean(i.RenewalNotes);
        if (!renewal) x.RenewalStatus = RenewalStatus.NotApplicable;
        else if (old is null || x.RenewalStatus == RenewalStatus.NotApplicable) x.RenewalStatus = RenewalStatus.Upcoming;
        var hw = kind == InventoryKind.Hardware;
        x.Manufacturer = hw ? Text.Clean(i.Manufacturer) : null; x.Model = hw ? Text.Clean(i.Model) : null; x.SerialNumber = serial; x.AssetTag = tag;
        x.Specifications = hw || kind == InventoryKind.Cloud ? Text.Clean(i.Specifications) : null; x.Processor = hw ? Text.Clean(i.Processor) : null;
        x.Memory = hw || kind == InventoryKind.Cloud ? Text.Clean(i.Memory) : null; x.StorageCapacity = hw || kind == InventoryKind.Cloud ? Text.Clean(i.StorageCapacity) : null;
        x.StorageType = hw ? Text.Clean(i.StorageType) : null; x.OperatingSystem = hw || kind == InventoryKind.Cloud ? Text.Clean(i.OperatingSystem) : null;
        x.PhysicalCondition = hw ? Text.Clean(i.PhysicalCondition) : null; x.WarrantyExpiry = hw ? i.WarrantyExpiry : null; x.SetupSteps = hw ? InventoryRules.JoinSteps(steps) : null;
        var sw = kind == InventoryKind.Software;
        x.Publisher = sw ? Text.Clean(i.Publisher) : null; x.LicenseModelCode = license; x.LicenseEdition = sw ? Text.Clean(i.LicenseEdition) : null;
        x.SubscriptionReference = sw ? Text.Clean(i.SubscriptionReference) : null; x.PurchasedSeats = sw ? i.PurchasedSeats : null; x.UnnamedSeatsInUse = sw ? i.UnnamedSeatsInUse : null;
        x.PortalUrl = sw || kind == InventoryKind.Cloud ? portal : null;
        var cl = kind == InventoryKind.Cloud;
        x.ServiceType = cl ? Text.Clean(i.ServiceType) : null; x.AccountReference = cl ? Text.Clean(i.AccountReference) : null; x.ServerName = cl ? Text.Clean(i.ServerName) : null;
        x.Hostname = cl ? Text.Clean(i.Hostname) : null; x.VirtualCpu = cl ? Text.Clean(i.VirtualCpu) : null; x.PublicIp = publicIp; x.PrivateIp = privateIp;
        x.HostingRegion = cl ? Text.Clean(i.HostingRegion) : null; x.EnvironmentCode = environment; x.BackupStatus = cl ? Text.Clean(i.BackupStatus) : null;
        x.MonitoringStatus = cl ? Text.Clean(i.MonitoringStatus) : null; x.SupportReference = cl || kind == InventoryKind.Service ? Text.Clean(i.SupportReference) : null;
        var sv = kind == InventoryKind.Service;
        x.ServiceReference = sv ? Text.Clean(i.ServiceReference) : null; x.ContractReference = sv || cl ? Text.Clean(i.ContractReference) : null;
        x.ServiceUrl = sv ? serviceUrl : null; x.SupportContact = sv || cl ? Text.Clean(i.SupportContact) : null;
        x.Notes = Text.Clean(i.Notes);

        // Additional beneficiaries: add the new ones, remove the dropped ones (the table keeps only current ones; the audit keeps the history).
        foreach (var b in x.Beneficiaries.Where(b => b.DepartmentCode is { } d && !extraDepts.Contains(d) || b.ClientId is { } c && !extraClients.Contains(c)).ToList())
        {
            x.Beneficiaries.Remove(b);
            db.InventoryBeneficiaries.Remove(b);
        }
        foreach (var d in extraDepts.Where(d => !x.Beneficiaries.Any(b => b.DepartmentCode == d))) x.Beneficiaries.Add(new InventoryBeneficiary { DepartmentCode = d });
        foreach (var c in extraClients.Where(c => !x.Beneficiaries.Any(b => b.ClientId == c))) x.Beneficiaries.Add(new InventoryBeneficiary { ClientId = c });
    }

    internal static async Task SaveUniqueAsync(HubDbContext db, CancellationToken ct)
    {
        try { await db.SaveChangesAsync(ct); }
        catch (DbUpdateException ex) when (SqlErrors.IsUniqueViolation(ex))
        {
            throw new ConflictException("Another record already has this serial number or asset tag.", new() { ["serialNumber"] = ["Serial numbers and asset tags are unique among records that are not archived."] });
        }
    }

    private static async Task ApplyVendorAsync(InventoryVendor v, VendorInput i, HubDbContext db, CancellationToken ct)
    {
        var check = new Check().Text("name", i.Name, 150, "the vendor name", required: true).Text("contactPerson", i.ContactPerson, 150, "Contact person")
            .Text("email", i.Email, 254, "E-mail").Text("phone", i.Phone, 30, "Phone").Text("notes", i.Notes, 2000, "Notes");
        if (Text.Clean(i.Email) is { } email && !System.Net.Mail.MailAddress.TryCreate(email, out _)) check.Add("email", "Enter a valid e-mail address.");
        var website = Url(check, "website", i.Website, "the website");
        var portal = Url(check, "supportPortal", i.SupportPortal, "the support portal");
        var name = Text.Clean(i.Name);
        if (name is not null && await db.InventoryVendors.AsNoTracking().FirstOrDefaultAsync(x => x.Name == name && x.Id != v.Id, ct) is { } same)
            check.Add("name", same.IsActive ? "A vendor with this name already exists." : "A vendor with this name already exists but is inactive. It can be made active under Inventory settings.");
        check.ThrowIfAny();
        v.Name = name!; v.ContactPerson = Text.Clean(i.ContactPerson); v.Email = Text.Clean(i.Email); v.Phone = Text.Clean(i.Phone); v.Website = website; v.SupportPortal = portal;
        v.Notes = Text.Clean(i.Notes); v.IsActive = i.IsActive ?? true;
    }
}
