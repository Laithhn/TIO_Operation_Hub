using Microsoft.EntityFrameworkCore;
using TioHub.Api.Modules.ItInventory;

namespace TioHub.Api.Data;

/// <summary>
/// A130 — FICTIONAL DEVELOPMENT DATA ONLY: IT inventory records for the six business scenarios of the inventory module.
/// Every name, serial number, reference and address is invented (vendors and hosts use example.com / example.net, addresses are documentation ranges).
///   1. A laptop bought by IT, assigned to an engineer, with its setup checklist; a spare laptop; a laptop held by a person without a hub account; a stolen laptop.
///   2. Microsoft 365 licences bought by IT for several departments: named seats, shared seats, an annual renewal within 30 days.
///   3. A cloud server for a customer project: monthly cost and price, 90-day cancellation notice, automatic renewal.
///   4. Software bought by one department for another department and a customer.
///   5. An internet line (other IT service) whose renewal is overdue.
///   6. An SSL certificate that has expired.
/// Seeded once (when no inventory record exists), after the main demo data.
/// </summary>
public static class DevelopmentInventoryData
{
    public static async Task SeedAsync(HubDbContext db, DateTimeOffset now, CancellationToken ct)
    {
        if (await db.InventoryItems.IgnoreQueryFilters().AnyAsync(ct)) return;
        var users = await db.Users.Where(u => u.AccountName.StartsWith("DEV\\")).ToDictionaryAsync(u => u.AccountName, u => u.Id, ct);
        long? U(string account) => users.TryGetValue(account, out var id) ? id : null;
        var ops = await db.Teams.Where(t => t.Code == "OPS").Select(t => (long?)t.Id).FirstOrDefaultAsync(ct);
        var nta = await db.Clients.IgnoreQueryFilters().Where(c => c.Code == "DEMO-NTA").Select(c => (long?)c.Id).FirstOrDefaultAsync(ct);
        var hcp = await db.Clients.IgnoreQueryFilters().Where(c => c.Code == "DEMO-HCP").Select(c => (long?)c.Id).FirstOrDefaultAsync(ct);
        var ntaProject = await db.Projects.IgnoreQueryFilters().Where(p => p.Code == "DEMO-NTA-OPS").Select(p => (long?)p.Id).FirstOrDefaultAsync(ct);
        var today = DateOnly.FromDateTime(now.UtcDateTime);

        var dell = new InventoryVendor { Name = "Example Computers LLC (fictional)", ContactPerson = "Sales desk", Email = "sales@example.com", Website = "https://www.example.com" };
        var cloud = new InventoryVendor { Name = "Example Cloud Services (fictional)", ContactPerson = "Account manager", Email = "accounts@example.net", SupportPortal = "https://support.example.net" };
        var soft = new InventoryVendor { Name = "Example Software Reseller (fictional)", Email = "licensing@example.com" };
        var telco = new InventoryVendor { Name = "Example Telecom (fictional)", Phone = "+000 000 0000" };
        db.InventoryVendors.AddRange(dell, cloud, soft, telco);
        await db.SaveChangesAsync(ct);

        InventoryItem Laptop(string serial, string model, InventoryStatus status, string country, string branch, string? steps, string? notes = null) => new()
        {
            Name = model, Kind = InventoryKind.Hardware, TypeCode = "Hardware", CategoryCode = "Laptop", Status = status, IsSerialized = true, Quantity = 1, VendorId = dell.Id,
            Manufacturer = model.Split(' ')[0], Model = model, SerialNumber = serial, Processor = "Core i7 (demo)", Memory = "16 GB", StorageCapacity = "512 GB", StorageType = "SSD",
            OperatingSystem = "Windows 11 Pro", PurchaseDate = today.AddDays(-200), WarrantyExpiry = today.AddDays(165), CountryCode = country, BranchCode = branch,
            PurchasedByUserId = U("DEV\\lead"), PurchasingDepartmentCode = "IT", BeneficiaryDepartmentCode = "SoftwareOperations", TechnicalTeamId = ops, CriticalityCode = "Medium",
            SetupSteps = steps, PhysicalCondition = "Good", Notes = notes, CurrencyCode = "AED", Cost = 4200m, BillingFrequency = BillingFrequency.OneTime
        };
        // 1. Laptops.
        var assigned = Laptop("DEMO-SN-0001", "Latitude 5440 (demo)", InventoryStatus.Assigned, "SA", "SA", ";ExoMigration;O365;BarracudaVpn;Partition;Driver;Teams;SoftwareCenter;MFA;");
        assigned.AssignedUserId = U("DEV\\engineer");
        var spare = Laptop("DEMO-SN-0002", "Latitude 5440 (demo)", InventoryStatus.Available, "AE", "AE", ";O365;Driver;", "Spare laptop for new joiners (demo).");
        var byName = Laptop("DEMO-SN-0003", "ThinkPad T14 (demo)", InventoryStatus.Assigned, "IQ", "AE", ";O365;Teams;MFA;");
        byName.AssignedHolderName = "Sample Employee (SE)";
        var stolen = Laptop("DEMO-SN-0004", "ThinkPad T14 (demo)", InventoryStatus.LostStolen, "MA", "MA", null, "Reported stolen (demo). Last holder: Sample Employee Two.");
        // 2. Microsoft 365 licences.
        var m365 = new InventoryItem
        {
            Name = "Microsoft 365 E3 (demo)", Kind = InventoryKind.Software, TypeCode = "Software", CategoryCode = "Microsoft365Licenses", Status = InventoryStatus.Active, VendorId = soft.Id,
            Publisher = "Microsoft", LicenseModelCode = "PerUser", LicenseEdition = "E3", SubscriptionReference = "DEMO-SUB-365", PurchasedSeats = 10, UnnamedSeatsInUse = 2,
            ActivationDate = today.AddDays(-340), ExpirationDate = today.AddDays(25), RenewalRequired = true, RenewalFrequency = BillingFrequency.Annual, AutoRenew = false,
            RenewalOwnerUserId = U("DEV\\manager"), RenewalStatus = RenewalStatus.Upcoming, TechnicalOwnerUserId = U("DEV\\engineer2"),
            PurchasedByUserId = U("DEV\\lead"), PurchasingDepartmentCode = "IT", BeneficiaryDepartmentCode = "SoftwareOperations",
            Beneficiaries = [new InventoryBeneficiary { DepartmentCode = "ServiceDepartment" }, new InventoryBeneficiary { DepartmentCode = "Finance" }],
            CurrencyCode = "USD", Cost = 4320m, BillingFrequency = BillingFrequency.Annual, CountryCode = "AE", CriticalityCode = "High", PortalUrl = "https://admin.example.com"
        };
        // 3. Cloud server for a customer project (cost and price, cancellation notice).
        var server = new InventoryItem
        {
            Name = "VDC application server (demo)", Kind = InventoryKind.Cloud, TypeCode = "Cloud", CategoryCode = "CloudVirtualMachine", Status = InventoryStatus.Active, VendorId = cloud.Id,
            ServiceType = "IaaS virtual data center", AccountReference = "DEMO-VDC-001", ServerName = "demo-app-01", Hostname = "demo-app-01.example.net", VirtualCpu = "8 vCPU", Memory = "16 GB",
            StorageCapacity = "400 GB general + 100 GB SSD", OperatingSystem = "Windows Server", PublicIp = "203.0.113.10", PrivateIp = "10.0.0.10", HostingRegion = "Riyadh (demo)",
            EnvironmentCode = "Production", BackupStatus = "Daily, 14 days", MonitoringStatus = "Provider monitoring", ContractReference = "DEMO-PROPOSAL-01",
            ActivationDate = today.AddDays(-975), ExpirationDate = today.AddDays(120), RenewalRequired = true, RenewalFrequency = BillingFrequency.Quarterly, AutoRenew = true, NoticeDays = 90,
            RenewalOwnerUserId = U("DEV\\lead"), RenewalStatus = RenewalStatus.Upcoming, TechnicalOwnerUserId = U("DEV\\engineer"), TechnicalTeamId = ops,
            BeneficiaryClientId = nta, ProjectId = ntaProject, BeneficiaryDepartmentCode = "ServiceDepartment", PurchasingDepartmentCode = "IT",
            CurrencyCode = "SAR", Cost = 1849.09m, Price = 2400m, BillingFrequency = BillingFrequency.Monthly, CountryCode = "SA", CriticalityCode = "Critical",
            RenewalNotes = "Minimum term ended; continues automatically three months at a time unless written notice is given (demo)."
        };
        // 4. Software bought by one department for another department and a customer.
        var jira = new InventoryItem
        {
            Name = "Service desk software (demo)", Kind = InventoryKind.Software, TypeCode = "Software", CategoryCode = "SaaSSubscriptions", Status = InventoryStatus.Active, VendorId = soft.Id,
            Publisher = "Example Publisher", LicenseModelCode = "Subscription", PurchasedSeats = 5, ActivationDate = today.AddDays(-100), ExpirationDate = today.AddDays(265),
            RenewalRequired = true, RenewalFrequency = BillingFrequency.Annual, RenewalOwnerUserId = U("DEV\\manager"), RenewalStatus = RenewalStatus.Upcoming,
            PurchasedByUserId = U("DEV\\manager"), PurchasingDepartmentCode = "Finance", BusinessOwnerUserId = U("DEV\\manager"), BusinessOwnerDepartmentCode = "SoftwareOperations",
            BeneficiaryDepartmentCode = "ServiceDepartment", BeneficiaryClientId = hcp, TechnicalOwnerUserId = U("DEV\\engineer2"),
            CurrencyCode = "EUR", Cost = 900m, Price = 1200m, BillingFrequency = BillingFrequency.Annual, CountryCode = "AE"
        };
        // 5. Internet line with an overdue renewal.
        var line = new InventoryItem
        {
            Name = "Office internet line (demo)", Kind = InventoryKind.Service, TypeCode = "Service", CategoryCode = "InternetLines", Status = InventoryStatus.Active, VendorId = telco.Id,
            ServiceReference = "DEMO-LINE-77", ContractReference = "DEMO-TEL-2025", SupportContact = "Example Telecom support (demo)", ActivationDate = today.AddDays(-370), ExpirationDate = today.AddDays(-5),
            RenewalRequired = true, RenewalFrequency = BillingFrequency.Annual, RenewalOwnerUserId = U("DEV\\lead"), RenewalStatus = RenewalStatus.PendingRenewal, TechnicalTeamId = ops,
            CurrencyCode = "AED", Cost = 650m, BillingFrequency = BillingFrequency.Monthly, CountryCode = "AE", BranchCode = "AE", BeneficiaryDepartmentCode = "IT"
        };
        // 6. An expired SSL certificate.
        var ssl = new InventoryItem
        {
            Name = "Wildcard SSL certificate (demo)", Kind = InventoryKind.Service, TypeCode = "Service", CategoryCode = "SSLCertificates", Status = InventoryStatus.Expired, VendorId = cloud.Id,
            ServiceReference = "*.example.net", ActivationDate = today.AddDays(-400), ExpirationDate = today.AddDays(-35),
            CurrencyCode = "USD", Cost = 250m, BillingFrequency = BillingFrequency.Annual, CountryCode = "AE", TechnicalOwnerUserId = U("DEV\\engineer2")
        };
        db.InventoryItems.AddRange(assigned, spare, byName, stolen, m365, server, jira, line, ssl);
        await db.SaveChangesAsync(ct);

        db.InventoryAssignments.AddRange(
            new InventoryAssignment { ItemId = assigned.Id, UserId = U("DEV\\engineer"), AssignedOn = today.AddDays(-180), AssignedById = U("DEV\\lead"), Notes = "New laptop (demo)." },
            new InventoryAssignment { ItemId = byName.Id, HolderName = "Sample Employee (SE)", AssignedOn = today.AddDays(-90), AssignedById = U("DEV\\lead") },
            new InventoryAssignment { ItemId = spare.Id, UserId = U("DEV\\engineer2"), AssignedOn = today.AddDays(-150), ReturnedOn = today.AddDays(-30), ReturnedById = U("DEV\\lead"), ConditionOnReturn = "Good" },
            new InventoryAssignment { ItemId = m365.Id, UserId = U("DEV\\engineer"), AssignedOn = today.AddDays(-300), AssignedById = U("DEV\\lead") },
            new InventoryAssignment { ItemId = m365.Id, UserId = U("DEV\\engineer2"), AssignedOn = today.AddDays(-300), AssignedById = U("DEV\\lead") },
            new InventoryAssignment { ItemId = m365.Id, HolderName = "Sample Finance Officer", AssignedOn = today.AddDays(-120), AssignedById = U("DEV\\lead") });
        db.InventoryRenewals.Add(new InventoryRenewal
        {
            ItemId = jira.Id, RenewedAt = now.AddDays(-100), RenewedById = U("DEV\\manager"), PreviousExpiration = today.AddDays(-100), NewStart = today.AddDays(-100), NewExpiration = today.AddDays(265),
            PreviousCost = 800m, NewCost = 900m, PreviousPrice = 1100m, NewPrice = 1200m, CurrencyCode = "EUR", Notes = "Annual renewal with a price increase (demo)."
        });
        await db.SaveChangesAsync(ct);
    }
}
