using System.Net;
using System.Text.Json.Nodes;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using TioHub.Api.Common;
using TioHub.Api.Data;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Modules.ItInventory;
using TioHub.Api.Modules.Notifications;

namespace TioHub.Tests;

/// <summary>A130: the inventory rules without a database: due and notice dates, renewal state, reminder thresholds, cost normalisation, seats, import parsing.</summary>
public class InventoryRulesTests
{
    private static readonly DateOnly Today = new(2026, 12, 7);

    private static InventoryItem Item(InventoryKind kind = InventoryKind.Software, DateOnly? next = null, DateOnly? exp = null, DateOnly? warranty = null, int? notice = null,
        bool renewal = true, RenewalStatus rs = RenewalStatus.Upcoming, InventoryStatus st = InventoryStatus.Active) =>
        new() { Kind = kind, NextRenewalDate = next, ExpirationDate = exp, WarrantyExpiry = warranty, NoticeDays = notice, RenewalRequired = renewal, RenewalStatus = rs, Status = st };

    [Fact]
    public void Due_notice_and_action_dates()
    {
        // The next renewal date wins over the expiration date; hardware falls back to its warranty.
        Assert.Equal(Today.AddDays(10), InventoryRules.DueDate(Item(next: Today.AddDays(10), exp: Today.AddDays(40))));
        Assert.Equal(Today.AddDays(40), InventoryRules.DueDate(Item(exp: Today.AddDays(40))));
        Assert.Equal(Today.AddDays(50), InventoryRules.DueDate(Item(InventoryKind.Hardware, warranty: Today.AddDays(50))));
        Assert.Null(InventoryRules.DueDate(Item(warranty: Today.AddDays(50))));
        // A cancellation notice period moves the action date earlier (the STC example: 90 days before the end).
        var stc = Item(InventoryKind.Cloud, exp: Today.AddDays(120), notice: 90);
        Assert.Equal(Today.AddDays(30), InventoryRules.NoticeDeadline(stc));
        Assert.Equal(Today.AddDays(30), InventoryRules.ActionDate(stc));
        Assert.Equal(Today.AddDays(120), InventoryRules.ActionDate(Item(exp: Today.AddDays(120))));
    }

    [Fact]
    public void Renewal_state_and_tracking()
    {
        Assert.Equal(RenewalStatus.NotApplicable, InventoryRules.Effective(Item(renewal: false, exp: Today), Today));
        Assert.Equal(RenewalStatus.Expired, InventoryRules.Effective(Item(exp: Today.AddDays(-1)), Today));
        Assert.Equal(RenewalStatus.Upcoming, InventoryRules.Effective(Item(exp: Today.AddDays(60)), Today));
        Assert.Equal(RenewalStatus.Renewed, InventoryRules.Effective(Item(exp: Today.AddDays(300), rs: RenewalStatus.Renewed), Today));
        Assert.Equal(RenewalStatus.Upcoming, InventoryRules.Effective(Item(exp: Today.AddDays(30), rs: RenewalStatus.Renewed), Today));
        Assert.Equal(RenewalStatus.NotRenewing, InventoryRules.Effective(Item(exp: Today.AddDays(-5), rs: RenewalStatus.NotRenewing), Today));
        // Declined, cancelled, ended or archived items are not tracked, so they get no reminders.
        Assert.True(InventoryRules.TracksRenewal(Item(exp: Today)));
        Assert.False(InventoryRules.TracksRenewal(Item(exp: Today, rs: RenewalStatus.NotRenewing)));
        Assert.False(InventoryRules.TracksRenewal(Item(exp: Today, st: InventoryStatus.Cancelled)));
        var archived = Item(exp: Today);
        archived.ArchivedAt = DateTimeOffset.UtcNow;
        Assert.False(InventoryRules.TracksRenewal(archived));
    }

    [Fact]
    public void Reminder_thresholds_fire_once_each()
    {
        int[] t = [90, 60, 30, 15, 7, 1, 0];
        Assert.Null(InventoryRules.Threshold(91, t));
        Assert.Equal(90, InventoryRules.Threshold(90, t));
        Assert.Equal(60, InventoryRules.Threshold(45, t));
        Assert.Equal(7, InventoryRules.Threshold(7, t));
        Assert.Equal(1, InventoryRules.Threshold(1, t));
        Assert.Equal(0, InventoryRules.Threshold(0, t));
        Assert.Null(InventoryRules.Threshold(-1, t));
        Assert.Equal([90, 60, 30, 15, 7, 1, 0], InventoryRules.ParseReminderDays(null));
        Assert.Equal([30, 7, 0], InventoryRules.ParseReminderDays("7, 0,30,7"));
    }

