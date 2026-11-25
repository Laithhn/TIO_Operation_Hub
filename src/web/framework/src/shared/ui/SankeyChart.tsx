import {
  formatChartValue,
  isolateText,
  textStyle,
  tooltipStyle,
  type ChartEnv,
  type ChartValueFormatter,
} from './chartCore'
import { ChartSurface } from './ChartSurface'

/** One stop of the flow (e.g. "Validated"). */
export interface SankeyNode {
  /** The node's id, used by the links. */
  readonly key: string
  /** Shown beside the node and in the tooltip. */
  readonly label: string
  /** A theme token, e.g. `var(--chart-failed)`. */
  readonly color: string
}

/** A quantity flowing from one node to another. */
export interface SankeyLink {
  readonly source: string
  readonly target: string
  readonly value: number
}

export interface SankeyChartProps {
  readonly nodes: readonly SankeyNode[]
  readonly links: readonly SankeyLink[]
  /** Formats the flows in the tooltip and the node labels (e.g. `1.2M`). */
  readonly valueFormatter?: ChartValueFormatter
  /** Sizes the chart (default 16:9 of its width). */
  readonly className?: string
}

interface SankeyInput {
  readonly nodes: readonly SankeyNode[]
  readonly links: readonly SankeyLink[]
  readonly valueFormatter: ChartValueFormatter
}

function sankeyChartOption({ nodes, links, valueFormatter }: SankeyInput, env: ChartEnv) {
  const labelOf = new Map(nodes.map((node) => [node.key, node.label]))
  const sources = new Set(links.map((link) => link.source))
  // a node's size is what flows into it, or out of it for a start node
  const totals = new Map<string, number>()
  for (const link of links) {
    totals.set(link.target, (totals.get(link.target) ?? 0) + link.value)
  }
  for (const link of links) {
    if (!totals.has(link.source)) {
      const out = links.filter((l) => l.source === link.source).reduce((s, l) => s + l.value, 0)
      totals.set(link.source, out)
    }
  }
  return {
    animationDuration: 300,
    textStyle: textStyle(env),
    tooltip: tooltipStyle(env, valueFormatter, 'item'),
    series: [
      {
        type: 'sankey',
        left: 0,
        right: env.fontSize * 8,
        top: env.fontSize / 2,
        bottom: env.fontSize / 2,
        nodeWidth: Math.max(8, Math.round(env.fontSize / 2)),
        nodeGap: env.fontSize,
        // keep the nodes in the order given - the flow reads in the process's own order
        layoutIterations: 0,
        draggable: false,
        emphasis: { focus: 'adjacency' },
        // only the end nodes are labelled: a middle node's label would sit on its own flows, and
        // the columns are too close for labels above them in a narrow panel
        data: nodes.map((node) => ({
          name: node.key,
          itemStyle: { color: env.color(node.color), borderWidth: 0 },
          label: { show: !sources.has(node.key) },
        })),
        links: links.map((link) => ({ ...link })),
        lineStyle: { color: 'target', opacity: 0.3, curveness: 0.5 },
        label: {
          ...textStyle(env),
          color: env.color('var(--foreground)'),
          formatter: ({ name }: { name: string }) =>
            isolateText(
              `${labelOf.get(name) ?? name} · ${valueFormatter(totals.get(name) ?? 0)}`,
              env.isRtl,
            ),
        },
        tooltip: {
          formatter: (params: {
            dataType?: string
            name?: string
            value?: number
            data?: { source?: string; target?: string }
          }) => {
            const value = valueFormatter(params.value ?? 0)
            if (params.dataType === 'edge') {
              const source = labelOf.get(params.data?.source ?? '') ?? ''
              const target = labelOf.get(params.data?.target ?? '') ?? ''
              return `${source} → ${target}: ${value}`
            }
            return `${labelOf.get(params.name ?? '') ?? ''}: ${value}`
          },
        },
      },
    ],
  }
}

/**
 * How a quantity splits on its way through a process - e.g. records received, validated,
 * processed, then exported, sent to manual review, failed or rejected. Each end node is labelled
 * with its name and total; the start and middle nodes are named in their tooltips only, so write
 * their totals next to the chart (colours never carry the meaning alone). The flow always reads
 * from left to right, also in Arabic (a process diagram, like a timeline). Drawn with ECharts
 * (`ChartSurface`).
 */
export function SankeyChart({
  nodes,
  links,
  valueFormatter = formatChartValue,
  className,
}: Readonly<SankeyChartProps>) {
  return (
    <ChartSurface
      className={className}
      build={(env) => sankeyChartOption({ nodes, links, valueFormatter }, env)}
    />
  )
}
