import {
  BarChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  SankeyChart,
} from 'echarts/charts'
import {
  GridComponent,
  LegendComponent,
  TooltipComponent,
  VisualMapPiecewiseComponent,
} from 'echarts/components'
// ECharts' `use` registers parts - renamed so it isn't mistaken for React's `use` hook
import { init, use as registerParts } from 'echarts/core'
import { LabelLayout } from 'echarts/features'
import { SVGRenderer } from 'echarts/renderers'

/**
 * ECharts with only the pieces the framework's charts use - loaded on demand by `ChartSurface`, so
 * a page without a chart never downloads it. The SVG renderer keeps text sharp on 4K / wall screens
 * and needs no GPU (dark sites rarely have one).
 */
registerParts([
  BarChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  SankeyChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  VisualMapPiecewiseComponent,
  LabelLayout,
  SVGRenderer,
])

export function createChart(element: HTMLElement) {
  return init(element, undefined, { renderer: 'svg' })
}