    [Fact]
    public void Costs_are_normalised_per_period_and_seats_counted()
    {
        Assert.Equal(100m, InventoryRules.Monthly(300m, BillingFrequency.Quarterly));
        Assert.Equal(50m, InventoryRules.Monthly(600m, BillingFrequency.Annual));
        Assert.Equal(1200m, InventoryRules.Annual(100m, BillingFrequency.Monthly));
        Assert.Null(InventoryRules.Monthly(500m, BillingFrequency.OneTime));
        Assert.Null(InventoryRules.Annual(500m, BillingFrequency.Other));
        Assert.Equal((7, 3), InventoryRules.Seats(10, 2, 5));
        Assert.Equal((5, (int?)null), InventoryRules.Seats(null, null, 5));
        Assert.True(InventoryRules.UnlimitedModel("Enterprise"));
    }

    [Fact]
    public void Import_reads_workbooks_and_places_subsidiaries()
    {
        var bytes = Xlsx.Build([new XlsxSheet("Domain", ["Sl. No.", "First Name", "Serial", "Deployment Date"], [[1, "Sample", "SN-1", 46000], [2, null, "SN-2", "2025-12-01"]])]);
        var sheet = XlsxReader.Read(new MemoryStream(bytes)).Single();
        Assert.Equal("Domain", sheet.Name);
        Assert.Equal("First Name", sheet.Rows[0][1]);
        Assert.Equal("SN-2", sheet.Rows[2][2]);
        Assert.Null(sheet.Rows[2][1]);
        Assert.Equal(DateOnly.FromDateTime(DateTime.FromOADate(46000)), XlsxReader.Date(sheet.Rows[1][3]));
        Assert.Equal(new DateOnly(2025, 12, 1), XlsxReader.Date(sheet.Rows[2][3]));
        Assert.Throws<InvalidDataException>(() => XlsxReader.Read(new MemoryStream("not a workbook"u8.ToArray())));

        List<LookupValue> countries = [new() { Code = "AE", Label = "United Arab Emirates" }, new() { Code = "SA", Label = "Saudi Arabia" }, new() { Code = "IQ", Label = "Iraq" }];
        List<LookupValue> branches = [new() { Code = "AE", Label = "UAE Branch" }, new() { Code = "SA", Label = "KSA Branch" }, new() { Code = "MA", Label = "Morocco Branch" }];
        Assert.Equal(("AE", "AE", false), InventoryImport.Place(["AE"], countries, branches));
        Assert.Equal(("IQ", "AE", false), InventoryImport.Place(["AE-Iraq"], countries, branches));
        Assert.Equal(("SA", "SA", false), InventoryImport.Place(["Saudi Arabia"], countries, branches));
        Assert.Equal(((string?)null, "MA", false), InventoryImport.Place(["Morocco"], countries, branches));
        Assert.Equal(((string?)null, (string?)null, true), InventoryImport.Place(["Warehouse 3"], countries, branches));
    }
}

/// <summary>A130: the inventory module end to end on SQL Server: rights, financial masking, assignment, renewal, reminders and import.</summary>
[Collection("hub")]
public class AC130_Inventory(HubFactory hub) : Scenario(hub)
{
    private async Task<Api> Person(params string[] keys)
    {
        var m = await Hub.As(HubFactory.Manager);
        var roleId = await m.Create("/admin/roles", new { name = U("A130"), rights = Fixture.Rights(keys, Flag.None) });
        var account = $@"DEV\{U("a130").ToLowerInvariant()}";
        await m.Create("/admin/users", new { accountName = account, displayName = "A130 test", workingTimeZone = "UTC", allClients = true, allInternal = true, roleId });
        return await Hub.As(account);
    }

