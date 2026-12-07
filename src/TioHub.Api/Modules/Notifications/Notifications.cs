using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using TioHub.Api.Common;
using TioHub.Api.Data;
using TioHub.Api.Modules.Clients;
using TioHub.Api.Modules.Commitments;
using TioHub.Api.Modules.Admin;
using TioHub.Api.Modules.Contracts;
using TioHub.Api.Modules.Environments;
using TioHub.Api.Modules.Inventory;
using TioHub.Api.Modules.Teams;
using TioHub.Api.Modules.Work;
using TioHub.Api.Security;

namespace TioHub.Api.Modules.Notifications;

/// <summary>
/// A38 (owner request, 20 Oct 2026): a notifications center for every user. Notifications are created when something is assigned to a
/// person (case, commitment, environment, server, client, contract, project, project team, handover) and by an hourly check for overdue or
/// soon-due work and contract renewals. Each person sees only their own; the key prevents the same notice twice.
/// </summary>
public class Notification
{
    public long Id { get; set; }
    public long UserId { get; set; }
    public string Kind { get; set; } = "";
    // Their sources can be longer than these columns, such as a commitment's description. One long text must not fail a whole scan.
    private string _title = "";
    private string? _body;
    public string Title { get => _title; set => _title = Fit(value, 200)!; }
    public string? Body { get => _body; set => _body = Fit(value, 500); }
    public string? Link { get; set; }
    public string Key { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset? ReadAt { get; set; }
    /// <summary>A72: when the business condition behind a recurring alert cleared (paid, done, end date recorded). Independent of <see cref="ReadAt"/>.</summary>
    public DateTimeOffset? ResolvedAt { get; set; }

    private static string? Fit(string? text, int max) => text is { } t && t.Length > max ? t[..(max - 1)] + "…" : text;
}

public static class NotificationKinds
{
    public const string Assigned = "Assigned", Overdue = "Overdue", DueSoon = "DueSoon", Renewal = "Renewal", Team = "Team", Handover = "Handover", PaymentDue = "PaymentDue", PaymentOverdue = "PaymentOverdue";
    /// <summary>A114: a commitment's dependencies put its deadline at risk (AtRisk) or past it, or one was cancelled (ForecastLate).</summary>
    public const string AtRisk = "AtRisk", ForecastLate = "ForecastLate";
}

/// <summary>
/// A72: how important a notice is, derived from its kind (no stored column, so every existing notice has one):
/// critical = overdue work and overdue payments; action = due soon, payments due, contract renewal decisions (including a missing end date)
/// and handovers to acknowledge; info = assignments, project team, reports and anything else.
/// </summary>
public static class NotificationSeverity
{
    public const string Critical = "critical", Action = "action", Info = "info";
    public static readonly string[] CriticalKinds = [NotificationKinds.Overdue, NotificationKinds.PaymentOverdue, NotificationKinds.ForecastLate];
    public static readonly string[] ActionKinds = [NotificationKinds.DueSoon, NotificationKinds.PaymentDue, NotificationKinds.Renewal, NotificationKinds.Handover, NotificationKinds.AtRisk];

    public static string Of(string kind) => CriticalKinds.Contains(kind) ? Critical : ActionKinds.Contains(kind) ? Action : Info;

    /// <summary>The record a notice is about, from its link (payment reminders link to their contract).</summary>
    public static string? EntityOf(string kind, string? link) => link switch
    {
        null => null,
        _ when kind is NotificationKinds.PaymentDue or NotificationKinds.PaymentOverdue => "Payment",
        _ when link.StartsWith("/cases/") => "Case",
        _ when link.StartsWith("/commitments/") => "Commitment",
        _ when link.StartsWith("/escalations/") => "Escalation",
        _ when link.StartsWith("/inventory/") => "Inventory item",
        _ when link.StartsWith("/contracts/") => "Contract",
        _ when link.StartsWith("/clients/") => "Client",
        _ when link.StartsWith("/projects/") => "Project",
        _ when link.StartsWith("/environments/") => "Environment",
        _ when link.StartsWith("/assets/") => "Server",
        _ when link.StartsWith("/handovers") => "Handover",
        _ when link.StartsWith("/reporting-center") || link.StartsWith("/reports") => "Report",
        _ => null
    };
}

/// <summary>Finds new assignments in a save, so the notices can be written once the records have their ids.</summary>
public static class AssignmentNotices
{
    public sealed record Intent(object Entity, long UserId, string Field);

