import { cn } from '@/shared/lib'
import {
  formatChartValue,
  isolateText,
  textStyle,
  tooltipStyle,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'
import { ChartSurface } from './ChartSurface'

/** The heat ramp's steps in theme.css (`--chart-heat-0` … `--chart-heat-4`). */
const HEAT_STEPS = 5

/** Each row's height - room for a cell's printed value. */
const ROW_HEIGHT_REM = 1.5

export interface HeatmapChartProps {
  /** The rows' names, top to bottom (e.g. hours). */
  readonly rows: readonly string[]
  /** The columns' names, along the inline axis (e.g. activities) - long names wrap. */
  readonly columns: readonly string[]
  /** One value per cell, row by row: `values[row][column]`. */
  readonly values: readonly (readonly number[])[]
  /** Formats each cell's printed value, the tooltip and the legend's ends (e.g. `0.48 s`). */
  readonly valueFormatter?: ChartValueFormatter
  /** What the values are, after the legend (e.g. "seconds per record"). */
  readonly unit?: string
  readonly className?: string
}

/** The ramp step (0 … 4) of `value` between the lowest and highest value. */
export function heatStep(value: number, min: number, max: number): number {
  if (max <= min) return 0
  return Math.min(HEAT_STEPS - 1, Math.floor(((value - min) / (max - min)) * HEAT_STEPS))
}

/** The value range of each ramp step - `heatStep`'s steps as visual-map pieces. */
function heatPieces(min: number, max: number) {
  if (max <= min) return [{ gte: min, lte: max }]
  const size = (max - min) / HEAT_STEPS
  return Array.from({ length: HEAT_STEPS }, (_, step) =>
    step === HEAT_STEPS - 1
      ? { gte: min + step * size, lte: max }
      : { gte: min + step * size, lt: min + (step + 1) * size },
  )
}

const heatColor = (step: number) => `var(--chart-heat-${step})`
const heatTextColor = (step: number) => `var(--chart-heat-${step}-foreground)`

interface HeatmapInput {
  readonly rows: readonly string[]
  readonly columns: readonly string[]
  readonly values: readonly (readonly number[])[]
  readonly valueFormatter: ChartValueFormatter
  readonly min: number
  readonly max: number
}

function heatmapOption(input: HeatmapInput, env: ChartEnv) {
  const { rows, columns, values, valueFormatter, min, max } = input
  // the row names' column, then an equal share of the rest per column, for the column names
  // row names longer than this are cut short (the tooltip names the row in full), so the cells
  // keep room for their values
  const rowLabelWidth = Math.min(env.fontSize * 8, env.width * 0.35)
  const columnWidth = Math.max(env.fontSize * 3, (env.width - rowLabelWidth) / columns.length)
  const data = values.flatMap((row, y) =>
    row.map((value, x) => {
      const step = heatStep(value, min, max)
      return {
        value: [x, y, value],
        itemStyle: {
          color: env.color(heatColor(step)),
          borderColor: env.color('var(--card)'),
          borderWidth: 2,
        },
        label: { color: env.color(heatTextColor(step)) },
      }
    }),
  )
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    tooltip: {
      ...tooltipStyle(env, valueFormatter, 'item'),
      formatter: (params: { value?: [number, number, number] }) => {
        const [x = 0, y = 0, value = 0] = params.value ?? []
        return `${columns[x] ?? ''} · ${rows[y] ?? ''}: ${valueFormatter(value)}`
      },
    },
    // ECharts colours a heatmap's cells through a visual map: the same five steps as heatStep,
    // hidden - the legend under the chart is the page's own
    visualMap: {
      type: 'piecewise',
      show: false,
      dimension: 2,
      pieces: heatPieces(min, max).map((piece, step) => ({
        ...piece,
        color: env.color(heatColor(step)),
      })),
    },
    grid: { containLabel: true, top: 4, bottom: 4, left: 4, right: 4 },
    xAxis: {
      type: 'category',
      position: 'top',
      inverse: env.isRtl,
      data: [...columns],
      axisLine: { show: false },
      axisTick: { show: false },
      splitArea: { show: false },
      axisLabel: {
        ...textStyle(env),
        color: env.color('var(--foreground)'),
        fontWeight: 600,
        interval: 0,
        width: columnWidth - 8,
        overflow: 'break',
        formatter: (value: string) => isolateText(value, env.isRtl),
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      position: env.isRtl ? 'right' : 'left',
      data: [...rows],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { ...textStyle(env), interval: 0, width: rowLabelWidth, overflow: 'truncate' },
    },
    series: [
      {
        type: 'heatmap',
        data,
        label: {
          show: true,
          ...textStyle(env),
          fontWeight: 600,
          formatter: (params: { value: [number, number, number] }) =>
            isolateText(valueFormatter(params.value[2]), env.isRtl),
        },
        emphasis: { itemStyle: { borderColor: env.color('var(--foreground)'), borderWidth: 1 } },
      },
    ],
  }
}

/**
 * Values by row and column, each cell coloured by its step on a five-step heat ramp between the
 * lowest and the highest value and printed in it - e.g. processing time per activity and hour, so
 * the slow hours of a bottleneck stand out. A legend from the lowest to the highest value sits
 * under it. The height follows the row count. Drawn with ECharts (`ChartSurface`).
 */
export function HeatmapChart({
  rows,
  columns,
  values,
  valueFormatter = formatChartValue,
  unit,
  className,
}: Readonly<HeatmapChartProps>) {
  const all = values.flat()
  const min = all.length > 0 ? Math.min(...all) : 0
  const max = all.length > 0 ? Math.max(...all) : 0
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      <ChartSurface
        className="aspect-auto"
        style={{ height: `${(rows.length + 2.5) * ROW_HEIGHT_REM}rem` }}
        build={(env) => heatmapOption({ rows, columns, values, valueFormatter, min, max }, env)}
      />
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
        <span>{valueFormatter(min)}</span>
        <span aria-hidden="true" className="flex">
          {Array.from({ length: HEAT_STEPS }, (_, step) => (
            <span key={step} className="h-3 w-8" style={{ backgroundColor: heatColor(step) }} />
          ))}
        </span>
        <span>{valueFormatter(max)}</span>
        {unit && <span>· {unit}</span>}
      </div>
    </div>
  )
}
