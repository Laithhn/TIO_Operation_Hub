import type { Me } from './hooks';
import catalog from './rightsRequirements.json';

type RightSnapshot = Pick<Me, 'rights'>;
const requirements = new Map(catalog.keys.map((key, index) =>
  [key.toLowerCase(), catalog.requires[index].map(required => catalog.keys[required])] as const));
/** Fail closed even for a stale or manually constructed snapshot. API authorization is independent. */
export function hasRightKey(me: RightSnapshot | undefined, key: string, seen = new Set<string>()): boolean {
  const normalized = key.toLowerCase();
  if (!me || seen.has(normalized) || !requirements.has(normalized) || !me.rights.some(k => k.toLowerCase() === normalized)) return false;
  const path = new Set([...seen, normalized]);
  return requirements.get(normalized)!.every(required => hasRightKey(me, required, path));
}
export const hasRight = (me: RightSnapshot | undefined, resource: string | undefined, action: string) =>
  !!resource && hasRightKey(me, `${resource}:${action}`);
export const hasAnyAction = (me: RightSnapshot | undefined, action: string) =>
  !!me?.rights?.some(key => key.endsWith(`:${action}`) && hasRightKey(me, key));
export const isAdministrator = (me: RightSnapshot | undefined) => hasRightKey(me, 'Platform:Administration');
export const canExport = (me: RightSnapshot | undefined) => hasRightKey(me, 'Platform:Export');
export const canAudit = (me: RightSnapshot | undefined) => hasRightKey(me, 'Platform:Audit');
export const seesTechnical = (me: RightSnapshot | undefined) => hasRightKey(me, 'Platform:TechnicalDetail');
/** Effective access of any kind. Which records it reaches is decided by data scope. */
export const hasAccess = (me: Pick<Me, 'rights' | 'roles'> | undefined) => !!me && (me.roles.length > 0 || me.rights.length > 0);
export const tabPermission = (resource: string, tab: string, action = 'View') =>
  tab === 'files' ? `${resource}:Attachments${action === 'View' ? 'View' : action}` : tab === 'history' ? `${resource}:HistoryView` : `tab.${resource}.${tab}:${action}`;
export const canViewTab = (me: RightSnapshot | undefined, resource: string, tab: string) => hasRightKey(me, tabPermission(resource, tab));

const records: Record<string, string> = {
  Client: 'ClientStructure', Region: 'ClientStructure', Project: 'Projects', Organization: 'ClientStructure',
  ClientEnvironment: 'Environments', Contract: 'Contracts', Environment: 'Environments', Asset: 'Servers', Volume: 'Servers', SharedStorage: 'Servers', Component: 'Servers',
  Installation: 'Installations', Product: 'Products', Module: 'Products', Feature: 'Products', Microservice: 'Products',
  Case: 'Cases', Commitment: 'Commitments', Team: 'Teams', Handover: 'Teams',
  Contact: 'OtherOperations', ResponsibilityBoundary: 'OtherOperations', Boundary: 'OtherOperations', FirewallRule: 'OtherOperations', Escalation: 'OtherOperations', LookupValue: 'OtherOperations',
  InventoryItem: 'Inventory', InventoryAssignment: 'Inventory', InventoryRenewal: 'Inventory', InventoryBeneficiary: 'Inventory', InventoryVendor: 'Inventory'
};
export const resourceForRecord = (recordType: string) => records[recordType];
const paths: Record<string, string> = {
  clients: 'ClientStructure', regions: 'ClientStructure', projects: 'Projects', organizations: 'ClientStructure',
  contracts: 'Contracts', environments: 'Environments', assets: 'Servers', components: 'Servers', volumes: 'Servers', 'shared-storage': 'Servers',
  installations: 'Installations', products: 'Products', cases: 'Cases', commitments: 'Commitments', teams: 'Teams', handovers: 'Teams',
  contacts: 'OtherOperations', boundaries: 'OtherOperations', 'firewall-rules': 'OtherOperations', escalations: 'OtherOperations'
};
export function resourceForPath(path: string): string | undefined {
  if (/^\/admin\/lookups\/\d+$/.test(path)) return 'OtherOperations';
  return paths[path.split('/').filter(Boolean)[0]];
}

