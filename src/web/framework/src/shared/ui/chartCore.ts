/**
 * The shared base of the ECharts charts (`GroupedBarChart`, `StackedBarChart`, `HorizontalBarChart`,
 * `LineChart`, `PieChart`, `GaugeChart`, `SankeyChart`, `HeatmapChart`): their config type, value formatting, and the theme-aware pieces of an
 * ECharts option (text, axes, tooltip, legend). Internal to `shared/ui` - applications use the chart
 * components and never build an ECharts option themselves.
 */

/** One series (or pie slice) of a chart, keyed by its data field: its label and its colour. */
export interface ChartSeriesConfig {
  /** Shown in the legend and the tooltip. */
  readonly label?: string
  /** A theme token, e.g. `var(--chart-processed)`. Without one, the next `--chart-1…8` slot. */
  readonly color?: string
}

export type ChartConfig = Record<string, ChartSeriesConfig>

/** Turns a chart value into its text - the value axis, the tooltip and the labels. */
export type ChartValueFormatter = (value: number) => string

export const formatChartValue: ChartValueFormatter = (value) => String(value)

/** A value through `format` when it is a number, as is when it is text, empty otherwise. */
export function formatIfNumber(value: unknown, format: ChartValueFormatter): string {
  if (typeof value === 'number') return format(value)
  return typeof value === 'string' ? value : ''
}

/**
 * A chart text as one right-to-left run when the page is RTL. The chart surface is laid out left to
 * right (see `ChartSurface`), so without this a text mixing Arabic words and numbers ("14 مليون · 48%")
 * would be reordered; isolated (RLI … PDI), it keeps its own order wherever ECharts places it.
 */
export function isolateText(text: string, isRtl: boolean): string {
  return isRtl ? `⁧${text}⁩` : text
}

/** The categorical slots in theme.css (`--chart-1` … `--chart-8`). */
const CHART_SLOT_COUNT = 8

/** A series' colour: its own token, or the slot for its position. */
export function seriesColor(config: ChartConfig, key: string, index: number): string {
  return config[key]?.color ?? `var(--chart-${(index % CHART_SLOT_COUNT) + 1})`
}

/** Everything about the page a chart's option depends on, read from the chart's own element. */
export interface ChartEnv {
  readonly isRtl: boolean
  /** The chart box's width in px - for labels that must fit a column. */
  readonly width: number
  /** The chart text's size in px - the type scale's `text-xs` step, so it grows on wall screens. */
  readonly fontSize: number
  readonly fontFamily: string
  /** A colour (a `var(--token)` or a plain value) as the value ECharts can paint with. */
  readonly color: (value: string) => string
}

const VAR_REFERENCE = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/

/**
 * Reads a theme colour for ECharts, which paints SVG attributes and can't resolve `var(--x)` itself.
 * The token is read from `element`, so a theme switch or a branding override is picked up on the
 * next render; an unknown token falls back to its `var()` fallback, then to the value as written.
 */
export function resolveColor(value: string, element: Element): string {
  const match = VAR_REFERENCE.exec(value.trim())
  if (!match?.[1]) return value
  const resolved = getComputedStyle(element).getPropertyValue(match[1]).trim()
  return resolved || match[2]?.trim() || value
}

/** The page facts for a chart in `element`. */
export function readChartEnv(element: HTMLElement, isRtl: boolean): ChartEnv {
  const style = getComputedStyle(element)
  return {
    isRtl,
    width: element.clientWidth,
    fontSize: Number.parseFloat(style.fontSize) || 16,
    fontFamily: style.fontFamily || 'sans-serif',
    color: (value) => resolveColor(value, element),
  }
}

/** Chart text in the page's font, size and muted colour. */
export function textStyle(env: ChartEnv) {
  return {
    fontFamily: env.fontFamily,
    fontSize: env.fontSize,
    color: env.color('var(--muted-foreground)'),
  }
}

/** A value axis: no axis line or ticks, a horizontal grid line per step in the border colour. */
export function valueAxisStyle(env: ChartEnv, format: ChartValueFormatter) {
  return {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      ...textStyle(env),
      formatter: (value: number) => isolateText(format(value), env.isRtl),
    },
    splitLine: { lineStyle: { color: env.color('var(--border)') } },
  }
}

/** A category needs about this many characters' room before every name is shown. */
const MIN_LABEL_EMS = 4

/**
 * A category axis of `count` categories: names only, no line or ticks. When each category has
 * room for a short word, every name shows, wrapped to its own slot (6 workflows on a laptop);
 * otherwise ECharts thins the names so none collide (24 hours on a phone).
 */
export function categoryAxisStyle(env: ChartEnv, count: number) {
  const slot = env.width / Math.max(count, 1)
  const everyName = slot >= env.fontSize * MIN_LABEL_EMS
  return {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      ...textStyle(env),
      ...(everyName
        ? { interval: 0, width: Math.floor(slot - env.fontSize / 2), overflow: 'break' as const }
        : { hideOverlap: true }),
      formatter: (value: string) => isolateText(value, env.isRtl),
    },
  }
}

/**
 * The tooltip, styled like the framework's popups (square, outlined, surface/elevated). It is HTML,
 * so it follows the page's reading direction, unlike the chart surface.
 */
export function tooltipStyle(env: ChartEnv, format: ChartValueFormatter, trigger: 'axis' | 'item') {
  return {
    trigger,
    confine: true,
    axisPointer: { type: 'shadow' as const, shadowStyle: { color: env.color('var(--muted)') } },
    backgroundColor: env.color('var(--popover)'),
    borderColor: env.color('var(--border)'),
    borderWidth: 1,
    padding: [8, 12],
    textStyle: { ...textStyle(env), color: env.color('var(--popover-foreground)') },
    valueFormatter: (value: unknown) => formatIfNumber(value, format),
    extraCssText: `border-radius: 0; box-shadow: none; direction: ${env.isRtl ? 'rtl' : 'ltr'};`,
  }
}

/** The legend under the chart: square keys, in the series' own order. */
export function legendStyle(env: ChartEnv, names: readonly string[]) {
  return {
    bottom: 0,
    icon: 'rect',
    itemWidth: 10,
    itemHeight: 10,
    itemGap: 16,
    data: [...names],
    textStyle: textStyle(env),
    formatter: (name: string) => isolateText(name, env.isRtl),
  }
}

/** Room around the plot: the axis labels are kept inside, the legend gets the bottom strip. */
export function gridStyle(env: ChartEnv, { legend, top = 8 }: { legend: boolean; top?: number }) {
  return {
    containLabel: true,
    top,
    left: 4,
    right: 4,
    bottom: legend ? env.fontSize * 2 : 4,
  }
}