    private static readonly (Type Type, string[] Fields)[] Watched =
    [
        (typeof(Case), ["OwnerUserId", "BackupOwnerUserId"]), (typeof(Commitment), ["OwnerUserId"]), (typeof(Escalations.Escalation), ["OwnerUserId"]),
        (typeof(ClientEnvironment), ["OwnerUserId", "BackupOwnerUserId", "CoordinatorUserId"]), (typeof(Asset), ["OwnerUserId"]),
        (typeof(Client), ["OwnerUserId"]), (typeof(Contract), ["OwnerUserId"]), (typeof(Project), ["OwnerUserId"]),
        (typeof(ClientTeamMember), ["UserId"]), (typeof(Handover), ["ReceivingOwnerId"])
    ];

    public static List<Intent> Collect(ChangeTracker tracker, long? actorId)
    {
        var list = new List<Intent>();
        foreach (var e in tracker.Entries().Where(e => e.State is EntityState.Added or EntityState.Modified))
        {
            var w = Watched.FirstOrDefault(x => x.Type == e.Entity.GetType());
            if (w.Type is null || IsFinished(e.Entity)) continue;
            foreach (var f in w.Fields)
            {
                var p = e.Property(f);
                if (p.CurrentValue is not long uid || uid == actorId) continue;
                if (e.State == EntityState.Modified && (!p.IsModified || Equals(p.OriginalValue, p.CurrentValue))) continue;
                list.Add(new Intent(e.Entity, uid, f));
            }
        }
        return list;
    }

    /// <summary>
    /// A107: a record that is already finished needs no "you are now the owner" notice, such as a ticket imported from Jira as Done,
    /// or one reassigned and closed in the same save. The status at save time decides.
    /// </summary>
    public static bool IsFinished(object entity) => entity switch
    {
        Case c => c.Status is CaseStatus.Closed or CaseStatus.Cancelled,
        Commitment c => c.Status != CommitmentStatus.Open,
        Escalations.Escalation e => e.Status is Escalations.EscalationStatus.Resolved or Escalations.EscalationStatus.Closed or Escalations.EscalationStatus.Withdrawn,
        Handover h => h.Status != HandoverStatus.PendingAcknowledgment,
        _ => false
    };