export const canDeletePath = (me: Me | undefined, path: string) => /^\/admin\/lookups\/\d+$/.test(path)
  ? hasRight(me, 'AdminConfig', 'Delete') : hasRight(me, resourceForPath(path), 'Delete') && (!path.startsWith('/regions/') || hasRight(me, 'tab.ClientStructure.structure', 'Delete')) && (!path.startsWith('/boundaries/') && !path.startsWith('/contacts/') || hasRight(me, 'tab.ClientStructure.contacts', 'Delete'));

/** A138: the record types the Archived records page lists and restores (server: RightChecks.ArchivedTypes). */
export const ARCHIVED_TYPES = ['Client', 'Region', 'Project', 'Contract', 'Contact', 'Environment', 'Installation', 'Asset', 'Component'];
const archiveResource: Record<string, string> = { Client: 'ClientStructure', Region: 'ClientStructure', Project: 'Projects', Contract: 'Contracts', Contact: 'OtherOperations',
  Environment: 'Environments', Installation: 'Installations', Asset: 'Servers', Component: 'Servers' };
/** A138: archived records of a type may be listed with the owning module's View, plus the client sections' rights (server: RightChecks.CanReadArchived). */
export const canReadArchived = (me: RightSnapshot | undefined, type: string) => hasRight(me, archiveResource[type], 'View')
  && (!['Client', 'Region'].includes(type) || canViewTab(me, 'ClientStructure', 'structure')) && (type !== 'Contact' || canViewTab(me, 'ClientStructure', 'contacts'));
/** A138: the Archived records page is offered when the user may read and restore at least one of its types. */
export const canUseArchive = (me: RightSnapshot | undefined) => ARCHIVED_TYPES.some(t => canReadArchived(me, t) && hasRight(me, archiveResource[t], 'ArchiveRestore'));

const businessResources = ['ClientStructure', 'Projects', 'Contracts', 'Environments', 'Servers', 'Installations', 'Products', 'Cases', 'Commitments', 'Teams', 'OtherOperations'];
/** Explicit route requirements. The API independently checks the same registered capabilities before returning data. */
export function routePermissions(pathname: string): string[] {
  const parts = pathname.split('/').filter(Boolean);
  const root = parts[0] ?? '';
  if (root === 'my-dashboard') return ['MyDashboard:View'];
  // A109: /dashboards/project (2.59.0) now opens the Client dashboard.
  if (root === 'dashboards') { const sub = parts[1] === 'project' ? 'client' : parts[1]; return [sub ? `${audienceDashboards.find(d => d[0] === sub)?.[3] ?? 'unregistered'}:View` : 'Dashboard:View']; }
  if (['', 'overview', 'map', 'actions', 'data-quality'].includes(root)) return ['Dashboard:View', ...businessResources.map(r => `${r}:View`)];
  if (root === 'notifications') return ['Notifications:View'];
  // A123: the Tickets dashboard has its own right (it needs Cases:View).
  if (root === 'cases' && parts[1] === 'dashboard') return ['TicketDashboard:View'];
  if (root === 'notes') return ['PersonalNotes:View'];
  if (root === 'reporting-center' || root === 'reports') return ['Reporting:View'];
  // A130: IT inventory. /inventory/{id} is an item; the other second segments are pages of the module.
  if (root === 'inventory') {
    const sub = parts[1] ?? '';
    if (sub === 'settings') return ['InventorySettings:View'];
    if (sub === 'import' || (sub === 'items' && parts[2] === 'new')) return ['Inventory:View', 'Inventory:Create'];
    if (/^\d+$/.test(sub)) return parts[2] === 'edit' ? ['Inventory:View', 'Inventory:DetailsView', 'Inventory:Maintain'] : ['Inventory:View', 'Inventory:DetailsView'];
    return ['', 'overview', 'items', 'hardware', 'software', 'cloud', 'services', 'renewals', 'reports'].includes(sub) ? ['Inventory:View'] : ['unregistered:Denied'];
  }
  const resource = root === 'versions' ? 'Installations' : root === 'microservices' ? 'Products'
    : root === 'reassignment' ? 'Teams' : resourceForPath(pathname);
  if (!resource) return ['unregistered:Denied'];
  const required = [`${resource}:View`];
  if (parts[1] === 'new') required.push(`${resource}:Create`);
  else if (parts[2] === 'edit') required.push(`${resource}:DetailsView`, `${resource}:Maintain`);
  else if (/^\d+$/.test(parts[1] ?? '')) required.push(`${resource}:DetailsView`);
  return required;
}

