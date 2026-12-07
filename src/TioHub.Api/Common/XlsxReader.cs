using System.Globalization;
using System.IO.Compression;
using System.Xml;
using System.Xml.Linq;

namespace TioHub.Api.Common;

/// <summary>One worksheet read from a workbook: its name and its rows, each a list of cell texts by column (null for an empty cell).</summary>
public sealed record XlsxReadSheet(string Name, IReadOnlyList<string?[]> Rows);

/// <summary>
/// A130: minimal Office Open XML workbook reader for imports (no third-party package). Reads cell values only: shared strings,
/// inline strings, formula results, booleans and numbers (as invariant text; dates stay Excel serial numbers). Formulas are never
/// evaluated, DTDs are refused, and the number of rows and the size of each part are capped.
/// </summary>
public static class XlsxReader
{
    private const string Main = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    private const string Rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    private const long MaxPartBytes = 50L * 1024 * 1024;

    public static List<XlsxReadSheet> Read(Stream stream, int maxRows = 10_000, int maxColumns = 200)
    {
        using var zip = new ZipArchive(stream, ZipArchiveMode.Read, leaveOpen: true);
        var shared = new List<string>();
        if (Load(zip, "xl/sharedStrings.xml") is { } sst)
            shared.AddRange(sst.Root!.Elements(X("si")).Select(si => string.Concat(si.Descendants(X("t")).Select(t => t.Value))));
        var workbook = Load(zip, "xl/workbook.xml") ?? throw new InvalidDataException("The file is not an Excel workbook (.xlsx).");
        var rels = Load(zip, "xl/_rels/workbook.xml.rels");
        var targets = rels?.Root!.Elements().ToDictionary(e => (string?)e.Attribute("Id") ?? "", e => (string?)e.Attribute("Target") ?? "") ?? [];
        var result = new List<XlsxReadSheet>();
        foreach (var s in workbook.Root!.Element(X("sheets"))?.Elements(X("sheet")) ?? [])
        {
            var name = (string?)s.Attribute("name") ?? $"Sheet{result.Count + 1}";
            var rid = (string?)s.Attribute(XName.Get("id", Rel)) ?? "";
            if (!targets.TryGetValue(rid, out var target)) continue;
            var path = target.StartsWith('/') ? target.TrimStart('/') : "xl/" + target;
            var doc = Load(zip, path);
            if (doc is null) continue;
            var rows = new List<string?[]>();
            foreach (var row in doc.Root!.Element(X("sheetData"))?.Elements(X("row")) ?? [])
            {
                var index = int.TryParse((string?)row.Attribute("r"), out var r) ? r - 1 : rows.Count;
                if (index >= maxRows) throw new InvalidDataException($"The sheet {name} has more than {maxRows:N0} rows.");
                var cells = new Dictionary<int, string?>();
                var next = 0;
                foreach (var c in row.Elements(X("c")))
                {
                    var col = Column((string?)c.Attribute("r")) ?? next;
                    next = col + 1;
                    if (col >= maxColumns) continue;
                    cells[col] = Value(c, shared);
                }
                while (rows.Count < index) rows.Add([]);
                var arr = new string?[cells.Count == 0 ? 0 : cells.Keys.Max() + 1];
                foreach (var (k, v) in cells) arr[k] = v;
                rows.Add(arr);
            }
            result.Add(new XlsxReadSheet(name, rows));
        }
        return result;
    }

    /// <summary>An Excel date serial number (or a yyyy-mm-dd / dd/mm/yyyy text) as a date.</summary>
    public static DateOnly? Date(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var v = value.Trim();
        if (double.TryParse(v, NumberStyles.Float, CultureInfo.InvariantCulture, out var serial))
            return serial is > 1 and < 2958466 ? DateOnly.FromDateTime(DateTime.FromOADate(Math.Floor(serial))) : null;
        string[] formats = ["yyyy-MM-dd", "d/M/yyyy", "dd/MM/yyyy", "d-M-yyyy", "d MMM yyyy", "d-MMM-yyyy", "d-MMM-yy", "MMM d, yyyy"];
        return DateOnly.TryParseExact(v, formats, CultureInfo.InvariantCulture, DateTimeStyles.None, out var d) ? d : null;
    }

    private static XName X(string local) => XName.Get(local, Main);

    private static XDocument? Load(ZipArchive zip, string path)
    {
        var entry = zip.GetEntry(path);
        if (entry is null) return null;
        if (entry.Length > MaxPartBytes) throw new InvalidDataException("The workbook is too large to import.");
        using var s = entry.Open();
        using var reader = XmlReader.Create(s, new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null, MaxCharactersInDocument = MaxPartBytes * 2 });
        return XDocument.Load(reader);
    }

    private static int? Column(string? reference)
    {
        if (string.IsNullOrEmpty(reference)) return null;
        var n = 0;
        foreach (var ch in reference)
        {
            if (ch is >= 'A' and <= 'Z') n = n * 26 + (ch - 'A' + 1);
            else break;
        }
        return n == 0 ? null : n - 1;
    }

    private static string? Value(XElement c, List<string> shared)
    {
        var type = (string?)c.Attribute("t");
        string? text = type == "inlineStr" ? string.Concat(c.Element(X("is"))?.Descendants(X("t")).Select(t => t.Value) ?? []) : c.Element(X("v"))?.Value;
        if (text is null) return null;
        if (type == "s") return int.TryParse(text, out var i) && i >= 0 && i < shared.Count ? Clean(shared[i]) : null;
        if (type == "b") return text == "1" ? "TRUE" : "FALSE";
        return Clean(text);
    }

    private static string? Clean(string s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();
}
