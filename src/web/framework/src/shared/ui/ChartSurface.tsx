import { useEffect, useRef, type CSSProperties } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import { useIsRtl } from '@/shared/i18n'
import { cn, reportError } from '@/shared/lib'
import { readChartEnv, type ChartEnv } from './chartCore'

type ChartInstance = ReturnType<(typeof import('./echartsSetup'))['createChart']>

/** Builds the chart's ECharts option for the page as it is now (direction, text size, colours). */
type ChartOptionBuilder = (env: ChartEnv) => EChartsCoreOption

interface ChartSurfaceProps {
  readonly build: ChartOptionBuilder
  readonly className?: string
  readonly style?: CSSProperties
  /** Names the chart for assistive tech, as an image - for a chart whose numbers aren't also
   * written next to it. */
  readonly label?: string
}

/**
 * The box an ECharts chart draws in. It owns the ECharts instance: loads ECharts on first use,
 * redraws whenever the box changes size (every screen, from a phone to a wall), the theme or the
 * language changes, or the chart's data does, and disposes of it on unmount. It waits until the box
 * has a size, so it never draws into a hidden or unlaid-out element.
 *
 * The surface is laid out left to right even in Arabic: ECharts places every SVG text by a physical
 * x and anchor, so an inherited `direction: rtl` would grow labels the wrong way. Charts mirror
 * through their axes instead, and each text is an isolated RTL run (`isolateText`).
 */
export function ChartSurface({ build, className, style, label }: ChartSurfaceProps) {
  const isRtl = useIsRtl()
  const elementRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<ChartInstance | null>(null)
  // the latest builder and direction, read by the observers below without re-subscribing them
  const latest = useRef({ build, isRtl })

  const draw = () => {
    const element = elementRef.current
    const chart = chartRef.current
    if (!element || !chart) return
    chart.setOption(latest.current.build(readChartEnv(element, latest.current.isRtl)), {
      notMerge: true,
    })
  }

  useEffect(() => {
    const element = elementRef.current
    if (!element) return undefined
    let disposed = false
    let fontSize = ''

    const ensureChart = async () => {
      if (chartRef.current || element.clientWidth === 0 || element.clientHeight === 0) return
      const { createChart } = await import('./echartsSetup')
      if (disposed || chartRef.current) return
      chartRef.current = createChart(element)
      draw()
    }
    const run = (task: () => void | Promise<void>) => {
      Promise.resolve()
        .then(task)
        .catch((error: unknown) => reportError(error, { source: 'ChartSurface' }))
    }

    // a new size: resize, and redraw when the text size stepped (wall / big screens)
    const resizeObserver = new ResizeObserver(() =>
      run(async () => {
        await ensureChart()
        chartRef.current?.resize()
        const nextFontSize = getComputedStyle(element).fontSize
        if (nextFontSize !== fontSize) {
          fontSize = nextFontSize
          draw()
        }
      }),
    )
    resizeObserver.observe(element)
    // light / dark switch or a branding change: the colours are re-read from theme.css
    const themeObserver = new MutationObserver(() => run(draw))
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class', 'style'],
    })
    run(ensureChart)

    return () => {
      disposed = true
      resizeObserver.disconnect()
      themeObserver.disconnect()
      chartRef.current?.dispose()
      chartRef.current = null
    }
    // the observers read the latest props through `latest`; subscribing once is intended
  }, [])

  // new data, options or direction: keep them for the observers and redraw (cheap - ECharts diffs
  // the SVG)
  useEffect(() => {
    latest.current = { build, isRtl }
    draw()
  })

  return (
    <div
      ref={elementRef}
      role={label ? 'img' : undefined}
      aria-label={label}
      className={cn('aspect-video w-full min-w-0 text-xs [direction:ltr]', className)}
      style={style}
    />
  )
}
