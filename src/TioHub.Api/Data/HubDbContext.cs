using System.Diagnostics;
using System.Reflection;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using TioHub.Api.Common;
using TioHub.Api.Modules.Access;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Modules.Catalogue;
using TioHub.Api.Modules.Clients;
using TioHub.Api.Modules.Commitments;
using TioHub.Api.Modules.Escalations;
using TioHub.Api.Modules.Contracts;
using TioHub.Api.Modules.Environments;
using TioHub.Api.Modules.Inventory;
using TioHub.Api.Modules.Firewall;
using TioHub.Api.Modules.ItInventory;
using TioHub.Api.Modules.Quality;
using TioHub.Api.Modules.Teams;
using TioHub.Api.Modules.Work;
using TioHub.Api.Security;

namespace TioHub.Api.Data;

public sealed class HubDbContext(DbContextOptions<HubDbContext> options, UserContext user, TimeProvider clock) : DbContext(options)
{
    public const string ScopeFilter = "Scope";
    public const string ArchiveFilter = "Archive";

    // Read by the global query filters; EF parameterizes them per query.
    public bool Sys => user.IsSystem;
    public bool All => user.AllClients;
    public List<long> ClientIds => user.ClientIds;
    public List<long> ProjectIds => user.ProjectIds;
    public List<long> ProjectClientIds => user.ProjectClientIds;
    public List<long> PEnv => user.ProjectEnvironmentIds;
    public bool AllInternal => user.AllInternal;
    public List<long> TeamIds => user.TeamIds;
    public long Me => user.UserId ?? -1;
    public bool CoordinatesTeams => user.HasRight(RightKeys.Teams, RightKeys.Coordinate);
    public bool AnyInternal => user.AllInternal || user.TeamIds.Count > 0;
    public bool Biz => user.HasAccess;

    public UserContext CurrentUser => user;

    /// <summary>Reason recorded on audit entries written by the next SaveChanges (archive, correction, exception…).</summary>
    public string? AuditReason { get; set; }

