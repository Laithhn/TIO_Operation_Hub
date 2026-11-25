import {
  formatChartValue,
  isolateText,
  seriesColor,
  textStyle,
  tooltipStyle,
  type ChartConfig,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'
import { ChartSurface } from './ChartSurface'
import { cn } from '@/shared/lib'

/** Each row's height, bar plus gap, so the chart grows with its rows instead of an aspect ratio. */
const ROW_HEIGHT_REM = 2.25
/** Room per character of the longest value label, after the bars (ECharts margins are px). */
const LABEL_CHAR_EM = 0.6

export interface HorizontalBarChartProps {
  readonly data: readonly Record<string, string | number>[]
  /** The field naming each row, e.g. a location. Rows are drawn top to bottom in the given order. */
  readonly categoryKey: string
  /** The bars' one series, keyed by the value field - label (tooltip) and colour (a theme token). */
  readonly series: ChartConfig
  /** Formats the value printed after each bar and in the tooltip (e.g. `1.2M`). */
  readonly valueFormatter?: ChartValueFormatter
  /** Adds each row's share of the total after its value ("1.2M · 48%"). */
  readonly showShare?: boolean
  readonly className?: string
}

/** The bar's printed value, with its share of `total` when asked for. */
function valueLabel(value: number, total: number, format: ChartValueFormatter, share: boolean) {
  if (!share) return format(value)
  const percent = total > 0 ? Math.round((value / total) * 100) : 0
  return `${format(value)} · ${percent}%`
}

interface HorizontalBarInput {
  readonly data: HorizontalBarChartProps['data']
  readonly categoryKey: string
  readonly series: ChartConfig
  readonly valueFormatter: ChartValueFormatter
  readonly showShare: boolean
}

/** The ECharts option: names on the start side, bars along the inline axis, the value after each. */
function horizontalBarOption(input: HorizontalBarInput, env: ChartEnv) {
  const { data, categoryKey, series, valueFormatter, showShare } = input
  const valueKey = Object.keys(series)[0] ?? 'value'
  const values = data.map((row) => Number(row[valueKey] ?? 0))
  const total = values.reduce((sum, value) => sum + value, 0)
  const labels = values.map((value) => valueLabel(value, total, valueFormatter, showShare))
  // the value labels sit after the bars, outside the plot - reserve room for the longest
  const longest = Math.max(0, ...labels.map((label) => label.length))
  const labelSpace = Math.ceil(longest * LABEL_CHAR_EM * env.fontSize) + env.fontSize
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    grid: {
      containLabel: true,
      top: 4,
      bottom: 4,
      left: env.isRtl ? labelSpace : 4,
      right: env.isRtl ? 4 : labelSpace,
    },
    xAxis: { type: 'value', show: false, inverse: env.isRtl },
    yAxis: {
      type: 'category',
      // top to bottom in the data's order (a category y axis otherwise starts at the bottom)
      inverse: true,
      position: env.isRtl ? 'right' : 'left',
      data: data.map((row) => String(row[categoryKey] ?? '')),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        ...textStyle(env),
        formatter: (name: string) => isolateText(name, env.isRtl),
      },
    },
    tooltip: tooltipStyle(env, valueFormatter, 'axis'),
    series: [
      {
        type: 'bar',
        name: series[valueKey]?.label ?? valueKey,
        data: values,
        barWidth: '50%',
        itemStyle: { color: env.color(seriesColor(series, valueKey, 0)) },
        label: {
          show: true,
          // past the bar's tip: on the right, or on the left when the axis is mirrored
          position: env.isRtl ? 'left' : 'right',
          fontFamily: env.fontFamily,
          fontSize: env.fontSize,
          fontWeight: 600,
          color: env.color('var(--foreground)'),
          formatter: ({ dataIndex }: { dataIndex: number }) =>
            isolateText(labels[dataIndex] ?? '', env.isRtl),
        },
      },
    ],
  }
}

/**
 * One value per named row as bars along the inline axis, the value printed after each bar - e.g.
 * records by workflow, or the top locations. Rows are labelled at the start, so long names read
 * better than under a vertical bar; the chart's height follows its row count. Mirrors in RTL.
 */
export function HorizontalBarChart({
  data,
  categoryKey,
  series,
  valueFormatter = formatChartValue,
  showShare = false,
  className,
}: Readonly<HorizontalBarChartProps>) {
  return (
    <ChartSurface
      className={cn('aspect-auto', className)}
      style={{ height: `${data.length * ROW_HEIGHT_REM + 0.5}rem` }}
      build={(env) =>
        horizontalBarOption({ data, categoryKey, series, valueFormatter, showShare }, env)
      }
    />
  )
}