    private static object Laptop(string serial, object? extra = null)
    {
        var o = new JsonObject
        {
            ["name"] = "Fictional laptop", ["typeCode"] = "Hardware", ["categoryCode"] = "Laptop", ["serialNumber"] = serial, ["model"] = "Demo 14", ["countryCode"] = "SA",
            ["cost"] = 4200, ["currencyCode"] = "AED", ["billingFrequency"] = "OneTime"
        };
        if (extra is not null) foreach (var (k, v) in System.Text.Json.JsonSerializer.SerializeToNode(extra, new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web))!.AsObject().ToList()) o[k] = v?.DeepClone();
        return o;
    }

    [Fact]
    public async Task Inventory_rights_allow_and_deny_and_cost_is_hidden_without_the_financial_right()
    {
        var m = await Hub.As(HubFactory.Manager);
        var id = await m.Create("/inventory/items", Laptop(U("SN")));

        var viewer = await Person("Inventory:View", "Inventory:DetailsView");
        var list = await viewer.Get("/inventory/items?kind=Hardware");
        Assert.Equal(HttpStatusCode.OK, list.Status);
        Assert.True(list.Body!["financialHidden"]!.GetValue<bool>());
        Assert.All(list.Body!["items"]!.AsArray(), r => Assert.Null(r!["cost"]));
        var item = (await viewer.Get($"/inventory/items/{id}")).Body!;
        Assert.Null(item["cost"]);
        Assert.True(item["financialHidden"]!.GetValue<bool>());
        Assert.Null((await viewer.Get("/inventory/overview")).Body!["costs"]);
        Assert.Equal(HttpStatusCode.Forbidden, (await viewer.Post("/inventory/items", Laptop(U("SN")))).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await viewer.Post($"/inventory/items/{id}/assign", new { holderName = "Sample Person" })).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await viewer.Get("/inventory/vendors")).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await viewer.Get("/inventory/reports/register/export")).Status);

        var fin = await Person("Inventory:View", "Inventory:DetailsView", "Inventory:FinancialView");
        Assert.Equal(4200m, (await fin.Get($"/inventory/items/{id}")).Body!["cost"]!.GetValue<decimal>());
        Assert.NotNull((await fin.Get("/inventory/overview")).Body!["costs"]);

        var none = await Person("Cases:View");
        Assert.Equal(HttpStatusCode.Forbidden, (await none.Get("/inventory/items")).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await none.Get("/inventory/overview")).Status);
        var settings = await Person("Inventory:View", "InventorySettings:View");
        Assert.Equal(HttpStatusCode.OK, (await settings.Get("/inventory/vendors")).Status);
        Assert.Equal(HttpStatusCode.Forbidden, (await settings.Post("/inventory/vendors", new { name = U("Vendor") })).Status);

        // A140: whoever records or edits items may add a missing vendor, but changing vendors stays with Inventory settings.
        foreach (var right in new[] { "Inventory:Create", "Inventory:Maintain" })
        {
            var recorder = await Person("Inventory:View", "Inventory:DetailsView", right);
            var vendorName = U("Vendor");
            var added = await recorder.Post("/inventory/vendors", new { name = vendorName });
            Assert.Equal(HttpStatusCode.Created, added.Status);
            Assert.NotNull((await recorder.Post("/inventory/vendors", new { name = vendorName })).Error("name"));
            Assert.Equal(HttpStatusCode.Forbidden, (await recorder.Put($"/inventory/vendors/{added.Body!["id"]!.GetValue<long>()}", new { name = U("Vendor") }, "AAAAAAAAAAA=")).Status);
        }
        Assert.Equal(HttpStatusCode.Forbidden, (await viewer.Post("/inventory/vendors", new { name = U("Vendor") })).Status);

        // An editor without the financial right keeps the recorded amounts when saving.
        var editor = await Person("Inventory:View", "Inventory:DetailsView", "Inventory:Maintain");
        var version = await editor.Version($"/inventory/items/{id}");
        Assert.Equal(HttpStatusCode.NoContent, (await editor.Put($"/inventory/items/{id}", Laptop((await m.Get($"/inventory/items/{id}")).Body!["serialNumber"]!.GetValue<string>(), new { name = "Renamed laptop", cost = (decimal?)null }), version)).Status);
        var after = (await m.Get($"/inventory/items/{id}")).Body!;
        Assert.Equal("Renamed laptop", after["name"]!.GetValue<string>());
        Assert.Equal(4200m, after["cost"]!.GetValue<decimal>());
    }

    [Fact]
    public async Task Currencies_are_fixed_like_payments_and_not_configurable()
    {
        var m = await Hub.As(HubFactory.Manager);
        // Any three-letter code, as on contracts, without a configuration list.
        var id = await m.Create("/inventory/items", Laptop(U("SN"), new { currencyCode = "omr" }));
        Assert.Equal("OMR", (await m.Get($"/inventory/items/{id}")).Body!["currencyCode"]!.GetValue<string>());
        Assert.NotNull((await m.Post("/inventory/items", Laptop(U("SN"), new { currencyCode = "Dirham" }))).Error("currencyCode"));
        Assert.NotNull((await m.Post("/admin/lookups", new { listName = "Currency", label = "Omani rial" })).Error("listName"));
        Assert.Equal(HttpStatusCode.NotFound, (await m.Get("/admin/lookups/Currency/usage")).Status);

        // A value of the former configurable list stays valid on its own record until it is changed.
        using (var scope = Hub.Services.CreateScope())
            await scope.ServiceProvider.GetRequiredService<HubDbContext>().InventoryItems.Where(x => x.Id == id).ExecuteUpdateAsync(x => x.SetProperty(i => i.CurrencyCode, "OldCode"));
        var serial = (await m.Get($"/inventory/items/{id}")).Body!["serialNumber"]!.GetValue<string>();
        var version = await m.Version($"/inventory/items/{id}");
        Assert.Equal(HttpStatusCode.NoContent, (await m.Put($"/inventory/items/{id}", Laptop(serial, new { currencyCode = "OldCode" }), version)).Status);
    }

    [Fact]
    public async Task Hardware_is_assigned_reassigned_and_returned_with_history()
    {
        var m = await Hub.As(HubFactory.Manager);
        var serial = U("SN");
        var id = await m.Create("/inventory/items", Laptop(serial));
        Assert.NotNull((await m.Post("/inventory/items", Laptop(serial))).Error("serialNumber"));

        // A person without a hub account is recorded by name; a user and a name together are refused.
        Assert.NotNull((await m.Post($"/inventory/items/{id}/assign", new { userId = m.UserId, holderName = "Both" })).Error("holderName"));
        await m.Ok($"/inventory/items/{id}/assign", new { holderName = "Sample Employee (SE)", countryCode = "AE", branchCode = "AE", updateLocation = true });
        var item = (await m.Get($"/inventory/items/{id}")).Body!;
        Assert.Equal("Assigned", item["status"]!.GetValue<string>());
        Assert.Equal("Sample Employee (SE)", item["holder"]!.GetValue<string>());
        Assert.Equal("AE", item["countryCode"]!.GetValue<string>());
        // A second holder is refused; the status cannot be set to Available while held.
        Assert.NotNull((await m.Post($"/inventory/items/{id}/assign", new { holderName = "Someone else" })).Error("userId"));
        Assert.NotNull((await m.Post($"/inventory/items/{id}/status", new { status = "Available" })).Error("status"));
        // Archiving is refused while the item is held.
        Assert.NotNull((await m.Post($"/inventory/items/{id}/archive", new { reason = "Test" })).Error("reason"));

        var engineer = await Hub.UserId(HubFactory.Engineer);
        await m.Ok($"/inventory/items/{id}/reassign", new { userId = engineer, condition = "Good" });
        item = (await m.Get($"/inventory/items/{id}")).Body!;
        var assignments = item["assignments"]!.AsArray();
        Assert.Equal(2, assignments.Count);
        Assert.Single(assignments, a => a!["open"]!.GetValue<bool>());
        var open = assignments.Single(a => a!["open"]!.GetValue<bool>())!["id"]!.GetValue<long>();
        await m.Ok($"/inventory/items/{id}/assignments/{open}/return", new { condition = "Scratched lid", status = "Available" });
        item = (await m.Get($"/inventory/items/{id}")).Body!;
        Assert.Equal("Available", item["status"]!.GetValue<string>());
        Assert.Null(item["holder"]);
        Assert.Equal("Scratched lid", item["physicalCondition"]!.GetValue<string>());
        Assert.Contains((await m.Get($"/inventory/items/{id}/activity")).Body!.AsArray(), a => a!["entityType"]!.GetValue<string>() == "InventoryAssignment");
        await m.Ok($"/inventory/items/{id}/archive", new { reason = "Replaced" });
        Assert.Equal(HttpStatusCode.NotFound, (await m.Post($"/inventory/items/{id}/assign", new { holderName = "X" })).Status);
    }

    [Fact]
    public async Task Licence_seats_are_limited_and_renewals_recorded_with_reminders()
    {
        var m = await Hub.As(HubFactory.Manager);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var id = await m.Create("/inventory/items", new
        {
            name = U("Fictional licence"), typeCode = "Software", categoryCode = "Microsoft365Licenses", licenseModelCode = "PerUser", purchasedSeats = 2, unnamedSeatsInUse = 1,
            renewalRequired = true, expirationDate = today.AddDays(20), renewalOwnerUserId = m.UserId, cost = 100, currencyCode = "USD", billingFrequency = "Annual"
        });
        await m.Ok($"/inventory/items/{id}/assign", new { holderName = "Seat One" });
        Assert.NotNull((await m.Post($"/inventory/items/{id}/assign", new { holderName = "Seat Two" })).Error("userId"));
        var item = (await m.Get($"/inventory/items/{id}")).Body!;
        Assert.Equal(2, item["assignedSeats"]!.GetValue<int>());
        Assert.Equal(0, item["availableSeats"]!.GetValue<int>());
        // Renewal owner is required when renewal is tracked.
        Assert.NotNull((await m.Post("/inventory/items", new { name = "X", typeCode = "Software", categoryCode = "Microsoft365Licenses", renewalRequired = true, expirationDate = today })).Error("renewalOwnerUserId"));

        // A reminder at the 30-day threshold, once, for the renewal owner; it resolves after the renewal.
        using (var scope = Hub.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<HubDbContext>();
            await NotificationScanner.ScanAsync(db, DateTimeOffset.UtcNow, CancellationToken.None);
            await NotificationScanner.ScanAsync(db, DateTimeOffset.UtcNow, CancellationToken.None);
            var notes = await db.Notifications.Where(n => n.Key.StartsWith($"inventory-renewal:{id}:")).ToListAsync();
            var mine = Assert.Single(notes, n => n.UserId == m.UserId);
            Assert.EndsWith(":30", mine.Key);
            Assert.Null(mine.ResolvedAt);
        }
        Assert.Contains((await m.Get("/inventory/renewals")).Body!["d30"]!.AsArray(), r => r!["id"]!.GetValue<long>() == id);

        Assert.NotNull((await m.Post($"/inventory/items/{id}/renew", new { newExpiration = today.AddDays(10) })).Error("newExpiration"));
        await m.Ok($"/inventory/items/{id}/renew", new { newStart = today.AddDays(20), newExpiration = today.AddDays(385), cost = 120, notes = "Annual renewal" });
        item = (await m.Get($"/inventory/items/{id}")).Body!;
        Assert.Equal("Renewed", item["renewalStatus"]!.GetValue<string>());
        Assert.Equal(120m, item["cost"]!.GetValue<decimal>());
        var renewal = item["renewals"]!.AsArray().Single()!;
        Assert.Equal(100m, renewal["previousCost"]!.GetValue<decimal>());
        Assert.Equal(today.AddDays(20).ToString("yyyy-MM-dd"), renewal["previousExpiration"]!.GetValue<string>());
        using (var scope = Hub.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<HubDbContext>();
            await NotificationScanner.ScanAsync(db, DateTimeOffset.UtcNow, CancellationToken.None);
            Assert.All(await db.Notifications.Where(n => n.Key.StartsWith($"inventory-renewal:{id}:")).ToListAsync(), n => Assert.NotNull(n.ResolvedAt));
        }
        // Reports and the export (audited) carry the item; the export needs the Export right.
        var report = (await m.Get("/inventory/reports/renewal-history")).Body!;
        Assert.Contains(report["rows"]!.AsArray(), r => r![1]!.GetValue<string>() == item["name"]!.GetValue<string>());
        var export = await m.Http.GetAsync("/api/v1/inventory/reports/register/export?format=csv&kind=Software");
        Assert.Equal(HttpStatusCode.OK, export.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await m.Get("/inventory/reports/no-such-report")).Status);
    }

    [Fact]
    public async Task A_laptop_register_is_previewed_and_imported_once()
    {
        var m = await Hub.As(HubFactory.Manager);
        string s1 = U("IMP"), s2 = U("IMP"), s3 = U("IMP");
        var bytes = Xlsx.Build([
            new XlsxSheet("Domain", ["Sl. No.", "First Name", "Last Name", "Initial", "Subsidiary", "Laptop Model", "Processor", "Memory", "HDD", "HDD Type", "OS", "Serial", "EXO Migration", "O365", "MFA", "Deployment Date", "Remarks"],
            [
                [1, "Sample", "Person", "SP", "AE-Iraq", "Dell Latitude 5440", "i7", "16 GB", "512 GB", "SSD", "Windows 11", s1, "Done", "Done", null, 45900, "New"],
                [2, "Other", "Person", "OP", "SA", "HP EliteBook 840", "i5", "8 GB", "256 GB", "SSD", "Windows 11", s2, null, "Done", "Done", 45910, "Stolen"],
                [3, "Bad", "Date", "BD", "MA", "Lenovo T14", "i5", "8 GB", "256 GB", "SSD", "Windows 11", s3, null, null, null, "not a date", null],
                [4, "Dup", "Serial", "DS", "AE", "Lenovo T14", "i5", "8 GB", "256 GB", "SSD", "Windows 11", s1, null, null, null, null, null]
            ]),
            new XlsxSheet("Notes", ["Anything"], [["ignored"]])]);
        async Task<Res> Send(string path)
        {
            using var form = new MultipartFormDataContent { { new ByteArrayContent(bytes), "file", "laptops.xlsx" }, { new StringContent("Laptop"), "categoryCode" } };
            var res = await m.Http.PostAsync("/api/v1" + path, form);
            var text = await res.Content.ReadAsStringAsync();
            return new Res(res.StatusCode, text.StartsWith('{') ? JsonNode.Parse(text) : null, null, text);
        }
        var preview = await Send("/inventory/import/preview");
        Assert.Equal(HttpStatusCode.OK, preview.Status);
        var p = preview.Body!;
        Assert.Equal(4, p["total"]!.GetValue<int>());
        Assert.Equal(2, p["create"]!.GetValue<int>());
        Assert.Equal(2, p["errors"]!.GetValue<int>());
        var first = p["rows"]!.AsArray().Single(r => r!["line"]!.GetValue<int>() == 2)!;
        Assert.Equal("IQ", first["countryCode"]!.GetValue<string>());
        Assert.Equal("AE", first["branchCode"]!.GetValue<string>());
        Assert.Equal("Sample Person (SP)", first["holder"]!.GetValue<string>());
        Assert.Equal(["ExoMigration", "O365"], first["setupSteps"]!.AsArray().Select(x => x!.GetValue<string>()).Order().ToArray());
        Assert.Equal("LostStolen", p["rows"]!.AsArray().Single(r => r!["line"]!.GetValue<int>() == 3)!["status"]!.GetValue<string>());
        // Nothing is saved by the preview.
        Assert.Equal(0, (await m.Get($"/inventory/items?q={s1}")).Total);

        var done = await Send("/inventory/import");
        Assert.Equal(HttpStatusCode.OK, done.Status);
        Assert.Equal(2, done.Body!["created"]!.GetValue<int>());
        var imported = (await m.Get($"/inventory/items?q={s1}")).Body!["items"]!.AsArray().Single()!;
        Assert.Equal("Assigned", imported["status"]!.GetValue<string>());
        Assert.Equal("Dell", (await m.Get($"/inventory/items/{imported["id"]}")).Body!["manufacturer"]!.GetValue<string>());
        Assert.Equal("LostStolen", (await m.Get($"/inventory/items?q={s2}")).Body!["items"]!.AsArray().Single()!["status"]!.GetValue<string>());

        // Importing the same file again creates nothing: the serial numbers are already recorded.
        var again = await Send("/inventory/import/preview");
        Assert.Equal(0, again.Body!["create"]!.GetValue<int>());
        Assert.Equal(3, again.Body!["skip"]!.GetValue<int>()); // Both recorded serials, and the repeated one.

        var viewer = await Person("Inventory:View");
        using var form = new MultipartFormDataContent { { new ByteArrayContent(bytes), "file", "laptops.xlsx" } };
        Assert.Equal(HttpStatusCode.Forbidden, (await viewer.Http.PostAsync("/api/v1/inventory/import/preview", form)).StatusCode);
    }

    [Fact]
    public async Task Inventory_lists_are_seeded_and_counted_as_used()
    {
        using var scope = Hub.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<HubDbContext>();
        foreach (var list in InventoryUsage.Lists) Assert.True(await db.LookupValues.AnyAsync(l => l.ListName == list), list);
        Assert.Equal("90,60,30,15,7,1,0", await db.Settings.Where(s => s.Key == SettingKeys.InventoryReminderDays).Select(s => s.Value).SingleAsync());
        var m = await Hub.As(HubFactory.Manager);
        await m.Create("/inventory/items", Laptop(U("SN")));
        Assert.True((await InventoryUsage.CountsAsync(db, LookupLists.InventoryCategory, CancellationToken.None)).GetValueOrDefault("Laptop") > 0);
    }
}
