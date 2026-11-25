import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, waitFor } from '@testing-library/react'
import i18n from '@/shared/i18n'
import { formatIfNumber, isolateText, readChartEnv, resolveColor, seriesColor } from './chartCore'
import { GaugeChart } from './GaugeChart'
import { GroupedBarChart } from './GroupedBarChart'
import { heatStep, HeatmapChart } from './HeatmapChart'
import { HorizontalBarChart } from './HorizontalBarChart'
import { LineChart } from './LineChart'
import { PieChart } from './PieChart'
import { ShareBarChart } from './ShareBarChart'
import { SankeyChart } from './SankeyChart'
import { StackedBarChart } from './StackedBarChart'

// ECharts itself needs a real layout and text measuring, which jsdom lacks - the charts are tested
// through the option they hand it, captured by this stand-in.
/** The parts of an ECharts option these tests read. */
interface DrawnAxis {
  data?: string[]
  inverse?: boolean
  position?: string
  scale?: boolean
  axisLabel: { formatter: (value: string | number) => string }
}
interface DrawnSeries {
  type: string
  name: string
  data: unknown[]
  stack?: string
  symbol?: string
  radius?: unknown
  areaStyle?: unknown
  itemStyle: { color: string }
  label: {
    position?: string
    formatter: (params: { value?: number; dataIndex?: number }) => string
  }
}
interface DrawnOption {
  xAxis: DrawnAxis
  yAxis: DrawnAxis
  series: DrawnSeries[]
  legend?: { data: string[] }
  tooltip: { valueFormatter: (value: unknown) => string; extraCssText: string }
}

const chart = vi.hoisted(() => ({
  setOption: vi.fn<(option: DrawnOption) => void>(),
  resize: vi.fn(),
  dispose: vi.fn(),
}))
vi.mock('./echartsSetup', () => ({ createChart: () => chart }))

/** The option of the chart's latest draw. */
async function drawn(): Promise<DrawnOption> {
  await waitFor(() => expect(chart.setOption).toHaveBeenCalled())
  const option = chart.setOption.mock.lastCall?.[0]
  if (!option) throw new Error('the chart was not drawn')
  return option
}

// ChartSurface only draws once its box has a size
const SIZE_PROPS = ['clientWidth', 'clientHeight'] as const
beforeAll(() => {
  for (const prop of SIZE_PROPS) {
    Object.defineProperty(HTMLElement.prototype, prop, { configurable: true, get: () => 400 })
  }
})
afterAll(() => {
  for (const prop of SIZE_PROPS) Reflect.deleteProperty(HTMLElement.prototype, prop)
})
beforeEach(() => {
  chart.setOption.mockClear()
  chart.dispose.mockClear()
})

const months = [
  { month: 'Jan', processed: 900, failed: 100 },
  { month: 'Feb', processed: 1200, failed: 50 },
]
const compact = (value: number) => `${value / 1000}K`

describe('GroupedBarChart', () => {
  it('draws a bar series per entry side by side, with a legend in series order', async () => {
    render(
      <GroupedBarChart
        data={months}
        categoryKey="month"
        series={{
          processed: { label: 'Processed', color: 'var(--chart-processed)' },
          failed: { label: 'Failed' },
        }}
      />,
    )
    const option = await drawn()
    expect(option.xAxis.data).toEqual(['Jan', 'Feb'])
    expect(option.series.map((s) => s.name)).toEqual(['Processed', 'Failed'])
    expect(option.series[0]).toMatchObject({ type: 'bar', data: [900, 1200] })
    expect(option.series[0].stack).toBeUndefined()
    // its own token, or the next numbered slot (jsdom has no theme, so the token stays as written)
    expect(option.series[0].itemStyle.color).toBe('var(--chart-processed)')
    expect(option.series[1].itemStyle.color).toBe('var(--chart-2)')
    expect(option.legend?.data).toEqual(['Processed', 'Failed'])
  })

  it('leaves the legend out for one series and prints values when asked to', async () => {
    render(
      <GroupedBarChart
        data={months}
        categoryKey="month"
        series={{ processed: { label: 'Processed' } }}
        valueFormatter={compact}
        showValues
      />,
    )
    const option = await drawn()
    expect(option.legend).toBeUndefined()
    expect(option.series[0].label.formatter({ value: 900 })).toBe('0.9K')
    expect(option.yAxis.axisLabel.formatter(1200)).toBe('1.2K')
    expect(option.tooltip.valueFormatter(1200)).toBe('1.2K')
  })

  it('redraws with new data', async () => {
    const { rerender } = render(
      <GroupedBarChart data={months} categoryKey="month" series={{ processed: {} }} />,
    )
    await drawn()
    rerender(
      <GroupedBarChart data={months.slice(0, 1)} categoryKey="month" series={{ processed: {} }} />,
    )
    expect((await drawn()).xAxis.data).toEqual(['Jan'])
  })
})

