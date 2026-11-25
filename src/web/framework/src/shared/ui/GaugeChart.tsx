import type { ChartEnv } from './chartCore'
import { ChartSurface } from './ChartSurface'

/** A stretch of the gauge's scale in one colour - from the previous band's end up to `to`. */
export interface GaugeBand {
  /** Where the band ends, in the gauge's own units. */
  readonly to: number
  /** A theme token, e.g. `var(--chart-failed)`. */
  readonly color: string
}

export interface GaugeChartProps {
  /** The value the needle points at; outside `min` … `max` it rests at the nearest end. */
  readonly value: number
  readonly min?: number
  readonly max: number
  /**
   * The scale's coloured stretches, in order (e.g. normal / slow / too slow). The last one is
   * stretched to `max`. Without bands the arc is one track, filled up to the value in `color`.
   */
  readonly bands?: readonly GaugeBand[]
  /** The fill colour when there are no bands (default: the single-series colour). */
  readonly color?: string
  /** Names the gauge and its value for assistive tech - e.g. "Average journey time: 2.4 s". */
  readonly label: string
  /** Sizes the gauge (default 16:9 of its width). */
  readonly className?: string
}

interface GaugeInput {
  readonly value: number
  readonly min: number
  readonly max: number
  readonly bands: readonly GaugeBand[] | undefined
  readonly color: string
}

/** The arc: from lower left, over the top, to lower right. */
const START_ANGLE = 200
const END_ANGLE = -20

function gaugeChartOption({ value, min, max, bands, color }: GaugeInput, env: ChartEnv) {
  const span = max - min || 1
  const clamped = Math.min(max, Math.max(min, value))
  const width = Math.max(6, Math.round(env.fontSize / 2))
  const foreground = env.color('var(--foreground)')
  const banded = !!bands && bands.length > 0
  // each band as [end as a fraction of the scale, colour]; the last one always reaches the end
  const stops = banded
    ? bands.map((band, index) => [
        index === bands.length - 1 ? 1 : Math.min(1, Math.max(0, (band.to - min) / span)),
        env.color(band.color),
      ])
    : [[1, env.color('var(--muted)')]]
  return {
    animationDuration: 300,
    series: [
      {
        type: 'gauge',
        startAngle: START_ANGLE,
        endAngle: END_ANGLE,
        min,
        max,
        radius: '100%',
        center: ['50%', '62%'],
        axisLine: { lineStyle: { width, color: stops } },
        progress: { show: !banded, width, itemStyle: { color: env.color(color) } },
        pointer: banded
          ? {
              show: true,
              length: '62%',
              width: Math.max(3, width / 2),
              itemStyle: { color: foreground },
            }
          : { show: false },
        anchor: { show: banded, size: width + 2, itemStyle: { color: foreground } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: { show: false },
        // the value is written next to the gauge, in the page's own text
        detail: { show: false },
        data: [{ value: clamped }],
      },
    ],
  }
}

/**
 * One value on a half-circle scale - e.g. a KPI against its target. With `bands` the scale is
 * coloured by meaning (normal / slow / too slow) and a needle points at the value; without, the
 * arc fills up to it. The gauge draws no text: write the value beside it, and `label` names both
 * for assistive tech. Drawn with ECharts (`ChartSurface`).
 */
export function GaugeChart({
  value,
  min = 0,
  max,
  bands,
  color = 'var(--chart-series)',
  label,
  className,
}: Readonly<GaugeChartProps>) {
  return (
    <ChartSurface
      className={className}
      label={label}
      build={(env) => gaugeChartOption({ value, min, max, bands, color }, env)}
    />
  )
}
