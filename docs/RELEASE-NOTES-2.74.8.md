# TIO Operations Hub 2.74.8

Prepared 10 December 2026. Patch release of 2.74.7.

- **Administration no longer opens Archived records (A138, owner report).** Archived records was listed twice, under Clients and under Administration. A user with the Administration right but no administration-area right still saw *Administration*, and it opened Clients -> Archived records. It is now only under Clients, so such a user sees no Administration menu.
- **Archived records shows what the user may read.** *All* lists the record types the user may view (for example contracts and environments without projects) instead of an error asking for View on Projects; the *Record type* list shows only those types. The page is offered when the user may read and restore at least one of its record types.
- **Clearer right label (owner request).** On a role's Rights grid, the *Platform-wide controls* column *Enter* is now *Enter administration* (the right that lets a user into Administration; each administration page still needs its own right). Label only; the right and its key are unchanged.
- Includes 2.74.7 (the menu lists only pages the user may open) and 2.74.6.

**Deployment.** Replace the application files. No settings change. No database change.

**Database impact.** None. The 2.73.0 schema script remains current (apply it first if the server is still before 2.73.0).

**Rights, configuration and seed data.** None added. Users keep their rights.

**Known issues and risks.** A user whose only Archive-and-restore right is for Tickets, Commitments, Teams, Products, Escalations or Inventory no longer sees Archived records: the page lists client, project, contract, contact, environment, installation, asset and component records only, so it showed them nothing.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
