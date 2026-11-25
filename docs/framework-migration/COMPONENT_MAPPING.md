# Component mapping matrix

Framework: `@vitip/web-framework` 2.8.0 (VITIP.ONE `48b887e`). Status values: Done, Interim (works in the new shell through a documented stop-gap), Planned.

| Existing component | VITIP.ONE equivalent | Migration approach | Status |
|---|---|---|---|
| `ui/Shell.tsx` (frame, top links, first sidebar, user menu) | `createFrameworkRouter` + `AppLayout`, `AppHeader`, `TopNavMenu`, `SectionRail`, `SideMenu` | Replaced: framework router + AppLayout; server menu (D-M2). Old `Shell.tsx` no longer mounted, deleted at M8 | Done |
| Page title strip / `PageHead` | `Breadcrumbs` widget + `Typography` | Replace; route `handle.crumb` for detail pages | Planned |
| `SearchPalette` | none (framework has no command palette) | Footer status cell + Ctrl+K and `/` (the framework header search is an inert placeholder with no slot); old palette UI in LegacyScope until rebuilt | Interim |
| `NotificationBell` | none | Footer status cell with the unread count, opens /notifications (the framework header bell has no slot) | Interim |
| `WhatsNew` / `WhatsNewDialog` | footer status cell + `Dialog` | Footer cell done; dialog still legacy | Interim |
| `kit.Panel`, `Section`, `FormSection` | `Card`, `Divider`, `Typography` | `.panel` / `.panel-head` / `.panel-body` take the framework Card look through the bridge (`styles/framework-bridge.css`); markup rebuilt per module in M4-M7 | Interim |
| `kit.DataTable`, `Pager`, `RowMenu`, `tableFilter`, `dataTableColumns` | `Table` / DataTable (`@tanstack/react-table`), `DropdownMenu` | `Pager` on framework Buttons; DataTable keeps its A111 logic with its toolbar on framework Buttons and its Filter/Columns panels on the framework Popover; `RowMenu` on DropdownMenu. Table body still the legacy grid styles. Full swap to the framework DataTable only where a page does not need the A111 contract | Interim |
| `FilterBar`, `FilterChips`, `SearchField` | `FilterBar`, `SearchByBar`, `Input` | Replace (the table's own search field already uses the framework input style) | Planned |
| `kit.Dialog`, `ActionDialog`, `ArchiveDialog` | `Dialog`, `DialogSubmitFooter`, `FormPageShell` | kit `Dialog` → `shared/ui/dialog.tsx` (framework surface; non-modal Radix with hub backdrop so body-level kit popups keep working); footers still legacy buttons | Interim |
| `ConfirmDelete`, `BulkDelete`, `DeleteAction` | `ConfirmDialog` | Replace, keep cascade text (`CASCADE`) | Planned (its dialog frame is already the framework Dialog through kit `Dialog`) |
| `kit.Tabs`, `TabSection` (vt TabBar) | `Tabs` (Radix) | kit `Tabs` → `shared/ui/tabs.tsx` done; record-view `TabSection` planned | Interim |
| `TextInput`, `QuantityInput`, `Field`, `FormError` | `Input`, `Textarea`, `FormField` | `TextInput`/`Field` → `shared/ui/fields.tsx` (framework input styles, attention-high errors); `QuantityInput`, `FormError` planned | Interim |
| `SelectInput`, `SelectSearch` (A118), `UserPicker`, `TimeZoneSelect` | `Select`, `Combobox`, `TreeSelect` | `SelectInput` styled as a framework field but kept native, so the A118 searchable list keeps working; Combobox swap planned with the A118 owner | Interim |
| `kit.Checkbox` | `Checkbox`, `Switch` | Replaced (`shared/ui/fields.tsx`) | Done |
| Date fields (native) | `DatePicker`, `DateRangePicker`, `DateTimePicker` | Replace; keep ISO/time-zone handling in `format.ts` | Planned |
| `Badge`, `StatusBadge`, `FreshnessBadge`, `ConditionBadge`, `SourceTag` | `Badge` (variants) | Badge, StatusBadge, FreshnessBadge, ConditionBadge on framework `Badge` (`shared/ui/badge.tsx`, tone → variant); `SourceTag` planned | Done (SourceTag planned) |
| `ToastProvider` / `useToast` | `Toaster` (sonner) | Replaced behind the same `useToast` signature (`shared/ui/toast.ts`) | Done |
| `StateMessage`, `QueryState`, `ErrorBox`, `EmptyState`, `LoadBoundary` | `Loadable`, `Skeleton`, `Spinner`, page `Skeleton` | StateMessage (and so QueryState, ErrorBox, Restricted) on framework tokens + Spinner (`shared/ui/stateMessage.tsx`); `EmptyState`, `LoadBoundary`, page skeletons planned | Interim |
| `Restricted`, `Authorization.tsx`, `authorizationDecision` | framework permission entity + hub `useCan` | Keep hub logic, framework surfaces | Planned |
| `recordView` (`RecordLayout`, `SideSection`, `FactList`, `KeyFacts`, `Timeline`) | `DescriptionList`, `Card`, `Collapsible` | Record surfaces, counts and filter chips take the framework look through the bridge; its CSS is in the `legacy` layer. Rebuild as app widget `widgets/record-view` with the tickets/clients modules | Interim |
| `Avatar`, `Person` | `Avatar` | Replace | Planned |
| `DL`, `TitledText`, `ExpandableText` | `DescriptionList`, `Collapsible` | Replace | Planned |
| `charts.tsx` (`HBars`, `Columns`, `TrendLines`, `RateLines`, `Donut`, `PartBar`, `SlaMatrix`, `Kpi`) | `HorizontalBarChart`, `GroupedBarChart`, `StackedBarChart`, `LineChart`, `PieChart`, `ShareBarChart`, `HeatmapChart`, `StatItem` | `TrendLines` → framework `LineChart`, `Donut` → framework `PieChart` (hub legend with links kept). Kept on purpose as hub components on the framework palette: `HBars`, `Columns`, `PartBar` (drill-down links per bar/segment, per-item status colours) and `RateLines` (gaps, objective line), because the framework charts have no click, per-item colour or gap support. `VizPanel` table views kept | Done (with documented exceptions) |
| `LeafletMap`, `ClientMap` | `BaseMap` widget / `Map` | Replace client map; world choropleth (d3-geo) reviewed in M5 | Planned |
| `attachments/*` upload | `FileUpload`, `PhotoLightbox` | Replace UI, keep XHR upload with progress | Planned |
| `ClientLogo` | `Avatar` / image | Keep logic | Planned |
| `ConfigNav` | `SectionRail` (`submenu: 'sidebar'`) | Section rail done; the Configuration category tree is not in the rail yet (one Configuration entry) | Interim |
| `Icon` (VtWebGuiIcons) | lucide icons | Replaced: same names, static lucide map (`ui/Icon.tsx`); unknown names show the list glyph as before | Done |
| `vt/*`, `vendor/vt-web-gui-*`, `styles/*.scss`, `app.css` | `theme.css`, `global.css`, Tailwind | Remove at M8 | Planned |
| `kit.Menu` ("+ Add", "More") | `DropdownMenu`, `Button` | Replaced (`shared/ui/menus.tsx`), non-modal so it works inside dialogs | Done |
| Page buttons and text buttons (`.btn`, `.btn-primary`, `.btn-danger`, `.btn-ghost`, `.btn-sm`, `.linkbtn`), notices (`.notice`), raw `.input` | `Button` variants, alert colours, `Input` | Replaced by framework `<Button>` everywhere: M4 24, M5 169, M6 175, M7 229 (597 in all). Notices, `.panel` markup and some raw `.input` still use the bridge look until M8 | Done for buttons |