    public DbSet<User> Users => Set<User>();
    public DbSet<UserCredential> UserCredentials => Set<UserCredential>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<AppRole> AppRoles => Set<AppRole>();
    public DbSet<RoleRight> RoleRights => Set<RoleRight>();
    public DbSet<UserRightException> UserRightExceptions => Set<UserRightException>();
    public DbSet<RightDefinition> RightDefinitions => Set<RightDefinition>();
    public DbSet<AuthorizationVersion> AuthorizationVersions => Set<AuthorizationVersion>();
    public DbSet<UserScope> UserScopes => Set<UserScope>();
    public DbSet<GroupMapping> GroupMappings => Set<GroupMapping>();
    public DbSet<GroupMappingRole> GroupMappingRoles => Set<GroupMappingRole>();
    public DbSet<GroupMappingScope> GroupMappingScopes => Set<GroupMappingScope>();
    public DbSet<Client> Clients => Set<Client>();
    public DbSet<Organization> Organizations => Set<Organization>();
    public DbSet<OrganizationRelationship> OrganizationRelationships => Set<OrganizationRelationship>();
    public DbSet<Region> Regions => Set<Region>();
    public DbSet<ClientTeamMember> ClientTeamMembers => Set<ClientTeamMember>();
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<ProjectProduct> ProjectProducts => Set<ProjectProduct>();
    public DbSet<ClientStatusReport> ClientStatusReports => Set<ClientStatusReport>();
    public DbSet<Contact> Contacts => Set<Contact>();
    public DbSet<ResponsibilityBoundary> Boundaries => Set<ResponsibilityBoundary>();
    public DbSet<ClientEnvironment> Environments => Set<ClientEnvironment>();
    public DbSet<ConditionReport> ConditionReports => Set<ConditionReport>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductModule> ProductModules => Set<ProductModule>();
    public DbSet<ProductFeature> ProductFeatures => Set<ProductFeature>();
    public DbSet<ProductMicroservice> ProductMicroservices => Set<ProductMicroservice>();
    public DbSet<MicroserviceVersion> MicroserviceVersions => Set<MicroserviceVersion>();
    public DbSet<ProductDeveloper> ProductDevelopers => Set<ProductDeveloper>();
    public DbSet<ProductVersion> ProductVersions => Set<ProductVersion>();
    public DbSet<Installation> Installations => Set<Installation>();
    public DbSet<InstallationVersionChange> InstallationVersionChanges => Set<InstallationVersionChange>();
    public DbSet<Asset> Assets => Set<Asset>();
    public DbSet<Component> Components => Set<Component>();
    public DbSet<ComponentHost> ComponentHosts => Set<ComponentHost>();
    public DbSet<SharedStorage> SharedStorages => Set<SharedStorage>();
    public DbSet<Volume> Volumes => Set<Volume>();
    public DbSet<Modules.Firewall.FirewallRule> FirewallRules => Set<Modules.Firewall.FirewallRule>();
    public DbSet<Modules.Notifications.Notification> Notifications => Set<Modules.Notifications.Notification>();
    public DbSet<Case> Cases => Set<Case>();
    public DbSet<CaseEnvironment> CaseEnvironments => Set<CaseEnvironment>();
    public DbSet<CaseAsset> CaseAssets => Set<CaseAsset>();
    public DbSet<CaseComponent> CaseComponents => Set<CaseComponent>();
    public DbSet<CaseWaitingInterval> CaseWaitingIntervals => Set<CaseWaitingInterval>();
    public DbSet<CaseEvent> CaseEvents => Set<CaseEvent>();
    public DbSet<JiraInstance> JiraInstances => Set<JiraInstance>();
    public DbSet<JiraReference> JiraReferences => Set<JiraReference>();
    public DbSet<Modules.Jira.JiraConnection> JiraConnections => Set<Modules.Jira.JiraConnection>();
    public DbSet<Modules.Jira.JiraCredential> JiraCredentials => Set<Modules.Jira.JiraCredential>();
    public DbSet<Modules.Jira.JiraDiscoveredSpace> JiraDiscoveredSpaces => Set<Modules.Jira.JiraDiscoveredSpace>();
    public DbSet<Modules.Jira.ClientJiraSettings> ClientJiraSettings => Set<Modules.Jira.ClientJiraSettings>();
    public DbSet<Modules.Jira.ClientJiraSpace> ClientJiraSpaces => Set<Modules.Jira.ClientJiraSpace>();
    public DbSet<Modules.Jira.ClientJiraSpaceContract> ClientJiraSpaceContracts => Set<Modules.Jira.ClientJiraSpaceContract>();
    public DbSet<Modules.Jira.JiraSpaceSyncState> JiraSpaceSyncStates => Set<Modules.Jira.JiraSpaceSyncState>();
    public DbSet<Modules.Jira.JiraCaseMapping> JiraCaseMappings => Set<Modules.Jira.JiraCaseMapping>();
    public DbSet<Modules.Jira.JiraUserMapping> JiraUserMappings => Set<Modules.Jira.JiraUserMapping>();
    public DbSet<Modules.Jira.JiraWorkflowStatusMapping> JiraWorkflowStatusMappings => Set<Modules.Jira.JiraWorkflowStatusMapping>();
    public DbSet<Modules.Jira.JiraValueMapping> JiraValueMappings => Set<Modules.Jira.JiraValueMapping>();
    public DbSet<Modules.Jira.JiraComment> JiraComments => Set<Modules.Jira.JiraComment>();
    public DbSet<Modules.Jira.JiraActivity> JiraActivities => Set<Modules.Jira.JiraActivity>();
    public DbSet<Modules.Jira.CaseComment> CaseComments => Set<Modules.Jira.CaseComment>();
    public DbSet<Modules.Jira.JiraSyncRun> JiraSyncRuns => Set<Modules.Jira.JiraSyncRun>();
    public DbSet<Modules.Jira.JiraIntegrationIssue> JiraIntegrationIssues => Set<Modules.Jira.JiraIntegrationIssue>();
    public DbSet<Contract> Contracts => Set<Contract>();
    public DbSet<ContractEnvironment> ContractEnvironments => Set<ContractEnvironment>();
    public DbSet<SlaTarget> SlaTargets => Set<SlaTarget>();
    public DbSet<ContractPenaltyClause> ContractPenaltyClauses => Set<ContractPenaltyClause>();
    public DbSet<PenaltyAssessment> PenaltyAssessments => Set<PenaltyAssessment>();
    public DbSet<Commitment> Commitments => Set<Commitment>();
    public DbSet<CommitmentEvent> CommitmentEvents => Set<CommitmentEvent>();
    public DbSet<CommitmentDependency> CommitmentDependencies => Set<CommitmentDependency>();
    public DbSet<Escalation> Escalations => Set<Escalation>();
    public DbSet<EscalationEvent> EscalationEvents => Set<EscalationEvent>();
    // A130: IT inventory and asset management (schema itam)
    public DbSet<Modules.ItInventory.InventoryItem> InventoryItems => Set<Modules.ItInventory.InventoryItem>();
    public DbSet<Modules.ItInventory.InventoryBeneficiary> InventoryBeneficiaries => Set<Modules.ItInventory.InventoryBeneficiary>();
    public DbSet<Modules.ItInventory.InventoryAssignment> InventoryAssignments => Set<Modules.ItInventory.InventoryAssignment>();
    public DbSet<Modules.ItInventory.InventoryRenewal> InventoryRenewals => Set<Modules.ItInventory.InventoryRenewal>();
    public DbSet<Modules.ItInventory.InventoryVendor> InventoryVendors => Set<Modules.ItInventory.InventoryVendor>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<TeamMember> TeamMembers => Set<TeamMember>();
    public DbSet<Handover> Handovers => Set<Handover>();
    public DbSet<HandoverItem> HandoverItems => Set<HandoverItem>();
    public DbSet<ReviewPolicy> ReviewPolicies => Set<ReviewPolicy>();
    public DbSet<Review> Reviews => Set<Review>();
    public DbSet<DataQualityItem> DataQualityItems => Set<DataQualityItem>();
    public DbSet<DocumentReference> DocumentReferences => Set<DocumentReference>();
    public DbSet<Modules.Attachments.Attachment> Attachments => Set<Modules.Attachments.Attachment>();
    public DbSet<Modules.Notes.Notebook> Notebooks => Set<Modules.Notes.Notebook>();
    public DbSet<Modules.Notes.NoteSection> NoteSections => Set<Modules.Notes.NoteSection>();
    public DbSet<Modules.Notes.NotePage> NotePages => Set<Modules.Notes.NotePage>();
    public DbSet<Modules.Notes.NoteFile> NoteFiles => Set<Modules.Notes.NoteFile>();
    public DbSet<LookupValue> LookupValues => Set<LookupValue>();
    public DbSet<AppSetting> Settings => Set<AppSetting>();
    public DbSet<AuditEntry> AuditEntries => Set<AuditEntry>();
    public DbSet<ExportLog> ExportLogs => Set<ExportLog>();
    // A62: Reporting Center
    public DbSet<Modules.Reporting.ExportJob> ExportJobs => Set<Modules.Reporting.ExportJob>();
    public DbSet<Modules.Reporting.ReportSchedule> ReportSchedules => Set<Modules.Reporting.ReportSchedule>();
    public DbSet<Modules.Reporting.ReportScheduleRecipient> ReportScheduleRecipients => Set<Modules.Reporting.ReportScheduleRecipient>();
    public DbSet<Modules.Reporting.ReportPreset> ReportPresets => Set<Modules.Reporting.ReportPreset>();
    public DbSet<Modules.Reporting.SavedReport> SavedReports => Set<Modules.Reporting.SavedReport>();
    public DbSet<Modules.Reporting.SavedReportShare> SavedReportShares => Set<Modules.Reporting.SavedReportShare>();
    public DbSet<Modules.Reporting.SavedReportFavorite> SavedReportFavorites => Set<Modules.Reporting.SavedReportFavorite>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b)
    {
        foreach (var enumType in typeof(HubDbContext).Assembly.GetTypes().Where(t => t.IsEnum && t.Namespace?.StartsWith("TioHub.Api") == true))
            b.Properties(enumType).HaveConversion<string>().HaveMaxLength(40);
        b.Properties<string>().HaveMaxLength(400);
        b.Properties<decimal>().HavePrecision(12, 2);
    }

    protected override void OnModelCreating(ModelBuilder m)
    {
        m.ConfigureOrganizations(this);
        m.HasSequence<int>("CaseNumbers", "work").StartsAt(1001);
        m.HasSequence<int>("CommitmentNumbers", "work").StartsAt(1001);
        m.HasSequence<int>("EscalationNumbers", "work").StartsAt(1001);
        m.HasSequence<int>("HandoverNumbers", "teams").StartsAt(101);
        m.HasSequence<int>("ContractNumbers", "contracts").StartsAt(1001);
        m.HasSequence<int>("InventoryNumbers", "itam").StartsAt(1001);

        // ---- iam ----
        m.Entity<User>(e =>
        {
            e.ToTable("User", "iam");
            e.Property(x => x.AccountName).HasMaxLength(200);
            e.HasIndex(x => x.AccountName).IsUnique();
            e.Property(x => x.DisplayName).HasMaxLength(150);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.WorkingTimeZone).HasMaxLength(64);
            e.Property(x => x.DeactivationReason).HasMaxLength(1000);
            e.Property(x => x.Classification).HasConversion<string>().HasMaxLength(30);
            e.HasMany(x => x.Roles).WithOne().HasForeignKey(x => x.UserId);
            e.HasMany(x => x.Scopes).WithOne().HasForeignKey(x => x.UserId);
        });
        m.Entity<UserRole>(e =>
        {
            e.ToTable("UserRole", "iam");
            e.HasKey(x => new { x.UserId, x.AppRoleId });
            e.HasOne(x => x.AppRole).WithMany().HasForeignKey(x => x.AppRoleId).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<AppRole>(e =>
        {
            e.ToTable("AppRole", "iam");
            e.Property(x => x.Name).HasMaxLength(60);
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.Description).HasMaxLength(300);
            e.Property(x => x.IsActive).HasDefaultValue(true);
            e.HasMany(x => x.Rights).WithOne(x => x.AppRole).HasForeignKey(x => x.AppRoleId).OnDelete(DeleteBehavior.Cascade);
        });
        m.Entity<AuthorizationVersion>(e =>
        {
            e.ToTable("AuthorizationVersion", "iam", t => t.HasCheckConstraint("CK_AuthorizationVersion_Singleton", "[Id] = 1"));
            e.HasKey(x => x.Id);
            e.Property(x => x.Id).ValueGeneratedNever();
            e.HasData(new AuthorizationVersion { Id = 1, Version = 0 });
        });
        m.Entity<RoleRight>(e =>
        {
            e.ToTable("RoleRight", "iam");
            e.HasKey(x => new { x.AppRoleId, x.RightKey });
            e.Property(x => x.RightKey).HasMaxLength(120);
            e.HasOne<RightDefinition>().WithMany().HasForeignKey(x => x.RightKey).HasPrincipalKey(x => x.Key).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<UserRightException>(e =>
        {
            e.ToTable("UserRightException", "iam", t =>
            {
                t.HasCheckConstraint("CK_UserRightException_Effect", "[Effect] IN ('Allow','Deny')");
                t.HasCheckConstraint("CK_UserRightException_SingleScope",
                    "(CASE WHEN [ClientId] IS NULL THEN 0 ELSE 1 END + CASE WHEN [ProjectId] IS NULL THEN 0 ELSE 1 END + CASE WHEN [TeamId] IS NULL THEN 0 ELSE 1 END) <= 1");
            });
            e.HasKey(x => x.Id);
            e.Property(x => x.RightKey).HasMaxLength(120);
            e.Property(x => x.Effect).HasMaxLength(5);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<RightDefinition>().WithMany().HasForeignKey(x => x.RightKey).HasPrincipalKey(x => x.Key).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.TeamId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.ExpiresAt);
            // One exception per user, right and scope; different scopes can carry different effects.
            e.HasIndex(x => new { x.UserId, x.RightKey }).IsUnique().HasDatabaseName("UX_UserRightException_Global").HasFilter("[ClientId] IS NULL AND [ProjectId] IS NULL AND [TeamId] IS NULL");
            e.HasIndex(x => new { x.UserId, x.RightKey, x.ClientId }).IsUnique().HasDatabaseName("UX_UserRightException_Client").HasFilter("[ClientId] IS NOT NULL");
            e.HasIndex(x => new { x.UserId, x.RightKey, x.ProjectId }).IsUnique().HasDatabaseName("UX_UserRightException_Project").HasFilter("[ProjectId] IS NOT NULL");
            e.HasIndex(x => new { x.UserId, x.RightKey, x.TeamId }).IsUnique().HasDatabaseName("UX_UserRightException_Team").HasFilter("[TeamId] IS NOT NULL");
        });
        m.Entity<RightDefinition>(e =>
        {
            e.ToTable("RightDefinition", "iam", t => t.HasCheckConstraint("CK_RightDefinition_Kind", "[Kind] IN ('Access','Action')"));
            e.HasAlternateKey(x => x.Key);
            e.Property(x => x.Key).HasMaxLength(120);
            e.Property(x => x.Label).HasMaxLength(100);
            e.Property(x => x.Description).HasMaxLength(500);
            e.Property(x => x.Module).HasMaxLength(60);
            e.Property(x => x.Feature).HasMaxLength(60);
            e.Property(x => x.Kind).HasMaxLength(20);
            e.Property(x => x.RiskLevel).HasMaxLength(20);
            e.HasIndex(x => x.Key).IsUnique();
            e.HasIndex(x => new { x.Module, x.Feature });
        });
        // Forms sign-in only: one credential per user, never audited automatically and never projected by any endpoint.
        m.Entity<UserCredential>(e =>
        {
            e.ToTable("UserCredential", "iam");
            e.HasKey(x => x.UserId);
            e.Property(x => x.UserId).ValueGeneratedNever();
            e.Property(x => x.PasswordHash).HasMaxLength(200);
            e.Property(x => x.RowVersion).IsRowVersion();
            e.HasOne<User>().WithOne().HasForeignKey<UserCredential>(x => x.UserId);
        });
        m.Entity<UserScope>(e =>
        {
            e.ToTable("UserScope", "iam");
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.TeamId);
        });
        m.Entity<GroupMapping>(e =>
        {
            e.ToTable("GroupMapping", "iam");
            e.Property(x => x.GroupName).HasMaxLength(256);
            e.HasIndex(x => x.GroupName).IsUnique();
            e.HasMany(x => x.Roles).WithOne().HasForeignKey(x => x.GroupMappingId).OnDelete(DeleteBehavior.Cascade);
            e.HasMany(x => x.Scopes).WithOne().HasForeignKey(x => x.GroupMappingId);
        });
        m.Entity<GroupMappingRole>(e =>
        {
            e.ToTable("GroupMappingRole", "iam");
            e.HasKey(x => new { x.GroupMappingId, x.AppRoleId });
            e.HasOne(x => x.AppRole).WithMany().HasForeignKey(x => x.AppRoleId).OnDelete(DeleteBehavior.Restrict);
        });
        m.Entity<GroupMappingScope>(e =>
        {
            e.ToTable("GroupMappingScope", "iam");
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.TeamId);
        });

        // ---- clients ----
        m.Entity<Client>(e =>
        {
            e.ToTable("Client", "clients");
            e.Property(x => x.Code).HasMaxLength(50);
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Country).HasMaxLength(100);
            e.Property(x => x.ParentOrganization).HasMaxLength(150);
            e.Property(x => x.Partner).HasMaxLength(150);
            e.Property(x => x.ResponsibleOrganization).HasMaxLength(150);
            e.Property(x => x.LogoPath).HasMaxLength(200);
            e.Property(x => x.LogoContentType).HasMaxLength(50);
            e.Property(x => x.LogoVersion).HasMaxLength(32);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne(x => x.CountryFollowUpOwner).WithMany().HasForeignKey(x => x.CountryFollowUpOwnerId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.ResponsibleTeamId);
            e.HasMany(x => x.Regions).WithOne(x => x.Client).HasForeignKey(x => x.ClientId);
            e.HasMany(x => x.Projects).WithOne(x => x.Client).HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.ParentClient).WithMany().HasForeignKey(x => x.ParentClientId).OnDelete(DeleteBehavior.Restrict);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.Id) || ProjectClientIds.Contains(x.Id));
        });
        m.Entity<ClientTeamMember>(e =>
        {
            e.ToTable("ClientTeamMember", "clients");
            e.Property(x => x.Role).HasMaxLength(100);
            e.HasIndex(x => new { x.ClientId, x.UserId }).IsUnique();
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId);
        });
        m.Entity<Region>(e =>
        {
            e.ToTable("Region", "clients");
            e.Property(x => x.Code).HasMaxLength(50);
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.HasIndex(x => new { x.ClientId, x.Code }).IsUnique();
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            // A project grant permits the client summary, not client-wide region details.
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId));
        });
        m.Entity<Project>(e =>
        {
            e.ToTable("Project", "clients");
            e.Property(x => x.Code).HasMaxLength(50);
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.ScopeSummary).HasMaxLength(2000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasMany(x => x.Products).WithOne().HasForeignKey(x => x.ProjectId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || ProjectIds.Contains(x.Id));
        });
        m.Entity<ClientStatusReport>(e =>
        {
            e.ToTable("ClientStatusReport", "clients");
            e.Property(x => x.Summary).HasColumnType("nvarchar(max)"); // A119: comments / feedback, free text without a length cap
            e.HasIndex(x => new { x.ClientId, x.RecordedAt });
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.RecordedBy).WithMany().HasForeignKey(x => x.RecordedById);
            // The same people who see the client (A81): its scope, or a project of it.
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || ProjectClientIds.Contains(x.ClientId));
        });
        m.Entity<ProjectProduct>(e =>
        {
            e.ToTable("ProjectProduct", "clients");
            e.HasKey(x => new { x.ProjectId, x.ProductId });
            e.HasOne<Product>().WithMany().HasForeignKey(x => x.ProductId);
        });
        m.Entity<Contact>(e =>
        {
            e.ToTable("Contact", "clients");
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Role).HasMaxLength(150);
            e.Property(x => x.Organization).HasMaxLength(150);
            e.Property(x => x.Email).HasMaxLength(254);
            e.Property(x => x.Phone).HasMaxLength(50);
            e.Property(x => x.Responsibility).HasMaxLength(1000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || (x.ProjectId != null && ProjectIds.Contains(x.ProjectId.Value)));
        });
        m.Entity<ResponsibilityBoundary>(e =>
        {
            e.ToTable("ResponsibilityBoundary", "clients");
            e.Property(x => x.Area).HasMaxLength(100);
            e.Property(x => x.Organization).HasMaxLength(150);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.Property(x => x.Evidence).HasMaxLength(1000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne<Contact>().WithMany().HasForeignKey(x => x.ContactId);
            e.HasOne(x => x.Coordinator).WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || (x.EnvironmentId != null && PEnv.Contains(x.EnvironmentId.Value)));
            e.HasOne(x => x.ResponsibleUser).WithMany().HasForeignKey(x => x.ResponsibleUserId);
            e.Property(x => x.PersonName).HasMaxLength(150);
            e.Property(x => x.PersonTitle).HasMaxLength(100);
            e.Property(x => x.PersonPhone).HasMaxLength(30);
            e.Property(x => x.PersonMobile).HasMaxLength(30);
            e.Property(x => x.PersonEmail).HasMaxLength(254);
        });

        // ---- env ----
        m.Entity<ClientEnvironment>(e =>
        {
            e.ToTable("Environment", "env");
            e.Property(x => x.Name).HasMaxLength(100);
            e.Property(x => x.NormalizedName).HasMaxLength(100);
            e.Property(x => x.RegionScope).HasComputedColumnSql("ISNULL([RegionId], 0)", stored: true);
            e.HasIndex(x => new { x.ClientId, x.RegionScope, x.NormalizedName }).IsUnique().HasFilter("[ArchivedAt] IS NULL");
            e.Property(x => x.TypeDescription).HasMaxLength(150);
            e.Property(x => x.Location).HasMaxLength(150);
            e.Property(x => x.BackupGapReason).HasMaxLength(1000);
            e.Property(x => x.ResponsibleOrganization).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.ConditionReason).HasMaxLength(1000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.Region).WithMany().HasForeignKey(x => x.RegionId);
            e.HasOne(x => x.Project).WithMany().HasForeignKey(x => x.ProjectId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne(x => x.BackupOwner).WithMany().HasForeignKey(x => x.BackupOwnerUserId);
            e.HasOne(x => x.Coordinator).WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.ResponsibleTeamId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.Id));
        });
        m.Entity<ConditionReport>(e =>
        {
            e.ToTable("ConditionReport", "env");
            e.Property(x => x.Reason).HasMaxLength(1000);
            e.Property(x => x.Evidence).HasMaxLength(1000);
            e.HasIndex(x => new { x.EnvironmentId, x.ObservedAt });
            e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne(x => x.RecordedBy).WithMany().HasForeignKey(x => x.RecordedById);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.EnvironmentId));
        });

        // ---- catalogue ----
        m.Entity<Product>(e =>
        {
            e.ToTable("Product", "catalogue");
            e.Property(x => x.Code).HasMaxLength(50);
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Aliases).HasMaxLength(400);
            e.Property(x => x.Description).HasMaxLength(4000);
            e.Property(x => x.Category).HasMaxLength(100);
            e.Property(x => x.Technology).HasMaxLength(1000);
            e.HasOne(x => x.OwningTeam).WithMany().HasForeignKey(x => x.OwningTeamId);
            e.Property(x => x.ProductOwner).HasMaxLength(150);
            e.HasMany(x => x.Modules).WithOne().HasForeignKey(x => x.ProductId);
            e.HasMany(x => x.Versions).WithOne(x => x.Product).HasForeignKey(x => x.ProductId);
            e.HasMany(x => x.Features).WithOne().HasForeignKey(x => x.ProductId);
            e.HasMany(x => x.Microservices).WithOne().HasForeignKey(x => x.ProductId);
            e.HasMany(x => x.Developers).WithOne().HasForeignKey(x => x.ProductId);
        });
        m.Entity<ProductDeveloper>(e =>
        {
            e.ToTable("ProductDeveloper", "catalogue");
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Role).HasMaxLength(40);
            e.Property(x => x.Email).HasMaxLength(254);
        });
        m.Entity<MicroserviceVersion>(e =>
        {
            e.ToTable("MicroserviceVersion", "catalogue");
            e.Property(x => x.Version).HasMaxLength(50);
            e.Property(x => x.SortKey).HasMaxLength(100);
            e.Property(x => x.ReleaseNotes).HasMaxLength(8000);
            e.HasIndex(x => new { x.MicroserviceId, x.Version }).IsUnique();
        });
        m.Entity<ProductMicroservice>(e =>
        {
            e.ToTable("ProductMicroservice", "catalogue");
            e.Property(x => x.Name).HasMaxLength(200);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.Role).HasMaxLength(100);
            e.HasOne(x => x.Module).WithMany().HasForeignKey(x => x.ModuleId);
            e.HasIndex(x => new { x.ProductId, x.Name }).IsUnique();
            e.HasMany(x => x.Versions).WithOne().HasForeignKey(x => x.MicroserviceId);
        });
        m.Entity<ProductFeature>(e =>
        {
            e.ToTable("ProductFeature", "catalogue");
            e.HasOne(x => x.IntroducedInVersion).WithMany().HasForeignKey(x => x.IntroducedInVersionId);
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.HasOne(x => x.Module).WithMany().HasForeignKey(x => x.ModuleId);
            e.HasIndex(x => new { x.ProductId, x.Name }).IsUnique();
        });
        m.Entity<ProductModule>(e =>
        {
            e.ToTable("ProductModule", "catalogue");
            e.Property(x => x.Code).HasMaxLength(50);
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.HasIndex(x => new { x.ProductId, x.Code }).IsUnique();
        });
        m.Entity<ProductVersion>(e =>
        {
            e.ToTable("ProductVersion", "catalogue");
            e.Property(x => x.Version).HasMaxLength(50);
            e.Property(x => x.SortKey).HasMaxLength(100);
            e.Property(x => x.ReleaseNotes).HasMaxLength(8000);
            e.HasIndex(x => new { x.ProductId, x.Version }).IsUnique();
        });
        m.Entity<Installation>(e =>
        {
            e.ToTable("Installation", "catalogue");
            e.Property(x => x.InstanceName).HasMaxLength(100);
            e.Property(x => x.NormalizedInstanceName).HasMaxLength(100);
            e.HasIndex(x => new { x.EnvironmentId, x.ProductId, x.NormalizedInstanceName }).IsUnique().HasFilter("[ArchivedAt] IS NULL");
            e.Property(x => x.SupportNotes).HasMaxLength(2000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Environment).WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.Product).WithMany().HasForeignKey(x => x.ProductId);
            e.HasOne(x => x.Module).WithMany().HasForeignKey(x => x.ModuleId);
            e.HasOne(x => x.ProductVersion).WithMany().HasForeignKey(x => x.ProductVersionId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.EnvironmentId));
        });
        m.Entity<InstallationVersionChange>(e =>
        {
            e.ToTable("InstallationVersionChange", "catalogue");
            e.Property(x => x.Reason).HasMaxLength(1000);
            e.Property(x => x.Evidence).HasMaxLength(1000);
            e.HasOne<Installation>().WithMany().HasForeignKey(x => x.InstallationId);
            e.HasOne(x => x.FromVersion).WithMany().HasForeignKey(x => x.FromVersionId);
            e.HasOne(x => x.ToVersion).WithMany().HasForeignKey(x => x.ToVersionId);
            e.HasOne(x => x.ChangedBy).WithMany().HasForeignKey(x => x.ChangedById);
        });

        // ---- inventory ----
        m.Entity<Asset>(e =>
        {
            e.ToTable("Asset", "inventory");
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.GpuModel).HasMaxLength(200);
            e.Property(x => x.NormalizedName).HasMaxLength(150);
            e.HasIndex(x => new { x.EnvironmentId, x.NormalizedName }).IsUnique().HasFilter("[ArchivedAt] IS NULL");
            e.Property(x => x.Role).HasMaxLength(100);
            e.Property(x => x.NetworkZone).HasMaxLength(100);
            e.Property(x => x.IpAddress).HasMaxLength(64);
            e.Property(x => x.Vlan).HasMaxLength(40);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.Property(x => x.TechnicalOwnerName).HasMaxLength(150);
            e.Property(x => x.TechnicalOwnerContact).HasMaxLength(300);
            e.Property(x => x.TechnicalOwnerTitle).HasMaxLength(100);
            e.Property(x => x.TechnicalOwnerOrganization).HasMaxLength(150);
            e.Property(x => x.TechnicalOwnerPhone).HasMaxLength(30);
            e.Property(x => x.TechnicalOwnerMobile).HasMaxLength(30);
            e.Property(x => x.TechnicalOwnerEmail).HasMaxLength(254);
            e.Property(x => x.ProjectPhase).HasMaxLength(100);
            e.Property(x => x.OsFamily).HasMaxLength(100);
            e.Property(x => x.OsVersion).HasMaxLength(100);
            e.Property(x => x.ResponsibleOrganization).HasMaxLength(150);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Environment).WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.ResponsibleTeamId);
            e.HasMany(x => x.Volumes).WithOne().HasForeignKey(x => x.AssetId);
            e.HasMany(x => x.Hosts).WithOne(x => x.Asset).HasForeignKey(x => x.AssetId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.EnvironmentId));
        });
        m.Entity<Component>(e =>
        {
            e.ToTable("Component", "inventory");
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.NormalizedName).HasMaxLength(150);
            e.HasIndex(x => new { x.InstallationId, x.NormalizedName }).IsUnique().HasFilter("[ArchivedAt] IS NULL");
            e.Property(x => x.Role).HasMaxLength(100);
            e.Property(x => x.ComponentVersion).HasMaxLength(50);
            e.Property(x => x.ResponsibleOrganization).HasMaxLength(150);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.Installation).WithMany().HasForeignKey(x => x.InstallationId);
            e.HasOne(x => x.Microservice).WithMany().HasForeignKey(x => x.MicroserviceId);
            e.HasIndex(x => new { x.InstallationId, x.MicroserviceId }).IsUnique().HasFilter("[MicroserviceId] IS NOT NULL AND [ArchivedAt] IS NULL");
            e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.ResponsibleTeamId);
            e.HasMany(x => x.Hosts).WithOne(x => x.Component).HasForeignKey(x => x.ComponentId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.EnvironmentId));
        });
        m.Entity<ComponentHost>(e =>
        {
            e.ToTable("ComponentHost", "inventory");
            e.HasKey(x => new { x.ComponentId, x.AssetId });
            e.HasOne(x => x.MicroserviceVersion).WithMany().HasForeignKey(x => x.MicroserviceVersionId);
        });
        m.Entity<SharedStorage>(e =>
        {
            e.ToTable("SharedStorage", "inventory");
            e.Property(x => x.Name).HasMaxLength(150);
            e.HasIndex(x => new { x.ClientId, x.Name }).IsUnique().HasFilter("[ArchivedAt] IS NULL");
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || (x.EnvironmentId != null && PEnv.Contains(x.EnvironmentId.Value)));
        });
        m.Entity<Volume>(e =>
        {
            e.ToTable("Volume", "inventory");
            e.Property(x => x.Label).HasMaxLength(100);
            e.HasIndex(x => new { x.AssetId, x.Label }).IsUnique().HasFilter("[ArchivedAt] IS NULL");
            e.Property(x => x.Purpose).HasMaxLength(200);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne(x => x.SharedStorage).WithMany().HasForeignKey(x => x.SharedStorageId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.EnvironmentId));
        });

        // ---- notifications (A38): one row per person and notice ----
        m.Entity<Modules.Notifications.Notification>(e =>
        {
            e.ToTable("Notification", "notify");
            e.Property(x => x.Kind).HasMaxLength(20);
            e.Property(x => x.Title).HasMaxLength(200);
            e.Property(x => x.Body).HasMaxLength(500);
            e.Property(x => x.Link).HasMaxLength(300);
            e.Property(x => x.Key).HasMaxLength(200);
            e.HasIndex(x => new { x.UserId, x.Key }).IsUnique();
            e.HasIndex(x => new { x.UserId, x.ReadAt });
            e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        });

        // ---- firewall rules (A35; replaces network endpoints and dependencies) ----
        m.Entity<Modules.Firewall.FirewallRule>(e =>
        {
            e.ToTable("FirewallRule", "network");
            e.Property(x => x.Ports).HasMaxLength(200);
            e.Property(x => x.Purpose).HasMaxLength(500);
            e.Property(x => x.Notes).HasMaxLength(2000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne(x => x.SourceAsset).WithMany().HasForeignKey(x => x.SourceAssetId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.DestinationAsset).WithMany().HasForeignKey(x => x.DestinationAssetId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => x.SourceAssetId);
            e.HasIndex(x => x.DestinationAssetId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || PEnv.Contains(x.EnvironmentId));
        });

        // ---- work ----
        m.Entity<Case>(e =>
        {
            e.ToTable("Case", "work");
            e.Property(x => x.StatusCode).HasMaxLength(100);
            e.Property(x => x.ClientRepresentative).HasMaxLength(200);
            e.Property(x => x.InternalAssignee).HasMaxLength(200);
            e.Property(x => x.Ref).HasMaxLength(20).HasDefaultValueSql("CONCAT('CS-', NEXT VALUE FOR [work].[CaseNumbers])").ValueGeneratedOnAdd();
            e.Property(x => x.Ref).Metadata.SetAfterSaveBehavior(Microsoft.EntityFrameworkCore.Metadata.PropertySaveBehavior.Ignore);
            e.HasIndex(x => x.Ref).IsUnique();
            e.Property(x => x.Title).HasMaxLength(200);
            e.Property(x => x.ImpactSummary).HasMaxLength(2000);
            e.Property(x => x.ProgressSummary).HasMaxLength(2000);
            e.Property(x => x.NextAction).HasMaxLength(1000);
            e.Property(x => x.DueTimeZone).HasMaxLength(64);
            e.Property(x => x.UnknownEnvironmentReason).HasMaxLength(1000);
            e.Property(x => x.ValidationRequest).HasMaxLength(1000);
            e.Property(x => x.Outcome).HasMaxLength(2000);
            e.Property(x => x.ValidationEvidence).HasMaxLength(1000);
            e.Property(x => x.EvidenceExceptionReason).HasMaxLength(1000);
            e.Property(x => x.CancelReason).HasMaxLength(1000);
            e.Property(x => x.ResponsibleOrganization).HasMaxLength(150);
            e.Ignore(x => x.ScopeClientId);
            e.HasIndex(x => new { x.Status, x.DueAt });
            // A70: the Report Builder's default date filter.
            e.HasIndex(x => x.CreatedAt);
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId);
            // A61: contractual SLA
            e.HasOne(x => x.Contract).WithMany().HasForeignKey(x => x.ContractId);
            e.HasIndex(x => new { x.ContractId, x.CreatedAt });
            e.HasIndex(x => new { x.ResponseSlaStatus, x.ResponseDueAt });
            e.HasIndex(x => new { x.ResolutionSlaStatus, x.ResolutionDueAt });
            e.Property(x => x.SlaTimeZone).HasMaxLength(64);
            e.Property(x => x.PenaltyTermsSnapshotJson).HasMaxLength(8000);
            e.Property(x => x.SlaContractRef).HasMaxLength(20);
            e.Property(x => x.SlaNote).HasMaxLength(300);
            e.Property(x => x.SlaSupportDays).HasConversion<int>();
            e.HasOne(x => x.ResponsibleTeam).WithMany().HasForeignKey(x => x.ResponsibleTeamId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne(x => x.BackupOwner).WithMany().HasForeignKey(x => x.BackupOwnerUserId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.EvidenceExceptionApprovedById);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.EvidenceExceptionFollowUpOwnerId);
            e.HasMany(x => x.Environments).WithOne().HasForeignKey(x => x.CaseId);
            e.HasMany(x => x.Assets).WithOne().HasForeignKey(x => x.CaseId);
            e.HasMany(x => x.Components).WithOne().HasForeignKey(x => x.CaseId);
            e.HasMany(x => x.JiraReferences).WithOne().HasForeignKey(x => x.CaseId);
            e.HasMany(x => x.WaitingIntervals).WithOne().HasForeignKey(x => x.CaseId);
            // A case contains shared narrative, history and status. Seeing one affected
            // environment does not authorize disclosing that shared content when any
            // linked infrastructure or contract belongs to another project.
            e.HasQueryFilter(ScopeFilter, x => Sys
                || (x.ClientId != null && (All || ClientIds.Contains(x.ClientId.Value)
                    || (x.Environments.Any() && x.Environments.All(ce => ce.ClientId == x.ClientId && PEnv.Contains(ce.EnvironmentId)
                            && Environments.IgnoreQueryFilters().Any(e => e.Id == ce.EnvironmentId && e.ClientId == x.ClientId))
                        && x.Assets.All(ca => ca.ClientId == x.ClientId && Assets.IgnoreQueryFilters().Any(a => a.Id == ca.AssetId && a.ClientId == x.ClientId && PEnv.Contains(a.EnvironmentId)))
                        && x.Components.All(cc => cc.ClientId == x.ClientId && Components.IgnoreQueryFilters().Any(c => c.Id == cc.ComponentId && c.ClientId == x.ClientId && PEnv.Contains(c.EnvironmentId)))
                        && (x.ContractId == null || Contracts.IgnoreQueryFilters().Any(k => k.Id == x.ContractId && k.ClientId == x.ClientId && ProjectIds.Contains(k.ProjectId))))))
                || (x.ClientId == null && (AllInternal || (x.ResponsibleTeamId != null && TeamIds.Contains(x.ResponsibleTeamId.Value)))));
        });
        m.Entity<CaseEnvironment>(e => { e.ToTable("CaseEnvironment", "work"); e.HasKey(x => new { x.CaseId, x.EnvironmentId }); e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId); });
        m.Entity<CaseAsset>(e => { e.ToTable("CaseAsset", "work"); e.HasKey(x => new { x.CaseId, x.AssetId }); e.HasOne<Asset>().WithMany().HasForeignKey(x => x.AssetId); });
        m.Entity<CaseComponent>(e => { e.ToTable("CaseComponent", "work"); e.HasKey(x => new { x.CaseId, x.ComponentId }); e.HasOne<Component>().WithMany().HasForeignKey(x => x.ComponentId); });
        m.Entity<CaseWaitingInterval>(e =>
        {
            e.ToTable("CaseWaitingInterval", "work");
            e.Property(x => x.Note).HasMaxLength(1000);
        });
        m.Entity<CaseEvent>(e =>
        {
            e.ToTable("CaseEvent", "work");
            e.Property(x => x.FromValue).HasMaxLength(400);
            e.Property(x => x.ToValue).HasMaxLength(400);
            e.Property(x => x.Note).HasMaxLength(2000);
            e.HasIndex(x => new { x.CaseId, x.At });
            e.HasOne<Case>().WithMany().HasForeignKey(x => x.CaseId);
            e.HasOne(x => x.By).WithMany().HasForeignKey(x => x.ById);
        });
        m.Entity<JiraInstance>(e =>
        {
            e.ToTable("JiraInstance", "work");
            e.Property(x => x.Name).HasMaxLength(100);
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.ApprovedHost).HasMaxLength(253);
        });
        m.Entity<JiraReference>(e =>
        {
            e.ToTable("JiraReference", "work");
            e.Property(x => x.IssueKey).HasMaxLength(40);
            // A76: every reference that existed before the Jira integration is manual.
            e.Property(x => x.Origin).HasDefaultValue(JiraReferenceOrigin.Manual);
            e.Property(x => x.Url).HasMaxLength(500);
            e.Property(x => x.ReuseReason).HasMaxLength(1000);
            e.HasIndex(x => new { x.CaseId, x.JiraInstanceId, x.IssueKey }).IsUnique().HasFilter("[RemovedAt] IS NULL");
            e.HasIndex(x => new { x.JiraInstanceId, x.IssueKey });
            e.HasOne(x => x.JiraInstance).WithMany().HasForeignKey(x => x.JiraInstanceId);
        });

        // ---- contracts and recorded SLA terms (CLI-04) ----
        m.Entity<Contract>(e =>
        {
            e.ToTable("Contract", "contracts");
            e.Property(x => x.Currency).HasMaxLength(3);
            e.Property(x => x.SupportDays).HasConversion<int>();
            e.Property(x => x.Ref).HasMaxLength(20).HasDefaultValueSql("CONCAT('CT-', NEXT VALUE FOR [contracts].[ContractNumbers])").ValueGeneratedOnAdd();
            e.Property(x => x.Ref).Metadata.SetAfterSaveBehavior(Microsoft.EntityFrameworkCore.Metadata.PropertySaveBehavior.Ignore);
            e.HasIndex(x => x.Ref).IsUnique();
            e.Property(x => x.Title).HasMaxLength(200);
            e.Property(x => x.ContractReference).HasMaxLength(100);
            e.Property(x => x.SupportHours).HasColumnType("nvarchar(max)"); // A110: owner request, no length limit
            e.Property(x => x.SupportTimeZone).HasMaxLength(64);
            e.Property(x => x.Coverage).HasMaxLength(2000);
            e.Property(x => x.Obligations).HasColumnType("nvarchar(max)"); // A110: owner request, no length limit
            e.Ignore(x => x.ScopeClientId);
            e.Ignore(x => x.NoticeDeadline);
            e.HasIndex(x => new { x.Status, x.EndDate });
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne(x => x.Project).WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId) || ProjectIds.Contains(x.ProjectId));
        });
        m.Entity<ContractEnvironment>(e =>
        {
            e.ToTable("ContractEnvironment", "contracts");
            e.HasKey(x => new { x.ContractId, x.EnvironmentId });
            e.HasOne<ClientEnvironment>().WithMany().HasForeignKey(x => x.EnvironmentId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
        });
        // A49: delivery schedule, fees and costs, payment terms.
        m.Entity<ContractMilestone>(e =>
        {
            e.ToTable("ContractMilestone", "contracts");
            e.Property(x => x.Phase).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(1000);
        });
        m.Entity<ContractFee>(e =>
        {
            e.ToTable("ContractFee", "contracts");
            e.Property(x => x.Description).HasMaxLength(500);
            e.Property(x => x.Unit).HasMaxLength(50);
            e.Property(x => x.Quantity).HasPrecision(18, 2);
            e.Property(x => x.UnitPrice).HasPrecision(18, 2);
        });
        m.Entity<ContractPayment>(e =>
        {
            e.ToTable("ContractPayment", "contracts");
            e.Property(x => x.Condition).HasMaxLength(500);
            e.Property(x => x.Percentage).HasPrecision(5, 2);
            e.Property(x => x.Amount).HasPrecision(18, 2);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Notes).HasMaxLength(1000);
            // A124: payment milestone tracking.
            e.Property(x => x.InvoiceNumber).HasMaxLength(50);
            e.Property(x => x.WorkStatus).HasMaxLength(40);
            e.Property(x => x.WorkState).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.ClientApproval).HasMaxLength(40);
            e.Property(x => x.ApprovalState).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.AmountReceived).HasPrecision(18, 2);
            e.HasIndex(x => new { x.Status, x.DueDate });
        });
        m.Entity<SlaTarget>(e =>
        {
            e.ToTable("SlaTarget", "contracts");
            e.Property(x => x.Notes).HasMaxLength(500);
            e.HasIndex(x => new { x.ContractId, x.Priority }).IsUnique();
        });
        m.Entity<ContractPenaltyClause>(e =>
        {
            e.ToTable("ContractPenaltyClause", "contracts");
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Trigger).HasConversion<string>().HasMaxLength(40);
            e.Property(x => x.Calculation).HasConversion<string>().HasMaxLength(30);
            e.Property(x => x.FixedAmount).HasPrecision(18, 4);
            e.Property(x => x.Percentage).HasPrecision(5, 2);
            e.Property(x => x.ReferenceAmount).HasPrecision(18, 4);
            e.Property(x => x.MonthlyCap).HasPrecision(18, 4);
            e.Property(x => x.BillingTimeZone).HasMaxLength(64);
            e.HasIndex(x => x.ContractId);
        });
        m.Entity<PenaltyAssessment>(e =>
        {
            e.ToTable("PenaltyAssessment", "contracts");
            e.Property(x => x.TermsKey).HasMaxLength(64);
            e.Property(x => x.TermsSnapshotJson).HasMaxLength(2000);
            e.Property(x => x.UncappedAmount).HasPrecision(18, 4);
            e.Property(x => x.Amount).HasPrecision(18, 4);
            e.Property(x => x.BreachIdentitiesJson).HasMaxLength(4000);
            e.Property(x => x.Currency).HasMaxLength(3);
            e.Property(x => x.ReviewReason).HasMaxLength(1000);
            e.Ignore(x => x.ReviewState);
            e.HasIndex(x => new { x.ContractId, x.ClauseId, x.BillingMonth, x.TermsKey }).IsUnique();
        });

        // ---- commitments ----
        m.Entity<Commitment>(e =>
        {
            e.ToTable("Commitment", "work");
            e.Property(x => x.Ref).HasMaxLength(20).HasDefaultValueSql("CONCAT('CM-', NEXT VALUE FOR [work].[CommitmentNumbers])").ValueGeneratedOnAdd();
            e.Property(x => x.Ref).Metadata.SetAfterSaveBehavior(Microsoft.EntityFrameworkCore.Metadata.PropertySaveBehavior.Ignore);
            e.HasIndex(x => x.Ref).IsUnique();
            e.Property(x => x.Title).HasMaxLength(200).HasDefaultValue("");
            e.Property(x => x.Description).HasMaxLength(2000);
            e.Property(x => x.Direction).HasDefaultValue(CommitmentDirection.Ours);
            e.HasOne<Organization>().WithMany().HasForeignKey(x => x.ExternalOrganizationId);
            e.HasIndex(x => new { x.Direction, x.ExternalOrganizationId });
            e.HasOne<Commitment>().WithMany().HasForeignKey(x => x.LateCauseCommitmentId);
            e.HasMany(x => x.Dependencies).WithOne().HasForeignKey(x => x.CommitmentId);
            e.Property(x => x.TimeZone).HasMaxLength(64);
            e.Property(x => x.CompletionEvidence).HasMaxLength(1000);
            e.Property(x => x.CancelReason).HasMaxLength(1000);
            e.Property(x => x.ResponsibleOrganization).HasMaxLength(150);
            e.Ignore(x => x.ScopeClientId);
            e.HasIndex(x => new { x.Status, x.CurrentDueAt });
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.ResponsibleTeam).WithMany().HasForeignKey(x => x.ResponsibleTeamId);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.CoordinatorUserId);
            e.HasOne<Case>().WithMany().HasForeignKey(x => x.CaseId);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId);
            e.HasMany(x => x.Events).WithOne().HasForeignKey(x => x.CommitmentId);
            // A project-linked commitment can contain narrative about a case spanning
            // other projects. Project scope alone does not make that case visible.
            e.HasQueryFilter(ScopeFilter, x => Sys
                || (x.ClientId != null && (All || ClientIds.Contains(x.ClientId.Value)
                    || (x.ProjectId != null && ProjectIds.Contains(x.ProjectId.Value)
                        && (x.CaseId == null || Cases.Any(c => c.Id == x.CaseId && c.ClientId == x.ClientId)))))
                || (x.ClientId == null && (AllInternal || (x.ResponsibleTeamId != null && TeamIds.Contains(x.ResponsibleTeamId.Value)))));
        });
        m.Entity<CommitmentEvent>(e =>
        {
            e.ToTable("CommitmentEvent", "work");
            e.Property(x => x.Reason).HasMaxLength(1000);
            e.Property(x => x.Evidence).HasMaxLength(1000);
            e.HasOne(x => x.By).WithMany().HasForeignKey(x => x.ById);
            e.HasOne<Commitment>().WithMany().HasForeignKey(x => x.CauseCommitmentId);
        });
        // A114: a dependency is seen with the commitment that waits for it.
        m.Entity<CommitmentDependency>(e =>
        {
            e.ToTable("CommitmentDependency", "work", t => t.HasCheckConstraint("CK_CommitmentDependency_NotSelf", "[CommitmentId] <> [DependsOnCommitmentId]"));
            e.Property(x => x.Note).HasMaxLength(500);
            e.HasIndex(x => new { x.CommitmentId, x.DependsOnCommitmentId }).IsUnique();
            e.HasIndex(x => x.DependsOnCommitmentId);
            e.HasOne(x => x.DependsOn).WithMany().HasForeignKey(x => x.DependsOnCommitmentId).OnDelete(DeleteBehavior.NoAction);
            e.HasQueryFilter(ScopeFilter, x => Sys || Commitments.Any(c => c.Id == x.CommitmentId));
        });

        // ---- escalations (A41) ----
        m.Entity<Escalation>(e =>
        {
            e.ToTable("Escalation", "work");
            e.Property(x => x.Ref).HasMaxLength(20).HasDefaultValueSql("CONCAT('ESC-', NEXT VALUE FOR [work].[EscalationNumbers])").ValueGeneratedOnAdd();
            e.Property(x => x.Ref).Metadata.SetAfterSaveBehavior(Microsoft.EntityFrameworkCore.Metadata.PropertySaveBehavior.Ignore);
            e.HasIndex(x => x.Ref).IsUnique();
            e.Property(x => x.Title).HasMaxLength(200);
            e.Property(x => x.Description).HasMaxLength(4000);
            e.Property(x => x.Channel).HasMaxLength(100);
            e.Property(x => x.ChannelReference).HasMaxLength(300);
            e.Property(x => x.CounterpartName).HasMaxLength(150);
            e.Property(x => x.CounterpartTitle).HasMaxLength(100);
            e.Property(x => x.CounterpartOrganization).HasMaxLength(150);
            e.Property(x => x.CounterpartPhone).HasMaxLength(30);
            e.Property(x => x.CounterpartMobile).HasMaxLength(30);
            e.Property(x => x.CounterpartEmail).HasMaxLength(254);
            e.Property(x => x.ResolutionSummary).HasMaxLength(2000);
            e.Ignore(x => x.ScopeClientId);
            e.HasIndex(x => new { x.Status, x.ResolutionDueAt });
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Contract>().WithMany().HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<Case>().WithMany().HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.Restrict);
            e.HasMany(x => x.Events).WithOne().HasForeignKey(x => x.EscalationId);
            // Escalation text and history can describe its linked case or contract.
            // Both links must be visible when the caller has only project scope.
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId)
                || (x.ProjectId != null && ProjectIds.Contains(x.ProjectId.Value)
                    && (x.CaseId == null || Cases.Any(c => c.Id == x.CaseId && c.ClientId == x.ClientId))
                    && (x.ContractId == null || Contracts.Any(c => c.Id == x.ContractId && c.ClientId == x.ClientId))));
        });
        m.Entity<EscalationEvent>(e =>
        {
            e.ToTable("EscalationEvent", "work");
            e.Property(x => x.Channel).HasMaxLength(100);
            e.Property(x => x.Note).HasMaxLength(4000);
            e.HasOne(x => x.By).WithMany().HasForeignKey(x => x.ById).OnDelete(DeleteBehavior.Restrict);
        });

        // ---- IT inventory and asset management (A130) ----
        m.ConfigureItInventory();

        // ---- teams ----
        m.Entity<Team>(e =>
        {
            e.ToTable("Team", "teams");
            e.Property(x => x.Code).HasMaxLength(50);
            e.HasIndex(x => x.Code).IsUnique();
            e.Property(x => x.Name).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(2000);
            e.HasOne(x => x.Lead).WithMany().HasForeignKey(x => x.LeadUserId);
            e.HasOne(x => x.Manager).WithMany().HasForeignKey(x => x.ManagerUserId);
            e.HasMany(x => x.Members).WithOne().HasForeignKey(x => x.TeamId);
        });
        m.Entity<TeamMember>(e =>
        {
            e.ToTable("TeamMember", "teams");
            e.HasIndex(x => new { x.TeamId, x.UserId }).IsUnique();
            e.Property(x => x.TeamRole).HasMaxLength(100);
            e.Property(x => x.Skills).HasMaxLength(1000);
            e.Property(x => x.ProductFamiliarity).HasMaxLength(1000);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId);
        });
        m.Entity<Handover>(e =>
        {
            e.ToTable("Handover", "teams");
            e.Property(x => x.Ref).HasMaxLength(20).HasDefaultValueSql("CONCAT('HO-', NEXT VALUE FOR [teams].[HandoverNumbers])").ValueGeneratedOnAdd();
            e.Property(x => x.Ref).Metadata.SetAfterSaveBehavior(Microsoft.EntityFrameworkCore.Metadata.PropertySaveBehavior.Ignore);
            e.HasIndex(x => x.Ref).IsUnique();
            e.Property(x => x.Summary).HasMaxLength(2000);
            e.Property(x => x.OutstandingActions).HasMaxLength(2000);
            e.Property(x => x.DocumentationNotes).HasMaxLength(2000);
            e.Property(x => x.AcknowledgmentNote).HasMaxLength(1000);
            e.Property(x => x.ExceptionReason).HasMaxLength(1000);
            e.Property(x => x.CancelReason).HasMaxLength(1000);
            e.Ignore(x => x.ScopeClientId);
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.OutgoingOwner).WithMany().HasForeignKey(x => x.OutgoingOwnerId);
            e.HasOne(x => x.ReceivingOwner).WithMany().HasForeignKey(x => x.ReceivingOwnerId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.ExceptionApprovedById);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.ExceptionFollowUpOwnerId);
            e.HasMany(x => x.Items).WithOne().HasForeignKey(x => x.HandoverId);
            // A handover can contain records from multiple clients. Ownership alone must not bypass
            // data scope, and a null ClientId can mean a mixed handover rather than an internal one.
            e.HasQueryFilter(ScopeFilter, x => Sys ||
                ((x.OutgoingOwnerId == Me || x.ReceivingOwnerId == Me || CoordinatesTeams)
                 && (x.ClientId == null || All || ClientIds.Contains(x.ClientId.Value))
                 && x.Items.Any()
                 && x.Items.All(i => i.ClientId != null ? (All || ClientIds.Contains(i.ClientId.Value)) : AllInternal)));
        });
        m.Entity<HandoverItem>(e =>
        {
            e.ToTable("HandoverItem", "teams");
            e.Property(x => x.RecordType).HasMaxLength(40);
            e.Property(x => x.Label).HasMaxLength(300);
            e.Property(x => x.NotAppliedReason).HasMaxLength(500);
        });

        // ---- quality ----
        m.Entity<ReviewPolicy>(e =>
        {
            e.ToTable("ReviewPolicy", "quality");
            e.Property(x => x.RecordType).HasMaxLength(40);
            e.Property(x => x.Notes).HasMaxLength(1000);
            e.HasIndex(x => new { x.RecordType, x.Scope }).IsUnique().HasFilter("[IsActive] = 1");
            e.HasOne<User>().WithMany().HasForeignKey(x => x.PolicyOwnerId);
        });
        m.Entity<Review>(e =>
        {
            e.ToTable("Review", "quality");
            e.Property(x => x.RecordType).HasMaxLength(40);
            e.Property(x => x.Note).HasMaxLength(1000);
            e.Property(x => x.Evidence).HasMaxLength(1000);
            e.HasIndex(x => new { x.RecordType, x.RecordId, x.Scope, x.ReviewedAt });
            e.HasOne(x => x.Reviewer).WithMany().HasForeignKey(x => x.ReviewerId);
            e.HasQueryFilter(ScopeFilter, x => Sys
                || (x.ClientId != null && (All || ClientIds.Contains(x.ClientId.Value) || (x.EnvironmentId != null && PEnv.Contains(x.EnvironmentId.Value))))
                || (x.ClientId == null && (AllInternal || (x.TeamId != null && TeamIds.Contains(x.TeamId.Value)))));
        });
        // ---- personal notes (A47): every row is its owner's only; no system bypass ----
        m.Entity<Modules.Notes.Notebook>(e =>
        {
            e.ToTable("Notebook", "notes");
            e.Property(x => x.Name).HasMaxLength(100);
            e.Property(x => x.Color).HasMaxLength(20);
            e.HasIndex(x => new { x.OwnerUserId, x.SortOrder });
            e.HasOne<User>().WithMany().HasForeignKey(x => x.OwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasQueryFilter(ScopeFilter, x => x.OwnerUserId == Me);
        });
        m.Entity<Modules.Notes.NoteSection>(e =>
        {
            e.ToTable("NoteSection", "notes");
            e.Property(x => x.Name).HasMaxLength(100);
            e.Property(x => x.Color).HasMaxLength(20);
            e.HasIndex(x => new { x.OwnerUserId, x.NotebookId, x.SortOrder });
            e.HasOne(x => x.Notebook).WithMany().HasForeignKey(x => x.NotebookId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.OwnerUserId).OnDelete(DeleteBehavior.Restrict);
            e.HasQueryFilter(ScopeFilter, x => x.OwnerUserId == Me);
        });
        m.Entity<Modules.Notes.NotePage>(e =>
        {
            e.ToTable("NotePage", "notes");
            e.Property(x => x.Title).HasMaxLength(300);
            e.Property(x => x.ContentHtml).HasMaxLength(-1);
            e.Property(x => x.ContentText).HasMaxLength(-1);
            e.Property(x => x.LinkLabel).HasMaxLength(300);
            e.HasIndex(x => new { x.OwnerUserId, x.SectionId, x.SortOrder });
            e.HasIndex(x => new { x.OwnerUserId, x.ClientId });
            e.HasIndex(x => new { x.OwnerUserId, x.ProjectId });
            e.HasOne(x => x.Section).WithMany().HasForeignKey(x => x.SectionId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.OwnerUserId).OnDelete(DeleteBehavior.Restrict);
            // A deleted client or project only clears the link on someone's private page (the page itself is not touched).
            e.HasOne<Client>().WithMany().HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.SetNull);
            e.HasOne<Project>().WithMany().HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.SetNull);
            e.HasQueryFilter(ScopeFilter, x => x.OwnerUserId == Me);
        });
        m.Entity<Modules.Notes.NoteFile>(e =>
        {
            e.ToTable("NoteFile", "notes");
            e.Property(x => x.FileName).HasMaxLength(255);
            e.Property(x => x.StoredPath).HasMaxLength(100);
            e.Property(x => x.ContentType).HasMaxLength(150);
            e.Property(x => x.Sha256).HasMaxLength(64);
            e.HasIndex(x => new { x.OwnerUserId, x.PageId });
            e.HasOne<Modules.Notes.NotePage>().WithMany().HasForeignKey(x => x.PageId).OnDelete(DeleteBehavior.Restrict);
            e.HasQueryFilter(ScopeFilter, x => x.OwnerUserId == Me);
        });

        // ---- attachments (A46): metadata only; the files are on disk ----
        m.Entity<Modules.Attachments.Attachment>(e =>
        {
            e.ToTable("Attachment", "files");
            e.Property(x => x.RecordType).HasMaxLength(40);
            e.Property(x => x.FileName).HasMaxLength(255);
            e.Property(x => x.StoredPath).HasMaxLength(100);
            e.Property(x => x.ContentType).HasMaxLength(150);
            e.Property(x => x.Sha256).HasMaxLength(64);
            e.Property(x => x.Description).HasMaxLength(500);
            e.Ignore(x => x.ScopeClientId);
            e.HasIndex(x => new { x.RecordType, x.RecordId });
            e.HasOne(x => x.UploadedBy).WithMany().HasForeignKey(x => x.UploadedById).OnDelete(DeleteBehavior.Restrict);
            e.HasQueryFilter(ScopeFilter, x => Sys
                || (x.ClientId != null && (All || ClientIds.Contains(x.ClientId.Value) || ProjectClientIds.Contains(x.ClientId.Value)))
                || (x.ClientId == null && x.TeamId == null && Biz)
                || (x.ClientId == null && x.TeamId != null && (AllInternal || TeamIds.Contains(x.TeamId.Value))));
        });
        m.Entity<DataQualityItem>(e =>
        {
            e.ToTable("DataQualityItem", "quality");
            e.Property(x => x.Rule).HasMaxLength(60);
            e.Property(x => x.RecordType).HasMaxLength(40);
            e.Property(x => x.RecordLabel).HasMaxLength(300);
            e.Property(x => x.Detail).HasMaxLength(1000);
            e.Property(x => x.NextAction).HasMaxLength(1000);
            e.Property(x => x.ResolutionEvidence).HasMaxLength(1000);
            e.Ignore(x => x.ScopeClientId);
            e.HasIndex(x => new { x.Rule, x.RecordType, x.RecordId }).IsUnique().HasFilter("[Status] = 'Open'");
            e.HasIndex(x => new { x.Status, x.ClientId });
            e.HasOne(x => x.Coordinator).WithMany().HasForeignKey(x => x.CoordinatorUserId);
            // A finding can outlive a change in its source's scope until the next scan.
            // Never expose a case finding unless the current case is also visible.
            e.HasQueryFilter(ScopeFilter, x => Sys ||
                ((x.RecordType != RecordTypes.Case || Cases.Any(c => c.Id == x.RecordId))
                 && ((x.ClientId != null && (All || ClientIds.Contains(x.ClientId.Value) || (x.EnvironmentId != null && PEnv.Contains(x.EnvironmentId.Value))))
                     || (x.ClientId == null && x.TeamId == null && Biz)
                     || (x.ClientId == null && x.TeamId != null && (AllInternal || TeamIds.Contains(x.TeamId.Value))))));
        });
        m.Entity<DocumentReference>(e =>
        {
            e.ToTable("DocumentReference", "quality");
            e.Property(x => x.RecordType).HasMaxLength(40);
            e.Property(x => x.Title).HasMaxLength(150);
            e.Property(x => x.Reference).HasMaxLength(500);
            e.Ignore(x => x.ScopeClientId);
            e.HasIndex(x => new { x.RecordType, x.RecordId });
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasQueryFilter(ScopeFilter, x => Sys
                || (x.ClientId != null && (All || ClientIds.Contains(x.ClientId.Value) || (x.EnvironmentId != null && PEnv.Contains(x.EnvironmentId.Value))))
                || (x.ClientId == null && (AllInternal || (x.TeamId != null && TeamIds.Contains(x.TeamId.Value)))));
        });

        // ---- admin, audit ----
        // A34: configured types keep the 40-character column they had as enums.
        m.Entity<ClientEnvironment>().Property(x => x.Type).HasMaxLength(40);
        m.Entity<Asset>().Property(x => x.Type).HasMaxLength(40);
        m.Entity<Contract>().Property(x => x.Type).HasMaxLength(40);
        m.Entity<Case>().Property(x => x.Type).HasMaxLength(40);
        m.Entity<LookupValue>(e =>
        {
            e.ToTable("LookupValue", "admin");
            e.Property(x => x.ListName).HasMaxLength(50);
            e.Property(x => x.Code).HasMaxLength(100);
            e.Property(x => x.Label).HasMaxLength(150);
            e.Property(x => x.Description).HasMaxLength(1000);
            e.HasIndex(x => new { x.ListName, x.Code }).IsUnique();
            e.Property(x => x.Category).HasMaxLength(40);
            e.Property(x => x.Category).HasMaxLength(40);
        });
        m.Entity<AppSetting>(e =>
        {
            e.ToTable("Setting", "admin");
            e.Property(x => x.Key).HasMaxLength(100);
            e.HasIndex(x => x.Key).IsUnique();
            e.Property(x => x.Value).HasMaxLength(2000);
            e.Property(x => x.Description).HasMaxLength(1000);
        });
        m.Entity<AuditEntry>(e =>
        {
            e.ToTable("AuditEntry", "audit");
            e.Property(x => x.At).HasPrecision(3);
            e.Property(x => x.UserName).HasMaxLength(200);
            e.Property(x => x.Action).HasMaxLength(40);
            e.Property(x => x.Category).HasMaxLength(20);
            e.Property(x => x.EntityType).HasMaxLength(60);
            e.Property(x => x.EntityLabel).HasMaxLength(300);
            e.Property(x => x.Reason).HasMaxLength(1000);
            e.Property(x => x.Changes).HasMaxLength(-1);
            e.Property(x => x.CorrelationId).HasMaxLength(100);
            e.HasIndex(x => new { x.EntityType, x.EntityId });
            e.HasIndex(x => x.At);
            e.HasIndex(x => x.ClientId);
        });
        m.Entity<ExportLog>(e =>
        {
            e.ToTable("ExportLog", "audit");
            e.Property(x => x.Report).HasMaxLength(100);
            e.Property(x => x.Filters).HasMaxLength(2000);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId);
        });
        // ---- A62: Reporting Center ----
        m.Entity<Modules.Reporting.ExportJob>(e =>
        {
            e.ToTable("ExportJob", "reporting");
            e.HasIndex(x => x.AuditId).IsUnique();
            e.HasIndex(x => new { x.UserId, x.RequestedAt });
            e.HasIndex(x => new { x.Status, x.ExpiresAt });
            e.HasIndex(x => x.ScheduleId);
            e.Property(x => x.Report).HasMaxLength(60);
            e.Property(x => x.ReportName).HasMaxLength(120);
            e.Property(x => x.FiltersJson).HasMaxLength(4000);
            e.Property(x => x.FilterSummary).HasMaxLength(2000);
            e.Property(x => x.ColumnsJson).HasMaxLength(2000);
            e.Property(x => x.TimeZone).HasMaxLength(64);
            e.Property(x => x.FileName).HasMaxLength(200);
            e.Property(x => x.StoredPath).HasMaxLength(300);
            e.Property(x => x.AccessFingerprint).HasMaxLength(64);
            e.Property(x => x.Error).HasMaxLength(1000);
            e.Property(x => x.Source).HasMaxLength(40);
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId);
            // A70: asynchronous builder exports.
            e.Property(x => x.OptionsJson).HasMaxLength(2000);
            e.Property(x => x.DefinitionJson).HasMaxLength(32000);
            e.Property(x => x.IdempotencyKey).HasMaxLength(80);
            e.HasIndex(x => new { x.UserId, x.IdempotencyKey }).IsUnique().HasFilter("[IdempotencyKey] IS NOT NULL");
            e.HasIndex(x => new { x.Status, x.NotBefore });
            e.HasOne<Modules.Reporting.SavedReport>().WithMany().HasForeignKey(x => x.SavedReportId);
        });
        m.Entity<Modules.Reporting.ReportSchedule>(e =>
        {
            e.ToTable("ReportSchedule", "reporting");
            e.HasIndex(x => new { x.IsActive, x.NextRunAt });
            e.HasIndex(x => x.OwnerUserId);
            e.Property(x => x.Name).HasMaxLength(120);
            e.Property(x => x.Report).HasMaxLength(60);
            e.Property(x => x.FiltersJson).HasMaxLength(4000);
            e.Property(x => x.FilterSummary).HasMaxLength(2000);
            e.Property(x => x.TimeZone).HasMaxLength(64);
            e.Property(x => x.LastOutcome).HasMaxLength(200);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasMany(x => x.Recipients).WithOne().HasForeignKey(r => r.ScheduleId);
            // A70: deleting a saved report deletes its schedules explicitly (the UI asks first); their past exports stay in the history.
            e.HasOne(x => x.SavedReport).WithMany().HasForeignKey(x => x.SavedReportId);
            e.Property(x => x.OptionsJson).HasMaxLength(2000);
        });
        m.Entity<Modules.Reporting.ReportScheduleRecipient>(e =>
        {
            e.ToTable("ReportScheduleRecipient", "reporting");
            e.HasIndex(x => new { x.ScheduleId, x.UserId }).IsUnique();
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId);
        });
        m.Entity<Modules.Reporting.ReportPreset>(e =>
        {
            e.ToTable("ReportPreset", "reporting");
            e.HasIndex(x => new { x.UserId, x.Report, x.Name }).IsUnique();
            e.Property(x => x.Report).HasMaxLength(60);
            e.Property(x => x.Name).HasMaxLength(80);
            e.Property(x => x.FiltersJson).HasMaxLength(4000);
        });
        // ---- A70: saved builder reports ----
        m.Entity<Modules.Reporting.SavedReport>(e =>
        {
            e.ToTable("SavedReport", "reporting");
            e.HasIndex(x => new { x.OwnerUserId, x.Name }).IsUnique();
            e.HasIndex(x => new { x.Visibility, x.TeamId });
            e.Property(x => x.ReportType).HasMaxLength(40);
            e.Property(x => x.Name).HasMaxLength(120);
            e.Property(x => x.Description).HasMaxLength(1000);
            e.Property(x => x.DefinitionJson).HasMaxLength(32000);
            e.HasOne(x => x.Owner).WithMany().HasForeignKey(x => x.OwnerUserId);
            e.HasOne<Modules.Teams.Team>().WithMany().HasForeignKey(x => x.TeamId);
            e.HasMany(x => x.Shares).WithOne().HasForeignKey(x => x.SavedReportId);
        });
        m.Entity<Modules.Reporting.SavedReportShare>(e =>
        {
            e.ToTable("SavedReportShare", "reporting");
            e.HasIndex(x => new { x.SavedReportId, x.UserId }).IsUnique();
            e.HasOne(x => x.User).WithMany().HasForeignKey(x => x.UserId);
        });
        m.Entity<Modules.Reporting.SavedReportFavorite>(e =>
        {
            e.ToTable("SavedReportFavorite", "reporting");
            e.HasIndex(x => new { x.UserId, x.SavedReportId }).IsUnique();
            e.HasOne<Modules.Reporting.SavedReport>().WithMany().HasForeignKey(x => x.SavedReportId);
            e.HasOne<User>().WithMany().HasForeignKey(x => x.UserId);
        });

        // ---- shared conventions ----
        foreach (var et in m.Model.GetEntityTypes().ToList())
        {
            var clr = et.ClrType;
            if (typeof(Entity).IsAssignableFrom(clr))
            {
                m.Entity(clr).Property(nameof(Entity.RowVersion)).IsRowVersion();
                m.Entity(clr).HasOne(typeof(User)).WithMany().HasForeignKey(nameof(Entity.CreatedById));
                m.Entity(clr).HasOne(typeof(User)).WithMany().HasForeignKey(nameof(Entity.UpdatedById));
            }
            if (typeof(IArchivable).IsAssignableFrom(clr))
            {
                m.Entity(clr).Property(nameof(IArchivable.ArchiveReason)).HasMaxLength(1000);
                m.Entity(clr).HasOne(typeof(User)).WithMany().HasForeignKey(nameof(IArchivable.ArchivedById));
            }
        }
        m.Entity<Client>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Modules.ItInventory.InventoryItem>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Region>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Project>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Contract>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Contact>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<ResponsibilityBoundary>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<ClientEnvironment>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Installation>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Asset>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Component>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<SharedStorage>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Volume>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<Team>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);
        m.Entity<DocumentReference>().HasQueryFilter(ArchiveFilter, x => x.ArchivedAt == null);

        ConfigureJira(m);

        // Nothing is deleted through cascades except link rows owned by their parent.
        foreach (var fk in m.Model.GetEntityTypes().SelectMany(t => t.GetForeignKeys()))
            fk.DeleteBehavior = DeleteBehavior.NoAction;
        // Link rows owned by their parent are removed by EF when detached from the parent's collection (the database keeps NO ACTION).
        m.Entity<UserRole>().HasOne<User>().WithMany(u => u.Roles).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<UserScope>().HasOne<User>().WithMany(u => u.Scopes).HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<GroupMappingScope>().HasOne<GroupMapping>().WithMany(g => g.Scopes).HasForeignKey(x => x.GroupMappingId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ProjectProduct>().HasOne<Project>().WithMany(p => p.Products).HasForeignKey(x => x.ProjectId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ClientTeamMember>().HasOne<Client>().WithMany(c => c.Team).HasForeignKey(x => x.ClientId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ProductDeveloper>().HasOne<Product>().WithMany(p => p.Developers).HasForeignKey(x => x.ProductId).OnDelete(DeleteBehavior.ClientCascade);
        // A47: deleting a client or project clears the link on private note pages in the database itself (the pages are never loaded or counted).
        foreach (var fk in m.Model.FindEntityType(typeof(Modules.Notes.NotePage))!.GetForeignKeys().Where(f => f.PrincipalEntityType.ClrType == typeof(Client) || f.PrincipalEntityType.ClrType == typeof(Project)))
            fk.DeleteBehavior = DeleteBehavior.SetNull;
        m.Entity<ContractEnvironment>().HasOne<Contract>().WithMany(c => c.Environments).HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ContractPenaltyClause>().HasOne<Contract>().WithMany(c => c.PenaltyClauses).HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<PenaltyAssessment>().HasOne<Contract>().WithMany().HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.Restrict);
        m.Entity<SlaTarget>().HasOne<Contract>().WithMany(c => c.SlaTargets).HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ContractMilestone>().HasOne<Contract>().WithMany(c => c.Milestones).HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ContractFee>().HasOne<Contract>().WithMany(c => c.Fees).HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ContractPayment>().HasOne<Contract>().WithMany(c => c.Payments).HasForeignKey(x => x.ContractId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<ComponentHost>().HasOne(x => x.Component).WithMany(c => c.Hosts).HasForeignKey(x => x.ComponentId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<CaseEnvironment>().HasOne<Case>().WithMany(c => c.Environments).HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<CaseAsset>().HasOne<Case>().WithMany(c => c.Assets).HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.ClientCascade);
        m.Entity<CaseComponent>().HasOne<Case>().WithMany(c => c.Components).HasForeignKey(x => x.CaseId).OnDelete(DeleteBehavior.ClientCascade);
    }


    /// <summary>A76: schema "jira". Tables holding client data carry the same client scope filter as the case module.</summary>
    private void ConfigureJira(ModelBuilder m)
    {
        const string S = "jira";
        m.Entity<Modules.Jira.JiraConnection>(e =>
        {
            e.ToTable("JiraConnection", S);
            e.Property(x => x.Name).HasMaxLength(100);
            e.HasIndex(x => x.Name).IsUnique();
            e.Property(x => x.SiteUrl).HasMaxLength(300);
            e.HasIndex(x => x.SiteUrl).IsUnique();
            e.Property(x => x.AccountEmail).HasMaxLength(254);
            e.Property(x => x.CloudId).HasMaxLength(64);
            e.Property(x => x.SecretReference).HasMaxLength(200);
            e.Property(x => x.AccountTimeZone).HasMaxLength(64);
            e.Property(x => x.LastTestJson).HasMaxLength(4000);
            e.Property(x => x.LastDiscoveryError).HasMaxLength(1000);
            e.Property(x => x.DetailFieldNames).HasMaxLength(500);
            e.HasOne(x => x.JiraInstance).WithMany().HasForeignKey(x => x.JiraInstanceId);
        });
        m.Entity<Modules.Jira.JiraCredential>(e =>
        {
            e.ToTable("JiraCredential", S);
            e.HasKey(x => x.JiraConnectionId);
            e.HasOne<Modules.Jira.JiraConnection>().WithOne().HasForeignKey<Modules.Jira.JiraCredential>(x => x.JiraConnectionId);
        });
        m.Entity<Modules.Jira.JiraDiscoveredSpace>(e =>
        {
            e.ToTable("JiraDiscoveredSpace", S);
            e.Property(x => x.JiraProjectId).HasMaxLength(40);
            e.Property(x => x.ProjectKey).HasMaxLength(40);
            e.Property(x => x.ProjectName).HasMaxLength(255);
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraProjectId }).IsUnique();
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
        });
        m.Entity<Modules.Jira.ClientJiraSettings>(e =>
        {
            e.ToTable("ClientJiraSettings", S);
            e.HasIndex(x => x.ClientId).IsUnique();
            e.Property(x => x.DefaultCaseType).HasMaxLength(40);
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasOne<Team>().WithMany().HasForeignKey(x => x.DefaultResponsibleTeamId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId));
        });
        m.Entity<Modules.Jira.ClientJiraSpaceContract>(e =>
        {
            e.ToTable("ClientJiraSpaceContract", S);
            e.HasIndex(x => new { x.ClientJiraSpaceId, x.ContractId }).IsUnique();
            e.HasIndex(x => x.ContractId);
            e.HasOne<Modules.Jira.ClientJiraSpace>().WithMany(x => x.Contracts).HasForeignKey(x => x.ClientJiraSpaceId);
        });
        m.Entity<Modules.Jira.ClientJiraSpace>(e =>
        {
            e.ToTable("ClientJiraSpace", S);
            e.Property(x => x.JiraProjectId).HasMaxLength(40);
            e.Property(x => x.ProjectKey).HasMaxLength(40);
            e.Property(x => x.ProjectName).HasMaxLength(255);
            e.Property(x => x.ReleaseReason).HasMaxLength(1000);
            // One space belongs to one active client per connection, whatever the application does.
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraProjectId }).IsUnique().HasFilter("[ReleasedAt] IS NULL");
            e.HasIndex(x => x.ClientId);
            e.HasOne(x => x.Client).WithMany().HasForeignKey(x => x.ClientId);
            e.HasOne(x => x.JiraConnection).WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId));
        });
        m.Entity<Modules.Jira.JiraSpaceSyncState>(e =>
        {
            e.ToTable("JiraSpaceSyncState", S);
            e.HasKey(x => x.ClientJiraSpaceId);
            e.Property(x => x.LastError).HasMaxLength(1000);
            e.Property(x => x.LeaseOwner).HasMaxLength(120);
            e.HasOne<Modules.Jira.ClientJiraSpace>().WithOne().HasForeignKey<Modules.Jira.JiraSpaceSyncState>(x => x.ClientJiraSpaceId);
        });
        m.Entity<Modules.Jira.JiraCaseMapping>(e =>
        {
            e.ToTable("JiraCaseMapping", S);
            e.Property(x => x.JiraIssueId).HasMaxLength(40);
            e.Property(x => x.IssueKey).HasMaxLength(60);
            e.Property(x => x.JiraProjectId).HasMaxLength(40);
            e.Property(x => x.Url).HasMaxLength(500);
            e.Property(x => x.Summary).HasMaxLength(400);
            e.Property(x => x.StatusId).HasMaxLength(40);
            e.Property(x => x.StatusName).HasMaxLength(120);
            e.Property(x => x.StatusCategory).HasMaxLength(40);
            e.Property(x => x.PriorityName).HasMaxLength(120);
            e.Property(x => x.IssueTypeName).HasMaxLength(120);
            e.Property(x => x.AssigneeAccountId).HasMaxLength(128);
            e.Property(x => x.AssigneeName).HasMaxLength(255);
            e.Property(x => x.ReporterName).HasMaxLength(255);
            e.Property(x => x.Resolution).HasMaxLength(120);
            e.Property(x => x.Labels).HasColumnType("nvarchar(max)");
            e.Property(x => x.Components).HasColumnType("nvarchar(max)");
            e.Property(x => x.DetailsJson).HasColumnType("nvarchar(max)");
            e.Property(x => x.DescriptionText).HasColumnType("nvarchar(max)"); // A87: Jira sets the length of what it stores, so these have no limit here
            e.Property(x => x.AppliedAssigneeAccountId).HasMaxLength(128);
            e.Property(x => x.AppliedStatusId).HasMaxLength(40);
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraIssueId }).IsUnique();
            e.HasIndex(x => new { x.JiraConnectionId, x.IssueKey });
            e.HasIndex(x => x.ClientJiraSpaceId);
            e.HasOne(x => x.JiraConnection).WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasOne<Modules.Jira.ClientJiraSpace>().WithMany().HasForeignKey(x => x.ClientJiraSpaceId);
            e.HasOne(x => x.Case).WithOne(c => c.JiraSource).HasForeignKey<Modules.Jira.JiraCaseMapping>(x => x.CaseId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || ClientIds.Contains(x.ClientId));
        });
        m.Entity<Modules.Jira.JiraUserMapping>(e =>
        {
            e.ToTable("JiraUserMapping", S);
            e.Property(x => x.JiraAccountId).HasMaxLength(128);
            e.Property(x => x.JiraDisplayName).HasMaxLength(255);
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraAccountId }).IsUnique();
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasOne(x => x.TioUser).WithMany().HasForeignKey(x => x.TioUserId);
        });
        m.Entity<Modules.Jira.JiraValueMapping>(e =>
        {
            e.ToTable("JiraValueMapping", S);
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.JiraValue).HasMaxLength(200);
            e.Property(x => x.TargetCode).HasMaxLength(100);
            e.HasIndex(x => new { x.ClientId, x.Kind, x.JiraValue }).IsUnique();
        });
        m.Entity<Modules.Jira.JiraWorkflowStatusMapping>(e =>
        {
            e.ToTable("JiraWorkflowStatusMapping", S);
            e.Property(x => x.JiraProjectId).HasMaxLength(40);
            e.Property(x => x.JiraStatusId).HasMaxLength(40);
            e.Property(x => x.JiraStatusName).HasMaxLength(120);
            e.Property(x => x.JiraStatusCategory).HasMaxLength(40);
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraProjectId, x.JiraStatusId }).IsUnique();
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
        });
        m.Entity<Modules.Jira.JiraComment>(e =>
        {
            e.ToTable("JiraComment", S);
            e.Property(x => x.BodyText).HasColumnType("nvarchar(max)");
            e.Property(x => x.JiraCommentId).HasMaxLength(40);
            e.Property(x => x.JiraIssueId).HasMaxLength(40);
            e.Property(x => x.AuthorAccountId).HasMaxLength(128);
            e.Property(x => x.AuthorName).HasMaxLength(255);
            e.Property(x => x.VisibilityType).HasMaxLength(40);
            e.Property(x => x.VisibilityValue).HasMaxLength(255);
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraCommentId }).IsUnique();
            e.HasIndex(x => new { x.CaseId, x.JiraCreatedAt });
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraIssueId });
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasOne<Case>().WithMany().HasForeignKey(x => x.CaseId);
        });
        m.Entity<Modules.Jira.JiraActivity>(e =>
        {
            e.ToTable("JiraActivity", S);
            e.Property(x => x.ExternalEventId).HasMaxLength(60);
            e.Property(x => x.JiraIssueId).HasMaxLength(40);
            e.Property(x => x.Field).HasMaxLength(120);
            e.Property(x => x.ActorName).HasMaxLength(255);
            e.Property(x => x.FromValue).HasColumnType("nvarchar(max)");
            e.Property(x => x.ToValue).HasColumnType("nvarchar(max)");
            e.HasIndex(x => new { x.JiraConnectionId, x.ExternalEventId }).IsUnique();
            e.HasIndex(x => new { x.CaseId, x.At });
            e.HasIndex(x => new { x.JiraConnectionId, x.JiraIssueId });
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasOne<Case>().WithMany().HasForeignKey(x => x.CaseId);
        });
        m.Entity<Modules.Jira.CaseComment>(e =>
        {
            e.ToTable("CaseComment", "work");
            e.Property(x => x.Body).HasMaxLength(8000);
            e.HasIndex(x => new { x.CaseId, x.At });
            e.HasOne<Case>().WithMany().HasForeignKey(x => x.CaseId);
            e.HasOne(x => x.Author).WithMany().HasForeignKey(x => x.AuthorId);
        });
        m.Entity<Modules.Jira.JiraSyncRun>(e =>
        {
            e.ToTable("JiraSyncRun", S);
            e.Property(x => x.ProjectKey).HasMaxLength(40);
            e.Property(x => x.Error).HasMaxLength(1000);
            e.HasIndex(x => new { x.ClientJiraSpaceId, x.StartedAt });
            e.HasIndex(x => new { x.ClientId, x.StartedAt });
            e.HasIndex(x => x.StartedAt);
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || (x.ClientId != null && ClientIds.Contains(x.ClientId.Value)));
        });
        m.Entity<Modules.Jira.JiraIntegrationIssue>(e =>
        {
            e.ToTable("JiraIntegrationIssue", S);
            e.Property(x => x.Fingerprint).HasMaxLength(200);
            e.Property(x => x.ProjectKey).HasMaxLength(40);
            e.Property(x => x.JiraProjectId).HasMaxLength(40);
            e.Property(x => x.JiraIssueId).HasMaxLength(40);
            e.Property(x => x.IssueKey).HasMaxLength(60);
            e.Property(x => x.Subject).HasMaxLength(128);
            e.Property(x => x.Description).HasMaxLength(1000);
            e.Property(x => x.SuggestedAction).HasMaxLength(500);
            e.Property(x => x.Resolution).HasMaxLength(40);
            e.Property(x => x.ResolutionNote).HasMaxLength(1000);
            e.HasIndex(x => x.Fingerprint).IsUnique().HasFilter("[Status] = N'Open'");
            e.HasIndex(x => new { x.Status, x.Type });
            e.HasOne<Modules.Jira.JiraConnection>().WithMany().HasForeignKey(x => x.JiraConnectionId);
            e.HasQueryFilter(ScopeFilter, x => Sys || All || (x.ClientId != null && ClientIds.Contains(x.ClientId.Value)));
        });
    }

    // ---------- Save: stamps and audit in the same transaction (NFR-03, atomic business changes) ----------

    private static readonly HashSet<Type> NotAudited =
        [typeof(AuditEntry), typeof(UserCredential), typeof(Modules.Jira.JiraCredential), typeof(Modules.Jira.JiraCaseMapping), typeof(Modules.Jira.JiraComment), typeof(Modules.Jira.JiraActivity), typeof(Modules.Jira.JiraSpaceSyncState), typeof(Modules.Jira.JiraSyncRun), typeof(Modules.Jira.JiraDiscoveredSpace), typeof(Modules.Jira.CaseComment), typeof(Modules.Notes.Notebook), typeof(Modules.Notes.NoteSection), typeof(Modules.Notes.NotePage), typeof(Modules.Notes.NoteFile), typeof(Modules.Notifications.Notification), typeof(CaseEvent), typeof(CommitmentEvent), typeof(ExportLog), typeof(Modules.Reporting.ExportJob), typeof(Modules.Reporting.SavedReportFavorite), typeof(DataQualityItem), typeof(Review), typeof(ConditionReport), typeof(InstallationVersionChange), typeof(CaseWaitingInterval)];
    private static readonly HashSet<Type> AccessTypes = [typeof(User), typeof(UserRole), typeof(AppRole), typeof(RoleRight), typeof(UserRightException), typeof(RightDefinition), typeof(UserScope), typeof(GroupMapping), typeof(GroupMappingRole), typeof(GroupMappingScope), typeof(AppSetting), typeof(LookupValue), typeof(ReviewPolicy), typeof(JiraInstance)];
    // Scope snapshots also contain the client and environment IDs derived from assigned projects.
    // Changes to either relationship must invalidate cached snapshots across application instances.
    private static readonly HashSet<Type> ScopeDependencies = [typeof(Project), typeof(ClientEnvironment)];
    public static bool AffectsAuthorizationSnapshot(Type type) => AccessTypes.Contains(type) || ScopeDependencies.Contains(type);
    private static readonly HashSet<string> QuietProperties =
        [nameof(Entity.RowVersion), nameof(Entity.UpdatedAt), nameof(Entity.UpdatedById), nameof(Entity.CreatedAt), nameof(Entity.CreatedById), nameof(User.LastSignInAt), "NormalizedName", "NormalizedInstanceName", "RegionScope",
         // A71: the logo's storage path and type are technical; its history shows as a LogoVersion change with the reason "Client logo …".
         "LogoPath", "LogoContentType"];
    private static readonly JsonSerializerOptions AuditJson = new(JsonSerializerDefaults.Web);

    /// <summary>"Entity.Property" names whose values are restricted technical detail (IAM-04); masked when audit is read without the grant.</summary>
    public static readonly HashSet<string> TechnicalProperties = typeof(HubDbContext).Assembly.GetTypes()
        .SelectMany(t => t.GetProperties().Where(p => p.GetCustomAttribute<TechnicalDetailAttribute>() is not null).Select(p => $"{EntityName(t)}.{p.Name}"))
        .ToHashSet();

    /// <summary>
    /// A52: the separate "Meaningful reviews" records were removed from the application, so a person saving a record now confirms it:
    /// a changed client, contact, region, project, installation or server is reviewed now, a changed environment has its record,
    /// inventory and dependency reviews refreshed, and adding, changing or removing a server, installation or component refreshes
    /// its environment's inventory review. Cases, commitments and contracts keep their own progress and update rules.
    /// </summary>
    private async Task MarkReviewedOnEditAsync(DateTimeOffset now, CancellationToken ct)
    {
        // A condition report is not an inventory review, and creation is already the baseline, so only real edits count.
        static bool Changed(EntityEntry e) => e.State == EntityState.Modified && e.Properties.Any(p => p.IsModified
            && p.Metadata.Name is not (nameof(Entity.UpdatedAt) or nameof(Entity.UpdatedById)) && !p.Metadata.Name.StartsWith("Condition", StringComparison.Ordinal));
        var envIds = new HashSet<long>();
        foreach (var e in ChangeTracker.Entries().ToList())
        {
            if (e.State is not (EntityState.Added or EntityState.Modified or EntityState.Deleted)) continue;
            var edited = Changed(e);
            switch (e.Entity)
            {
                case Client x when edited: x.LastReviewedAt = now; if (x.NextReviewAt < now) x.NextReviewAt = null; break;
                case Contact x when edited: x.LastReviewedAt = now; break;
                case Region x when edited: x.LastReviewedAt = now; break;
                case Project x when edited: x.LastReviewedAt = now; break;
                case ClientEnvironment x when edited:
                    x.LastReviewedAt = x.InventoryReviewedAt = x.DependenciesReviewedAt = now;
                    if (x.NextReviewAt < now) x.NextReviewAt = null;
                    break;
                case Installation x: if (edited) x.LastReviewedAt = now; envIds.Add(x.EnvironmentId); break;
                case Asset x: if (edited) x.VerifiedAt = now; if (x.EnvironmentId is { } ae) envIds.Add(ae); break;
                case Component x: if (x.EnvironmentId is { } ce) envIds.Add(ce); break;
            }
        }
        if (envIds.Count == 0) return;
        foreach (var env in await Environments.IgnoreQueryFilters().Where(x => envIds.Contains(x.Id)).ToListAsync(ct))
            env.InventoryReviewedAt = now;
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess) => SaveChangesAsync(acceptAllChangesOnSuccess).GetAwaiter().GetResult();

    public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken ct = default)
    {
        // Every client has one canonical organization identity, including clients created by demo seeders.
        foreach (var client in ChangeTracker.Entries<Client>().Where(e => e.State == EntityState.Added).Select(e => e.Entity).ToList())
            if (!ChangeTracker.Entries<Organization>().Any(o => ReferenceEquals(o.Entity.Client, client)))
                Organizations.Add(new Organization { Client = client });
        foreach (var added in ChangeTracker.Entries<Modules.Work.Case>().Where(e => e.State == EntityState.Added && e.Entity.StatusCode.Length == 0))
            added.Entity.StatusCode = Modules.Work.CaseStatuses.BuiltInCode(added.Entity.Status);
        var now = clock.GetUtcNow();
        var userId = user.UserId;
        // A38: new assignments become notifications for the people concerned (written once the records have their ids).
        var notices = Modules.Notifications.AssignmentNotices.Collect(ChangeTracker, userId);
        if (userId is not null) await MarkReviewedOnEditAsync(now, ct);
        foreach (var entry in ChangeTracker.Entries<Entity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.CreatedAt = now;
                entry.Entity.CreatedById ??= userId;
                entry.Entity.UpdatedAt = now;
                entry.Entity.UpdatedById = userId;
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.UpdatedAt = now;
                entry.Entity.UpdatedById = userId;
            }
        }

        // A61: contractual SLA of every case touched by this save (after creation times are set).
        await Modules.Work.CaseSla.EvaluateTrackedAsync(this, now, ct);

        var pending = ChangeTracker.Entries()
            .Where(e => (e.State is EntityState.Added or EntityState.Modified or EntityState.Deleted) && !NotAudited.Contains(e.Entity.GetType()))
            .Select(e => new PendingAudit(e, e.State, e.State == EntityState.Modified ? ModifiedChanges(e) : e.State == EntityState.Deleted ? KeyValues(e) : null))
            .Where(p => p.State != EntityState.Modified || p.Changes!.Count > 0)
            .ToList();

        if (pending.Count == 0) return await base.SaveChangesAsync(acceptAllChangesOnSuccess, ct);

        var ownTx = Database.CurrentTransaction is null && Database.IsRelational() ? await Database.BeginTransactionAsync(ct) : null;
        try
        {
            // Serialize authorization commits before writing their rows. Every instance observes the same generation;
            // a grant/revocation and its version are committed or rolled back together with the audit entries.
            if (pending.Any(p => AffectsAuthorizationSnapshot(p.Entry.Entity.GetType())))
                await AdvanceAuthorizationVersionAsync(ct);
            var n = await base.SaveChangesAsync(acceptAllChangesOnSuccess, ct);
            var correlation = Activity.Current?.TraceId.ToString();
            var parentScopes = new Dictionary<(string, long), (long?, long?)>();
            foreach (var p in pending)
            {
                // TIO-BUG-002: before-values were captured before the save; the after-values of a modified row are read now, once
                // generated keys are fixed up, so a foreign key to a row added in the same save records its real id, not EF's temporary one.
                var changes = p.State == EntityState.Added ? AddedValues(p.Entry) : p.State == EntityState.Modified ? WithSavedValues(p.Entry, p.Changes!) : p.Changes!;
                // A111: rows that do not carry a client themselves (SLA targets, payments, timeline events, project products…) take the
                // client or team of the record they belong to, so the change history follows the reader's data scope.
                var (scopeClient, scopeTeam) = await AuditScopeAsync(p.Entry.Entity, parentScopes, ct);
                AuditEntries.Add(new AuditEntry
                {
                    At = now,
                    UserId = userId,
                    UserName = user.IsResolved ? user.AccountName : "system",
                    Action = ActionFor(p),
                    Category = AccessTypes.Contains(p.Entry.Entity.GetType()) ? "Access" : "Business",
                    EntityType = EntityName(p.Entry.Entity.GetType()),
                    EntityId = KeyOf(p.Entry),
                    EntityLabel = LabelOf(p.Entry.Entity),
                    ClientId = scopeClient,
                    TeamId = scopeTeam,
                    Reason = AuditReason,
                    Changes = changes.Count == 0 ? null : JsonSerializer.Serialize(changes, AuditJson),
                    CorrelationId = correlation
                });
            }
            foreach (var notice in notices.Select(i => Modules.Notifications.AssignmentNotices.Build(i, now)).OfType<Modules.Notifications.Notification>())
                // Assigned, moved away and assigned back within a minute: the first notice stands, and the save must not fail on it.
                if (!await Notifications.IgnoreQueryFilters().AnyAsync(x => x.UserId == notice.UserId && x.Key == notice.Key, ct)) Notifications.Add(notice);
            await base.SaveChangesAsync(acceptAllChangesOnSuccess, ct);
            if (ownTx is not null) await ownTx.CommitAsync(ct);
            AuditReason = null;
            return n;
        }
        finally
        {
            if (ownTx is not null) await ownTx.DisposeAsync();
        }
    }

    /// <summary>Invalidate access snapshots in the current transaction, including for raw SQL graph changes.</summary>
    public async Task AdvanceAuthorizationVersionAsync(CancellationToken ct)
    {
        var changed = await Database.ExecuteSqlRawAsync("UPDATE [iam].[AuthorizationVersion] SET [Version] = [Version] + 1 WHERE [Id] = 1", ct);
        if (changed != 1) throw new InvalidOperationException("Authorization state is not initialized. Apply the deployment schema script.");
    }

    /// <summary>Writes an explicit audit entry for actions that change no row (exports, sign-in refusals) in its own save.</summary>
    public async Task AuditActionAsync(string action, string entityType, long? entityId, string? label, long? clientId, string? reason, object? details, CancellationToken ct, string category = "Business")
    {
        AuditEntries.Add(new AuditEntry
        {
            At = clock.GetUtcNow(), UserId = user.UserId, UserName = user.IsResolved ? user.AccountName : "system", Action = action, Category = category,
            EntityType = entityType, EntityId = entityId, EntityLabel = label, ClientId = clientId, Reason = reason,
            Changes = details is null ? null : JsonSerializer.Serialize(details, AuditJson), CorrelationId = Activity.Current?.TraceId.ToString()
        });
        await base.SaveChangesAsync(true, ct);
    }

    private sealed record PendingAudit(EntityEntry Entry, EntityState State, Dictionary<string, object?[]>? Changes);

    private static Dictionary<string, object?[]> ModifiedChanges(EntityEntry e)
    {
        var d = new Dictionary<string, object?[]>();
        foreach (var p in e.Properties)
        {
            if (!p.IsModified || QuietProperties.Contains(p.Metadata.Name)) continue;
            if (Equals(p.OriginalValue, p.CurrentValue)) continue;
            d[p.Metadata.Name] = [Plain(p.OriginalValue), Plain(p.CurrentValue)];
        }
        return d;
    }

    /// <summary>TIO-BUG-002: keeps the captured before-value of each changed property and takes its after-value as saved.</summary>
    internal static Dictionary<string, object?[]> WithSavedValues(EntityEntry e, Dictionary<string, object?[]> captured)
    {
        var d = new Dictionary<string, object?[]>(captured.Count);
        foreach (var (name, values) in captured)
        {
            var p = e.Property(name);
            // A value that is still temporary was never written; keep what was captured rather than invent one.
            d[name] = [values[0], p.IsTemporary ? values[1] : Plain(p.CurrentValue)];
        }
        return d;
    }

    private static Dictionary<string, object?[]> AddedValues(EntityEntry e)
    {
        var d = new Dictionary<string, object?[]>();
        foreach (var p in e.Properties)
        {
            if (QuietProperties.Contains(p.Metadata.Name) || (p.Metadata.IsPrimaryKey() && p.Metadata.ValueGenerated != Microsoft.EntityFrameworkCore.Metadata.ValueGenerated.Never) || p.CurrentValue is null) continue;
            d[p.Metadata.Name] = [null, Plain(p.CurrentValue)];
        }
        return d;
    }

    private static Dictionary<string, object?[]> KeyValues(EntityEntry e) =>
        e.Properties.Where(p => !QuietProperties.Contains(p.Metadata.Name) && p.OriginalValue is not null)
            .ToDictionary(p => p.Metadata.Name, p => new[] { Plain(p.OriginalValue), null });

    /// <summary>Largest integer a browser reads exactly from JSON (2^53 - 1).</summary>
    internal const long MaxExactJsonInteger = 9007199254740991;

    internal static object? Plain(object? v) => v switch
    {
        null => null,
        Enum en => en.ToString(),
        byte[] => "(binary)",
        // TIO-BUG-002: a 64-bit value beyond what JavaScript reads exactly is written as text, so it is shown as stored, not rounded.
        long l when l > MaxExactJsonInteger || l < -MaxExactJsonInteger => l.ToString(System.Globalization.CultureInfo.InvariantCulture),
        _ => v
    };

    private static string ActionFor(PendingAudit p)
    {
        if (p.State == EntityState.Added) return p.Entry.Entity is UserRole or UserScope or GroupMappingRole or GroupMappingScope or UserRightException ? "AccessGranted" : "Create";
        if (p.State == EntityState.Deleted) return p.Entry.Entity is UserRole or UserScope or GroupMappingRole or GroupMappingScope or UserRightException ? "AccessRevoked" : "Remove";
        var c = p.Changes!;
        if (c.TryGetValue(nameof(IArchivable.ArchivedAt), out var a)) return a[1] is null ? "Restore" : "Archive";
        if (p.Entry.Entity is User && (c.ContainsKey(nameof(User.IsActive)) || c.ContainsKey(nameof(User.AllClients)) || c.ContainsKey(nameof(User.AllInternal)))) return "AccessChange";
        if (c.ContainsKey("OwnerUserId")) return "OwnerChange";
        if (c.ContainsKey("Status")) return "StatusChange";
        return "Update";
    }

    private static long? KeyOf(EntityEntry e)
    {
        if (e.Entity is UserRightException exception) return exception.UserId;
        var key = e.Metadata.FindPrimaryKey();
        if (key is null) return null;
        // Link rows: use the first key part (the parent) so their history appears with the parent.
        return e.Property(key.Properties[0].Name).CurrentValue is long id ? id : null;
    }

    public static string EntityName(Type t) => t == typeof(ClientEnvironment) ? "Environment" : t.Name;

    private static long? ClientOf(object entity) => entity switch
    {
        IClientOwned o => o.ScopeClientId,
        ComponentHost h => h.ClientId,
        CaseEnvironment c => c.ClientId,
        CaseAsset c => c.ClientId,
        CaseComponent c => c.ClientId,
        JiraReference j => j.ClientId,
        HandoverItem h => h.ClientId,
        ContractEnvironment c => c.ClientId,
        _ => null
    };

    /// <summary>
    /// A111: the client or internal team an audit entry belongs to. A row with its own client or team keeps it; a child row is
    /// resolved through its parent (contract, project, ticket, commitment, escalation or team). Null for global records.
    /// </summary>
    private async Task<(long? Client, long? Team)> AuditScopeAsync(object entity, Dictionary<(string, long), (long?, long?)> cache, CancellationToken ct)
    {
        var client = ClientOf(entity);
        var team = TeamOf(entity);
        if (client is not null || team is not null) return (client, team);
        long? Parent(string property) => entity.GetType().GetProperty(property)?.GetValue(entity) as long?;
        async Task<(long?, long?)> Via(string kind, long id, Func<Task<(long?, long?)>> load) =>
            cache.TryGetValue((kind, id), out var known) ? known : cache[(kind, id)] = await load();
        if (entity is Team t) return (null, t.Id == 0 ? null : t.Id);
        if (entity is TeamMember member) return (null, member.TeamId);
        if (Parent("ContractId") is { } contractId)
            return await Via("Contract", contractId, async () => (await Contracts.IgnoreQueryFilters().Where(x => x.Id == contractId).Select(x => (long?)x.ClientId).FirstOrDefaultAsync(ct), null));
        if (Parent("ProjectId") is { } projectId)
            return await Via("Project", projectId, async () => (await Projects.IgnoreQueryFilters().Where(x => x.Id == projectId).Select(x => (long?)x.ClientId).FirstOrDefaultAsync(ct), null));
        if (Parent("CaseId") is { } caseId)
            return await Via("Case", caseId, async () =>
            {
                var c = await Cases.IgnoreQueryFilters().Where(x => x.Id == caseId).Select(x => new { x.ClientId, x.ResponsibleTeamId }).FirstOrDefaultAsync(ct);
                return c is null ? (null, null) : (c.ClientId, c.ClientId is null ? c.ResponsibleTeamId : null);
            });
        if (Parent("CommitmentId") is { } commitmentId)
            return await Via("Commitment", commitmentId, async () =>
            {
                var c = await Commitments.IgnoreQueryFilters().Where(x => x.Id == commitmentId).Select(x => new { x.ClientId, x.ResponsibleTeamId }).FirstOrDefaultAsync(ct);
                return c is null ? (null, null) : (c.ClientId, c.ClientId is null ? c.ResponsibleTeamId : null);
            });
        if (Parent("EscalationId") is { } escalationId)
            return await Via("Escalation", escalationId, async () => (await Escalations.IgnoreQueryFilters().Where(x => x.Id == escalationId).Select(x => (long?)x.ClientId).FirstOrDefaultAsync(ct), null));
        return (null, null);
    }

    /// <summary>
    /// A111: entity types whose history has no client or team because the record is global configuration or catalogue data
    /// (products, versions, configured lists, review policies). Only these unscoped entries are shown to a reader without full scope.
    /// </summary>
    public static readonly HashSet<string> GlobalAuditTypes = new(StringComparer.Ordinal)
    {
        nameof(Product), nameof(ProductModule), nameof(ProductFeature), nameof(ProductMicroservice), nameof(ProductVersion),
        nameof(MicroserviceVersion), nameof(ProductDeveloper), nameof(LookupValue), nameof(ReviewPolicy),
        // A130: the IT inventory is organization-wide, not client data.
        nameof(Modules.ItInventory.InventoryItem), nameof(Modules.ItInventory.InventoryBeneficiary), nameof(Modules.ItInventory.InventoryAssignment),
        nameof(Modules.ItInventory.InventoryRenewal), nameof(Modules.ItInventory.InventoryVendor)
    };

    private static long? TeamOf(object entity) => entity switch
    {
        Case c when c.ClientId is null => c.ResponsibleTeamId,
        Commitment c when c.ClientId is null => c.ResponsibleTeamId,
        DocumentReference d when d.ClientId is null => d.TeamId,
        _ => null
    };

    private static string? LabelOf(object entity) => entity switch
    {
        Client c => $"{c.Code} · {c.Name}",
        Organization o => o.Client?.Name ?? o.Name,
        OrganizationRelationship r => $"{r.ParentOrganizationId} → {r.ChildOrganizationId}",
        Region r => $"{r.Code} · {r.Name}",
        Project p => $"{p.Code} · {p.Name}",
        Contact c => c.Name,
        ClientEnvironment env => env.Name,
        Installation i => i.InstanceName,
        Asset a => a.Name,
        Component c => c.Name,
        Volume v => v.Label,
        Case c => c.Ref is null ? c.Title : $"{c.Ref} · {c.Title}",
        Commitment c => c.Ref is null ? null : c.Ref,
        Escalation x => x.Ref is null ? x.Title : $"{x.Ref} · {x.Title}",
        Contract c => c.Ref is null ? c.Title : $"{c.Ref} · {c.Title}",
        JiraReference j => j.IssueKey,
        User u => u.AccountName,
        GroupMapping g => g.GroupName,
        LookupValue l => $"{l.ListName}: {l.Label}",
        Product p => p.Code,
        ProductFeature f => f.Name,
        ProductMicroservice ms => ms.Name,
        MicroserviceVersion mv => mv.Version,
        ProductDeveloper pd => pd.Name,
        ProductVersion v => v.Version,
        JiraInstance j => j.Name,
        ReviewPolicy rp => $"{rp.RecordType} / {rp.Scope}",
        Team t => t.Code,
        Handover h => h.Ref,
        AppSetting s => s.Key,
        DocumentReference d => d.Title,
        Modules.Attachments.Attachment a => a.FileName,
        _ => null
    };
}
