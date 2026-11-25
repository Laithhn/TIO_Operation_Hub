// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ActionMenu, RowActionMenu } from './menus';
import { ToolbarPopover } from './toolbarPopover';

// jsdom lacks what Radix's positioning reads; the framework's own test setup stubs the same.
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, onchange: null, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false })) as typeof window.matchMedia;
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= () => {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};

afterEach(cleanup);

/** Radix menus open on Enter from the keyboard (pointer opening needs real pointer events). */
const openWithKeyboard = (el: HTMLElement) => { el.focus(); fireEvent.keyDown(el, { key: 'Enter' }); };

describe('ActionMenu (M3: kit Menu on the VITIP.ONE DropdownMenu)', () => {
  it('lists only the shown items, runs onClick and navigates for `to`', () => {
    const onClick = vi.fn();
    render(
      <MemoryRouter initialEntries={['/clients/1']}>
        <Routes>
          <Route path="/clients/1" element={<ActionMenu label="+ Add" items={[{ label: 'Region', onClick }, { label: 'Project', to: '/projects/new' }, { label: 'Hidden', hidden: true }]} />} />
          <Route path="/projects/new" element={<p>new project page</p>} />
        </Routes>
      </MemoryRouter>
    );
    const button = screen.getByRole('button', { name: /Add/ });
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    openWithKeyboard(button);
    expect(screen.getAllByRole('menuitem').map(i => i.textContent)).toEqual(['Region', 'Project']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Region' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    openWithKeyboard(screen.getByRole('button', { name: /Add/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Project' }));
    expect(screen.getByText('new project page')).toBeTruthy();
  });

  it('draws nothing when every item is hidden', () => {
    const { container } = render(<MemoryRouter><ActionMenu label="More" items={[{ label: 'Archive', hidden: true }]} /></MemoryRouter>);
    expect(container.innerHTML).toBe('');
  });
});

describe('RowActionMenu', () => {
  it('names the row, and choosing an action does not reach the row click handler', () => {
    const onRow = vi.fn();
    const onDelete = vi.fn();
    render(<table><tbody><tr onClick={onRow}><td><RowActionMenu what="CS-1001" items={[{ label: 'Delete', danger: true, onClick: onDelete }]} /></td></tr></tbody></table>);
    const button = screen.getByRole('button', { name: 'Actions for CS-1001' });
    fireEvent.click(button);
    openWithKeyboard(button);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onRow).not.toHaveBeenCalled();
  });
});

describe('ToolbarPopover (table Filter / Columns panels)', () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return (
      <ToolbarPopover open={open} onOpenChange={setOpen} width={320} label="Clients columns" trigger={<button type="button">Columns</button>}
        actions={close => <button type="button" onClick={close}>Close</button>}>
        <input aria-label="Search columns" />
      </ToolbarPopover>
    );
  }
  it('opens as a named group with its actions, and Close shuts it', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }));
    expect(screen.getByRole('group', { name: 'Clients columns' })).toBeTruthy();
    expect(screen.getByLabelText('Search columns')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('group', { name: 'Clients columns' })).toBeNull();
  });
});
