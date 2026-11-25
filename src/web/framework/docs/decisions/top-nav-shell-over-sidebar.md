---
decided: 2026-09-09
---

# Replace the desktop sidebar rail with a horizontal top-nav shell; `chromeless` means full-bleed, not no-chrome

## Context and Problem Statement

The finalized ViTIP One design (Adobe XD, "Option 3", V1.18.0) is a **horizontal top-nav** shell:
an always-navy header with the depth-0 menu areas centred on a circular vitronic logo button, the
active area a square-cornered impulse-green block spanning the header, the active area's children in
a flat submenu panel flush under the header, and the breadcrumb trail in a translucent strip below
that — all of it sitting **over** a full-bleed page (the command-center map runs edge to edge under
the chrome, not instead of it). The framework at the time was a **left-sidebar** shell
(`widgets/SideMenu`'s desktop rail + a mobile drawer), which the design has no place for.

The reference codebase the existing `FloatingNavMenu` was ported from (`Vitip.One.UI`) has **no
top-nav variant** — it is a sidebar app too — so this is new work, not a port. It did pin down the
palette (`impulseGreen: '#2ff3e0'`, not previously in this framework's brand tokens) and the
information architecture (`navAreas[] → area.items[]`, strictly two levels, every area route-less),
which the mockup matches exactly.

Three sub-decisions had to be closed at once, because each one constrains the layout code:

1. What happens to `SideMenu` and its tests.
2. How the submenu appears (hover-revealed overlay vs. always-reserved row vs. click-only).
3. What `pageRoute({ chromeless: true })` means once the header no longer collapses for it.

## Considered Options

**Sidebar's fate**

- Keep both shells, application picks one (a framework config or user preference)
- Delete `SideMenu` entirely and build a fresh mobile drawer inside the top-nav widget
- Drop only the desktop rail; keep the Sheet drawer as the below-`md` navigation (chosen)

**Submenu behaviour**

- Always shown for the active area, reserving its own row of layout height
- Click-to-open overlay panel
- Hover/focus-revealed overlay, no reserved height (chosen)

**`chromeless`**

- Keep its old meaning ("no chrome at all") and add a second flag (`fullBleed`) for the design's look
- Drop the flag entirely; full-bleed is just "no `<main>` padding"
- Redefine it: content runs full-bleed under the chrome, which stays (chosen)

**Depth ≥ 2 menu nodes** (the design's IA is two-level, but `MenuNode` nests arbitrarily)

- Flatten grandchildren into the submenu row
- Reachable only via the mobile drawer
- A `DropdownMenu` off the submenu item (chosen)

## Decision Outcome

Chosen: **top-nav shell, mobile drawer retained, hover-revealed overlay submenu, `chromeless` =
full-bleed, depth-2 as a dropdown.**

- **Drop the rail, keep the drawer.** A horizontal nav cannot meet the 360–390px responsive hard
  rule, so a below-`md` drawer is non-negotiable, and `SideMenu`'s existing Sheet — with
  `MenuItem`'s accordion, `closeOnLinkClick`, and the user/language/logout footer — already is that
  drawer. Keeping both shells selectable would have doubled the shell surface, its tests and the
  e2e matrix for a design that is explicitly finalized. The widget keeps its name (`SideMenu`) and
  export subpath: renaming would have changed a public subpath and `sonar-project.properties`'s
  per-file `S3735` suppression for nothing the consumer notices.
- **Hover/focus reveal, overlaying content** matches the mockup (the panel floats over the map)
  and costs no layout height on pages without a submenu. The two costs were mitigated rather than
  accepted: hover-only would be an a11y regression, so the panel also opens on focus and on
  **click** of a route-less area (which is also the touch fallback for a hover-less tablet at
  ≥ `md`); and a real pointer click fires `pointerenter` immediately before `click`, so the click
  handler always _opens_ and never toggles — a toggle would close what hover had just opened, a bug
  found by the very first test. Close paths are Escape, outside `pointerdown`, a short
  pointer-leave delay (`useHoverIntent`), and any navigation.
- **`chromeless` redefined.** Under the old shell it collapsed the header, sidebar and footer to
  zero height; the design keeps every one of them over a full-bleed page, so "no chrome" no longer
  describes anything the framework does. Redefining the one flag was preferred over a second
  overlapping flag whose interaction with the first would need explaining. It now only drops
  `<main>`'s padding (and the breadcrumb strip's top offset), and the footer no longer collapses
  for it — only focus mode still collapses the chrome. **This silently changes how every existing
  full-bleed page renders in a consuming application** (one-web's home dashboard). By semver that
  is a breaking change; it ships as the **minor** V1.18.0 by the maintainer's explicit call to stay
  on the 1.x line, so the consuming application's follow-up (per
  `docs/operations/release-checklist.md`) must treat this pin bump as breaking regardless of the
  number — verified by grep at the time of writing: one-web composes the shell through
  `createFrameworkRouter`/`AppProviders`, imports none of `AppHeader`/`SideMenu`/`TopNavMenu`
  directly, and passes no removed prop; its only `chromeless: true` route is the home dashboard
  (`src/app/router/appRoutes.ts`, path `/`, `pages/dashboard`), whose comment and `Skeleton.tsx`
  still describe "no header/sidebar/footer" — that route is the one place to re-check and re-word.
- **Depth-2 as a dropdown** loses nothing an application sends and reuses `shared/ui`'s
  `DropdownMenu`; flattening would erase the grouping, drawer-only would leave those pages
  unreachable on desktop.

Mechanics worth knowing, each of which cost a real iteration:

- `AppHeader` cannot import `TopNavMenu` — a widget cross-importing a sibling widget fails
  Steiger's `fsd/forbidden-imports` — so the nav is a `nav` slot prop that `AppLayout` (the `app`
  layer) fills, the same way `breadcrumbs` used to be. Likewise the permission filter every nav
  surface needs lives in `features/visible-menu`, since `entities/menu` and `entities/permission`
  can't import each other either.
- `AppLayout`'s header wrapper is only `overflow-hidden` **while focus mode collapses it**. The
  submenu panel is an absolutely positioned overlay hanging below the header; a permanent
  `overflow-hidden` clipped it to the header's own height and it never showed — in a real browser
  only, invisible to every jsdom test.
- The header is a `1fr / auto / 1fr` grid and so is the nav inside it: a flex-1 middle slot centred
  the logo between the wordmark and the wider controls cluster rather than on the viewport, and
  the nav's own equal-`fr` side tracks keep the logo centred even with an uneven 2 + 1 area split.
- The nav is exactly `--layout-header-height` tall (now 40px, from 46px, proportioned to the
  mockup) so the area blocks span the header edge to edge and the panel's `top-full` lands on the
  header's bottom edge. The logo's overhang, the panel's anchor and the breadcrumb strip's height
  all derive from that one token.
- The brand SVGs are a solid disk with the V + dot knocked out. The design's white-circle/navy-V
  mark is therefore the **white-disk** variant filling the button over a navy background — the
  navy shows through the knock-out as the glyph. The navy-disk variant inside a white circle read
  as a dark badge, not the mark.
- The logo dips ~20% of its height into the panel (its centre sits ~0.2 × header height above the
  bottom edge), not the full half a first reading of the mockup suggested — that is what lets the
  panel stay at the design's ~80%-of-header height while the item text still clears the logo.

## Consequences

- Good: the shell matches the finalized design; one less navigation surface on desktop; the
  active-area highlight is prefix-matched (`isRouteActive`) so a detail route under an area still
  highlights it, which the sidebar's exact-match `containsRoute` never did; the nav-hidden
  preference persists through `persistedStorage` like theme and menu style.
- Bad: **breaking, shipped as a minor** — `chromeless` semantics changed for every consumer, `AppHeader`'s props
  changed (`breadcrumbs`/`onSidebarToggleClick` gone, `nav` slot added), `SideMenu` lost
  `isCollapsed`, and `header.toggleSidebar`/`header.searchPlaceholder` left the `common` namespace.
- Bad: with the nav hidden via the logo, two brand marks are on screen at once — the header's logo
  (the toggle back on) and `FloatingNavMenu`'s own trigger. Left as-is pending a design call.
- Bad: two brand hexes were taken from the reference _code_ (`#2ff3e0`, `#001e46`), not sampled
  from the XD file; the submenu's separator being impulse green was confirmed by eye against the
  mockup. Verify against XD's inspect panel if a pixel diff ever matters.
