using System.Text.RegularExpressions;

namespace TioHub.Api.Common;

/// <summary>A140: contracts, payments and inventory share one fixed currency rule: a three-letter ISO code. Currencies are not a configuration list.</summary>
public static partial class CurrencyCode
{
    public const string Message = "Select the currency (a three-letter code such as AED or USD).";

    public static string? Clean(string? value) => Text.Clean(value)?.ToUpperInvariant();

    public static bool IsValid(string code) => Pattern().IsMatch(code);

    [GeneratedRegex("^[A-Z]{3}$")]
    private static partial Regex Pattern();
}
