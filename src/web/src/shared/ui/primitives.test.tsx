// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { ToneBadge } from './badge';
import { ModalDialog } from './dialog';
import { CheckField, SelectField, TextField } from './fields';
import { PageControls, pageRange } from './pager';
import { StateBox } from './stateMessage';
import { TabRow } from './tabs';

// jsdom has no matchMedia (the framework components read it); the framework's own test setup stubs it the same way.
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false })) as typeof window.matchMedia;

afterEach(cleanup);

describe('ToneBadge (M3: kit Badge on the VITIP.ONE Badge)', () => {
  it('keeps the text and the tone, and maps the tone to a framework variant colour', () => {
    render(<><ToneBadge tone="good">Active</ToneBadge><ToneBadge tone="bad">Critical</ToneBadge><ToneBadge>Normal</ToneBadge></>);
    const active = screen.getByText('Active');
    expect(active.dataset.tone).toBe('good');
    expect(active.className).toContain('bg-success');
    expect(screen.getByText('Critical').className).toContain('bg-destructive');
    expect(screen.getByText('Normal').dataset.tone).toBe('neutral');
  });
});

describe('StateBox (UX-02 states)', () => {
  it('keeps the four empty texts distinct and announces loading and errors', () => {
    const { rerender } = render(<StateBox kind="none" />);
    expect(screen.getByText('No records entered.')).toBeTruthy();
    rerender(<StateBox kind="nomatch" />);
    expect(screen.getByText(/No matching records/)).toBeTruthy();
    rerender(<StateBox kind="loading" />);
    expect(screen.getByRole('status').textContent).toContain('Loading');
    rerender(<StateBox kind="error">Server down.</StateBox>);
    expect(screen.getByRole('alert').textContent).toBe('Server down.');
  });
});

describe('ModalDialog (M3: kit Dialog on the VITIP.ONE Dialog)', () => {
  it('is named by its title, draws a backdrop, and Escape calls onClose', () => {
    const onClose = vi.fn();
    render(<ModalDialog title="Add region" onClose={onClose}><input aria-label="Region code" /></ModalDialog>);
    const dialog = screen.getByRole('dialog', { name: 'Add region' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.querySelector('[data-hub-backdrop]')).not.toBeNull();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('form fields', () => {
  it('pairs the label with the control and reports an invalid entry', () => {
    render(<TextField label="Region code" value="" onChange={() => {}} required error="Enter a code." />);
    const input = screen.getByLabelText(/Region code/);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Enter a code.').id).toBe(input.getAttribute('aria-describedby'));
  });

  it('keeps selects native (A118 searchable list) with the empty choice first', () => {
    const onChange = vi.fn();
    render(<SelectField label="Owner" value="" onChange={onChange} options={[{ value: '7', label: 'Mara Okafor' }]} />);
    const select = screen.getByLabelText('Owner') as HTMLSelectElement;
    expect(select.tagName).toBe('SELECT');
    expect(select.options[0].text).toBe('— Select —');
    fireEvent.change(select, { target: { value: '7' } });
    expect(onChange).toHaveBeenCalledWith('7');
  });

  it('reports the check box state', () => {
    const onChange = vi.fn();
    render(<CheckField label="Active" checked={false} onChange={onChange} />);
    fireEvent.click(screen.getByLabelText('Active'));
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('TabRow (M3: kit Tabs on the VITIP.ONE Tabs)', () => {
  function Harness() {
    const [tab, setTab] = useState('overview');
    return <><TabRow tabs={[{ key: 'overview', label: 'Overview' }, { key: 'records', label: 'Records' }]} value={tab} onChange={setTab} /><p>shown: {tab}</p></>;
  }
  it('selects a tab with the mouse and marks it selected', () => {
    render(<Harness />);
    const records = screen.getByRole('tab', { name: 'Records' });
    fireEvent.mouseDown(records, { button: 0 });
    expect(screen.getByText('shown: records')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Records' }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('PageControls', () => {
  it('computes the visible range', () => {
    expect(pageRange(2, 25, 60)).toEqual({ from: 26, to: 50, last: 3 });
    expect(pageRange(1, 25, 0)).toEqual({ from: 0, to: 0, last: 1 });
  });

  it('pages forward and disables the ends', () => {
    const onPage = vi.fn();
    render(<PageControls page={1} pageSize={25} total={60} onPage={onPage} onSize={() => {}} />);
    expect((screen.getByRole('button', { name: 'Previous page' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPage).toHaveBeenCalledWith(2);
    expect(screen.getByText('1 - 25 of 60')).toBeTruthy();
  });

  it('says an empty list has no records instead of drawing page controls', () => {
    render(<PageControls page={1} pageSize={25} total={0} onPage={() => {}} onSize={() => {}} />);
    expect(screen.getByText('0 records')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