/**
 * A108: the audience dashboards: path, menu label, icon and right (Dashboard:View is needed too, through the right's prerequisite).
 * A122 (owner request, 19 Nov 2026): menu order Client 360, Operational, Financial (the Payments dashboard), then the rest.
 * Management is no longer in the menu (`menu: false`) but still opens by its address.
 */
export const audienceDashboards = [['client', 'Client 360', 'clients', 'ClientDashboard'], ['operational', 'Operational', 'case', 'OperationalDashboard'],
  ['payments', 'Financial', 'payment', 'PaymentsDashboard'], ['sla', 'SLA & Contracts', 'matrix', 'SlaContractsDashboard'],
  ['management', 'Management', 'team', 'ManagementDashboard']] as const;
/** The dashboards shown in the side menu, in menu order. */
export const menuDashboards = audienceDashboards.filter(d => d[0] !== 'management');

const routeAreas: Record<string, string> = {
  map: 'ClientMap', actions: 'ActionList', 'data-quality': 'DataQuality', handovers: 'Handovers', reassignment: 'Reassignment'
};
const reportingAreas: Record<string, string> = { '': 'ReportOverview', library: 'ReportLibrary', builder: 'ReportBuilder', 'my-reports': 'SavedReports', schedules: 'ReportSchedules', history: 'ReportHistory', templates: 'ReportTemplates' };
const adminAreas: Record<string, string> = { integrations: 'AdminIntegrations', '': 'AdminUsers', users: 'AdminUsers', roles: 'AdminRoles', rights: 'AdminRoles', groups: 'AdminGroups', config: 'AdminConfig', reference: 'AdminConfig', 'network-zones': 'AdminConfig', policies: 'AdminConfig', jira: 'AdminConfig', settings: 'AdminSettings', audit: 'AdminAudit' };

export function canAccessPath(me: Me | undefined, pathname: string, search = ''): boolean {
  if (!me) return false;
  const parts = pathname.split('/').filter(Boolean);
  const root = parts[0] ?? '';
  if (root === 'admin') {
    if (!parts[1] || parts[1] === 'access') return hasRight(me, 'AdminUsers', 'View') || hasRight(me, 'AdminRoles', 'View');
    if (parts[1] === 'archived') return canUseArchive(me);
    if (parts[1] === 'products') return hasRight(me, 'Products', 'View');
    const area = adminAreas[parts[1] ?? ''];
    return !!area && hasRight(me, area, 'View');
  }
  if (root === 'reporting-center' || root === 'reports') {
    const area = reportingAreas[parts[1] ?? ''];
    return canExport(me) && !!area && hasRight(me, area, 'View');
  }
  if (root === 'clients' && (!parts[1] || /^\d+$/.test(parts[1]) && !parts[2])) {
    if (!hasRightKey(me, 'ClientStructure:Access')) return false;
    const requested = new URLSearchParams(search).get('tab');
    if (requested) return canViewTab(me, 'ClientStructure', requested);
    return catalog.keys.some(key => key.startsWith('tab.ClientStructure.') && key.endsWith(':View') && hasRightKey(me, key))
      || hasRight(me, 'ClientStructure', 'AttachmentsView') || hasRight(me, 'ClientStructure', 'HistoryView');
  }
  if (/^\d+$/.test(parts[1] ?? '') && ['environments', 'cases'].includes(root)) {
    const requested = new URLSearchParams(search).get('tab');
    if (requested && !canViewTab(me, root === 'cases' ? 'Cases' : 'Environments', requested)) return false;
  }
  if (root === 'regions' && !canViewTab(me, 'ClientStructure', 'structure')) return false;
  if (routeAreas[root] && !hasRight(me, routeAreas[root], 'View')) return false;
  // A limited allow cannot be judged from the path alone: the page opens, the record's canEdit decides, and the API enforces.
  const scoped = new Set((me.scopedAllowRights ?? []).map(key => key.toLowerCase()));
  return routePermissions(pathname).every(key => hasRightKey(me, key) || (parts[2] === 'edit' && key.endsWith(':Maintain') && scoped.has(key.toLowerCase())));
}
