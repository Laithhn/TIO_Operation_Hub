using System.Text.RegularExpressions;
using Microsoft.EntityFrameworkCore;
using TioHub.Api.Common;
using TioHub.Api.Data;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Modules.Shared;
using TioHub.Api.Security;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>
/// A130: import a hardware register (for example the laptop sheet: one row per laptop with holder, subsidiary, model, specification,
/// serial, setup checklist, deployment date and remarks). Preview first; the import then creates every valid row in one transaction,
/// through the same validation as the form, and skips serial numbers that are already recorded. Rows with errors are never imported.
/// </summary>
public static partial class InventoryImport
{
    public const int MaxRows = 5000;
    public const long MaxFileBytes = 10L * 1024 * 1024;

    /// <summary>Recognised column headers (compared without spaces, punctuation or case).</summary>
    private static readonly Dictionary<string, string> Headers = new(StringComparer.OrdinalIgnoreCase)
    {
        ["assetname"] = "name", ["name"] = "name", ["devicename"] = "name",
        ["firstname"] = "first", ["lastname"] = "last", ["surname"] = "last", ["initial"] = "initial", ["initials"] = "initial", ["username"] = "initial", ["account"] = "initial",
        ["holder"] = "holder", ["assignedto"] = "holder", ["employee"] = "holder", ["employeename"] = "holder", ["user"] = "holder",
        ["subsidiary"] = "subsidiary", ["entity"] = "subsidiary", ["company"] = "subsidiary",
        ["country"] = "country", ["branch"] = "branch", ["location"] = "location", ["site"] = "location",
        ["laptopmodel"] = "model", ["model"] = "model", ["devicemodel"] = "model", ["manufacturer"] = "manufacturer", ["brand"] = "manufacturer", ["make"] = "manufacturer",
        ["processor"] = "processor", ["cpu"] = "processor", ["memory"] = "memory", ["ram"] = "memory",
        ["hdd"] = "storage", ["harddisk"] = "storage", ["storage"] = "storage", ["disk"] = "storage", ["ssd"] = "storage",
        ["hddtype"] = "storageType", ["storagetype"] = "storageType", ["disktype"] = "storageType",
        ["os"] = "os", ["operatingsystem"] = "os",
        ["serial"] = "serial", ["serialnumber"] = "serial", ["serialno"] = "serial", ["servicetag"] = "serial", ["sn"] = "serial",
        ["assettag"] = "tag", ["tag"] = "tag",
        ["deploymentdate"] = "assignedOn", ["assignedon"] = "assignedOn", ["handoverdate"] = "assignedOn", ["issuedate"] = "assignedOn",
        ["purchasedate"] = "purchaseDate", ["warrantyexpiry"] = "warranty", ["warranty"] = "warranty", ["warrantyend"] = "warranty",
        ["remarks"] = "remarks", ["remark"] = "remarks", ["notes"] = "notes", ["comments"] = "notes", ["condition"] = "condition"
    };

    public sealed record Options(string? TypeCode, string? CategoryCode, InventoryStatus? Status, string? CountryCode, string? BranchCode, string? PurchasingDepartmentCode,
        long? TechnicalOwnerUserId, long? TechnicalTeamId, long? VendorId, string? Sheets);

    public sealed class Row
    {
        public string Sheet { get; set; } = "";
        public int Line { get; set; }
        public string Action { get; set; } = "create";
        public string? Name { get; set; }
        public string? SerialNumber { get; set; }
        public string? Model { get; set; }
        public string? Holder { get; set; }
        public long? HolderUserId { get; set; }
        public string? CountryCode { get; set; }
        public string? BranchCode { get; set; }
        public InventoryStatus Status { get; set; }
        public DateOnly? AssignedOn { get; set; }
        public List<string> SetupSteps { get; set; } = [];
        public List<string> Errors { get; set; } = [];
        public List<string> Notes { get; set; } = [];
        internal InventoryEndpoints.ItemInput? Input { get; set; }
    }

