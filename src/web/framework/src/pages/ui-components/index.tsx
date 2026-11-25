import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { Activity, AlertTriangle, Settings, Users } from 'lucide-react'
import type { ColumnFiltersState, PaginationState, SortingState } from '@tanstack/react-table'
import { Marker as LeafletMarker, Popup as LeafletPopup } from 'react-leaflet'
import { DynamicMapLayer } from 'react-esri-leaflet'
import type { StyleSpecification } from 'maplibre-gl'
import { env } from '@/shared/config'
import { useTheme } from '@/features/theme-toggle'
import {
  Avatar,
  AvatarFallback,
  Badge,
  BrandLogo,
  BrandPulseRail,
  type BrandPulseRailItem,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  type ChartConfig,
  GroupedBarChart,
  LineChart,
  PieChart,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Combobox,
  type ComboboxOption,
  DataTable,
  type DataTableColumnDef,
  DatePicker,
  DateTimePicker,
  DateTimeRangePicker,
  type DateTimeRange,
  DescriptionList,
  type DescriptionListItem,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Divider,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DynamicIcon,
  FloatingPanel,
  IconButton,
  Input,
  LeafletMap,
  Map3D,
  createMapboxDarkStyle,
  createMapboxLightStyle,
  createMapboxTransformRequest,
  PasswordInput,
  PhotoLightbox,
  type PhotoLightboxImage,
  Popover,
  PopoverContent,
  PopoverTrigger,
  RadioGroup,
  RadioGroupItem,
  ScrollStrip,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  SheetContent,
  SheetTrigger,
  Skeleton,
  Spinner,
  StatItem,
  Stepper,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TreeSelect,
  type TreeSelectNode,
  Typography,
  toast,
} from '@/shared/ui'

function ShowcaseSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-4">{children}</CardContent>
    </Card>
  )
}

const statusVariants = {
  online: 'success',
  offline: 'destructive',
  warning: 'outline',
} as const

interface DeviceRow {
  id: string
  name: string
  status: keyof typeof statusVariants
  value: number
}

const statuses = Object.keys(statusVariants) as Array<keyof typeof statusVariants>

function createDeviceRows(count: number): DeviceRow[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `dev-${index + 1}`,
    name: `Device ${index + 1}`,
    status: statuses[index % statuses.length],
    value: Math.round(Math.random() * 100),
  }))
}

function createComboboxOptions(count: number): ComboboxOption[] {
  return Array.from({ length: count }, (_, index) => ({
    value: `customer-${index + 1}`,
    label: `Customer ${index + 1}`,
  }))
}