    public static Notification? Build(Intent i, DateTimeOffset now)
    {
        string role(string f) => f switch { "BackupOwnerUserId" => "backup owner", "CoordinatorUserId" => "operation engineer", _ => "owner" };
        (string Title, string Link, string Key)? x = i.Entity switch
        {
            Case c => ($"Ticket {c.Ref}: you are now the {role(i.Field)}", $"/cases/{c.Id}", $"case:{c.Id}:{i.Field}:{i.UserId}"),
            Commitment c => ($"Commitment {c.Ref}: you are now the owner", $"/commitments/{c.Id}", $"commitment:{c.Id}:owner:{i.UserId}"),
            Escalations.Escalation esc => ($"Escalation {esc.Ref}: you are now the owner", $"/escalations/{esc.Id}", $"escalation:{esc.Id}:owner:{i.UserId}"),
            ClientEnvironment e => ($"Environment {e.Name}: you are now the {role(i.Field)}", $"/environments/{e.Id}", $"env:{e.Id}:{i.Field}:{i.UserId}"),
            Asset a => ($"Server {a.Name}: you are now the technical owner", $"/assets/{a.Id}", $"asset:{a.Id}:owner:{i.UserId}"),
            Client c => ($"Client {c.Code}: you are now the project manager", $"/clients/{c.Id}", $"client:{c.Id}:pm:{i.UserId}"),
            Contract c => ($"Contract {c.Ref}: you are now the contract owner", $"/contracts/{c.Id}", $"contract:{c.Id}:owner:{i.UserId}"),
            Project p => ($"Project {p.Code}: you are now the project owner", $"/projects/{p.Id}", $"project:{p.Id}:owner:{i.UserId}"),
            ClientTeamMember t => ($"You were added to a client's project team as {t.Role}", $"/clients/{t.ClientId}", $"team:{t.ClientId}:{i.UserId}"),
            Handover h => ($"Handover {h.Ref} is waiting for you to acknowledge", "/handovers", $"handover:{h.Id}:{i.UserId}"),
            _ => null
        };
        if (x is null) return null;
        var kind = i.Entity switch { ClientTeamMember => NotificationKinds.Team, Handover => NotificationKinds.Handover, _ => NotificationKinds.Assigned };
        return new Notification { UserId = i.UserId, Kind = kind, Title = x.Value.Title, Link = x.Value.Link, Key = $"{x.Value.Key}:{now:yyyyMMddHHmm}", CreatedAt = now };
    }
}

/// <summary>
/// Checks active reminders on a configurable interval. A72: an alert whose condition cleared is marked resolved (its read state is kept);
/// one that is still active and was read is shown as unread again once it has been read for <c>Notifications:RemindAfterHours</c>
/// (default 0 = at every scan, as before 2.39 — owner choice, 28 Oct 2026). A resolved alert whose condition returns opens again, unread.
/// </summary>
public sealed class NotificationScanner(IServiceScopeFactory scopes, IConfiguration config, ILogger<NotificationScanner> log) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        var minutes = config.GetValue("Notifications:ScanMinutes", 15);
        if (minutes <= 0) return;
        await Task.Delay(TimeSpan.FromSeconds(20), stop);
        while (!stop.IsCancellationRequested)
        {
            try
            {
                using var scope = scopes.CreateScope();
                await ScanAsync(scope.ServiceProvider.GetRequiredService<HubDbContext>(), scope.ServiceProvider.GetRequiredService<TimeProvider>().GetUtcNow(), stop,
                    config.GetValue("Notifications:RemindAfterHours", DefaultRemindAfterHours));
            }
            catch (Exception ex) when (ex is not OperationCanceledException) { log.LogError(ex, "Notification scan failed"); }
            await Task.Delay(TimeSpan.FromMinutes(minutes), stop);
        }
    }

    public const int DefaultRemindAfterHours = 0;

    public static async Task<int> ScanAsync(HubDbContext db, DateTimeOffset now, CancellationToken ct, int remindAfterHours = DefaultRemindAfterHours)
    {
        var soon = now.AddDays(2);
        var found = new List<Notification>();
        void Add(long userId, string kind, string title, string? body, string link, string key) =>
            found.Add(new Notification { UserId = userId, Kind = kind, Title = title, Body = body, Link = link, Key = key, CreatedAt = now });

        var cases = await db.Cases.IgnoreQueryFilters().AsNoTracking()
            .Where(c => c.OwnerUserId != null && c.DueAt != null && c.Status != CaseStatus.Closed && c.Status != CaseStatus.Cancelled && c.DueAt < soon)
            .Select(c => new { c.Id, c.Ref, c.Title, c.OwnerUserId, c.DueAt }).ToListAsync(ct);
        foreach (var c in cases)
        {
            var overdue = c.DueAt < now;
            Add(c.OwnerUserId!.Value, overdue ? NotificationKinds.Overdue : NotificationKinds.DueSoon, $"Ticket {c.Ref} is {(overdue ? "overdue" : "due soon")}", c.Title, $"/cases/{c.Id}",
                $"case-{(overdue ? "overdue" : "due")}:{c.Id}:{c.DueAt:yyyyMMddHHmm}");
        }
        // A114: the follow-up owner of an External commitment is reminded earlier (setting Commitments.ExternalReminderDays).
        var settings = await db.Settings.AsNoTracking().Where(s => s.Key == SettingKeys.ExternalReminderDays || s.Key == SettingKeys.DependencyWarningDays).ToDictionaryAsync(s => s.Key, s => s.Value, ct);
        var externalSoon = now.AddDays(int.TryParse(settings.GetValueOrDefault(SettingKeys.ExternalReminderDays), out var ed) && ed is >= 1 and <= 30 ? ed : 5);
        var warningDays = int.TryParse(settings.GetValueOrDefault(SettingKeys.DependencyWarningDays), out var wd) && wd is >= 0 and <= 30 ? wd : 2;
        var commitments = await db.Commitments.IgnoreQueryFilters().AsNoTracking()
            .Where(c => c.OwnerUserId != null && c.Status == CommitmentStatus.Open && (c.CurrentDueAt < soon || (c.Direction == CommitmentDirection.External && c.CurrentDueAt < externalSoon)))
            .Select(c => new { c.Id, c.Ref, c.Title, c.Description, c.OwnerUserId, c.CurrentDueAt, c.Direction, party = c.ResponsibleOrganization }).ToListAsync(ct);
        foreach (var c in commitments)
        {
            var overdue = c.CurrentDueAt < now;
            var title = c.Direction == CommitmentDirection.External
                ? $"External commitment {c.Ref} ({c.party}) is {(overdue ? "overdue" : "due soon")}"
                : $"Commitment {c.Ref} is {(overdue ? "overdue" : "due soon")}";
            Add(c.OwnerUserId!.Value, overdue ? NotificationKinds.Overdue : NotificationKinds.DueSoon, title, c.Title,
                $"/commitments/{c.Id}", $"commitment-{(overdue ? "overdue" : "due")}:{c.Id}:{c.CurrentDueAt:yyyyMMddHHmm}");
        }
        // A114: commitments whose dependencies put the deadline at risk, for the owner and the project manager
        // (the project's owner, or the client's project manager when no project is linked). A new forecast day is a new notice and the old one resolves:
        // an overdue dependency moves the forecast every scan, so the key holds the day, not the minute.
        var forecasts = await DependencyRules.OpenForecastsAsync(db, db.Commitments.IgnoreQueryFilters(), now, warningDays, ct);
        if (forecasts.Count > 0)
        {
            var ids = forecasts.Where(f => f.Value.Health is DependencyHealth.AtRisk or DependencyHealth.WillBeLate or DependencyHealth.Blocked).Select(f => f.Key).ToList();
            var risky = await db.Commitments.IgnoreQueryFilters().AsNoTracking().Where(c => ids.Contains(c.Id))
                .Select(c => new
                {
                    c.Id, c.Ref, c.Title, c.OwnerUserId,
                    projectOwner = c.ProjectId == null ? null : db.Projects.IgnoreQueryFilters().Where(p => p.Id == c.ProjectId).Select(p => p.OwnerUserId).FirstOrDefault(),
                    clientOwner = c.ClientId == null ? null : db.Clients.IgnoreQueryFilters().Where(x => x.Id == c.ClientId).Select(x => x.OwnerUserId).FirstOrDefault()
                }).ToListAsync(ct);
            foreach (var c in risky)
            {
                var f = forecasts[c.Id];
                var critical = f.Health is DependencyHealth.WillBeLate or DependencyHealth.Blocked;
                var what = f.Health switch { DependencyHealth.Blocked => "blocked by a cancelled dependency", DependencyHealth.WillBeLate => "forecast late", _ => "at risk" };
                foreach (var u in new[] { c.OwnerUserId, c.projectOwner ?? c.clientOwner }.OfType<long>().Distinct())
                    Add(u, critical ? NotificationKinds.ForecastLate : NotificationKinds.AtRisk, $"Commitment {c.Ref} {c.Title}: {what}", f.Message,
                        $"/commitments/{c.Id}", $"commitment-risk:{c.Id}:{f.Health}:{f.ForecastAt:yyyyMMdd}");
            }
        }
        // A41: active escalations past (or within 2 days of) their resolution target, for their owners.
        var escalations = await db.Escalations.IgnoreQueryFilters().AsNoTracking()
            .Where(e => (e.Status == Escalations.EscalationStatus.Open || e.Status == Escalations.EscalationStatus.Acknowledged || e.Status == Escalations.EscalationStatus.InProgress)
                && e.ResolutionDueAt != null && e.ResolutionDueAt < soon)
            .Select(e => new { e.Id, e.Ref, e.Title, e.OwnerUserId, e.ResolutionDueAt }).ToListAsync(ct);
        foreach (var e in escalations)
        {
            var overdue = e.ResolutionDueAt < now;
            Add(e.OwnerUserId, overdue ? NotificationKinds.Overdue : NotificationKinds.DueSoon, $"Escalation {e.Ref} is {(overdue ? "overdue" : "due soon")}", e.Title,
                $"/escalations/{e.Id}", $"escalation-{(overdue ? "overdue" : "due")}:{e.Id}:{e.ResolutionDueAt:yyyyMMddHHmm}");
        }
        var managers = await db.Users.AsNoTracking().Where(u => u.IsActive && u.Roles.Any(r => r.AppRole!.HoldsAllRights || r.AppRole.Rights.Any(x => x.RightKey == "ClientStructure:Coordinate")))
            .Select(u => u.Id).ToListAsync(ct);
        var contracts = await ContractQuery.Apply(db.Contracts.IgnoreQueryFilters().AsNoTracking().Where(c => c.ArchivedAt == null), new ContractFilter(Renewal: "attention"), now, db)
            .Select(c => new { c.Id, c.Ref, c.Title, c.OwnerUserId, c.Status, c.EndDate, c.NoticeDays }).ToListAsync(ct);
        foreach (var c in contracts)
        {
            var state = ContractQuery.State(new Contract { Status = c.Status, EndDate = c.EndDate, NoticeDays = c.NoticeDays }, now);
            var title = state switch { "Expired" => $"Contract {c.Ref} has ended but is still Active", "EndDateUnknown" => $"Contract {c.Ref} has no end date", _ => $"Contract {c.Ref} needs a renewal decision" };
            foreach (var u in managers.Append(c.OwnerUserId ?? 0).Where(u => u != 0).Distinct())
                Add(u, NotificationKinds.Renewal, title, c.Title, $"/contracts/{c.Id}", $"contract-{state}:{c.Id}:{c.EndDate:yyyyMMdd}");
        }

        // A49: contract payments that are open and due within the reminder window (setting), or overdue — for the contract owner and the managers.
        var reminderDays = await PaymentQuery.ReminderDaysAsync(db, ct);
        var today = DateOnly.FromDateTime(now.UtcDateTime);
        var horizon = today.AddDays(reminderDays);
        var payments = await db.Contracts.IgnoreQueryFilters().AsNoTracking().Where(c => c.ArchivedAt == null && c.Status != ContractStatus.Terminated)
            .SelectMany(c => c.Payments.Where(p => p.DueDate != null && p.DueDate <= horizon && (p.Status == PaymentStatus.Pending || p.Status == PaymentStatus.Invoiced))
                .Select(p => new { p.Id, p.Condition, p.DueDate, p.Amount, c.Currency, contractId = c.Id, c.Ref, c.OwnerUserId }))
            .ToListAsync(ct);
        foreach (var p in payments)
        {
            var overdue = p.DueDate < today;
            // A121: the title names the payment; the amount and condition are its description ("2,430,000 SAR · Second payment").
            // Rows written before 2.70 carry the amount in the title; the scan rewrites title and body of every active alert.
            var amount = p.Amount is { } a ? $"{a.ToString("#,0.##", System.Globalization.CultureInfo.InvariantCulture)} {p.Currency}".Trim() : null;
            var title = overdue ? $"Payment overdue on contract {p.Ref}" : $"Payment due {p.DueDate:dd MMM yyyy} on contract {p.Ref}";
            var body = string.Join(" · ", new[] { amount, p.Condition }.Where(x => !string.IsNullOrWhiteSpace(x)));
            foreach (var u in managers.Append(p.OwnerUserId ?? 0).Where(u => u != 0).Distinct())
                Add(u, overdue ? NotificationKinds.PaymentOverdue : NotificationKinds.PaymentDue, title, body, $"/contracts/{p.contractId}",
                    $"payment-{(overdue ? "overdue" : "due")}:{p.Id}:{p.DueDate:yyyyMMdd}");
        }

        // A130: inventory renewals at the configured thresholds (Inventory.ReminderDays, default 90/60/30/15/7/1/0 days before the action date:
        // the cancellation-notice deadline when a notice period is recorded, otherwise the renewal or expiry date), and once overdue.
        // One notice per item, action date and threshold, so each threshold reminds once; a renewal moves the date and resolves the old notice.
        var thresholds = ItInventory.InventoryRules.ParseReminderDays(await db.Settings.AsNoTracking().Where(s => s.Key == SettingKeys.InventoryReminderDays).Select(s => s.Value).FirstOrDefaultAsync(ct));
        var furthest = today.AddDays(thresholds.DefaultIfEmpty(0).Max());
        var inventory = await db.InventoryItems.AsNoTracking().Where(ItInventory.InventoryRules.TracksRenewalExpr)
            .Select(x => new { x.Id, x.Ref, x.Name, x.Kind, x.Status, x.RenewalRequired, x.RenewalStatus, x.NextRenewalDate, x.ExpirationDate, x.WarrantyExpiry, x.NoticeDays,
                x.RenewalOwnerUserId, x.TechnicalOwnerUserId,
                lead = db.Teams.Where(t => t.Id == x.TechnicalTeamId).Select(t => t.LeadUserId).FirstOrDefault(),
                manager = db.Teams.Where(t => t.Id == x.TechnicalTeamId).Select(t => t.ManagerUserId).FirstOrDefault() })
            .ToListAsync(ct);
        foreach (var x in inventory)
        {
            var probe = new ItInventory.InventoryItem { Kind = x.Kind, Status = x.Status, RenewalRequired = x.RenewalRequired, RenewalStatus = x.RenewalStatus, NextRenewalDate = x.NextRenewalDate,
                ExpirationDate = x.ExpirationDate, WarrantyExpiry = x.WarrantyExpiry, NoticeDays = x.NoticeDays };
            if (ItInventory.InventoryRules.ActionDate(probe) is not { } action || action > furthest) continue;
            var left = action.DayNumber - today.DayNumber;
            var step = ItInventory.InventoryRules.Threshold(left, thresholds);
            if (left >= 0 && step is null) continue;
            var notice = ItInventory.InventoryRules.NoticeDeadline(probe) is not null;
            var what = notice ? "cancellation notice deadline" : "renewal";
            var title = left < 0 ? $"Inventory {x.Ref}: {what} overdue" : left == 0 ? $"Inventory {x.Ref}: {what} is today" : $"Inventory {x.Ref}: {what} in {left} day{(left == 1 ? "" : "s")}";
            var body = $"{x.Name} · {(notice ? "notice by" : "due")} {action:dd MMM yyyy}";
            var people = new[] { x.RenewalOwnerUserId, x.TechnicalOwnerUserId }.Concat(x.TechnicalOwnerUserId is null ? [x.lead, x.manager] : []).OfType<long>().Distinct();
            foreach (var u in people)
                Add(u, left < 0 ? NotificationKinds.Overdue : NotificationKinds.Renewal, title, body, $"/inventory/{x.Id}",
                    $"inventory-renewal:{x.Id}:{action:yyyyMMdd}:{(left < 0 ? "overdue" : step!.Value.ToString(System.Globalization.CultureInfo.InvariantCulture))}");
        }

        var current = found.GroupBy(f => (f.UserId, f.Key)).Select(g => g.First()).ToDictionary(f => (f.UserId, f.Key));
        var keys = current.Keys.Select(x => x.Key).Distinct().ToList();
        var recurring = db.Notifications.Where(n =>
            n.Key.StartsWith("case-due:") || n.Key.StartsWith("case-overdue:") ||
            n.Key.StartsWith("commitment-due:") || n.Key.StartsWith("commitment-overdue:") || n.Key.StartsWith("commitment-risk:") ||
            n.Key.StartsWith("escalation-due:") || n.Key.StartsWith("escalation-overdue:") ||
            n.Key.StartsWith("contract-") || n.Key.StartsWith("payment-due:") || n.Key.StartsWith("payment-overdue:") ||
            n.Key.StartsWith("inventory-renewal:"));
        var existingAlerts = await recurring.Where(n => n.ResolvedAt == null || keys.Contains(n.Key)).ToListAsync(ct);
        var existingByPair = existingAlerts.ToDictionary(n => (n.UserId, n.Key));
        var remindBefore = now.AddHours(-Math.Max(0, remindAfterHours));
        foreach (var notice in existingAlerts)
        {
            if (current.TryGetValue((notice.UserId, notice.Key), out var active))
            {
                notice.Kind = active.Kind;
                notice.Title = active.Title;
                notice.Body = active.Body;
                notice.Link = active.Link;
                if (notice.ResolvedAt is not null) { notice.ResolvedAt = null; notice.ReadAt = null; }   // the condition is back
                else if (notice.ReadAt is { } read && read <= remindBefore) notice.ReadAt = null;      // still open: remind
            }
            else if (notice.ResolvedAt is null)
            {
                // A72: the source condition cleared — the alert is resolved; whether it was read stays as it was.
                notice.ResolvedAt = now;
            }
        }
        var fresh = current.Values.Where(n => !existingByPair.ContainsKey((n.UserId, n.Key))).ToList();
        db.Notifications.AddRange(fresh);
        // Read notices, and alerts resolved, more than 90 days ago are cleared.
        await db.Notifications.Where(n => (n.ReadAt != null && n.ReadAt < now.AddDays(-90)) || (n.ResolvedAt != null && n.ResolvedAt < now.AddDays(-90))).ExecuteDeleteAsync(ct);
        await db.SaveChangesAsync(ct);
        return fresh.Count;
    }
}

