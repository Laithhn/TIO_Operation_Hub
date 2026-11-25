import {
  categoryAxisStyle,
  formatChartValue,
  gridStyle,
  legendStyle,
  seriesColor,
  textStyle,
  tooltipStyle,
  valueAxisStyle,
  type ChartConfig,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'
import { ChartSurface } from './ChartSurface'

export interface LineChartProps {
  readonly data: readonly Record<string, string | number>[]
  /** The category axis' field, e.g. a week or an hour. */
  readonly categoryKey: string
  /** One line per entry - label and colour (a theme token). Several lines get a legend. */
  readonly series: ChartConfig
  /** Formats the values on the value axis and in the tooltip (e.g. `92%`, `2.4 s`). */
  readonly valueFormatter?: ChartValueFormatter
  /** Fills the area under each line with a faint tint of its colour. */
  readonly area?: boolean
  /** The value axis starts at the data's own range instead of at zero (e.g. 82-94%). */
  readonly fitValues?: boolean
  /** A sparkline: no axes or grid lines, the line filling the box, a square marker on its last
   * point only - a small trend beside a number (e.g. in a KPI card). */
  readonly sparkline?: boolean
  /** Sizes the chart (default 16:9 of its width), e.g. `aspect-auto h-72`. */
  readonly className?: string
}

const MARKER_SIZE = 7
const AREA_OPACITY = 0.15
/** A sparkline's inset - room for the last point's marker. */
const SPARK_INSET = MARKER_SIZE / 2 + 1

interface LineInput {
  readonly data: LineChartProps['data']
  readonly categoryKey: string
  readonly series: ChartConfig
  readonly valueFormatter: ChartValueFormatter
  readonly area: boolean
  readonly fitValues: boolean
  readonly sparkline: boolean
}

function lineChartOption(input: LineInput, env: ChartEnv) {
  const { data, categoryKey, series, valueFormatter, area, fitValues, sparkline } = input
  const keys = Object.keys(series)
  const names = keys.map((key) => series[key]?.label ?? key)
  const hasLegend = keys.length > 1 && !sparkline
  const last = data.length - 1
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    grid: sparkline
      ? { left: SPARK_INSET, right: SPARK_INSET, top: SPARK_INSET, bottom: 0 }
      : gridStyle(env, { legend: hasLegend }),
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.map((row) => String(row[categoryKey] ?? '')),
      inverse: env.isRtl,
      ...(sparkline ? { show: false } : categoryAxisStyle(env, data.length)),
    },
    yAxis: {
      type: 'value',
      scale: fitValues,
      position: env.isRtl ? 'right' : 'left',
      ...(sparkline ? { show: false } : valueAxisStyle(env, valueFormatter)),
    },
    tooltip: { ...tooltipStyle(env, valueFormatter, 'axis'), axisPointer: { type: 'line' } },
    ...(hasLegend && { legend: legendStyle(env, names) }),
    series: keys.map((key, index) => {
      const color = env.color(seriesColor(series, key, index))
      return {
        type: 'line',
        name: names[index],
        data: data.map((row, index) => {
          const value = Number(row[key] ?? 0)
          // a sparkline marks its last point only
          return sparkline && index === last ? { value, symbol: 'rect' } : value
        }),
        // square markers, like the design's (no rounded shapes - UI-RULES §3)
        symbol: sparkline ? 'none' : 'rect',
        symbolSize: MARKER_SIZE,
        lineStyle: { color, width: 2 },
        itemStyle: { color },
        ...(area && { areaStyle: { color, opacity: AREA_OPACITY } }),
      }
    }),
  }
}

/**
 * Values over a category axis as lines with square markers - e.g. processing efficiency per week,
 * or the average processing time per hour. Drawn with ECharts (`ChartSurface`); mirrored in RTL.
 */
export function LineChart({
  data,
  categoryKey,
  series,
  valueFormatter = formatChartValue,
  area = false,
  fitValues = false,
  sparkline = false,
  className,
}: Readonly<LineChartProps>) {
  return (
    <ChartSurface
      className={className}
      build={(env) =>
        lineChartOption(
          { data, categoryKey, series, valueFormatter, area, fitValues, sparkline },
          env,
        )
      }
    />
  )
}
