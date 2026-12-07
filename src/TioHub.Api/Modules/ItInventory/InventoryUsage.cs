using Microsoft.EntityFrameworkCore;
using TioHub.Api.Data;
using TioHub.Api.Modules.Admin;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>A130: how many inventory records (archived included) use each value of an inventory configuration list, for the Configuration page and deletion safety.</summary>
public static class InventoryUsage
{
    public static readonly string[] Lists =
    [
        LookupLists.InventoryType, LookupLists.InventoryCategory, LookupLists.InventoryCountry, LookupLists.InventoryBranch, LookupLists.Department,
        LookupLists.Currency, LookupLists.InventoryCriticality, LookupLists.InventoryEnvironment, LookupLists.LicenseModel, LookupLists.SetupStep
    ];

    public static async Task<Dictionary<string, int>> CountsAsync(HubDbContext db, string list, CancellationToken ct)
    {
        var items = db.InventoryItems.IgnoreQueryFilters([HubDbContext.ArchiveFilter]);
        IEnumerable<string?> codes = list switch
        {
            LookupLists.InventoryType => await items.Select(x => (string?)x.TypeCode).ToListAsync(ct),
            LookupLists.InventoryCategory => await items.Select(x => x.CategoryCode).ToListAsync(ct),
            LookupLists.InventoryCountry => await items.Select(x => x.CountryCode).ToListAsync(ct),
            LookupLists.InventoryBranch => await items.Select(x => x.BranchCode).ToListAsync(ct),
            LookupLists.Department => (await items.Select(x => new { x.PurchasingDepartmentCode, x.BusinessOwnerDepartmentCode, x.BeneficiaryDepartmentCode }).ToListAsync(ct))
                .SelectMany(x => new[] { x.PurchasingDepartmentCode, x.BusinessOwnerDepartmentCode, x.BeneficiaryDepartmentCode })
                .Concat(await db.InventoryBeneficiaries.Where(b => b.DepartmentCode != null).Select(b => b.DepartmentCode).ToListAsync(ct)),
            LookupLists.Currency => (await items.Select(x => x.CurrencyCode).ToListAsync(ct)).Concat(await db.InventoryRenewals.Select(r => r.CurrencyCode).ToListAsync(ct)),
            LookupLists.InventoryCriticality => await items.Select(x => x.CriticalityCode).ToListAsync(ct),
            LookupLists.InventoryEnvironment => await items.Select(x => x.EnvironmentCode).ToListAsync(ct),
            LookupLists.LicenseModel => await items.Select(x => x.LicenseModelCode).ToListAsync(ct),
            LookupLists.SetupStep => (await items.Where(x => x.SetupSteps != null).Select(x => x.SetupSteps).ToListAsync(ct)).SelectMany(InventoryRules.SplitSteps),
            _ => []
        };
        return codes.Where(c => !string.IsNullOrEmpty(c)).GroupBy(c => c!).ToDictionary(g => g.Key, g => g.Count());
    }
}