describe('StackedBarChart', () => {
  it('stacks every series on the same bar', async () => {
    render(
      <StackedBarChart
        data={months}
        categoryKey="month"
        series={{ processed: { label: 'Processed' }, failed: { label: 'Failed' } }}
      />,
    )
    const option = await drawn()
    expect(option.series.map((s) => s.stack)).toEqual(['total', 'total'])
  })
})

describe('HorizontalBarChart', () => {
  const workflows = [
    { workflow: 'Speed', records: 750 },
    { workflow: 'Red light', records: 250 },
  ]

  it('names the rows top to bottom and prints each value, with its share when asked', async () => {
    render(
      <HorizontalBarChart
        data={workflows}
        categoryKey="workflow"
        series={{ records: { label: 'Records' } }}
        valueFormatter={compact}
        showShare
      />,
    )
    const option = await drawn()
    expect(option.yAxis).toMatchObject({ data: ['Speed', 'Red light'], inverse: true })
    const label = option.series[0].label
    expect([0, 1].map((dataIndex) => label.formatter({ dataIndex }))).toEqual([
      '0.75K · 75%',
      '0.25K · 25%',
    ])
  })

  it('grows with its rows, and counts a missing value as 0', async () => {
    const { container } = render(
      <HorizontalBarChart
        data={[{ name: 'A', value: 4 }, { name: 'B' }]}
        categoryKey="name"
        series={{}}
        showShare
      />,
    )
    expect(container.querySelector<HTMLElement>('div')?.style.height).toBe('5rem')
    const option = await drawn()
    expect(option.series[0].data).toEqual([4, 0])
    expect(option.series[0].label.formatter({ dataIndex: 0 })).toBe('4 · 100%')
  })
})

describe('LineChart', () => {
  it('draws square-marked lines, with an area and a fitted value axis when asked', async () => {
    render(
      <LineChart
        data={months}
        categoryKey="month"
        series={{ processed: { label: 'Processed' } }}
        area
        fitValues
      />,
    )
    const option = await drawn()
    expect(option.series[0]).toMatchObject({ type: 'line', symbol: 'rect', data: [900, 1200] })
    expect(option.series[0].areaStyle).toBeDefined()
    expect(option.yAxis.scale).toBe(true)
  })

  it('draws a sparkline with no axes, its last point marked', async () => {
    render(
      <LineChart
        data={months}
        categoryKey="month"
        series={{ processed: { label: 'Processed' }, failed: { label: 'Failed' } }}
        sparkline
      />,
    )
    const option = await drawn()
    expect(option.xAxis).toMatchObject({ show: false })
    expect(option.yAxis).toMatchObject({ show: false })
    expect(option.legend).toBeUndefined()
    expect(option.series[0]).toMatchObject({
      symbol: 'none',
      data: [900, { value: 1200, symbol: 'rect' }],
    })
  })
})

describe('PieChart', () => {
  it('draws a slice per row, named from its config, as a ring when asked', async () => {
    render(
      <PieChart
        data={[
          { type: 'sedan', count: 3 },
          { type: 'bus', count: 1 },
        ]}
        nameKey="type"
        valueKey="count"
        slices={{ sedan: { label: 'Sedan' } }}
        donut
      />,
    )
    const option = await drawn()
    const pie = option.series[0]
    const slices = pie?.data as { name: string; value: number }[]
    expect(slices.map((item) => item.name)).toEqual(['Sedan', 'bus'])
    expect(slices.map((item) => item.value)).toEqual([3, 1])
    expect(pie?.radius).toEqual(['45%', '70%'])
    expect(option.legend?.data).toEqual(['Sedan', 'bus'])
  })
})

