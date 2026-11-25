import { barChartOption } from './barChartOption'
import { formatChartValue, type ChartConfig, type ChartValueFormatter } from './chartCore'
import { ChartSurface } from './ChartSurface'

export interface StackedBarChartProps {
  readonly data: readonly Record<string, string | number>[]
  /** The category axis' field, e.g. a day. */
  readonly categoryKey: string
  /** One stacked series per entry, in stacking order - label and colour (a theme token). */
  readonly series: ChartConfig
  /** Formats the values on the value axis and in the tooltip. */
  readonly valueFormatter?: ChartValueFormatter
  /** Sizes the chart (default 16:9 of its width). */
  readonly className?: string
}

/**
 * Counts per category as stacked bars, with a legend and a tooltip - e.g. accepted / rejected /
 * needs-attention incidents per day. Drawn with ECharts (`ChartSurface`); square bars, axis text on
 * the type scale, mirrored in RTL.
 */
export function StackedBarChart({
  data,
  categoryKey,
  series,
  valueFormatter = formatChartValue,
  className,
}: Readonly<StackedBarChartProps>) {
  return (
    <ChartSurface
      className={className}
      build={(env) =>
        barChartOption(
          { data, categoryKey, series, valueFormatter, stacked: true, showValues: false },
          env,
        )
      }
    />
  )
}