public static class NotificationEndpoints
{
    public sealed record IdsInput(List<long>? Ids);

    /// <summary>Stored notices must not reveal record content after module or data-scope access is revoked.</summary>
    public static IQueryable<Notification> VisibleNotifications(HubDbContext db, UserContext me)
    {
        var structure = me.HasRight(RightKeys.Structure, RightKeys.View);
        var cases = me.HasRight(RightKeys.Cases, RightKeys.View);
        var commitments = me.HasRight(RightKeys.Commitments, RightKeys.View);
        var contracts = me.HasRight(RightKeys.Contracts, RightKeys.View);
        var environments = me.HasRight(RightKeys.Environments, RightKeys.View);
        var servers = me.HasRight(RightKeys.Servers, RightKeys.View);
        var teams = me.HasRight(RightKeys.Teams, RightKeys.View);
        var other = me.HasRight(RightKeys.Other, RightKeys.View);
        var inventory = me.HasRight(RightKeys.Inventory, RightKeys.DetailsView);
        var projects = me.HasRight(RightKeys.Projects, RightKeys.View);
        var reports = RightChecks.ReadableReports(me);
        var allClients = me.AllClients;
        var clientIds = me.ClientIds;
        var allTeams = me.AllInternal;
        var teamIds = me.TeamIds;
        var fingerprint = Modules.Reporting.ExportAccessFingerprint.For(me);
        return db.Notifications.Where(n => n.UserId == me.UserId && n.Link != null && (
            structure && db.Clients.Any(c => (allClients || clientIds.Contains(c.Id)) && n.Link == "/clients/" + c.Id.ToString())
            || structure && db.Regions.Any(r => n.Link == "/regions/" + r.Id.ToString())
            || projects && db.Projects.Any(p => n.Link == "/projects/" + p.Id.ToString())
            || cases && db.Cases.Any(c => n.Link == "/cases/" + c.Id.ToString())
            || commitments && db.Commitments.Any(c => n.Link == "/commitments/" + c.Id.ToString())
            || contracts && db.Contracts.Any(c => n.Link == "/contracts/" + c.Id.ToString())
            || environments && db.Environments.Any(e => n.Link == "/environments/" + e.Id.ToString())
            || servers && db.Assets.Any(a => n.Link == "/assets/" + a.Id.ToString())
            || teams && db.Teams.Any(t => (allTeams || teamIds.Contains(t.Id)) && n.Link == "/teams/" + t.Id.ToString())
            || teams && n.Link == "/handovers" && db.Handovers.Any(h => n.Key.StartsWith("handover:" + h.Id.ToString() + ":"))
            || other && db.Escalations.Any(e => n.Link == "/escalations/" + e.Id.ToString())
            || inventory && db.InventoryItems.Any(i => n.Link == "/inventory/" + i.Id.ToString())
            || (n.Link.StartsWith("/reporting-center") || n.Link.StartsWith("/reports"))
                && db.ExportJobs.Any(j => j.UserId == me.UserId && reports.Contains(j.Report)
                    && ((j.AccessFingerprint == fingerprint && (j.Source != "Schedule" || j.Status == Modules.Reporting.ExportStatus.Completed))
                        // A failed run produced no data and never has a current fingerprint. Its own recipient must still learn it failed:
                        // schedule history masks the reason, so this notice is the only place they can see it.
                        || (j.Source == "Schedule" && j.Status == Modules.Reporting.ExportStatus.Failed))
                    && n.Link.EndsWith("export=" + j.Id.ToString()))));
    }

