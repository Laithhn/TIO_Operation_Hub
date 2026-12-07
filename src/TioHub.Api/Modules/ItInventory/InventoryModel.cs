using Microsoft.EntityFrameworkCore;
using TioHub.Api.Modules.Access;
using TioHub.Api.Modules.Catalogue;
using TioHub.Api.Modules.Clients;
using TioHub.Api.Modules.Teams;

namespace TioHub.Api.Modules.ItInventory;

/// <summary>A130: table mapping of the IT inventory (schema itam). Lookup codes are stored as text, as everywhere in the hub.</summary>
public static class InventoryModel
{
    public static void ConfigureItInventory(this ModelBuilder m)
    {
        m.Entity<InventoryItem>(e =>
        {
            e.ToTable("InventoryItem", "itam");
            e.Property(x => x.Ref).HasMaxLength(20).HasDefaultValueSql("CONCAT('INV-', NEXT VALUE FOR [itam].[InventoryNumbers])").ValueGeneratedOnAdd();
            e.Property(x => x.Ref).Metadata.SetAfterSaveBehavior(Microsoft.EntityFrameworkCore.Metadata.PropertySaveBehavior.Ignore);
            e.HasIndex(x => x.Ref).IsUnique();
            e.Property(x => x.Name).HasMaxLength(200);
            e.Property(x => x.TypeCode).HasMaxLength(40);
            e.Property(x => x.CategoryCode).HasMaxLength(100);
            e.Property(x => x.Description).HasMaxLength(4000);
            foreach (var code in new[] { nameof(InventoryItem.CriticalityCode), nameof(InventoryItem.CountryCode), nameof(InventoryItem.BranchCode), nameof(InventoryItem.PurchasingDepartmentCode),
                nameof(InventoryItem.BusinessOwnerDepartmentCode), nameof(InventoryItem.BeneficiaryDepartmentCode), nameof(InventoryItem.CurrencyCode), nameof(InventoryItem.LicenseModelCode),
                nameof(InventoryItem.EnvironmentCode) })
                e.Property(code).HasMaxLength(100);
            e.Property(x => x.LocationDetails).HasMaxLength(500);
            e.Property(x => x.RelatedService).HasMaxLength(200);
            e.Property(x => x.RenewalNotes).HasMaxLength(2000);
            e.Property(x => x.Specifications).HasMaxLength(2000);
            e.Property(x => x.Notes).HasMaxLength(4000);
            e.Property(x => x.SerialNumber).HasMaxLength(100);
            e.Property(x => x.AssetTag).HasMaxLength(100);
            e.Property(x => x.PortalUrl).HasMaxLength(500);
            e.Property(x => x.ServiceUrl).HasMaxLength(500);
            e.Property(x => x.AssignedHolderName).HasMaxLength(150);
            e.Property(x => x.StorageType).HasMaxLength(50);
            e.Property(x => x.SetupSteps).HasMaxLength(1000);
            e.Property(x => x.PublicIp).HasMaxLength(64);
            e.Property(x => x.PrivateIp).HasMaxLength(64);
            e.Property(x => x.Cost).HasPrecision(18, 2);
            e.Property(x => x.Price).HasPrecision(18, 2);
            // Serial numbers and asset tags identify one asset: unique among records that are not archived.
            e.HasIndex(x => x.SerialNumber).IsUnique().HasFilter("[SerialNumber] IS NOT NULL AND [ArchivedAt] IS NULL");
            e.HasIndex(x => x.AssetTag).IsUnique().HasFilter("[AssetTag] IS NOT NULL AND [ArchivedAt] IS NULL");
            e.HasIndex(x => new { x.Kind, x.Status });
            e.HasIndex(x => x.NextRenewalDate);
            e.HasIndex(x => x.ExpirationDate);
            e.HasIndex(x => x.CountryCode);
            e.HasIndex(x => x.BranchCode);
            e.HasIndex(x => x.BeneficiaryDepartmentCode);
            e.HasIndex(x => x.TechnicalOwnerUserId);
            e.HasIndex(x => x.RenewalOwnerUserId);
            e.HasIndex(x => x.AssignedUserId);
            e.HasOne(x => x.Vendor).WithMany().HasForeignKey(x => x.VendorId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.PurchasedBy).WithMany().HasForeignKey(x => x.PurchasedByUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.BusinessOwner).WithMany().HasForeignKey(x => x.BusinessOwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.AssignedUser).WithMany().HasForeignKey(x => x.AssignedUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.TechnicalOwner).WithMany().HasForeignKey(x => x.TechnicalOwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.RenewalOwner).WithMany().HasForeignKey(x => x.RenewalOwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.TechnicalTeamId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.BeneficiaryClientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Beneficiaries).WithOne().HasForeignKey(x => x.ItemId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Assignments).WithOne().HasForeignKey(x => x.ItemId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Renewals).WithOne().HasForeignKey(x => x.ItemId).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<InventoryBeneficiary>(e =>
        {
            e.ToTable("InventoryBeneficiary", "itam", t => t.HasCheckConstraint("CK_InventoryBeneficiary_OneTarget", "([DepartmentCode] IS NULL AND [ClientId] IS NOT NULL) OR ([DepartmentCode] IS NOT NULL AND [ClientId] IS NULL)"));
            e.Property(x => x.DepartmentCode).HasMaxLength(100);
            e.HasIndex(x => new { x.ItemId, x.DepartmentCode }).IsUnique().HasFilter("[DepartmentCode] IS NOT NULL");
            e.HasIndex(x => new { x.ItemId, x.ClientId }).IsUnique().HasFilter("[ClientId] IS NOT NULL");
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<InventoryAssignment>(e =>
        {
            e.ToTable("InventoryAssignment", "itam", t => t.HasCheckConstraint("CK_InventoryAssignment_Holder", "([UserId] IS NULL AND [HolderName] IS NOT NULL) OR ([UserId] IS NOT NULL AND [HolderName] IS NULL)"));
            e.Property(x => x.HolderName).HasMaxLength(150);
            e.Property(x => x.ConditionOnReturn).HasMaxLength(200);
            e.Property(x => x.Notes).HasMaxLength(1000);
            // One open assignment per person and item; hardware's single holder is enforced in a locked transaction.
            e.HasIndex(x => new { x.ItemId, x.UserId }).IsUnique().HasFilter("[ReturnedOn] IS NULL AND [UserId] IS NOT NULL");
            e.HasIndex(x => new { x.UserId, x.ReturnedOn });
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.AssignedBy).WithMany().HasForeignKey(x => x.AssignedById).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.ReturnedBy).WithMany().HasForeignKey(x => x.ReturnedById).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<InventoryRenewal>(e =>
        {
            e.ToTable("InventoryRenewal", "itam");
            e.Property(x => x.CurrencyCode).HasMaxLength(100);
            e.Property(x => x.Notes).HasMaxLength(2000);
            foreach (var p in new[] { nameof(InventoryRenewal.PreviousCost), nameof(InventoryRenewal.PreviousPrice), nameof(InventoryRenewal.NewCost), nameof(InventoryRenewal.NewPrice) })
                e.Property(p).HasPrecision(18, 2);
            e.HasIndex(x => new { x.ItemId, x.RenewedAt });
            e.HasOne(x => x.RenewedBy).WithMany().HasForeignKey(x => x.RenewedById).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<InventoryVendor>(e =>
        {
            e.ToTable("Vendor", "itam");
            e.Property(x => x.Name).HasMaxLength(150);
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.ContactPerson).HasMaxLength(150);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.Phone).HasMaxLength(30);
            e.Property(x => x.Website).HasMaxLength(500);
            e.Property(x => x.SupportPortal).HasMaxLength(500);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.Property(x => x.IsActive).HasDefaultValue(true);
        });
    }
}
