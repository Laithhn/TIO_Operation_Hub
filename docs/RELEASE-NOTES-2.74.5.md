# TIO Operations Hub 2.74.5

Prepared 8 December 2026. Patch release of 2.74.4.

- **Calmer inventory screens (A136, owner feedback).** Presentation only; nothing was removed.
  - *Lists:* the kind as tabs; Search, Status and Renewal in view, the other filters under *Advanced filters*, active filters as removable chips; six columns by default, the rest under *Columns*.
  - *Item page:* one main action (Return, Assign or Renew when due), *Edit*, and the rest under *More*; a band of key facts; the item's details in the main area and people, renewal, cost, vendor and beneficiaries in a collapsible side panel; empty fields hidden.
  - *Form:* *Basics* and the kind's main section open; the other sections are closed, show how many fields are filled, and open on a value (when editing) or an error.
  - *Overview:* four counts by kind, *Needs attention* (only what is not zero), cost per currency as a table, one breakdown with a Country/Branch/Department switch, the five busiest licenses.
  - *Renewals:* one table with a tab per time window and its count.
- Includes 2.74.4 (role delete and pre-Keycloak user edits, A135), 2.74.3 and 2.74.2.

**Deployment.** Replace the application files. No settings change. No database change.

**Database impact.** None. The 2.73.0 schema script remains current (apply it first if the server is still before 2.73.0).

**Rights, configuration and seed data.** None added. The inventory rights still have to be granted to roles under Administration → Roles (A130).

**Known issues and risks.** People who had chosen their own columns on the inventory lists see the new defaults once. The inventory pages have no Playwright spec yet; they were checked by hand in the browser.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