    public static void MapNotificationEndpoints(this RouteGroupBuilder api)
    {
        var g = api.MapGroup("/notifications").WithTags("Notifications");
        var critical = NotificationSeverity.CriticalKinds;
        var action = NotificationSeverity.ActionKinds;
        // A72: "unread" means unread and still open — a resolved alert needs no attention, whatever its read state.
        g.MapGet("", async (bool? unread, string? category, string? severity, string? state, string? q, string? sort, int? page, int? pageSize, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            var uid = me.UserId ?? throw new ForbiddenException("Sign in to see notifications.");
            var query = VisibleNotifications(db, me).AsNoTracking();
            if (unread == true) query = query.Where(n => n.ReadAt == null && n.ResolvedAt == null);
            // A50: the Payments tab — payment reminders by their key, so notices written before the PaymentOverdue kind are included.
            if (category == "payments") query = query.Where(n => n.Key.StartsWith("payment-"));
            else if (category is not null) throw new ValidationException("category", "Unknown notification category.");
            query = severity switch
            {
                null or "" => query,
                NotificationSeverity.Critical => query.Where(n => critical.Contains(n.Kind)),
                NotificationSeverity.Action => query.Where(n => action.Contains(n.Kind)),
                NotificationSeverity.Info => query.Where(n => !critical.Contains(n.Kind) && !action.Contains(n.Kind)),
                _ => throw new ValidationException("severity", "Choose critical, action or info.")
            };
            query = state switch
            {
                null or "" => query,
                "open" => query.Where(n => n.ResolvedAt == null),
                "resolved" => query.Where(n => n.ResolvedAt != null),
                _ => throw new ValidationException("state", "Choose open or resolved.")
            };
            if (!string.IsNullOrWhiteSpace(q))
            {
                var t = q.Trim();
                if (t.Length > 100) throw new ValidationException("q", "Search with at most 100 characters.");
                query = query.Where(n => n.Title.Contains(t) || (n.Body != null && n.Body.Contains(t)));
            }
            // sort=severity: open critical, action, information, then resolved; newest first within each.
            var ordered = sort == "severity"
                ? query.OrderBy(n => n.ResolvedAt != null ? 3 : critical.Contains(n.Kind) ? 0 : action.Contains(n.Kind) ? 1 : 2).ThenByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id)
                : query.OrderByDescending(n => n.CreatedAt).ThenByDescending(n => n.Id);
            var paged = await ordered.Select(n => new { n.Id, n.Kind, n.Title, n.Body, n.Link, n.CreatedAt, n.ReadAt, n.ResolvedAt }).ToPagedAsync(PageQuery.From(page, pageSize ?? 20), ct);
            // One grouped query for the counters of the tabs (no query per notice).
            var counts = await VisibleNotifications(db, me).Where(n => n.ResolvedAt == null)
                .GroupBy(n => 1).Select(x => new
                {
                    unread = x.Count(n => n.ReadAt == null),
                    critical = x.Count(n => critical.Contains(n.Kind)),
                    unreadPayments = x.Count(n => n.ReadAt == null && n.Key.StartsWith("payment-"))
                }).FirstOrDefaultAsync(ct);
            var items = paged.Items.Select(n => new
            {
                n.Id, n.Kind, n.Title, n.Body, n.Link, n.CreatedAt, n.ReadAt, n.ResolvedAt,
                severity = NotificationSeverity.Of(n.Kind), entityType = NotificationSeverity.EntityOf(n.Kind, n.Link)
            });
            return Results.Ok(new { items, paged.Page, paged.PageSize, paged.TotalCount, unreadCount = counts?.unread ?? 0, criticalCount = counts?.critical ?? 0, unreadPayments = counts?.unreadPayments ?? 0 });
        });
        g.MapGet("/unread-count", async (HubDbContext db, UserContext me, CancellationToken ct) =>
            Results.Ok(new { count = me.UserId is not null ? await VisibleNotifications(db, me).CountAsync(n => n.ReadAt == null && n.ResolvedAt == null, ct) : 0 }));
        g.MapPost("/{id:long}/read", async (long id, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            await VisibleNotifications(db, me).Where(n => n.Id == id && n.ReadAt == null).ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, clock.GetUtcNow()), ct);
            return Results.NoContent();
        });
        // A72: several notices at once; only the caller's own rows are touched, others are ignored. A121: the UI no longer groups notices, kept for API clients.
        g.MapPost("/read", async (IdsInput input, HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            var ids = (input.Ids ?? []).Distinct().ToList();
            if (ids.Count == 0 || ids.Count > 500) throw new ValidationException("ids", "Send between 1 and 500 notification ids.");
            var n = await VisibleNotifications(db, me).Where(n => ids.Contains(n.Id) && n.ReadAt == null).ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, clock.GetUtcNow()), ct);
            return Results.Ok(new { marked = n });
        });
        g.MapPost("/read-all", async (HubDbContext db, UserContext me, TimeProvider clock, CancellationToken ct) =>
        {
            await VisibleNotifications(db, me).Where(n => n.ReadAt == null).ExecuteUpdateAsync(s => s.SetProperty(n => n.ReadAt, clock.GetUtcNow()), ct);
            return Results.NoContent();
        });
        g.MapDelete("/{id:long}", async (long id, HubDbContext db, UserContext me, CancellationToken ct) =>
        {
            await VisibleNotifications(db, me).Where(n => n.Id == id).ExecuteDeleteAsync(ct);
            return Results.NoContent();
        });
    }
}
