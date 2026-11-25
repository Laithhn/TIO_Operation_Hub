import {
  formatChartValue,
  legendStyle,
  seriesColor,
  textStyle,
  tooltipStyle,
  type ChartConfig,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'
import { ChartSurface } from './ChartSurface'

export interface PieChartProps {
  readonly data: readonly Record<string, string | number>[]
  /** The field naming each slice - its value is the slice's key in `slices`. */
  readonly nameKey: string
  /** The field holding each slice's size. */
  readonly valueKey: string
  /** Each slice's label and colour (a theme token), keyed by its name. */
  readonly slices: ChartConfig
  /** Formats the slice values in the tooltip (e.g. `42%`). */
  readonly valueFormatter?: ChartValueFormatter
  /** A ring instead of a full disc. */
  readonly donut?: boolean
  /** The legend under the chart (default on). Leave it out only when the page lists every slice
   * with its colour next to the chart. */
  readonly legend?: boolean
  /** Sizes the chart (default 16:9 of its width). */
  readonly className?: string
}

interface PieInput {
  readonly data: PieChartProps['data']
  readonly nameKey: string
  readonly valueKey: string
  readonly slices: ChartConfig
  readonly valueFormatter: ChartValueFormatter
  readonly donut: boolean
  readonly legend: boolean
}

function pieChartOption(input: PieInput, env: ChartEnv) {
  const { data, nameKey, valueKey, slices, valueFormatter, donut, legend } = input
  const items = data.map((row, index) => {
    const key = String(row[nameKey] ?? '')
    return {
      name: slices[key]?.label ?? key,
      value: Number(row[valueKey] ?? 0),
      itemStyle: { color: env.color(seriesColor(slices, key, index)) },
    }
  })
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    tooltip: tooltipStyle(env, valueFormatter, 'item'),
    legend: legend
      ? legendStyle(
          env,
          items.map((item) => item.name),
        )
      : { show: false },
    series: [
      {
        type: 'pie',
        radius: donut ? ['45%', '70%'] : [0, '70%'],
        center: ['50%', legend ? '45%' : '50%'],
        ...(legend ? {} : { radius: donut ? ['55%', '90%'] : [0, '90%'] }),
        data: items,
        // the legend and tooltip name each slice - no labels drawn around the disc
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: env.color('var(--card)'), borderWidth: 1 },
      },
    ],
  }
}

/**
 * Shares of a whole as a pie (or a ring) - e.g. failed records by stage. A legend names every
 * slice, so the colours never carry the meaning alone. Drawn with ECharts (`ChartSurface`).
 */
export function PieChart({
  data,
  nameKey,
  valueKey,
  slices,
  valueFormatter = formatChartValue,
  donut = false,
  legend = true,
  className,
}: Readonly<PieChartProps>) {
  return (
    <ChartSurface
      className={className}
      build={(env) =>
        pieChartOption({ data, nameKey, valueKey, slices, valueFormatter, donut, legend }, env)
      }
    />
  )
}
