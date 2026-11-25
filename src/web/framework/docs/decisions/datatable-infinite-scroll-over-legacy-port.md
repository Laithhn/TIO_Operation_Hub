---
decided: 2026-09-01
---

# Extend `DataTable` with an append-only infinite mode instead of porting VtWebGuiFramework's table

## Context and Problem Statement

An audit of VITRONIC's legacy `VtWebGuiFramework` raised the question of whether its `<DataTable>`
should be brought into this package — it does infinite scroll, ours does not. Its own repo
(`src/components/layouts/dataTable/` + `src/components/helpers/tablePreparer/`, ~4,830 lines of
hand-rolled JS) is not a table in the columns×rows sense: it is a CSS-Grid layout engine where the
consumer supplies `datasetIds` plus `datasetPartIterator`/`cellIterator` callbacks and the component
owns zero data. It provides 2D windowing (only cells visible horizontally _and_ vertically render,
anchored on a "lead dataset" rather than `scrollTop`), frozen column groups, frozen top _and_ bottom
rows, arbitrary rectangular cell spans, measured variable row heights, and sliding-window loading via
`onRequestDatasets(pos, estVisibleCount, tableId)` with `pos ∈ initial|before|after|top|bottom` — no
page, offset, cursor, total count, or loading/error channel; the consumer derives everything itself.
It has no sorting, filtering, selection, export, empty/loading/error states, keyboard navigation, or
ARIA roles of any kind — divs only, with no native scrolling either: wheel/touch deltas accumulate
into state and become `transform: translate(...)`, feeding a synthetic scrollbar fed _estimated_
geometry.

This package's own `DataTable` (`src/shared/ui/Table.tsx`) already requires `pagination`/
`onPaginationChange` and always renders a pager footer — there is no infinite-scroll mode. No
application consumes `DataTable` today (`one-web` has zero real call sites; the framework's own
UI Components showcase is the only one), so there is no concrete requirement forcing a shape yet.

## Considered Options

- Port the legacy control wholesale, or adapt it as a new component alongside `DataTable`
- Add a separate `InfiniteDataTable` sibling component sharing internals via extracted hooks
- Extend the existing `DataTable` with an append-only infinite mode, added when a real consumer
  needs it (chosen)

## Decision Outcome

Chosen: **extend `DataTable` later, not port now.** Two separable decisions:

**Porting the legacy control is rejected outright.** `@tanstack/react-table` ^9.1.2 and
`@tanstack/react-virtual` ^3.14.9 are already dependencies, and `Table.tsx` already runs
`useVirtualizer` with `measureElement` (variable row heights), RTL-aware scroll shadows, and grid
column sizing — the only capability genuinely missing is incremental loading. Porting the legacy
control would add zero new capability at the cost of duplicating what TanStack already does, and
would regress accessibility: the legacy tree has no `role`/`aria-*`/`tabIndex` anywhere, where ours
renders `role="table"/"rowgroup"/"row"/"columnheader"/"cell"` with `aria-sort` and is covered by this
repo's axe e2e sweep. The infinite-scroll path is also unproven even in its own repo — no consumer
there implements `onRequestDatasets` (`examples/vehData` sets `areDatasetsBefore`/`areDatasetsAfter`
but passes no handler, so the default noop runs), and that repo has no tests at all. Its own docs
admit the resulting wart directly: because the scrollbar only spans the loaded window, a user can
never drag to the true end of the dataset, hence the "navi buttons" workaround. Concrete defects
found during the audit reinforce this is not a foundation to build on: unguarded
`while (datasetsToRender[idx].posY < …)` loops that crash on `undefined.posY` when no scroll
movement precedes an `activeDatasetId` change, two effects with no dependency array that call
`setState` on every render, an ~800-line `useCallback` with 22 dependencies recreated on every wheel
tick, `getBoundingClientRect()` measurement per cell per render with no `ResizeObserver`, and
`InnerDatasetPart` invoked as a plain function rather than JSX (a React 19 hooks-lint landmine). Its
enum system (`enumify` instances) is also baked into its public prop shapes, leaving no clean seam to
adapt from.

