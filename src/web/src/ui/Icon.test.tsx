// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Icon } from './Icon';

afterEach(cleanup);

const svgOf = (name: string, title?: string) => render(<Icon name={name} title={title} />).container.querySelector('svg')!;

describe('Icon (M3: lucide in place of VtWebGuiIcons)', () => {
  it('draws the semantic names and the old framework names pages still use, with distinct glyphs', () => {
    const ticket = svgOf('case').getAttribute('class');
    const escalation = svgOf('escalation').getAttribute('class');
    expect(ticket).toContain('lucide');
    expect(ticket).not.toBe(escalation);
    expect(svgOf('IMPORT').getAttribute('class')).toContain('lucide-upload');
    expect(svgOf('pdf').getAttribute('class')).toContain('lucide');
  });

  it('falls back to the list glyph for an unknown name, as before', () => {
    expect(svgOf('no-such-icon').getAttribute('class')).toBe(svgOf('list').getAttribute('class'));
  });

  it('is decorative unless it has a title, which becomes its accessible name', () => {
    expect(svgOf('ok').getAttribute('aria-hidden')).toBe('true');
    const named = svgOf('warning', 'Needs attention');
    expect(named.getAttribute('role')).toBe('img');
    expect(named.getAttribute('aria-label')).toBe('Needs attention');
    expect(named.getAttribute('aria-hidden')).toBeNull();
  });
});
