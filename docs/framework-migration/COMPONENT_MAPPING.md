# Component mapping matrix

Framework: `@vitip/web-framework` 2.8.0 (VITIP.ONE `48b887e`). Status: all **Planned** until M3 starts.

| Existing component | VITIP.ONE equivalent | Migration approach | Status |
|---|---|---|---|
| `ui/Shell.tsx` (frame, top links, first sidebar, user menu) | `createFrameworkRouter` + `AppLayout`, `AppHeader`, `TopNavMenu`, `SectionRail`, `SideMenu` | Replace; navigation model becomes `MenuNode[]` (D-M2) | Planned |
| Page title strip / `PageHead` | `Breadcrumbs` widget + `Typography` | Replace; route `handle.crumb` for detail pages | Planned |
| `SearchPalette` | none (framework has no command palette) | Keep hub logic, rebuild on `Dialog` + `Combobox`; header slot | Planned |
| `NotificationBell` | none | Rebuild on `Popover` + `Badge`, header slot | Planned |
| `WhatsNew` / `WhatsNewDialog` | `Dialog` | Rebuild | Planned |
| `kit.Panel`, `Section`, `FormSection` | `Card`, `Divider`, `Typography` | Replace | Planned |
| `kit.DataTable`, `Pager`, `RowMenu`, `tableFilter`, `dataTableColumns` | `Table` / DataTable (`@tanstack/react-table`), `DropdownMenu` | Wrap: keep the hub's filter/sort/export contract (A111) over framework DataTable | Planned |
| `FilterBar`, `FilterChips`, `SearchField` | `FilterBar`, `SearchByBar`, `Input` | Replace | Planned |
| `kit.Dialog`, `ActionDialog`, `ArchiveDialog` | `Dialog`, `DialogSubmitFooter`, `FormPageShell` | Replace | Planned |
| `ConfirmDelete`, `BulkDelete`, `DeleteAction` | `ConfirmDialog` | Replace, keep cascade text (`CASCADE`) | Planned |
| `kit.Tabs`, `TabSection` (vt TabBar) | `Tabs` (Radix) | Replace | Planned |
| `TextInput`, `QuantityInput`, `Field`, `FormError` | `Input`, `Textarea`, `FormField` | Replace | Planned |
| `SelectInput`, `SelectSearch` (A118), `UserPicker`, `TimeZoneSelect` | `Select`, `Combobox`, `TreeSelect` | Replace; keep option sources | Planned |
| `kit.Checkbox` | `Checkbox`, `Switch` | Replace | Planned |
| Date fields (native) | `DatePicker`, `DateRangePicker`, `DateTimePicker` | Replace; keep ISO/time-zone handling in `format.ts` | Planned |
| `Badge`, `StatusBadge`, `FreshnessBadge`, `ConditionBadge`, `SourceTag` | `Badge` (variants) | Replace; status colours from framework tokens | Planned |
| `ToastProvider` / `useToast` | `Toaster` (sonner) | Replace behind the same `useToast` signature | Planned |
| `StateMessage`, `QueryState`, `ErrorBox`, `EmptyState`, `LoadBoundary` | `Loadable`, `Skeleton`, `Spinner`, page `Skeleton` | Replace | Planned |
| `Restricted`, `Authorization.tsx`, `authorizationDecision` | framework permission entity + hub `useCan` | Keep hub logic, framework surfaces | Planned |
| `recordView` (`RecordLayout`, `SideSection`, `FactList`, `KeyFacts`, `Timeline`) | `DescriptionList`, `Card`, `Collapsible` | Rebuild as app widget `widgets/record-view` | Planned |
| `Avatar`, `Person` | `Avatar` | Replace | Planned |
| `DL`, `TitledText`, `ExpandableText` | `DescriptionList`, `Collapsible` | Replace | Planned |
| `charts.tsx` (`HBars`, `Columns`, `TrendLines`, `RateLines`, `Donut`, `PartBar`, `SlaMatrix`, `Kpi`) | `HorizontalBarChart`, `GroupedBarChart`, `StackedBarChart`, `LineChart`, `PieChart`, `ShareBarChart`, `HeatmapChart`, `StatItem` | Replace; keep text labels and table views (accessibility) | Planned |
| `LeafletMap`, `ClientMap` | `BaseMap` widget / `Map` | Replace client map; world choropleth (d3-geo) reviewed in M5 | Planned |
| `attachments/*` upload | `FileUpload`, `PhotoLightbox` | Replace UI, keep XHR upload with progress | Planned |
| `ClientLogo` | `Avatar` / image | Keep logic | Planned |
| `ConfigNav` | `SectionRail` (`submenu: 'sidebar'`) | Replace | Planned |
| `Icon` (VtWebGuiIcons) | lucide icons (`DynamicIcon`) | Replace with an icon-name map | Planned |
| `vt/*`, `vendor/vt-web-gui-*`, `styles/*.scss`, `app.css` | `theme.css`, `global.css`, Tailwind | Remove at M8 | Planned |