**A separate `InfiniteDataTable` sibling is also rejected**, for when infinite mode is eventually
built: it would split the table vocabulary, the showcase demo, and the test suite in two, and invites
exactly the cross-file duplication the Sonar/reuse discipline in `CLAUDE.md` warns against. The
capability belongs on `DataTable` itself.

**The shape to build, recorded now so it is not re-litigated later:**

- **One component, discriminated props.** `pagination`/`onPaginationChange` become optional; an
  infinite mode adds `onLoadMore`/`hasMore`/`isLoadingMore`, documented as mutually exclusive with
  the pagination props via JSDoc (the V1.16.6 prop-documentation convention), rather than forcing a
  union type that would fracture `DataTableProps` for every caller.
- **Append-only, not the legacy's bidirectional sliding window.** Rows accumulate as more load, so
  the scrollbar always reflects everything currently loaded instead of lying about position the way
  the legacy control's does. Bounded-memory bidirectional windowing plus jump-to-top/bottom buttons
  remain a deliberately deferred alternative, for if a truly unbounded dataset ever needs it.
- **Sorting and filtering must go manual in infinite mode.** Client-sorting or client-filtering a
  partially loaded accumulation silently lies about the true result set; a sort or filter change must
  reset the accumulated rows, mirroring the legacy control's own `resetTable` semantic.
- **Two existing implementation traps to sever, anchored by symbol rather than line number since this
  record should outlive any given line count**: `Table.tsx`'s `handleColumnFiltersChange` currently
  calls `onPaginationChange({ pageIndex: 0, pageSize })` unconditionally on every filter change, and
  that call has no meaning once pagination is optional; and the pager footer at the bottom of
  `DataTable` renders unconditionally today and must instead become a loading / end-of-list row in
  infinite mode, with new label keys added to `common.json` in both `en` and `ar`
  (`pnpm check-i18n-parity` gates this).
- **Deliberately not carried over**: 2D/horizontal (per-cell) virtualization, multi-row datasets with
  rectangular cell spans, frozen column groups, frozen bottom rows, and the synthetic
  transform-based scrollbar with estimated geometry.
- **Named as separate follow-ups, not part of infinite mode**: column pinning, and a
  `ColumnsSelectionCard`-equivalent visibility UI. `Table.tsx` already registers
  `columnVisibilityFeature`/`columnSizingFeature` with its own comment explaining why: "aren't
  optional here — v9 gates `getVisibleCells`/`getVisibleLeafColumns` (row rendering, CSV export) and
  `getSize`/`getTotalSize` (column width) behind them even though DataTable never exposes a
  toggle-columns or resize UI." The capability is latent, not built.

**Why "record now, build later" rather than building it in this same change**: the same discipline
`CLAUDE.md`'s Forms & validation section already applies to `zod` — remove/defer speculative surface
until a real consumer exists, then build to the documented pattern instead of hand-rolling it fresh.
`one-web` has no consumer for `DataTable` at all today, paginated or infinite.

## Consequences

- Good: no new dependency — the virtualization and RTL-scroll mechanics infinite mode will lean on
  already exist and are already proven in `Table.tsx` and its test suite.
- Good: one table vocabulary, one showcase demo, one test file — no forked API for callers to choose
  between.
- Good: the existing accessibility posture (ARIA table roles, axe coverage) and feature set (sorting,
  filtering, selection, export) carry forward into infinite mode by construction, since it is the
  same component.
- Bad: unbounded memory growth on a truly huge accumulated result set is a real cost of the
  append-only choice — mitigated by server-side filtering/search narrowing what's ever fetched, which
  is what the legacy control's own documentation recommends for its equivalent limitation, not solved
  outright.
- Bad: no frozen-column-group or bottom-pinned-row capability exists or is planned; a page that
  genuinely needs those must wait for a fresh design, not adapt this decision's scope.
