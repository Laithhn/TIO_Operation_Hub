import { describe, expect, it } from 'vitest';
import type { Me } from '../hooks';
import { menuLabels, toStaticSession } from './session';

const me = {
  id: 7, account: 'demo.lead', displayName: 'Leon Brandt', timeZone: 'Asia/Dubai', roles: ['Engineer'], roleLabels: ['Engineer'],
  rights: ['Cases:View', 'Cases:Create'],
  scope: { allClients: true, clientCount: 0, projectCount: 0, allInternal: true, internalTeamCount: 0, hasBusinessAccess: true },
  app: { version: '2.71.0', environmentName: 'Test', supportContact: '', devSignIn: false, authMode: 'Forms', mustChangePassword: false, map: null },
  menu: [
    { id: 'cases', labelKey: 'nav.cases', label: 'Tickets', icon: 'ticket', route: '/cases', submenu: 'sidebar', children: [
      { id: 'cases-all', labelKey: 'nav.cases-all', label: 'All tickets', icon: 'ticket', route: '/cases' },
      { id: 'cases-new', labelKey: 'nav.cases-new', label: 'New ticket', icon: 'plus', route: '/cases/new' }
    ] },
    { id: 'notes', labelKey: 'nav.notes', label: 'Notes', route: '/notes', submenu: 'unknown' }
  ]
} satisfies Me;

describe('toStaticSession (D-M1: the hub session feeds the framework)', () => {
  it('maps the user and keeps the hub right keys as the framework permissions', () => {
    const s = toStaticSession(me);
    expect(s.user).toEqual({ id: '7', displayName: 'Leon Brandt', email: 'demo.lead' });
    expect(s.permissions).toEqual(['Cases:View', 'Cases:Create']);
  });

  it('passes the server menu through in the framework shape, without the English label', () => {
    const [cases, notes] = toStaticSession(me).menu;
    expect(cases).toMatchObject({ id: 'cases', labelKey: 'nav.cases', icon: 'ticket', route: '/cases', submenu: 'sidebar' });
    expect(cases.children?.map(c => c.route)).toEqual(['/cases', '/cases/new']);
    expect(cases).not.toHaveProperty('label');
    expect(notes.submenu).toBeUndefined();
  });

  it('gives an empty menu when the server sends none (an older API)', () => {
    expect(toStaticSession({ ...me, menu: undefined }).menu).toEqual([]);
  });
});

describe('menuLabels', () => {
  it('collects every label under its labelKey, nested entries included', () => {
    expect(menuLabels(me.menu)).toEqual({
      'nav.cases': 'Tickets', 'nav.cases-all': 'All tickets', 'nav.cases-new': 'New ticket', 'nav.notes': 'Notes'
    });
  });
});
