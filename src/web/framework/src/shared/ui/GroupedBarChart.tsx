import { barChartOption } from './barChartOption'
import { formatChartValue, type ChartConfig, type ChartValueFormatter } from './chartCore'
import { ChartSurface } from './ChartSurface'

export interface GroupedBarChartProps {
  readonly data: readonly Record<string, string | number>[]
  /** The category axis' field, e.g. a month. */
  readonly categoryKey: string
  /** One bar per entry in every category, side by side in this order - label and colour (a theme
   * token). A single entry draws one bar per category and no legend. */
  readonly series: ChartConfig
  /** Formats the values on the value axis, in the tooltip and on the bars (e.g. `1.2M`, `2.4 s`). */
  readonly valueFormatter?: ChartValueFormatter
  /** Prints each bar's value above it - for a few bars whose exact value matters. */
  readonly showValues?: boolean
  /** Sizes the chart (default 16:9 of its width), e.g. `aspect-auto h-80`. */
  readonly className?: string
}

/**
 * Values per category as bars side by side - e.g. processed / pending / failed records per month,
 * or one year's bar per quarter. Drawn with ECharts (`ChartSurface`): fills its container on every
 * screen, square bars, text on the type scale, the value axis on the start side in both directions.
 */
export function GroupedBarChart({
  data,
  categoryKey,
  series,
  valueFormatter = formatChartValue,
  showValues = false,
  className,
}: Readonly<GroupedBarChartProps>) {
  return (
    <ChartSurface
      className={className}
      build={(env) =>
        barChartOption(
          { data, categoryKey, series, valueFormatter, stacked: false, showValues },
          env,
        )
      }
    />
  )
}
