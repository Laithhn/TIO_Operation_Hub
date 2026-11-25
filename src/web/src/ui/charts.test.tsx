// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';

// ECharts needs a real canvas; the framework charts are stubbed with what they were given, the hub's own parts render for real.
vi.mock('@vitip/web-framework/ui', async importOriginal => ({
  ...(await importOriginal<typeof import('@vitip/web-framework/ui')>()),
  LineChart: (p: { data: unknown[]; series: Record<string, { label?: string; color?: string }> }) =>
    <div data-testid="line-chart" data-points={p.data.length} data-series={Object.values(p.series).map(s => `${s.label}=${s.color}`).join('|')} />,
  PieChart: (p: { data: { key: string; value: number }[]; slices: Record<string, { color?: string }>; donut?: boolean; legend?: boolean }) =>
    <div data-testid="pie-chart" data-donut={String(!!p.donut)} data-legend={String(!!p.legend)} data-slices={p.data.map(d => `${d.key}:${d.value}:${p.slices[d.key]?.color}`).join('|')} />
}));

window.matchMedia ??= ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false })) as typeof window.matchMedia;

const { Donut, SERIES, TrendLines } = await import('./charts');

afterEach(cleanup);

describe('TrendLines (M4: framework LineChart)', () => {
  it('passes both series with their labels and colours, and names the latest week for assistive tech', () => {
    render(<TrendLines data={[{ label: '3 Nov', a: 4, b: 2 }, { label: '10 Nov', a: 6, b: 5 }]} aLabel="Opened" bLabel="Closed" />);
    const chart = screen.getByTestId('line-chart');
    expect(chart.dataset.points).toBe('2');
    expect(chart.dataset.series).toBe(`Opened=${SERIES.blue}|Closed=${SERIES.orange}`);
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('Opened and Closed per week; latest week 10 Nov: Opened 6, Closed 5');
  });
});

describe('Donut (M4: framework PieChart, hub legend with links)', () => {
  const data = [
    { key: 'Critical', label: 'Critical', value: 2, link: '/cases?priority=Critical' },
    { key: 'High', label: 'High', value: 3 },
    { key: 'Low', label: 'Low', value: 0 }
  ];
  const colors: Record<string, string> = { Critical: '#b00020', High: '#e6932b', Low: '#a4abb0' };

  it('draws a donut of the non-empty slices in their colours, without the chart legend', () => {
    render(<MemoryRouter><Donut data={data} colorOf={b => colors[b.key]} centerLabel="open tickets" /></MemoryRouter>);
    const pie = screen.getByTestId('pie-chart');
    expect(pie.dataset.donut).toBe('true');
    expect(pie.dataset.legend).toBe('false');
    expect(pie.dataset.slices).toBe('Critical:2:#b00020|High:3:#e6932b');
    expect(screen.getByRole('img').getAttribute('aria-label')).toBe('open tickets 5: Critical 2, High 3, Low 0');
  });

  it('keeps the total and the shares in its legend, and a linked entry opens its list', () => {
    render(
      <MemoryRouter>
        <Routes>
          <Route path="/" element={<Donut data={data} colorOf={b => colors[b.key]} centerLabel="open tickets" />} />
          <Route path="/cases" element={<p>tickets list</p>} />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText('open tickets').closest('li')?.textContent).toBe('5 open tickets');
    expect(screen.getByText('60 %')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'Critical' }));
    expect(screen.getByText('tickets list')).toBeTruthy();
  });

  it('says so when nothing is recorded', () => {
    render(<MemoryRouter><Donut data={[{ key: 'x', label: 'x', value: 0 }]} colorOf={() => '#000'} /></MemoryRouter>);
    expect(screen.getByText('No records entered.')).toBeTruthy();
  });
});