// Self-contained inline SVG data URIs - never a network-hosted placeholder image, per the
// deployment environment hard rule (this page must render on a fully offline dark site).
function createPhotoLightboxImages(count: number): PhotoLightboxImage[] {
  const colors = ['#017a5c', '#2f6fdb', '#f5a623', '#d64545']
  return Array.from({ length: count }, (_, index) => {
    const color = colors[index % colors.length]
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="${color}"/><text x="100" y="110" font-size="48" fill="white" text-anchor="middle" font-family="sans-serif">${index + 1}</text></svg>`
    return {
      id: `photo-${index + 1}`,
      src: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
      alt: `Sample photo ${index + 1}`,
    }
  })
}

function createComponentTree(mainCount: number, subCount: number): TreeSelectNode[] {
  return Array.from({ length: mainCount }, (_, mainIndex) => ({
    id: `main-${mainIndex + 1}`,
    label: `Main Component ${mainIndex + 1}`,
    children: Array.from({ length: subCount }, (_, subIndex) => ({
      id: `main-${mainIndex + 1}-sub-${subIndex + 1}`,
      label: `Sub Component ${mainIndex + 1}.${subIndex + 1}`,
    })),
  }))
}

const lineChartData = [
  { month: 'Jan', cars: 186, trucks: 80 },
  { month: 'Feb', cars: 205, trucks: 96 },
  { month: 'Mar', cars: 237, trucks: 112 },
  { month: 'Apr', cars: 173, trucks: 88 },
  { month: 'May', cars: 209, trucks: 101 },
  { month: 'Jun', cars: 264, trucks: 118 },
]

const barChartData = [
  { type: 'speeding', count: 342 },
  { type: 'redLight', count: 128 },
  { type: 'illegalParking', count: 210 },
  { type: 'wrongWay', count: 64 },
]

const pieChartData = [
  { type: 'sedan', count: 420 },
  { type: 'truck', count: 180 },
  { type: 'motorcycle', count: 96 },
  { type: 'bus', count: 54 },
]

// Sample coordinates for demo purposes only - not tied to any real deployment site.
const sampleDeviceMarkers: Array<{ id: string; position: [number, number]; labelKey: string }> = [
  { id: 'cam-1', position: [25.2048, 55.2708], labelKey: 'camera1' },
  { id: 'cam-2', position: [25.2148, 55.2808], labelKey: 'camera2' },
  { id: 'cam-3', position: [25.1978, 55.2618], labelKey: 'camera3' },
]

// MapLibre needs *some* style to render - a plain raster style over the same offline-capable
// tile source keeps this demo honest about the Maps & real-time data section in CLAUDE.md: real
// `fill-extrusion` building layers need vector data most dark sites won't have, so this is the
// realistic fallback rather than a style this app can't actually promise everywhere.
const demoMapLibreStyle: StyleSpecification = {
  version: 8,
  sources: {
    'raster-tiles': {
      type: 'raster',
      tiles: [env.mapTileUrl],
      tileSize: 256,
      attribution: env.mapAttribution,
    },
  },
  layers: [{ id: 'raster-tiles', type: 'raster', source: 'raster-tiles' }],
}

// Real-world coordinates so the dark-3D demo actually shows a recognizable building
// (Burj Khalifa) when a real Mapbox token with building-height data is configured.
const burjKhalifaPosition: [number, number] = [25.1972, 55.2744]

// Continental-US overview - matches the coverage of env.ts's dev-only default Esri sample
// MapService, so the dynamic layer's states/cities/highways are visible on first paint.
const esriDemoCenter: [number, number] = [39.8, -98.5]

const mapboxDarkStyle = createMapboxDarkStyle(env.mapboxAccessToken)
const mapboxLightStyle = createMapboxLightStyle(env.mapboxAccessToken)
const mapboxTransformRequest = env.mapboxAccessToken
  ? createMapboxTransformRequest(env.mapboxAccessToken)
  : undefined

export default function UiComponentsPage() {
  const { t } = useTranslation()
  const { mode } = useTheme()
  const [date, setDate] = React.useState<Date>()
  const [dateTime, setDateTime] = React.useState<Date>()
  const [dateTimeRange, setDateTimeRange] = React.useState<DateTimeRange>({})
  const [notifications, setNotifications] = React.useState(true)
  const [themeChoice, setThemeChoice] = React.useState('light')
  const [devices, setDevices] = React.useState<DeviceRow[]>(() => createDeviceRows(237))
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const componentTree = React.useMemo(() => createComponentTree(500, 50), [])
  const [selectedComponents, setSelectedComponents] = React.useState<string[]>([])
  const comboboxOptions = React.useMemo(() => createComboboxOptions(1000), [])
  const [selectedCustomer, setSelectedCustomer] = React.useState('')
  const [plan, setPlan] = React.useState('basic')
  const photoLightboxImages = React.useMemo(() => createPhotoLightboxImages(4), [])

  React.useEffect(() => {
    const interval = setInterval(() => {
      setDevices((rows) => {
        const next = [...rows]
        const index = Math.floor(Math.random() * next.length)
        const statusRoll = Math.random()
        next[index] = {
          ...next[index],
          value: Math.round(Math.random() * 100),
          status:
            statusRoll < 0.85
              ? next[index].status
              : statuses[Math.floor(Math.random() * statuses.length)],
        }
        return next
      })
    }, 1500)
    return () => clearInterval(interval)
  }, [])

  const columns = React.useMemo<DataTableColumnDef<DeviceRow>[]>(
    () => [
      { accessorKey: 'id', header: t('uiComponents.table.columnId', 'ID'), size: 100 },
      {
        accessorKey: 'name',
        header: t('uiComponents.table.columnName', 'Name'),
        size: 200,
        meta: {
          filter: {
            type: 'text',
            placeholder: t('uiComponents.table.filterNamePlaceholder', 'Filter by name…'),
          },
        },
      },
      {
        accessorKey: 'status',
        header: t('uiComponents.table.columnStatus', 'Status'),
        size: 140,
        cell: ({ getValue }) => {
          const status = getValue<DeviceRow['status']>()
          return (
            <Badge variant={statusVariants[status]}>
              {t(`uiComponents.table.status${status[0].toUpperCase()}${status.slice(1)}`, status)}
            </Badge>
          )
        },
        meta: {
          filter: {
            type: 'select',
            placeholder: t('uiComponents.table.filterStatusPlaceholder', 'Filter by status'),
            options: statuses.map((status) => ({
              value: status,
              label: t(
                `uiComponents.table.status${status[0].toUpperCase()}${status.slice(1)}`,
                status,
              ),
            })),
          },
        },
      },
      { accessorKey: 'value', header: t('uiComponents.table.columnValue', 'Value'), size: 100 },
    ],
    [t],
  )

  const descriptionListItems = React.useMemo<DescriptionListItem[]>(
    () => [
      {
        id: 'personNationId',
        label: t('uiComponents.descriptionList.personNationId', 'PersonNationID'),
        value: '7841985111111111',
      },
      {
        id: 'nameAr',
        label: t('uiComponents.descriptionList.nameAr', 'NameAr'),
        value: 'محمد ربيع',
      },
      {
        id: 'nameEn',
        label: t('uiComponents.descriptionList.nameEn', 'NameEn'),
        value: 'Mohammed Rabeeh',
      },
      {
        id: 'personUnifiedNo',
        label: t('uiComponents.descriptionList.personUnifiedNo', 'PersonUnifiedNo'),
        value: '104770677',
      },
      {
        id: 'nationalityCode',
        label: t('uiComponents.descriptionList.nationalityCode', 'NationalityCode'),
        value: '261',
      },
      {
        id: 'nationalityDesc',
        label: t('uiComponents.descriptionList.nationalityDesc', 'NationalityDesc'),
        value: 'India',
      },
      {
        id: 'dateOfBirth',
        label: t('uiComponents.descriptionList.dateOfBirth', 'DateOfBirth'),
        value: '25/12/1982',
      },
      {
        id: 'placeOfBirth',
        label: t('uiComponents.descriptionList.placeOfBirth', 'PlaceOfBirth'),
        value: '',
      },
      {
        id: 'placeOfBirthEn',
        label: t('uiComponents.descriptionList.placeOfBirthEn', 'PlaceOfBirthEn'),
        value: '',
      },
      { id: 'gender', label: t('uiComponents.descriptionList.gender', 'Gender'), value: '0' },
      {
        id: 'genderDesc',
        label: t('uiComponents.descriptionList.genderDesc', 'GenderDesc'),
        value: 'رجل',
      },
    ],
    [t],
  )

  const lineChartConfig = React.useMemo<ChartConfig>(
    () => ({
      cars: { label: t('uiComponents.charts.lineChart.seriesCars', 'Cars') },
      trucks: { label: t('uiComponents.charts.lineChart.seriesTrucks', 'Trucks') },
    }),
    [t],
  )

  const barChartConfig = React.useMemo<ChartConfig>(
    () => ({ count: { label: t('uiComponents.charts.barChart.seriesCount', 'Violations') } }),
    [t],
  )

  const barChartRows = React.useMemo(() => {
    const labels: Record<string, string> = {
      speeding: t('uiComponents.charts.barChart.categorySpeeding', 'Speeding'),
      redLight: t('uiComponents.charts.barChart.categoryRedLight', 'Red Light'),
      illegalParking: t('uiComponents.charts.barChart.categoryIllegalParking', 'Illegal Parking'),
      wrongWay: t('uiComponents.charts.barChart.categoryWrongWay', 'Wrong Way'),
    }
    return barChartData.map((row) => ({ ...row, type: labels[row.type] ?? row.type }))
  }, [t])

  const pieChartConfig = React.useMemo<ChartConfig>(
    () => ({
      sedan: { label: t('uiComponents.charts.pieChart.categorySedan', 'Sedan') },
      truck: { label: t('uiComponents.charts.pieChart.categoryTruck', 'Truck') },
      motorcycle: { label: t('uiComponents.charts.pieChart.categoryMotorcycle', 'Motorcycle') },
      bus: { label: t('uiComponents.charts.pieChart.categoryBus', 'Bus') },
    }),
    [t],
  )

  const brandPulseRailItems = React.useMemo<BrandPulseRailItem[]>(
    () => [
      { id: 'devices', label: t('uiComponents.brandPulseRail.devices', 'Devices'), icon: 'radar' },
      {
        id: 'alerts',
        label: t('uiComponents.brandPulseRail.alerts', 'Alerts'),
        icon: 'triangle-alert',
      },
      {
        id: 'reports',
        label: t('uiComponents.brandPulseRail.reports', 'Reports'),
        icon: 'file-text',
      },
      {
        id: 'settings',
        label: t('uiComponents.brandPulseRail.settings', 'Settings'),
        icon: 'settings',
      },
    ],
    [t],
  )

  return (
    <div className="flex flex-col gap-4">
      <Typography variant="headline">{t('uiComponents.title', 'UI Components')}</Typography>
      <Typography variant="hint">
        {t(
          'uiComponents.description',
          'Live reference of every shared/ui component in this app - see how each one renders and behaves before reusing it.',
        )}
      </Typography>

      <Tabs defaultValue="typography">
        <TabsList className="w-full flex-wrap h-auto">
          <TabsTrigger value="typography" className="flex-1 gap-2">
            <DynamicIcon name="type" className="h-4 w-4" />
            {t('uiComponents.tabs.typography', 'Typography & Layout')}
          </TabsTrigger>
          <TabsTrigger value="forms" className="flex-1 gap-2">
            <DynamicIcon name="form-input" className="h-4 w-4" />
            {t('uiComponents.tabs.forms', 'Forms')}
          </TabsTrigger>
          <TabsTrigger value="overlays" className="flex-1 gap-2">
            <DynamicIcon name="layers" className="h-4 w-4" />
            {t('uiComponents.tabs.overlays', 'Overlays')}
          </TabsTrigger>
          <TabsTrigger value="feedback" className="flex-1 gap-2">
            <DynamicIcon name="message-circle" className="h-4 w-4" />
            {t('uiComponents.tabs.feedback', 'Feedback')}
          </TabsTrigger>
          <TabsTrigger value="table" className="flex-1 gap-2">
            <DynamicIcon name="table" className="h-4 w-4" />
            {t('uiComponents.tabs.table', 'Data Table')}
          </TabsTrigger>
          <TabsTrigger value="charts" className="flex-1 gap-2">
            <DynamicIcon name="bar-chart-3" className="h-4 w-4" />
            {t('uiComponents.tabs.charts', 'Charts')}
          </TabsTrigger>
          <TabsTrigger value="maps" className="flex-1 gap-2">
            <DynamicIcon name="map" className="h-4 w-4" />
            {t('uiComponents.tabs.maps', 'Maps')}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="typography" className="flex flex-col gap-4">
          <ShowcaseSection
            title={t('uiComponents.typography.title', 'Typography')}
            description={t(
              'uiComponents.typography.description',
              'Variant scale - headline, title, label, body, hint.',
            )}
          >
            <div className="flex flex-col gap-2">
              <Typography variant="headline">
                {t('uiComponents.typography.headline', 'Headline text')}
              </Typography>
              <Typography variant="title">
                {t('uiComponents.typography.titleSample', 'Title text')}
              </Typography>
              <Typography variant="label">
                {t('uiComponents.typography.label', 'Label text')}
              </Typography>
              <Typography variant="body">
                {t(
                  'uiComponents.typography.body',
                  'Body text - the default paragraph style used across the app.',
                )}
              </Typography>
              <Typography variant="hint">
                {t(
                  'uiComponents.typography.hint',
                  'Hint text - muted, used for secondary/help copy.',
                )}
              </Typography>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.statItem.title', 'Stat Item & Floating Panel')}
            description={t(
              'uiComponents.statItem.description',
              'StatItem: KPI tile (icon + value + label) for dashboard stat grids - the icon carries any accent color, the text wears plain tokens. Shown here inside a FloatingPanel, the translucent "glass" surface for controls layered over a map or other full-bleed content.',
            )}
          >
            <FloatingPanel className="p-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <StatItem
                  icon={<Activity className="h-4 w-4 text-success" />}
                  value={2}
                  label={t('uiComponents.statItem.activeSites', 'Active sites')}
                />
                <StatItem
                  icon={<AlertTriangle className="h-4 w-4 text-warning" />}
                  value={19}
                  label={t('uiComponents.statItem.totalAlerts', 'Total alerts')}
                />
                <StatItem
                  icon={<Users className="h-4 w-4 text-chart-1" />}
                  value={493}
                  label={t('uiComponents.statItem.personnel', 'Personnel')}
                />
                <StatItem value={80} label={t('uiComponents.statItem.noIcon', 'No icon')} />
              </div>
            </FloatingPanel>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.badge.title', 'Badge')}
            description={t(
              'uiComponents.badge.description',
              'Status/label chips in every color variant.',
            )}
          >
            <Badge variant="primary">{t('uiComponents.badge.primary', 'Primary')}</Badge>
            <Badge variant="secondary">{t('uiComponents.badge.secondary', 'Secondary')}</Badge>
            <Badge variant="success">{t('uiComponents.badge.success', 'Success')}</Badge>
            <Badge variant="destructive">
              {t('uiComponents.badge.destructive', 'Destructive')}
            </Badge>
            <Badge variant="outline">{t('uiComponents.badge.outline', 'Outline')}</Badge>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.divider.title', 'Divider')}
            description={t(
              'uiComponents.divider.description',
              'Horizontal and vertical separators.',
            )}
          >
            <div className="flex w-full flex-col gap-3">
              <Typography variant="body">
                {t('uiComponents.divider.above', 'Content above')}
              </Typography>
              <Divider />
              <Typography variant="body">
                {t('uiComponents.divider.below', 'Content below')}
              </Typography>
            </div>
            <div className="flex h-8 items-center gap-3">
              <Typography variant="body">{t('uiComponents.divider.left', 'Left')}</Typography>
              <Divider orientation="vertical" />
              <Typography variant="body">{t('uiComponents.divider.right', 'Right')}</Typography>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.descriptionList.title', 'Description List')}
            description={t(
              'uiComponents.descriptionList.description',
              'Read-only key/value record view - label on the leading side, value on the trailing side, rows separated by a hairline divider.',
            )}
          >
            <DescriptionList items={descriptionListItems} className="w-full max-w-lg" />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.brandLogo.title', 'Brand Logo')}
            description={t(
              'uiComponents.brandLogo.description',
              'Light and dark contrast variants.',
            )}
          >
            <div className="flex flex-col items-center gap-2 rounded-md bg-white p-4">
              <BrandLogo mode="light" className="h-8" />
              {/* Fixed dark text, not Typography's default theme-flipping text-muted-foreground
                  - this panel is deliberately always-white regardless of app theme (to show the
                  light logo variant), so in the app's dark theme (the default) muted-foreground
                  resolves to a near-white color meant for a dark background and becomes
                  unreadable here. Mirrors the dark panel below overriding it with text-white/70
                  for the same reason in the opposite direction. */}
              <Typography variant="hint" className="text-black/70">
                {t('uiComponents.brandLogo.light', 'Light background')}
              </Typography>
            </div>
            <div className="flex flex-col items-center gap-2 rounded-md bg-[var(--brand-primary)] p-4">
              <BrandLogo mode="dark" className="h-8" />
              <Typography variant="hint" className="text-white/70">
                {t('uiComponents.brandLogo.dark', 'Dark background')}
              </Typography>
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.brandPulseRail.title', 'Brand Pulse Rail')}
            description={t(
              'uiComponents.brandPulseRail.description',
              'A heartbeat-pulsing vitronic logo that rolls a rail of actions out toward the reading end, capped by the enforcement-camera icon that flashes once the rail is fully open.',
            )}
          >
            {/* Unlike the fixed-color Brand Logo panels above (deliberately showing both
                contrast variants side by side), this component is theme-aware end to end - its
                own chrome (trigger circle, item pills) already resolves from --card/--primary/
                --border, so it must be demoed against the real ambient theme via useTheme()
                rather than a hardcoded dark panel, or the BrandLogo mode and the trigger's own
                --card background fall out of sync (e.g. mode="dark" - a white logo - painted on
                a light-theme --card circle, which is white too, is invisible). */}
            <div className="rounded-md bg-muted p-6">
              <BrandPulseRail
                mode={mode}
                triggerLabel={t('uiComponents.brandPulseRail.trigger', 'Open quick actions')}
                railLabel={t('uiComponents.brandPulseRail.rail', 'Quick actions')}
                cameraLabel={t('uiComponents.brandPulseRail.camera', 'Enforcement camera')}
                items={brandPulseRailItems}
              />
            </div>
          </ShowcaseSection>
        </TabsContent>

        <TabsContent value="forms" className="flex flex-col gap-4">
          <ShowcaseSection
            title={t('uiComponents.buttons.title', 'Button')}
            description={t('uiComponents.buttons.description', 'All variants and sizes.')}
          >
            <Button variant="primary">{t('uiComponents.buttons.primary', 'Primary')}</Button>
            <Button variant="secondary">{t('uiComponents.buttons.secondary', 'Secondary')}</Button>
            <Button variant="outline">{t('uiComponents.buttons.outline', 'Outline')}</Button>
            <Button variant="ghost">{t('uiComponents.buttons.ghost', 'Ghost')}</Button>
            <Button variant="destructive">
              {t('uiComponents.buttons.destructive', 'Destructive')}
            </Button>
            <Button variant="success">{t('uiComponents.buttons.success', 'Success')}</Button>
            <Button variant="link">{t('uiComponents.buttons.link', 'Link')}</Button>
            <Divider orientation="vertical" className="h-8" />
            <Button size="sm">{t('uiComponents.buttons.small', 'Small')}</Button>
            <Button size="md">{t('uiComponents.buttons.medium', 'Medium')}</Button>
            <Button size="lg">{t('uiComponents.buttons.large', 'Large')}</Button>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.iconButton.title', 'Icon Button')}
            description={t(
              'uiComponents.iconButton.description',
              'Icon-only button in three sizes.',
            )}
          >
            <IconButton
              size="sm"
              aria-label={t('uiComponents.iconButton.settingsLabel', 'Settings')}
            >
              <Settings />
            </IconButton>
            <IconButton
              size="md"
              aria-label={t('uiComponents.iconButton.settingsLabel', 'Settings')}
            >
              <Settings />
            </IconButton>
            <IconButton
              size="lg"
              aria-label={t('uiComponents.iconButton.settingsLabel', 'Settings')}
            >
              <Settings />
            </IconButton>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.inputs.title', 'Input')}
            description={t(
              'uiComponents.inputs.description',
              'Text input, including invalid and disabled states.',
            )}
          >
            <div className="flex flex-col gap-3">
              <Input
                placeholder={t('uiComponents.inputs.defaultPlaceholder', 'Type here...')}
                className="w-56"
              />
              <div>
                <Input
                  invalid
                  placeholder={t(
                    'uiComponents.inputs.invalidPlaceholder',
                    'This field has an error',
                  )}
                  className="w-56"
                />
                <Typography variant="hint" className="mt-1 text-destructive">
                  {t('uiComponents.inputs.invalidHint', 'This field is required.')}
                </Typography>
              </div>
              <Input
                disabled
                placeholder={t('uiComponents.inputs.disabledPlaceholder', 'Disabled')}
                className="w-56"
              />
            </div>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.passwordInput.title', 'Password input')}
            description={t(
              'uiComponents.passwordInput.description',
              'A password field with a show/hide toggle.',
            )}
          >
            <PasswordInput
              placeholder={t('uiComponents.passwordInput.placeholder', 'Enter password')}
              autoComplete="new-password"
              containerClassName="w-56"
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.radioGroup.title', 'Radio group')}
            description={t(
              'uiComponents.radioGroup.description',
              'A group of mutually-exclusive options.',
            )}
          >
            <RadioGroup
              name="plan"
              value={plan}
              onValueChange={setPlan}
              aria-label={t('uiComponents.radioGroup.title', 'Radio group')}
            >
              <RadioGroupItem value="basic" id="plan-basic">
                {t('uiComponents.radioGroup.basic', 'Basic')}
              </RadioGroupItem>
              <RadioGroupItem value="pro" id="plan-pro">
                {t('uiComponents.radioGroup.pro', 'Pro')}
              </RadioGroupItem>
              <RadioGroupItem value="enterprise" id="plan-enterprise" disabled>
                {t('uiComponents.radioGroup.enterprise', 'Enterprise (disabled)')}
              </RadioGroupItem>
            </RadioGroup>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.stepper.title', 'Stepper')}
            description={t(
              'uiComponents.stepper.description',
              'A horizontal step-progress indicator for a status pipeline.',
            )}
          >
            <Stepper
              pipeline={['draft', 'review', 'approved', 'published']}
              current="review"
              labelFor={(step: string) => step.charAt(0).toUpperCase() + step.slice(1)}
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.scrollStrip.title', 'Scroll strip')}
            description={t(
              'uiComponents.scrollStrip.description',
              'A horizontal, scroll-snap strip of cards with prev/next arrows and page dots.',
            )}
          >
            <ScrollStrip
              previousLabel={t('uiComponents.scrollStrip.previous', 'Previous')}
              nextLabel={t('uiComponents.scrollStrip.next', 'Next')}
              renderPageLabel={(current, total) =>
                t('uiComponents.scrollStrip.pageLabel', 'Page {{current}} of {{total}}', {
                  current,
                  total,
                })
              }
              className="w-full max-w-sm"
            >
              {Array.from({ length: 8 }, (_, index) => (
                <Card key={index} className="w-32">
                  <CardContent className="flex h-20 items-center justify-center pt-6">
                    <Typography variant="label">{index + 1}</Typography>
                  </CardContent>
                </Card>
              ))}
            </ScrollStrip>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.photoLightbox.title', 'Photo lightbox')}
            description={t(
              'uiComponents.photoLightbox.description',
              'Clickable photo thumbnails that open a larger view with Previous/Next navigation.',
            )}
          >
            <PhotoLightbox images={photoLightboxImages} />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.textarea.title', 'Textarea')}
            description={t('uiComponents.textarea.description', 'Multi-line text input.')}
          >
            <Textarea
              placeholder={t('uiComponents.textarea.placeholder', 'Write a longer note...')}
              className="w-72"
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.select.title', 'Select')}
            description={t('uiComponents.select.description', 'Dropdown selection (Radix Select).')}
          >
            <Select defaultValue="a">
              <SelectTrigger className="w-56">
                <SelectValue
                  placeholder={t('uiComponents.select.placeholder', 'Choose an option')}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="a">{t('uiComponents.select.optionA', 'Option A')}</SelectItem>
                <SelectItem value="b">{t('uiComponents.select.optionB', 'Option B')}</SelectItem>
                <SelectItem value="c">{t('uiComponents.select.optionC', 'Option C')}</SelectItem>
              </SelectContent>
            </Select>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.combobox.title', 'Combobox')}
            description={t(
              'uiComponents.combobox.description',
              'Searchable single-select dropdown - 1,000 customers, filter by typing.',
            )}
          >
            <Combobox
              options={comboboxOptions}
              value={selectedCustomer}
              onChange={setSelectedCustomer}
              clearable
              className="w-64"
              labels={{
                placeholder: t('uiComponents.combobox.placeholder', 'Select a customer...'),
                searchPlaceholder: t(
                  'uiComponents.combobox.searchPlaceholder',
                  'Search customers...',
                ),
                noResults: t('uiComponents.combobox.noResults', 'No customers found.'),
                clear: t('uiComponents.combobox.clear', 'Clear selection'),
              }}
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.treeSelect.title', 'Tree Select')}
            description={t(
              'uiComponents.treeSelect.description',
              'Searchable, virtualized multi-select - 25,000 items (500 main components x 50 sub-components each). Selecting a main component selects all of its sub-components.',
            )}
          >
            <TreeSelect
              nodes={componentTree}
              value={selectedComponents}
              onChange={setSelectedComponents}
              className="w-72"
              labels={{
                placeholder: t('uiComponents.treeSelect.placeholder', 'Select components...'),
                searchPlaceholder: t(
                  'uiComponents.treeSelect.searchPlaceholder',
                  'Search components...',
                ),
                noResults: t('uiComponents.treeSelect.noResults', 'No components found.'),
                selectedCount: (count) =>
                  t('uiComponents.treeSelect.selectedCount', '{{count}} selected', { count }),
                clear: t('uiComponents.treeSelect.clear', 'Clear'),
              }}
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.datePicker.title', 'Date Picker')}
            description={t(
              'uiComponents.datePicker.description',
              'Calendar popover for picking a single date.',
            )}
          >
            <DatePicker
              value={date}
              onChange={setDate}
              placeholder={t('uiComponents.datePicker.placeholder', 'Pick a date')}
              className="w-56"
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.dateTimePicker.title', 'Date Time Picker')}
            description={t(
              'uiComponents.dateTimePicker.description',
              'Calendar popover for picking a single date and time.',
            )}
          >
            <DateTimePicker
              value={dateTime}
              onChange={setDateTime}
              className="w-64"
              labels={{
                placeholder: t('uiComponents.dateTimePicker.placeholder', 'Pick a date & time'),
                hour: t('uiComponents.dateTimePicker.hour', 'Hour'),
                minute: t('uiComponents.dateTimePicker.minute', 'Minute'),
              }}
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.dateTimeRangePicker.title', 'Date Time Range Picker')}
            description={t(
              'uiComponents.dateTimeRangePicker.description',
              'Calendar popover for picking a From/To date and time range.',
            )}
          >
            <DateTimeRangePicker
              value={dateTimeRange}
              onChange={setDateTimeRange}
              className="w-72"
              labels={{
                placeholder: t(
                  'uiComponents.dateTimeRangePicker.placeholder',
                  'Pick a date & time range',
                ),
                from: t('uiComponents.dateTimeRangePicker.from', 'From'),
                to: t('uiComponents.dateTimeRangePicker.to', 'To'),
                hour: t('uiComponents.dateTimeRangePicker.hour', 'Hour'),
                minute: t('uiComponents.dateTimeRangePicker.minute', 'Minute'),
              }}
            />
          </ShowcaseSection>
        </TabsContent>

        <TabsContent value="overlays" className="flex flex-col gap-4">
          <ShowcaseSection
            title={t('uiComponents.dialog.title', 'Dialog')}
            description={t(
              'uiComponents.dialog.description',
              'Modal dialog with focus trap and scroll lock.',
            )}
          >
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">{t('uiComponents.dialog.trigger', 'Open dialog')}</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{t('uiComponents.dialog.heading', 'Confirm action')}</DialogTitle>
                  <DialogDescription>
                    {t(
                      'uiComponents.dialog.body',
                      'Are you sure you want to continue? This is just a showcase - nothing will actually happen.',
                    )}
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline">{t('uiComponents.dialog.cancel', 'Cancel')}</Button>
                  <Button variant="primary">{t('uiComponents.dialog.confirm', 'Confirm')}</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.sheet.title', 'Sheet')}
            description={t(
              'uiComponents.sheet.description',
              'Edge-anchored slide-in drawer, used for the mobile nav.',
            )}
          >
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline">{t('uiComponents.sheet.trigger', 'Open sheet')}</Button>
              </SheetTrigger>
              <SheetContent>
                <Typography variant="title">
                  {t('uiComponents.sheet.heading', 'Panel title')}
                </Typography>
                <Typography variant="body">
                  {t(
                    'uiComponents.sheet.body',
                    'Any content can live in here - filters, notifications, or a mobile nav.',
                  )}
                </Typography>
              </SheetContent>
            </Sheet>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.popover.title', 'Popover')}
            description={t('uiComponents.popover.description', 'Anchored floating panel.')}
          >
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline">
                  {t('uiComponents.popover.trigger', 'Open popover')}
                </Button>
              </PopoverTrigger>
              <PopoverContent>
                <Typography variant="body">
                  {t(
                    'uiComponents.popover.body',
                    'Popovers are great for small, contextual pieces of content.',
                  )}
                </Typography>
              </PopoverContent>
            </Popover>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.tooltip.title', 'Tooltip')}
            description={t('uiComponents.tooltip.description', 'Hover hint, shown on hover/focus.')}
          >
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline">{t('uiComponents.tooltip.trigger', 'Hover me')}</Button>
              </TooltipTrigger>
              <TooltipContent>
                {t('uiComponents.tooltip.content', 'This is a tooltip')}
              </TooltipContent>
            </Tooltip>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.dropdownMenu.title', 'Dropdown Menu')}
            description={t(
              'uiComponents.dropdownMenu.description',
              'Contextual action menu with checkbox and radio items.',
            )}
          >
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  {t('uiComponents.dropdownMenu.trigger', 'Actions')}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>
                  {t('uiComponents.dropdownMenu.label', 'My Account')}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem
                  checked={notifications}
                  onCheckedChange={setNotifications}
                >
                  {t('uiComponents.dropdownMenu.showNotifications', 'Show notifications')}
                </DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={themeChoice} onValueChange={setThemeChoice}>
                  <DropdownMenuRadioItem value="light">
                    {t('uiComponents.dropdownMenu.themeLight', 'Light')}
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem value="dark">
                    {t('uiComponents.dropdownMenu.themeDark', 'Dark')}
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.collapsible.title', 'Collapsible')}
            description={t(
              'uiComponents.collapsible.description',
              'Expand/collapse a content panel.',
            )}
          >
            <Collapsible className="w-full">
              <CollapsibleTrigger asChild>
                <Button variant="outline">
                  {t('uiComponents.collapsible.trigger', 'Toggle details')}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <Typography variant="body" className="pt-2">
                  {t(
                    'uiComponents.collapsible.body',
                    'This content expands and collapses with an animated height transition.',
                  )}
                </Typography>
              </CollapsibleContent>
            </Collapsible>
          </ShowcaseSection>
        </TabsContent>

        <TabsContent value="feedback" className="flex flex-col gap-4">
          <ShowcaseSection
            title={t('uiComponents.spinner.title', 'Spinner')}
            description={t('uiComponents.spinner.description', 'Loading indicator in a few sizes.')}
          >
            <Spinner size={16} />
            <Spinner size={24} />
            <Spinner size={32} />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.skeleton.title', 'Skeleton')}
            description={t('uiComponents.skeleton.description', 'Loading placeholder blocks.')}
          >
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
            <Skeleton className="size-10 rounded-full" />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.avatar.title', 'Avatar')}
            description={t('uiComponents.avatar.description', 'User avatar with image fallback.')}
          >
            <Avatar>
              <AvatarFallback>JD</AvatarFallback>
            </Avatar>
            <Avatar className="size-14">
              <AvatarFallback>AB</AvatarFallback>
            </Avatar>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.toast.title', 'Toast')}
            description={t('uiComponents.toast.description', 'Transient notifications (sonner).')}
          >
            <Button
              variant="outline"
              onClick={() =>
                toast(t('uiComponents.toast.message', 'This is a toast notification.'))
              }
            >
              {t('uiComponents.toast.trigger', 'Show toast')}
            </Button>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.dynamicIcon.title', 'Dynamic Icon')}
            description={t(
              'uiComponents.dynamicIcon.description',
              'Lazily-loaded lucide icons by name - used for the menu-driven nav icons.',
            )}
          >
            <DynamicIcon name="bell" />
            <DynamicIcon name="user" />
            <DynamicIcon name="shield-check" />
            <DynamicIcon name="component" />
          </ShowcaseSection>
        </TabsContent>

        <TabsContent value="table">
          <ShowcaseSection
            title={t('uiComponents.table.title', 'Data Table')}
            description={t(
              'uiComponents.table.description',
              'Virtualized, paginated, sortable table with per-column filtering and CSV export. Rows update live every few seconds - watch the Value column.',
            )}
          >
            <DataTable
              columns={columns}
              data={devices}
              getRowId={(row) => row.id}
              pagination={pagination}
              onPaginationChange={setPagination}
              sorting={sorting}
              onSortingChange={setSorting}
              enableColumnFilters
              columnFilters={columnFilters}
              onColumnFiltersChange={setColumnFilters}
              enableExport
              exportFileName="devices"
              className="w-full"
              labels={{
                rowsPerPage: t('uiComponents.table.rowsPerPage', 'Rows per page'),
                previousPage: t('uiComponents.table.previousPage', 'Previous page'),
                nextPage: t('uiComponents.table.nextPage', 'Next page'),
                noResults: t('uiComponents.table.noResults', 'No results.'),
                filterPlaceholder: t('uiComponents.table.filterPlaceholder', 'Filter…'),
                clearFilter: t('uiComponents.table.clearFilter', 'All'),
                export: t('uiComponents.table.export', 'Export'),
                pageInfo: (page, pageCount) =>
                  t('uiComponents.table.pageInfo', 'Page {{page}} of {{pageCount}}', {
                    page,
                    pageCount,
                  }),
                showingInfo: (start, end, total) =>
                  t('uiComponents.table.showingInfo', 'Showing {{start}}-{{end}} of {{total}}', {
                    start,
                    end,
                    total,
                  }),
              }}
            />
          </ShowcaseSection>
        </TabsContent>

        <TabsContent value="charts" className="flex flex-col gap-4">
          <ShowcaseSection
            title={t('uiComponents.charts.lineChart.title', 'Line Chart')}
            description={t(
              'uiComponents.charts.lineChart.description',
              'Trend over time - multiple series, each with its own categorical color, legend, and hover tooltip.',
            )}
          >
            <LineChart
              data={lineChartData}
              categoryKey="month"
              series={lineChartConfig}
              className="aspect-auto h-72"
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.charts.barChart.title', 'Bar Chart')}
            description={t(
              'uiComponents.charts.barChart.description',
              "Violations by type - a single series across nominal categories takes one color (bar length already encodes the value, so category isn't re-colored).",
            )}
          >
            <GroupedBarChart
              data={barChartRows}
              categoryKey="type"
              series={barChartConfig}
              className="aspect-auto h-72"
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.charts.pieChart.title', 'Pie Chart')}
            description={t(
              'uiComponents.charts.pieChart.description',
              'Composition - each slice is a separate nominal category, so each takes its own categorical color plus a legend.',
            )}
          >
            <PieChart
              data={pieChartData}
              nameKey="type"
              valueKey="count"
              slices={pieChartConfig}
              donut
              className="aspect-auto h-72"
            />
          </ShowcaseSection>
        </TabsContent>

        <TabsContent value="maps" className="flex flex-col gap-4">
          <ShowcaseSection
            title={t('uiComponents.maps.leafletMap.title', 'Map')}
            description={t(
              'uiComponents.maps.leafletMap.description',
              'Generic 2D map primitive (Leaflet) - device markers and popups composed as children; offline-capable tile source, no GPU dependency.',
            )}
          >
            <LeafletMap
              center={sampleDeviceMarkers[0].position}
              zoom={13}
              tileUrl={env.mapTileUrl}
              attribution={env.mapAttribution}
              className="h-72 w-full rounded-md"
            >
              {sampleDeviceMarkers.map((marker) => (
                <LeafletMarker key={marker.id} position={marker.position}>
                  <LeafletPopup>
                    {t(`uiComponents.maps.leafletMap.${marker.labelKey}`, marker.labelKey)}
                  </LeafletPopup>
                </LeafletMarker>
              ))}
            </LeafletMap>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.maps.map3d.title', '3D Map (optional)')}
            description={t(
              'uiComponents.maps.map3d.description',
              "MapLibre GL JS tilted-camera layer - only offered where WebGL is supported and renders nothing otherwise. Building extrusion needs vector data most dark sites won't have, so this demo uses a plain pitched raster style instead.",
            )}
          >
            <Map3D
              longitude={sampleDeviceMarkers[0].position[1]}
              latitude={sampleDeviceMarkers[0].position[0]}
              zoom={13}
              mapStyle={demoMapLibreStyle}
              className="h-72 w-full rounded-md"
              fallback={
                <Typography variant="hint">
                  {t(
                    'uiComponents.maps.map3d.unsupported',
                    "3D map unavailable - WebGL isn't supported in this browser/environment.",
                  )}
                </Typography>
              }
            />
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.maps.darkMap.title', 'Dark Map')}
            description={t(
              'uiComponents.maps.darkMap.description',
              'The `dark` prop applies a CSS filter over the same tile source (ported from the legacy RRM.Web app) - no separate dark tile provider, so it stays offline-capable.',
            )}
          >
            <LeafletMap
              center={sampleDeviceMarkers[0].position}
              zoom={13}
              tileUrl={env.mapTileUrl}
              attribution={env.mapAttribution}
              dark
              className="h-72 w-full rounded-md"
            >
              {sampleDeviceMarkers.map((marker) => (
                <LeafletMarker key={marker.id} position={marker.position}>
                  <LeafletPopup>
                    {t(`uiComponents.maps.leafletMap.${marker.labelKey}`, marker.labelKey)}
                  </LeafletPopup>
                </LeafletMarker>
              ))}
            </LeafletMap>
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.maps.esriDynamic.title', 'Esri Dynamic Map Layer')}
            description={t(
              'uiComponents.maps.esriDynamic.description',
              "react-esri-leaflet's DynamicMapLayer composed as a Map child - renders an ArcGIS Server MapService (VITE_MAP_ESRI_DYNAMIC_URL, typically the customer's on-prem server, which stays dark-site-safe) over the same base tiles. The public Esri sample service used by default is dev/demo-only.",
            )}
          >
            {env.mapEsriDynamicUrl ? (
              <LeafletMap
                center={esriDemoCenter}
                zoom={4}
                tileUrl={env.mapTileUrl}
                attribution={env.mapAttribution}
                className="h-72 w-full rounded-md"
              >
                <DynamicMapLayer url={env.mapEsriDynamicUrl} />
              </LeafletMap>
            ) : (
              <Typography variant="hint">
                {t(
                  'uiComponents.maps.esriDynamic.notConfigured',
                  'Set VITE_MAP_ESRI_DYNAMIC_URL to an ArcGIS Server MapService URL to enable this demo.',
                )}
              </Typography>
            )}
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.maps.map3dDark.title', 'Dark 3D Map with real buildings')}
            description={t(
              'uiComponents.maps.map3dDark.description',
              "Ported from the legacy RRM.Web app's dark MapLibre style, including real building-height extrusion (e.g. Burj Khalifa). Requires an online Mapbox access token (VITE_MAPBOX_ACCESS_TOKEN) - this is a sales-demo capability, not something dark sites can rely on.",
            )}
          >
            {mapboxDarkStyle ? (
              <Map3D
                longitude={burjKhalifaPosition[1]}
                latitude={burjKhalifaPosition[0]}
                zoom={16}
                pitch={60}
                bearing={-20}
                mapStyle={mapboxDarkStyle}
                transformRequest={mapboxTransformRequest}
                className="h-72 w-full rounded-md"
                fallback={
                  <Typography variant="hint">
                    {t(
                      'uiComponents.maps.map3d.unsupported',
                      "3D map unavailable - WebGL isn't supported in this browser/environment.",
                    )}
                  </Typography>
                }
              />
            ) : (
              <Typography variant="hint">
                {t(
                  'uiComponents.maps.map3dDark.notConfigured',
                  'Set VITE_MAPBOX_ACCESS_TOKEN in a gitignored .env.local to enable this demo.',
                )}
              </Typography>
            )}
          </ShowcaseSection>

          <ShowcaseSection
            title={t('uiComponents.maps.map3dLight.title', 'Light 3D Map with real buildings')}
            description={t(
              'uiComponents.maps.map3dLight.description',
              'Same real building-height extrusion as the dark 3D map, in a light-theme palette - there is no legacy style to port this from, it was built fresh for parity with the dark version. Requires an online Mapbox access token (VITE_MAPBOX_ACCESS_TOKEN) - this is a sales-demo capability, not something dark sites can rely on.',
            )}
          >
            {mapboxLightStyle ? (
              <Map3D
                longitude={burjKhalifaPosition[1]}
                latitude={burjKhalifaPosition[0]}
                zoom={16}
                pitch={60}
                bearing={-20}
                mapStyle={mapboxLightStyle}
                transformRequest={mapboxTransformRequest}
                className="h-72 w-full rounded-md"
                fallback={
                  <Typography variant="hint">
                    {t(
                      'uiComponents.maps.map3d.unsupported',
                      "3D map unavailable - WebGL isn't supported in this browser/environment.",
                    )}
                  </Typography>
                }
              />
            ) : (
              <Typography variant="hint">
                {t(
                  'uiComponents.maps.map3dDark.notConfigured',
                  'Set VITE_MAPBOX_ACCESS_TOKEN in a gitignored .env.local to enable this demo.',
                )}
              </Typography>
            )}
          </ShowcaseSection>
        </TabsContent>
      </Tabs>
    </div>
  )
}
