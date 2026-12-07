using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TioHub.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class ItInventory : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "itam");

            migrationBuilder.CreateSequence<int>(
                name: "InventoryNumbers",
                schema: "itam",
                startValue: 1001L);

            migrationBuilder.CreateTable(
                name: "Vendor",
                schema: "itam",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    ContactPerson = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    Email = table.Column<string>(type: "nvarchar(254)", maxLength: 254, nullable: true),
                    Phone = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    Website = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    SupportPortal = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    IsActive = table.Column<bool>(type: "bit", nullable: false, defaultValue: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CreatedById = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    UpdatedById = table.Column<long>(type: "bigint", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Vendor", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Vendor_User_CreatedById",
                        column: x => x.CreatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_Vendor_User_UpdatedById",
                        column: x => x.UpdatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "InventoryItem",
                schema: "itam",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Ref = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false, defaultValueSql: "CONCAT('INV-', NEXT VALUE FOR [itam].[InventoryNumbers])"),
                    Name = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Kind = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    TypeCode = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    CategoryCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Description = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    VendorId = table.Column<long>(type: "bigint", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    CriticalityCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Quantity = table.Column<int>(type: "int", nullable: false),
                    IsSerialized = table.Column<bool>(type: "bit", nullable: false),
                    PurchaseDate = table.Column<DateOnly>(type: "date", nullable: true),
                    ActivationDate = table.Column<DateOnly>(type: "date", nullable: true),
                    ExpirationDate = table.Column<DateOnly>(type: "date", nullable: true),
                    CountryCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    BranchCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    LocationDetails = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    PurchasedByUserId = table.Column<long>(type: "bigint", nullable: true),
                    PurchasingDepartmentCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    BusinessOwnerUserId = table.Column<long>(type: "bigint", nullable: true),
                    BusinessOwnerDepartmentCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    BeneficiaryDepartmentCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    BeneficiaryClientId = table.Column<long>(type: "bigint", nullable: true),
                    AssignedUserId = table.Column<long>(type: "bigint", nullable: true),
                    AssignedHolderName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    TechnicalOwnerUserId = table.Column<long>(type: "bigint", nullable: true),
                    TechnicalTeamId = table.Column<long>(type: "bigint", nullable: true),
                    RenewalOwnerUserId = table.Column<long>(type: "bigint", nullable: true),
                    ProductId = table.Column<long>(type: "bigint", nullable: true),
                    ProjectId = table.Column<long>(type: "bigint", nullable: true),
                    RelatedService = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Cost = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    Price = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    CurrencyCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    BillingFrequency = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    RenewalRequired = table.Column<bool>(type: "bit", nullable: false),
                    NextRenewalDate = table.Column<DateOnly>(type: "date", nullable: true),
                    RenewalFrequency = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: true),
                    AutoRenew = table.Column<bool>(type: "bit", nullable: false),
                    NoticeDays = table.Column<int>(type: "int", nullable: true),
                    RenewalStatus = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    RenewalNotes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Manufacturer = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    Model = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    SerialNumber = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    AssetTag = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Specifications = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Processor = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    Memory = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    StorageCapacity = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    StorageType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    OperatingSystem = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    PhysicalCondition = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    WarrantyExpiry = table.Column<DateOnly>(type: "date", nullable: true),
                    SetupSteps = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    Publisher = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    LicenseModelCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    LicenseEdition = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    SubscriptionReference = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    PurchasedSeats = table.Column<int>(type: "int", nullable: true),
                    UnnamedSeatsInUse = table.Column<int>(type: "int", nullable: true),
                    PortalUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    ServiceType = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    AccountReference = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    ServerName = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    Hostname = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    VirtualCpu = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    PublicIp = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    PrivateIp = table.Column<string>(type: "nvarchar(64)", maxLength: 64, nullable: true),
                    HostingRegion = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    EnvironmentCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    BackupStatus = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    MonitoringStatus = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    SupportReference = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    ServiceReference = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    ContractReference = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    ServiceUrl = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    SupportContact = table.Column<string>(type: "nvarchar(400)", maxLength: 400, nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: true),
                    ArchivedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: true),
                    ArchivedById = table.Column<long>(type: "bigint", nullable: true),
                    ArchiveReason = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CreatedById = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    UpdatedById = table.Column<long>(type: "bigint", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InventoryItem", x => x.Id);
                    table.ForeignKey(
                        name: "FK_InventoryItem_Client_BeneficiaryClientId",
                        column: x => x.BeneficiaryClientId,
                        principalSchema: "clients",
                        principalTable: "Client",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_Product_ProductId",
                        column: x => x.ProductId,
                        principalSchema: "catalogue",
                        principalTable: "Product",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_Project_ProjectId",
                        column: x => x.ProjectId,
                        principalSchema: "clients",
                        principalTable: "Project",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_Team_TechnicalTeamId",
                        column: x => x.TechnicalTeamId,
                        principalSchema: "teams",
                        principalTable: "Team",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_ArchivedById",
                        column: x => x.ArchivedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_AssignedUserId",
                        column: x => x.AssignedUserId,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_BusinessOwnerUserId",
                        column: x => x.BusinessOwnerUserId,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_CreatedById",
                        column: x => x.CreatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_PurchasedByUserId",
                        column: x => x.PurchasedByUserId,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_RenewalOwnerUserId",
                        column: x => x.RenewalOwnerUserId,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_TechnicalOwnerUserId",
                        column: x => x.TechnicalOwnerUserId,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_User_UpdatedById",
                        column: x => x.UpdatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryItem_Vendor_VendorId",
                        column: x => x.VendorId,
                        principalSchema: "itam",
                        principalTable: "Vendor",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "InventoryAssignment",
                schema: "itam",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ItemId = table.Column<long>(type: "bigint", nullable: false),
                    UserId = table.Column<long>(type: "bigint", nullable: true),
                    HolderName = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: true),
                    AssignedOn = table.Column<DateOnly>(type: "date", nullable: false),
                    AssignedById = table.Column<long>(type: "bigint", nullable: true),
                    ReturnedOn = table.Column<DateOnly>(type: "date", nullable: true),
                    ReturnedById = table.Column<long>(type: "bigint", nullable: true),
                    ConditionOnReturn = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CreatedById = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    UpdatedById = table.Column<long>(type: "bigint", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InventoryAssignment", x => x.Id);
                    table.CheckConstraint("CK_InventoryAssignment_Holder", "([UserId] IS NULL AND [HolderName] IS NOT NULL) OR ([UserId] IS NOT NULL AND [HolderName] IS NULL)");
                    table.ForeignKey(
                        name: "FK_InventoryAssignment_InventoryItem_ItemId",
                        column: x => x.ItemId,
                        principalSchema: "itam",
                        principalTable: "InventoryItem",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryAssignment_User_AssignedById",
                        column: x => x.AssignedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryAssignment_User_CreatedById",
                        column: x => x.CreatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryAssignment_User_ReturnedById",
                        column: x => x.ReturnedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryAssignment_User_UpdatedById",
                        column: x => x.UpdatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryAssignment_User_UserId",
                        column: x => x.UserId,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "InventoryBeneficiary",
                schema: "itam",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ItemId = table.Column<long>(type: "bigint", nullable: false),
                    DepartmentCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    ClientId = table.Column<long>(type: "bigint", nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CreatedById = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    UpdatedById = table.Column<long>(type: "bigint", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InventoryBeneficiary", x => x.Id);
                    table.CheckConstraint("CK_InventoryBeneficiary_OneTarget", "([DepartmentCode] IS NULL AND [ClientId] IS NOT NULL) OR ([DepartmentCode] IS NOT NULL AND [ClientId] IS NULL)");
                    table.ForeignKey(
                        name: "FK_InventoryBeneficiary_Client_ClientId",
                        column: x => x.ClientId,
                        principalSchema: "clients",
                        principalTable: "Client",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryBeneficiary_InventoryItem_ItemId",
                        column: x => x.ItemId,
                        principalSchema: "itam",
                        principalTable: "InventoryItem",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryBeneficiary_User_CreatedById",
                        column: x => x.CreatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryBeneficiary_User_UpdatedById",
                        column: x => x.UpdatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateTable(
                name: "InventoryRenewal",
                schema: "itam",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ItemId = table.Column<long>(type: "bigint", nullable: false),
                    RenewedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    RenewedById = table.Column<long>(type: "bigint", nullable: true),
                    PreviousStart = table.Column<DateOnly>(type: "date", nullable: true),
                    PreviousExpiration = table.Column<DateOnly>(type: "date", nullable: true),
                    PreviousNextRenewal = table.Column<DateOnly>(type: "date", nullable: true),
                    PreviousCost = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    PreviousPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    NewStart = table.Column<DateOnly>(type: "date", nullable: true),
                    NewExpiration = table.Column<DateOnly>(type: "date", nullable: true),
                    NewNextRenewal = table.Column<DateOnly>(type: "date", nullable: true),
                    NewCost = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    NewPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    CurrencyCode = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    CreatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    CreatedById = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedAt = table.Column<DateTimeOffset>(type: "datetimeoffset", nullable: false),
                    UpdatedById = table.Column<long>(type: "bigint", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InventoryRenewal", x => x.Id);
                    table.ForeignKey(
                        name: "FK_InventoryRenewal_InventoryItem_ItemId",
                        column: x => x.ItemId,
                        principalSchema: "itam",
                        principalTable: "InventoryItem",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryRenewal_User_CreatedById",
                        column: x => x.CreatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryRenewal_User_RenewedById",
                        column: x => x.RenewedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_InventoryRenewal_User_UpdatedById",
                        column: x => x.UpdatedById,
                        principalSchema: "iam",
                        principalTable: "User",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignment_AssignedById",
                schema: "itam",
                table: "InventoryAssignment",
                column: "AssignedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignment_CreatedById",
                schema: "itam",
                table: "InventoryAssignment",
                column: "CreatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignment_ItemId_UserId",
                schema: "itam",
                table: "InventoryAssignment",
                columns: new[] { "ItemId", "UserId" },
                unique: true,
                filter: "[ReturnedOn] IS NULL AND [UserId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignment_ReturnedById",
                schema: "itam",
                table: "InventoryAssignment",
                column: "ReturnedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignment_UpdatedById",
                schema: "itam",
                table: "InventoryAssignment",
                column: "UpdatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryAssignment_UserId_ReturnedOn",
                schema: "itam",
                table: "InventoryAssignment",
                columns: new[] { "UserId", "ReturnedOn" });

            migrationBuilder.CreateIndex(
                name: "IX_InventoryBeneficiary_ClientId",
                schema: "itam",
                table: "InventoryBeneficiary",
                column: "ClientId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryBeneficiary_CreatedById",
                schema: "itam",
                table: "InventoryBeneficiary",
                column: "CreatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryBeneficiary_ItemId_ClientId",
                schema: "itam",
                table: "InventoryBeneficiary",
                columns: new[] { "ItemId", "ClientId" },
                unique: true,
                filter: "[ClientId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryBeneficiary_ItemId_DepartmentCode",
                schema: "itam",
                table: "InventoryBeneficiary",
                columns: new[] { "ItemId", "DepartmentCode" },
                unique: true,
                filter: "[DepartmentCode] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryBeneficiary_UpdatedById",
                schema: "itam",
                table: "InventoryBeneficiary",
                column: "UpdatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_ArchivedById",
                schema: "itam",
                table: "InventoryItem",
                column: "ArchivedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_AssetTag",
                schema: "itam",
                table: "InventoryItem",
                column: "AssetTag",
                unique: true,
                filter: "[AssetTag] IS NOT NULL AND [ArchivedAt] IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_AssignedUserId",
                schema: "itam",
                table: "InventoryItem",
                column: "AssignedUserId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_BeneficiaryClientId",
                schema: "itam",
                table: "InventoryItem",
                column: "BeneficiaryClientId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_BeneficiaryDepartmentCode",
                schema: "itam",
                table: "InventoryItem",
                column: "BeneficiaryDepartmentCode");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_BranchCode",
                schema: "itam",
                table: "InventoryItem",
                column: "BranchCode");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_BusinessOwnerUserId",
                schema: "itam",
                table: "InventoryItem",
                column: "BusinessOwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_CountryCode",
                schema: "itam",
                table: "InventoryItem",
                column: "CountryCode");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_CreatedById",
                schema: "itam",
                table: "InventoryItem",
                column: "CreatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_ExpirationDate",
                schema: "itam",
                table: "InventoryItem",
                column: "ExpirationDate");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_Kind_Status",
                schema: "itam",
                table: "InventoryItem",
                columns: new[] { "Kind", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_NextRenewalDate",
                schema: "itam",
                table: "InventoryItem",
                column: "NextRenewalDate");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_ProductId",
                schema: "itam",
                table: "InventoryItem",
                column: "ProductId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_ProjectId",
                schema: "itam",
                table: "InventoryItem",
                column: "ProjectId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_PurchasedByUserId",
                schema: "itam",
                table: "InventoryItem",
                column: "PurchasedByUserId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_Ref",
                schema: "itam",
                table: "InventoryItem",
                column: "Ref",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_RenewalOwnerUserId",
                schema: "itam",
                table: "InventoryItem",
                column: "RenewalOwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_SerialNumber",
                schema: "itam",
                table: "InventoryItem",
                column: "SerialNumber",
                unique: true,
                filter: "[SerialNumber] IS NOT NULL AND [ArchivedAt] IS NULL");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_TechnicalOwnerUserId",
                schema: "itam",
                table: "InventoryItem",
                column: "TechnicalOwnerUserId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_TechnicalTeamId",
                schema: "itam",
                table: "InventoryItem",
                column: "TechnicalTeamId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_UpdatedById",
                schema: "itam",
                table: "InventoryItem",
                column: "UpdatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryItem_VendorId",
                schema: "itam",
                table: "InventoryItem",
                column: "VendorId");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryRenewal_CreatedById",
                schema: "itam",
                table: "InventoryRenewal",
                column: "CreatedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryRenewal_ItemId_RenewedAt",
                schema: "itam",
                table: "InventoryRenewal",
                columns: new[] { "ItemId", "RenewedAt" });

            migrationBuilder.CreateIndex(
                name: "IX_InventoryRenewal_RenewedById",
                schema: "itam",
                table: "InventoryRenewal",
                column: "RenewedById");

            migrationBuilder.CreateIndex(
                name: "IX_InventoryRenewal_UpdatedById",
                schema: "itam",
                table: "InventoryRenewal",
                column: "UpdatedById");

            migrationBuilder.CreateIndex(
                name: "IX_Vendor_CreatedById",
                schema: "itam",
                table: "Vendor",
                column: "CreatedById");

            migrationBuilder.CreateIndex(
                name: "IX_Vendor_Name",
                schema: "itam",
                table: "Vendor",
                column: "Name",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Vendor_UpdatedById",
                schema: "itam",
                table: "Vendor",
                column: "UpdatedById");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "InventoryAssignment",
                schema: "itam");

            migrationBuilder.DropTable(
                name: "InventoryBeneficiary",
                schema: "itam");

            migrationBuilder.DropTable(
                name: "InventoryRenewal",
                schema: "itam");

            migrationBuilder.DropTable(
                name: "InventoryItem",
                schema: "itam");

            migrationBuilder.DropTable(
                name: "Vendor",
                schema: "itam");

            migrationBuilder.DropSequence(
                name: "InventoryNumbers",
                schema: "itam");
        }
    }
}