describe('ShareBarChart', () => {
  it('stacks one segment per share on a bar as long as the total', async () => {
    render(
      <ShareBarChart
        segments={[
          { key: 'excellent', value: 78 },
          { key: 'poor', value: 22 },
        ]}
        series={{ excellent: { label: 'Excellent', color: 'var(--chart-quality-1)' } }}
        valueFormatter={compact}
      />,
    )
    const option = await drawn()
    expect(option.series.map((s) => s.name)).toEqual(['Excellent', 'poor'])
    expect(option.series.map((s) => s.stack)).toEqual(['share', 'share'])
    expect(option.series[0]?.itemStyle.color).toBe('var(--chart-quality-1)')
    expect(option.xAxis).toMatchObject({ max: 100, inverse: false })
    expect(option.tooltip.valueFormatter(1500)).toBe('1.5K')
  })

  it('keeps an empty bar drawable', async () => {
    render(<ShareBarChart segments={[]} series={{}} />)
    expect((await drawn()).xAxis).toMatchObject({ max: 1 })
  })
})

describe('GaugeChart', () => {
  /** The gauge series, read loosely - its shape differs from the axis charts'. */
  const gaugeOf = (option: DrawnOption) =>
    option.series[0] as unknown as {
      type: string
      min: number
      max: number
      data: { value: number }[]
      axisLine: { lineStyle: { color: [number, string][] } }
      pointer: { show: boolean }
      progress: { show: boolean; itemStyle: { color: string } }
    }

  it('colours the scale by its bands, the last one to the end, and points at the value', async () => {
    const { getByRole } = render(
      <GaugeChart
        value={2.6}
        max={4}
        bands={[
          { to: 2, color: 'var(--chart-processed)' },
          { to: 3, color: 'var(--chart-pending)' },
          { to: 3.5, color: 'var(--chart-failed)' },
        ]}
        label="Average journey time: 2.6 s"
      />,
    )
    const gauge = gaugeOf(await drawn())
    expect(gauge.type).toBe('gauge')
    expect(gauge.data[0]?.value).toBe(2.6)
    expect(gauge.axisLine.lineStyle.color).toEqual([
      [0.5, 'var(--chart-processed)'],
      [0.75, 'var(--chart-pending)'],
      [1, 'var(--chart-failed)'],
    ])
    expect(gauge.pointer.show).toBe(true)
    expect(getByRole('img', { name: 'Average journey time: 2.6 s' })).toBeInTheDocument()
  })

  it('fills one track up to the value without bands, keeping the needle on the scale', async () => {
    render(<GaugeChart value={140} min={50} max={100} color="var(--chart-series)" label="x" />)
    const gauge = gaugeOf(await drawn())
    expect(gauge.data[0]?.value).toBe(100)
    expect(gauge.pointer.show).toBe(false)
    expect(gauge.progress).toMatchObject({
      show: true,
      itemStyle: { color: 'var(--chart-series)' },
    })
  })
})

describe('SankeyChart', () => {
  it('keeps the nodes in order and labels the end ones with their total', async () => {
    render(
      <SankeyChart
        nodes={[
          { key: 'in', label: 'Received', color: 'var(--chart-series)' },
          { key: 'ok', label: 'Exported', color: 'var(--chart-processed)' },
          { key: 'bad', label: 'Failed', color: 'var(--chart-failed)' },
        ]}
        links={[
          { source: 'in', target: 'ok', value: 9000 },
          { source: 'in', target: 'bad', value: 1000 },
        ]}
        valueFormatter={compact}
      />,
    )
    const sankey = (await drawn()).series[0] as unknown as {
      type: string
      data: { name: string; itemStyle: { color: string }; label: { show: boolean } }[]
      links: { source: string; target: string; value: number }[]
      label: { formatter: (params: { name: string }) => string }
      tooltip: {
        formatter: (params: {
          dataType?: string
          name?: string
          value?: number
          data?: { source?: string; target?: string }
        }) => string
      }
    }
    expect(sankey.type).toBe('sankey')
    expect(sankey.data.map((node) => node.name)).toEqual(['in', 'ok', 'bad'])
    expect(sankey.data.map((node) => node.label.show)).toEqual([false, true, true])
    expect(sankey.links).toHaveLength(2)
    expect(sankey.label.formatter({ name: 'in' })).toBe('Received · 10K')
    expect(sankey.label.formatter({ name: 'bad' })).toBe('Failed · 1K')
    expect(
      sankey.tooltip.formatter({
        dataType: 'edge',
        value: 1000,
        data: { source: 'in', target: 'bad' },
      }),
    ).toBe('Received → Failed: 1K')
    expect(sankey.tooltip.formatter({ dataType: 'node', name: 'ok', value: 9000 })).toBe(
      'Exported: 9K',
    )
  })
})

