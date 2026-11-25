import {
  categoryAxisStyle,
  gridStyle,
  isolateText,
  legendStyle,
  seriesColor,
  textStyle,
  tooltipStyle,
  valueAxisStyle,
  type ChartConfig,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'

export interface BarChartInput {
  readonly data: readonly Record<string, string | number>[]
  readonly categoryKey: string
  readonly series: ChartConfig
  readonly valueFormatter: ChartValueFormatter
  /** Bars stacked on each other (one per category) instead of side by side. */
  readonly stacked: boolean
  /** Each bar's value printed above it. */
  readonly showValues: boolean
}

/** The ECharts option for vertical bars per category - the value axis on the start side, mirrored
 * in RTL, a legend (in series order) when there are several series. */
export function barChartOption(input: BarChartInput, env: ChartEnv) {
  const { data, categoryKey, series, valueFormatter, stacked, showValues } = input
  const keys = Object.keys(series)
  const names = keys.map((key) => series[key]?.label ?? key)
  const hasLegend = keys.length > 1
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    grid: gridStyle(env, { legend: hasLegend, top: showValues ? env.fontSize * 1.75 : 8 }),
    xAxis: {
      type: 'category',
      data: data.map((row) => String(row[categoryKey] ?? '')),
      inverse: env.isRtl,
      ...categoryAxisStyle(env, data.length),
    },
    yAxis: {
      type: 'value',
      position: env.isRtl ? 'right' : 'left',
      ...valueAxisStyle(env, valueFormatter),
    },
    tooltip: tooltipStyle(env, valueFormatter, 'axis'),
    ...(hasLegend && { legend: legendStyle(env, names) }),
    series: keys.map((key, index) => ({
      type: 'bar',
      name: names[index],
      data: data.map((row) => Number(row[key] ?? 0)),
      itemStyle: { color: env.color(seriesColor(series, key, index)) },
      barGap: '10%',
      ...(stacked && { stack: 'total' }),
      ...(showValues && {
        label: {
          show: true,
          position: 'top',
          fontFamily: env.fontFamily,
          fontSize: env.fontSize,
          fontWeight: 600,
          color: env.color('var(--foreground)'),
          formatter: ({ value }: { value: unknown }) =>
            isolateText(typeof value === 'number' ? valueFormatter(value) : '', env.isRtl),
        },
      }),
    })),
  }
}
