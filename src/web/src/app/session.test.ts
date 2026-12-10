import { describe, expect, it } from 'vitest';
import type { Me } from '../hooks';
import { currentSection, menuLabels, toStaticSession, visibleMenu } from './session';
import { ARCHIVED_TYPES, canAccessPath, canReadArchived } from '../rights';

const me = {
  id: 7, account: 'demo.lead', displayName: 'Leon Brandt', timeZone: 'Asia/Dubai', roles: ['Engineer'], roleLabels: ['Engineer'],
  rights: ['Cases:View', 'Cases:Create', 'PersonalNotes:View'],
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
    expect(s.permissions).toEqual(['Cases:View', 'Cases:Create', 'PersonalNotes:View']);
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

describe('visibleMenu (A137: the menu never offers a page the route guard denies)', () => {
  const node = (id: string, route: string, children?: Me['menu']) => ({ id, labelKey: `nav.${id}`, label: id, route, children });
  const menu = [
    node('dashboard', '/', [node('my-dashboard', '/my-dashboard'), node('overview-home', '/'), node('map', '/map'), node('actions', '/actions'), node('data-quality', '/data-quality')]),
    node('cases', '/cases', [node('cases-all', '/cases'), node('cases-new', '/cases/new')]),
    node('admin', '/admin', [node('admin-users', '/admin/users'), node('admin-rights', '/admin/rights'), node('admin-config', '/admin/config')])
  ];
  const ids = (rights: string[]) => visibleMenu({ ...me, rights, menu }).map(s => [s.id, s.route, ...(s.children ?? []).map(c => c.id)]);

  it('drops dashboard and administration entries without their rights, and sections left empty', () => {
    // A user with ticket rights and the broad Administration right, but no Dashboard, Client map or administration-area rights.
    expect(ids(['Cases:View', 'Platform:Administration'])).toEqual([['cases', '/cases', 'cases-all']]);
  });

  it('keeps an entry once its page right is granted, and opens a closed section at its first entry', () => {
    expect(ids(['Cases:View', 'MyDashboard:View', 'Platform:Administration', 'AdminConfig:View'])).toEqual([
      ['dashboard', '/my-dashboard', 'my-dashboard'], ['cases', '/cases', 'cases-all'], ['admin', '/admin/config', 'admin-config']
    ]);
  });
});

describe('Archived records (A138)', () => {
  it('is offered only for a record type the user may read and restore, and lists only readable types', () => {
    const user = (rights: string[]) => ({ ...me, rights });
    expect(canAccessPath(user(['Cases:View', 'Cases:ArchiveRestore']), '/admin/archived')).toBe(false);
    expect(canAccessPath(user(['Contracts:View']), '/admin/archived')).toBe(false);
    const contracts = user(['Contracts:View', 'Contracts:ArchiveRestore']);
    expect(canAccessPath(contracts, '/admin/archived')).toBe(true);
    expect(ARCHIVED_TYPES.filter(t => canReadArchived(contracts, t))).toEqual(['Contract']);
  });
});

describe('menuLabels', () => {
  it('collects every label under its labelKey, nested entries included', () => {
    expect(menuLabels(me.menu)).toEqual({
      'nav.cases': 'Tickets', 'nav.cases-all': 'All tickets', 'nav.cases-new': 'New ticket', 'nav.notes': 'Notes'
    });
  });
});

describe('currentSection (UX-001: the section line above the page title on phones)', () => {
  it('names the section holding the page, also for pages below its routes', () => {
    expect(currentSection(me.menu, '/cases')).toBe('Tickets');
    expect(currentSection(me.menu, '/cases/new')).toBe('Tickets');
    expect(currentSection(me.menu, '/cases/42/edit')).toBe('Tickets');
    expect(currentSection(me.menu, '/notes')).toBe('Notes');
  });

  it('names no section for a page outside the menu', () => {
    expect(currentSection(me.menu, '/notifications')).toBeUndefined();
    expect(currentSection(me.menu, '/casesx')).toBeUndefined();
    expect(currentSection(undefined, '/cases')).toBeUndefined();
  });
});