describe('HeatmapChart', () => {
  it('colours each cell by its step between the lowest and highest value, and prints it', async () => {
    const { getByText } = render(
      <HeatmapChart
        rows={['00:00', '01:00']}
        columns={['Intake', 'OCR']}
        values={[
          [1, 3],
          [2, 5],
        ]}
        valueFormatter={(value) => `${value} s`}
        unit="seconds per record"
      />,
    )
    const option = (await drawn()) as unknown as {
      xAxis: { data: string[]; position: string }
      yAxis: { data: string[]; inverse: boolean }
      series: {
        type: string
        data: { value: number[]; itemStyle: { color: string }; label: { color: string } }[]
        label: { formatter: (params: { value: number[] }) => string }
      }[]
    }
    expect(option.xAxis).toMatchObject({ data: ['Intake', 'OCR'], position: 'top' })
    expect(option.yAxis).toMatchObject({ data: ['00:00', '01:00'], inverse: true })
    const cells = option.series[0]?.data ?? []
    expect(cells.map((cell) => cell.value)).toEqual([
      [0, 0, 1],
      [1, 0, 3],
      [0, 1, 2],
      [1, 1, 5],
    ])
    expect(cells.map((cell) => cell.itemStyle.color)).toEqual([
      'var(--chart-heat-0)',
      'var(--chart-heat-2)',
      'var(--chart-heat-1)',
      'var(--chart-heat-4)',
    ])
    expect(cells[3]?.label.color).toBe('var(--chart-heat-4-foreground)')
    expect(option.series[0]?.label.formatter({ value: [1, 1, 5] })).toBe('5 s')
    // the legend runs from the lowest to the highest value
    expect(getByText('1 s')).toBeInTheDocument()
    expect(getByText('5 s')).toBeInTheDocument()
    expect(getByText('· seconds per record')).toBeInTheDocument()
  })

  it('puts every value on the first step when they are all the same', () => {
    expect(heatStep(4, 4, 4)).toBe(0)
    expect(heatStep(10, 0, 10)).toBe(4)
  })
})

describe('category axis names', () => {
  const categories = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ name: `Category ${index}`, value: index }))

  it('shows every name, wrapped to its slot, when each category has room', async () => {
    // a 400px chart: 4 categories get 100px each
    render(<GroupedBarChart data={categories(4)} categoryKey="name" series={{ value: {} }} />)
    const label = (await drawn()).xAxis.axisLabel as Record<string, unknown>
    expect(label).toMatchObject({ interval: 0, overflow: 'break', width: 92 })
    expect(label.hideOverlap).toBeUndefined()
  })

  it('lets crowded names thin out instead', async () => {
    // 24 categories get under 17px each
    render(<LineChart data={categories(24)} categoryKey="name" series={{ value: {} }} />)
    const label = (await drawn()).xAxis.axisLabel as Record<string, unknown>
    expect(label).toMatchObject({ hideOverlap: true })
    expect(label.interval).toBeUndefined()
  })
})