    public static void MapItInventoryImportEndpoints(this RouteGroupBuilder api)
    {
        var g = api.MapGroup("/inventory/import").WithTags("Inventory");

        g.MapPost("/preview", async (HttpRequest req, HubDbContext db, UserContext me, LookupService lookups, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Create);
            var (file, rows) = await PrepareAsync(req, db, me, lookups, clock, ct);
            return Results.Ok(Summary(file, rows, me));
        });

        g.MapPost("", async (HttpRequest req, HubDbContext db, UserContext me, LookupService lookups, TimeProvider clock, CancellationToken ct) =>
        {
            me.RequireRight(RightKeys.Inventory, RightKeys.Create);
            var (file, rows) = await PrepareAsync(req, db, me, lookups, clock, ct);
            var create = rows.Where(r => r.Action == "create").ToList();
            if (create.Any(r => r.Holder is not null && r.Status != InventoryStatus.LostStolen && r.Status != InventoryStatus.Ordered))
                me.RequireRight(RightKeys.Inventory, RightKeys.Coordinate);
            if (create.Count == 0) throw new ValidationException("file", "No rows can be imported. Correct the rows with errors, or the file only has records that already exist.");
            var today = InventoryEndpoints.Today(clock);
            await using var tx = await db.Database.BeginTransactionAsync(ct);
            db.AuditReason = $"Imported from {file}";
            var created = new List<long>();
            foreach (var r in create)
            {
                var x = new InventoryItem();
                await InventoryEndpoints.ApplyAsync(x, r.Input!, null, db, me, lookups, ct);
                db.InventoryItems.Add(x);
                await InventoryEndpoints.SaveUniqueAsync(db, ct);
                if (r.Holder is not null && x.Status is not (InventoryStatus.LostStolen or InventoryStatus.Ordered))
                {
                    db.AuditReason = $"Imported from {file}";
                    InventoryEndpoints.Open(db, x, r.HolderUserId, r.HolderUserId is null ? r.Holder : null, r.AssignedOn ?? today, "Imported", me);
                    await db.SaveChangesAsync(ct);
                }
                created.Add(x.Id);
                db.AuditReason = $"Imported from {file}";
            }
            await db.AuditActionAsync("Import", "InventoryItem", null, file, null, null,
                new { file, created = created.Count, skipped = rows.Count(r => r.Action == "skip"), errors = rows.Count(r => r.Action == "error") }, ct);
            await db.SaveChangesAsync(ct);
            await tx.CommitAsync(ct);
            return Results.Ok(new { created = created.Count, skipped = rows.Count(r => r.Action == "skip"), errors = rows.Count(r => r.Action == "error"), ids = created });
        });
    }

    private static object Summary(string file, List<Row> rows, UserContext me) => new
    {
        file,
        total = rows.Count, create = rows.Count(r => r.Action == "create"), skip = rows.Count(r => r.Action == "skip"), errors = rows.Count(r => r.Action == "error"),
        holders = rows.Count(r => r.Action == "create" && r.Holder is not null), matchedUsers = rows.Count(r => r.Action == "create" && r.HolderUserId is not null),
        canAssign = me.HasRight(RightKeys.Inventory, RightKeys.Coordinate),
        sheets = rows.GroupBy(r => r.Sheet).Select(gr => new { name = gr.Key, rows = gr.Count() }),
        rows = rows.Select(r => new { r.Sheet, r.Line, r.Action, r.Name, r.SerialNumber, r.Model, r.Holder, r.HolderUserId, r.CountryCode, r.BranchCode, r.Status, r.AssignedOn, r.SetupSteps, r.Errors, r.Notes })
    };

    private static async Task<(string File, List<Row> Rows)> PrepareAsync(HttpRequest req, HubDbContext db, UserContext me, LookupService lookups, TimeProvider clock, CancellationToken ct)
    {
        if (!req.HasFormContentType) throw new ValidationException("file", "Send the workbook as a multipart form.");
        var form = await req.ReadFormAsync(ct);
        var f = form.Files.GetFile("file") ?? throw new ValidationException("file", "Choose the Excel workbook (.xlsx) to import.");
        var file = Path.GetFileName(f.FileName);
        if (!file.EndsWith(".xlsx", StringComparison.OrdinalIgnoreCase)) throw new ValidationException("file", "Import an Excel workbook saved as .xlsx.");
        if (f.Length == 0 || f.Length > MaxFileBytes) throw new ValidationException("file", $"The workbook must be between 1 byte and {MaxFileBytes / 1024 / 1024} MB.");
        long? Long(string k) => long.TryParse(form[k], out var v) ? v : null;
        string? S(string k) => Text.Clean(form[k].ToString());
        var options = new Options(S("typeCode"), S("categoryCode"), Enum.TryParse<InventoryStatus>(S("status"), out var st) ? st : null, S("countryCode"), S("branchCode"),
            S("purchasingDepartmentCode"), Long("technicalOwnerUserId"), Long("technicalTeamId"), Long("vendorId"), S("sheets"));

        List<XlsxReadSheet> sheets;
        try
        {
            await using var s = f.OpenReadStream();
            using var ms = new MemoryStream();
            await s.CopyToAsync(ms, ct);
            ms.Position = 0;
            sheets = XlsxReader.Read(ms, MaxRows + 50);
        }
        catch (Exception e) when (e is InvalidDataException or System.Xml.XmlException)
        {
            throw new ValidationException("file", e is InvalidDataException ? e.Message : "The workbook could not be read. Open it in Excel and save it again as .xlsx.");
        }

        var lookupsAll = await db.LookupValues.AsNoTracking().Where(v => !v.IsRetired).ToListAsync(ct);
        var countries = lookupsAll.Where(v => v.ListName == LookupLists.InventoryCountry).ToList();
        var branches = lookupsAll.Where(v => v.ListName == LookupLists.InventoryBranch).ToList();
        var steps = lookupsAll.Where(v => v.ListName == LookupLists.SetupStep).ToList();
        var typeCode = options.TypeCode ?? lookupsAll.Where(v => v.ListName == LookupLists.InventoryType && v.Category == nameof(InventoryKind.Hardware)).OrderBy(v => v.SortOrder).Select(v => v.Code).FirstOrDefault();
        var categoryCode = options.CategoryCode ?? lookupsAll.Where(v => v.ListName == LookupLists.InventoryCategory && v.Category == nameof(InventoryKind.Hardware) && v.Code == "Laptop").Select(v => v.Code).FirstOrDefault();
        var kind = lookupsAll.FirstOrDefault(v => v.ListName == LookupLists.InventoryType && v.Code == typeCode)?.Category;
        if (kind != nameof(InventoryKind.Hardware)) throw new ValidationException("typeCode", "The import creates hardware records. Choose a hardware type.");
        if (categoryCode is null) throw new ValidationException("categoryCode", "Choose the category of the imported hardware (for example Laptop).");
        var users = await db.Users.AsNoTracking().Where(u => u.IsActive).Select(u => new { u.Id, u.AccountName, u.DisplayName }).ToListAsync(ct);
        var existing = (await db.InventoryItems.IgnoreQueryFilters([HubDbContext.ArchiveFilter]).Where(x => x.SerialNumber != null).Select(x => x.SerialNumber!).ToListAsync(ct))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var wanted = options.Sheets?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries).ToHashSet(StringComparer.OrdinalIgnoreCase);

        var rows = new List<Row>();
        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var sheet in sheets.Where(s => wanted is null || wanted.Contains(s.Name)))
        {
            var (headerAt, map, stepCols) = FindHeader(sheet, steps);
            if (headerAt < 0 || !map.ContainsValue("serial") && !map.ContainsValue("model")) continue;
            for (var n = headerAt + 1; n < sheet.Rows.Count; n++)
            {
                var cells = sheet.Rows[n];
                string? Get(string field) => map.Where(m => m.Value == field).Select(m => m.Key < cells.Length ? cells[m.Key] : null).FirstOrDefault(v => v is not null);
                var serial = Get("serial");
                var model = Get("model");
                if (serial is null && model is null && Get("first") is null && Get("holder") is null) continue;
                if (rows.Count >= MaxRows) throw new ValidationException("file", $"Import at most {MaxRows:N0} rows at a time.");
                var r = new Row { Sheet = sheet.Name, Line = n + 1, SerialNumber = serial, Model = model, Status = options.Status ?? InventoryStatus.Available };

                // Holder: a hub user whose account matches the initials, otherwise the typed name.
                var initial = Get("initial");
                var person = Get("holder") ?? Text.Clean($"{Get("first")} {Get("last")}");
                var user = initial is null ? null : users.FirstOrDefault(u => string.Equals(u.AccountName, initial, StringComparison.OrdinalIgnoreCase)
                    || u.AccountName.EndsWith("\\" + initial, StringComparison.OrdinalIgnoreCase));
                user ??= person is null ? null : users.FirstOrDefault(u => string.Equals(u.DisplayName, person, StringComparison.OrdinalIgnoreCase));
                if (user is not null) { r.HolderUserId = user.Id; r.Holder = user.DisplayName; }
                else if (person is not null) r.Holder = initial is null ? person : $"{person} ({initial})";

                // Location: subsidiary ("AE", "AE-Iraq"), country, branch, or a free location text.
                var (country, branch, leftover) = Place([Get("subsidiary"), Get("country"), Get("branch"), Get("location")], countries, branches);
                r.CountryCode = country ?? options.CountryCode;
                r.BranchCode = branch ?? options.BranchCode;
                if (Get("location") is { } loc && leftover) r.Notes.Add($"Location \"{loc}\" kept as location details.");

                // Remarks: New → condition; Stolen / Lost → Lost or stolen; Not received → Ordered; anything else → notes.
                string? condition = Get("condition"), notes = Get("notes");
                if (Get("remarks") is { } remark)
                {
                    var key = Squash(remark);
                    if (key is "new" or "brandnew") condition ??= "New";
                    else if (key.Contains("stolen") || key.Contains("lost")) { r.Status = InventoryStatus.LostStolen; r.Notes.Add("Recorded as lost or stolen; the holder is kept in the notes."); }
                    else if (key.Contains("notreceived") || key.Contains("pending")) { r.Status = InventoryStatus.Ordered; r.Notes.Add("Recorded as ordered; assign it when it arrives."); }
                    else notes = notes is null ? remark : $"{notes}\n{remark}";
                }
                if (r.Holder is not null && r.Status is InventoryStatus.LostStolen or InventoryStatus.Ordered)
                    notes = $"{(r.Status == InventoryStatus.Ordered ? "Intended holder" : "Last holder")}: {r.Holder}" + (notes is null ? "" : "\n" + notes);

                r.AssignedOn = XlsxReader.Date(Get("assignedOn"));
                if (Get("assignedOn") is { } rawDate && r.AssignedOn is null) r.Errors.Add($"The deployment date \"{rawDate}\" is not a date.");
                if (r.AssignedOn > InventoryEndpoints.Today(clock)) r.Errors.Add("The deployment date is in the future.");
                r.SetupSteps = stepCols.Where(sc => sc.Key < cells.Length && Done(cells[sc.Key])).Select(sc => sc.Value).Distinct().ToList();
                var manufacturer = Get("manufacturer") ?? model?.Split(' ', StringSplitOptions.RemoveEmptyEntries).FirstOrDefault();
                r.Name = Get("name") ?? model ?? "Laptop";

                if (serial is not null && existing.Contains(serial)) { r.Action = "skip"; r.Notes.Add("A record with this serial number already exists."); rows.Add(r); continue; }
                if (serial is not null && !seen.Add(serial)) r.Errors.Add("The serial number appears more than once in the file.");

                r.Input = new InventoryEndpoints.ItemInput
                {
                    Name = r.Name, TypeCode = typeCode, CategoryCode = categoryCode, Status = r.Status, Quantity = 1, IsSerialized = true,
                    CountryCode = r.CountryCode, BranchCode = r.BranchCode, LocationDetails = leftover ? Get("location") : null, PurchaseDate = XlsxReader.Date(Get("purchaseDate")),
                    PurchasingDepartmentCode = options.PurchasingDepartmentCode, TechnicalOwnerUserId = options.TechnicalOwnerUserId, TechnicalTeamId = options.TechnicalTeamId, VendorId = options.VendorId,
                    Manufacturer = manufacturer, Model = model, SerialNumber = serial, AssetTag = Get("tag"), Processor = Get("processor"), Memory = Get("memory"), StorageCapacity = Get("storage"),
                    StorageType = Get("storageType"), OperatingSystem = Get("os"), PhysicalCondition = condition, WarrantyExpiry = XlsxReader.Date(Get("warranty")),
                    SetupSteps = [.. r.SetupSteps], Notes = notes
                };
                rows.Add(r);
            }
        }
        if (rows.Count == 0) throw new ValidationException("file", "No sheet has a recognised header row. Include at least a Serial (or Service Tag) or a Model column.");

        // Validate each row exactly as the form does, without saving.
        foreach (var r in rows.Where(r => r.Action == "create"))
        {
            try
            {
                var probe = new InventoryItem();
                await InventoryEndpoints.ApplyAsync(probe, r.Input!, null, db, me, lookups, ct);
            }
            catch (ValidationException e) { r.Errors.AddRange(e.Errors.Values.SelectMany(v => v)); }
            if (r.Errors.Count > 0) r.Action = "error";
        }
        db.ChangeTracker.Clear();
        return (file, rows);
    }

    private static (int Row, Dictionary<int, string> Map, Dictionary<int, string> Steps) FindHeader(XlsxReadSheet sheet, List<LookupValue> steps)
    {
        for (var n = 0; n < Math.Min(sheet.Rows.Count, 15); n++)
        {
            var map = new Dictionary<int, string>();
            var stepCols = new Dictionary<int, string>();
            var cells = sheet.Rows[n];
            for (var c = 0; c < cells.Length; c++)
            {
                if (cells[c] is not { } h) continue;
                var key = Squash(h);
                if (Headers.TryGetValue(key, out var field) && !map.ContainsValue(field)) map[c] = field;
                else if (steps.FirstOrDefault(s => Squash(s.Label) == key || Squash(s.Code) == key) is { } step) stepCols[c] = step.Code;
            }
            if (map.Count >= 2) return (n, map, stepCols);
        }
        return (-1, [], []);
    }

    /// <summary>Finds the country and branch in subsidiary / country / branch / location texts. "AE-Iraq" is the AE branch in Iraq.</summary>
    internal static (string? Country, string? Branch, bool Leftover) Place(IEnumerable<string?> texts, List<LookupValue> countries, List<LookupValue> branches)
    {
        string? country = null, branch = null;
        var leftover = false;
        foreach (var text in texts)
        {
            if (text is null) continue;
            var parts = text.Split(['-', '/', ',', '–'], StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
            var matchedAny = false;
            foreach (var p in parts)
            {
                var key = Squash(p);
                var b = branches.FirstOrDefault(v => Squash(v.Code) == key || Squash(v.Label) == key || Squash(v.Label) == key + "branch");
                var c = countries.FirstOrDefault(v => Squash(v.Code) == key || Squash(v.Label) == key);
                if (b is not null && branch is null) { branch = b.Code; matchedAny = true; }
                if (c is not null && (country is null || branch is not null && c.Code != branch)) { country = c.Code; matchedAny = true; }
                else if (b is not null && country is null && countries.Any(v => v.Code == b.Code)) { country = b.Code; matchedAny = true; }
            }
            if (!matchedAny) leftover = true;
        }
        // "Saudi Arabia" alone: the branch that carries the country's code, when there is one.
        if (branch is null && country is not null && branches.Any(v => v.Code == country)) branch = country;
        return (country, branch, leftover);
    }

    private static bool Done(string? v) => v is not null && Squash(v) is "done" or "yes" or "y" or "x" or "true" or "1" or "ok" or "completed" or "✓" or "✔";

    internal static string Squash(string s) => NonWord().Replace(s, "").ToLowerInvariant();

    [GeneratedRegex(@"[^\p{L}\p{N}✓✔]+")]
    private static partial Regex NonWord();
}
