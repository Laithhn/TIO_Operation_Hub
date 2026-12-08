# TIO Operations Hub 2.74.7

Prepared 8 December 2026. Patch release of 2.74.6.

- **The menu lists only pages the user may open (A137, owner report).** A user without the matching rights saw Dashboard -> Client map, Action list, Data quality and Executive overview, and the whole Administration menu (with only the broad Administration right), and each of those pages answered *Access denied*. Every menu entry is now checked against the same rights as its page; a section with no page the user may open is left out. Page and API authorization were already enforced and are unchanged: no data was exposed.
- Includes 2.74.6, 2.74.5 and 2.74.4.

**Deployment.** Replace the application files. No settings change. No database change.

**Database impact.** None. The 2.73.0 schema script remains current (apply it first if the server is still before 2.73.0).

**Rights, configuration and seed data.** None added. Users keep their rights; only what the menu shows changes.

**Known issues and risks.** A user who held only a section's broad right (for example *Administration* without any administration area right) no longer sees that section at all; grant the area rights to bring the entries back. The server's route rules (`RouteAccess`) are a copy of the SPA's (`rights.ts`) and must be kept in step; the SPA prunes the menu again as a safety net.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