describe('charts in Arabic', () => {
  afterEach(async () => {
    await act(() => i18n.changeLanguage('en'))
  })

  it('mirrors a heatmap and a sankey, and names their cells and flows in the tooltip', async () => {
    await act(() => i18n.changeLanguage('ar'))
    const { unmount } = render(
      <HeatmapChart rows={['00:00']} columns={['Intake', 'OCR']} values={[[2, 2]]} />,
    )
    const heat = (await drawn()) as unknown as {
      xAxis: { inverse: boolean; axisLabel: { formatter: (value: string) => string } }
      yAxis: { position: string }
      visualMap: { pieces: unknown[] }
      tooltip: { formatter: (params: { value?: number[] }) => string }
    }
    expect(heat.xAxis.inverse).toBe(true)
    expect(heat.yAxis.position).toBe('right')
    expect(heat.xAxis.axisLabel.formatter('OCR')).toBe('⁧OCR⁩')
    // every value the same: one piece, every cell on the first step
    expect(heat.visualMap.pieces).toHaveLength(1)
    expect(heat.tooltip.formatter({ value: [1, 0, 2] })).toBe('OCR · 00:00: 2')
    expect(heat.tooltip.formatter({})).toBe('Intake · 00:00: 0')
    unmount()

    chart.setOption.mockClear()
    render(
      <SankeyChart
        nodes={[{ key: 'in', label: 'Received', color: 'var(--chart-series)' }]}
        links={[{ source: 'in', target: 'out', value: 5 }]}
      />,
    )
    const sankey = (await drawn()).series[0] as unknown as {
      label: { formatter: (params: { name: string }) => string }
      tooltip: {
        formatter: (params: {
          dataType?: string
          name?: string
          value?: number
          data?: { source?: string; target?: string }
        }) => string
      }
    }
    // a node the list doesn't name shows its key
    expect(sankey.label.formatter({ name: 'out' })).toBe('⁧out · 5⁩')
    expect(sankey.tooltip.formatter({ dataType: 'edge' })).toBe(' → : 0')
    expect(sankey.tooltip.formatter({})).toBe(': 0')
  })

  it('gives an empty heatmap a legend from 0 to 0', () => {
    const { getAllByText } = render(<HeatmapChart rows={[]} columns={[]} values={[]} />)
    expect(getAllByText('0')).toHaveLength(2)
  })

  it('mirrors the axes and isolates every chart text as a right-to-left run', async () => {
    await act(() => i18n.changeLanguage('ar'))
    render(
      <GroupedBarChart
        data={months}
        categoryKey="month"
        series={{ processed: { label: 'Processed' } }}
        showValues
      />,
    )
    const option = await drawn()
    expect(option.xAxis.inverse).toBe(true)
    expect(option.yAxis.position).toBe('right')
    expect(option.xAxis.axisLabel.formatter('Jan')).toBe('⁧Jan⁩')
    expect(option.series[0].label.formatter({ value: 900 })).toBe('⁧900⁩')
    expect(option.tooltip.extraCssText).toContain('direction: rtl')
  })

  it('puts the horizontal chart names on the right and the values to the left of the bars', async () => {
    await act(() => i18n.changeLanguage('ar'))
    render(
      <HorizontalBarChart
        data={[{ workflow: 'Speed', records: 750 }]}
        categoryKey="workflow"
        series={{ records: {} }}
      />,
    )
    const option = await drawn()
    expect(option.yAxis.position).toBe('right')
    expect(option.xAxis.inverse).toBe(true)
    expect(option.series[0].label.position).toBe('left')
  })
})

describe('ChartSurface', () => {
  it('redraws when the theme switches, and disposes of the chart on unmount', async () => {
    const { unmount } = render(
      <GroupedBarChart data={months} categoryKey="month" series={{ processed: {} }} />,
    )
    await drawn()
    chart.setOption.mockClear()
    document.documentElement.dataset.theme = 'light'
    await waitFor(() => expect(chart.setOption).toHaveBeenCalled())
    delete document.documentElement.dataset.theme
    unmount()
    expect(chart.dispose).toHaveBeenCalled()
  })
})

