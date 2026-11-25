import {
  formatChartValue,
  seriesColor,
  textStyle,
  tooltipStyle,
  type ChartConfig,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'
import { ChartSurface } from './ChartSurface'
import { cn } from '@/shared/lib'

export interface ShareBarChartProps {
  /** Each segment's size, in the order drawn (from the start side). */
  readonly segments: readonly { readonly key: string; readonly value: number }[]
  /** Each segment's label (tooltip) and colour (a theme token), keyed like `segments`. */
  readonly series: ChartConfig
  /** Formats a segment's value in its tooltip (e.g. `1.2M`). */
  readonly valueFormatter?: ChartValueFormatter
  /** Sizes the bar (default a 1.75rem-high strip across its container). */
  readonly className?: string
}

interface ShareBarInput {
  readonly segments: ShareBarChartProps['segments']
  readonly series: ChartConfig
  readonly valueFormatter: ChartValueFormatter
}

function shareBarOption(input: ShareBarInput, env: ChartEnv) {
  const { segments, series, valueFormatter } = input
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    grid: { top: 0, bottom: 0, left: 0, right: 0 },
    // the whole bar is the total; mirrored so the first segment starts on the reading side
    xAxis: { type: 'value', show: false, max: total || 1, inverse: env.isRtl },
    yAxis: { type: 'category', show: false, data: [''] },
    tooltip: tooltipStyle(env, valueFormatter, 'item'),
    series: segments.map((segment, index) => ({
      type: 'bar',
      name: series[segment.key]?.label ?? segment.key,
      stack: 'share',
      barWidth: '100%',
      data: [segment.value],
      // a hairline in the surface colour between segments, like the design's gap
      itemStyle: {
        color: env.color(seriesColor(series, segment.key, index)),
        borderColor: env.color('var(--card)'),
        borderWidth: 1,
      },
    })),
  }
}

/**
 * Parts of a whole as one bar split into segments - e.g. records by data-quality level. The
 * segments' names and exact values belong in a list or legend beside it (the bar only shows the
 * proportions); each segment's tooltip names it. Drawn with ECharts (`ChartSurface`); mirrored in RTL.
 */
export function ShareBarChart({
  segments,
  series,
  valueFormatter = formatChartValue,
  className,
}: Readonly<ShareBarChartProps>) {
  return (
    <ChartSurface
      className={cn('aspect-auto h-7', className)}
      build={(env) => shareBarOption({ segments, series, valueFormatter }, env)}
    />
  )
}