describe('charts with missing data', () => {
  const gaps: Record<string, string | number>[] = [{ month: 'Jan', processed: 5 }, { processed: 2 }]

  it('names an unlabelled series by its key, and counts a missing value as 0', async () => {
    render(
      <GroupedBarChart
        data={gaps}
        categoryKey="month"
        series={{ processed: {}, failed: {} }}
        showValues
      />,
    )
    const option = await drawn()
    expect(option.xAxis.data).toEqual(['Jan', ''])
    expect(option.series.map((s) => s.name)).toEqual(['processed', 'failed'])
    expect(option.series[1]?.data).toEqual([0, 0])
    // a label for something that isn't a number prints nothing
    expect(option.series[0]?.label.formatter({})).toBe('')
  })

  it('gives every horizontal row a 0% share when the total is 0', async () => {
    render(
      <HorizontalBarChart
        data={[{ records: 0 }]}
        categoryKey="workflow"
        series={{ records: {} }}
        showShare
      />,
    )
    const option = await drawn()
    expect(option.yAxis.data).toEqual([''])
    expect(option.series[0]?.label.formatter({ dataIndex: 0 })).toBe('0 · 0%')
    expect(option.series[0]?.label.formatter({ dataIndex: 5 })).toBe('')
  })

  it('draws several lines with a legend, from zero and without an area by default', async () => {
    render(<LineChart data={gaps} categoryKey="month" series={{ processed: {}, failed: {} }} />)
    const option = await drawn()
    expect(option.legend?.data).toEqual(['processed', 'failed'])
    expect(option.xAxis.data).toEqual(['Jan', ''])
    expect(option.series[1]?.data).toEqual([0, 0])
    expect(option.series[0]?.areaStyle).toBeUndefined()
    expect(option.yAxis.scale).toBe(false)
  })

  it('draws a full pie by default, a nameless row as an empty slice', async () => {
    render(
      <PieChart
        data={[{ count: 2 }, { type: 'bus' }]}
        nameKey="type"
        valueKey="count"
        slices={{}}
      />,
    )
    const pie = (await drawn()).series[0]
    expect(pie?.radius).toEqual([0, '70%'])
    expect(pie?.data).toMatchObject([
      { name: '', value: 2 },
      { name: 'bus', value: 0 },
    ])
  })
})

describe('ChartSurface sizing', () => {
  it('waits for its box to have a size before drawing', async () => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 0,
    })
    render(<GroupedBarChart data={months} categoryKey="month" series={{ processed: {} }} />)
    await act(() => Promise.resolve())
    expect(chart.setOption).not.toHaveBeenCalled()
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => 400,
    })
  })

  it('resizes with its box, and redraws only when the text size changes', async () => {
    let notify = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          notify = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    render(<GroupedBarChart data={months} categoryKey="month" series={{ processed: {} }} />)
    await drawn()
    chart.resize.mockClear()
    chart.setOption.mockClear()
    act(() => notify()) // first measurement: the text size is new, so it redraws
    await waitFor(() => expect(chart.resize).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(chart.setOption).toHaveBeenCalledTimes(1))
    act(() => notify()) // same text size: resize only
    await waitFor(() => expect(chart.resize).toHaveBeenCalledTimes(2))
    expect(chart.setOption).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
  })
})

describe('chartCore', () => {
  it('falls back to 16px and a sans-serif face when the element has no text style', () => {
    const spy = vi
      .spyOn(window, 'getComputedStyle')
      .mockReturnValue({ fontSize: '', fontFamily: '' } as CSSStyleDeclaration)
    const env = readChartEnv(document.createElement('div'), false)
    expect(env).toMatchObject({ fontSize: 16, fontFamily: 'sans-serif', isRtl: false })
    spy.mockRestore()
  })

  it('formats numbers, passes text through, and isolates only in RTL', () => {
    expect(formatIfNumber(1500, compact)).toBe('1.5K')
    expect(formatIfNumber('n/a', compact)).toBe('n/a')
    expect(formatIfNumber(undefined, compact)).toBe('')
    expect(isolateText('14M · 48%', true)).toBe('⁧14M · 48%⁩')
    expect(isolateText('14M · 48%', false)).toBe('14M · 48%')
  })

  it('gives a series its own colour or the numbered slot for its position', () => {
    expect(seriesColor({ a: { color: 'var(--chart-failed)' } }, 'a', 0)).toBe('var(--chart-failed)')
    expect(seriesColor({}, 'b', 9)).toBe('var(--chart-2)')
  })

  it('reads a token from the element, falling back to its default, then to the value', () => {
    const element = document.createElement('div')
    element.style.setProperty('--known', '#123456')
    document.body.append(element)
    expect(resolveColor('var(--known)', element)).toBe('#123456')
    expect(resolveColor('var(--unknown, #abcdef)', element)).toBe('#abcdef')
    expect(resolveColor('var(--unknown)', element)).toBe('var(--unknown)')
    expect(resolveColor('#fff', element)).toBe('#fff')
    element.remove()
  })
})
