/** A130: IT inventory (hardware, software and licences, cloud and hosting, other IT services) — shared types and labels. */
import type { UserRef } from '../../api';

export type Kind = 'Hardware' | 'Software' | 'Cloud' | 'Service';
export const KINDS: Kind[] = ['Hardware', 'Software', 'Cloud', 'Service'];
export const KIND_LABEL: Record<Kind, string> = { Hardware: 'Hardware', Software: 'Software & licenses', Cloud: 'Cloud & hosting', Service: 'Other IT services' };
/** List pages by address: /inventory/hardware … */
export const KIND_PATH: Record<string, Kind> = { hardware: 'Hardware', software: 'Software', cloud: 'Cloud', services: 'Service' };
export const PATH_OF: Record<Kind, string> = { Hardware: 'hardware', Software: 'software', Cloud: 'cloud', Service: 'services' };

export const STATUS_LABEL: Record<string, string> = {
  Planned: 'Planned', Ordered: 'Ordered', Available: 'Available', Assigned: 'Assigned', Active: 'Active', UnderMaintenance: 'Under maintenance', Suspended: 'Suspended',
  Expired: 'Expired', Retired: 'Retired', Disposed: 'Disposed', Cancelled: 'Cancelled', LostStolen: 'Lost / stolen'
};
export const statusTone = (s: string): 'good' | 'warn' | 'bad' | 'info' | 'neutral' =>
  s === 'Active' || s === 'Assigned' ? 'good' : s === 'Available' ? 'info' : s === 'UnderMaintenance' || s === 'Suspended' || s === 'Ordered' || s === 'Planned' ? 'warn'
    : s === 'Expired' || s === 'LostStolen' ? 'bad' : 'neutral';

export const RENEWAL_LABEL: Record<string, string> = {
  NotApplicable: 'Not applicable', Upcoming: 'Upcoming', PendingRenewal: 'Pending renewal', Renewed: 'Renewed', NotRenewing: 'Not renewing', Expired: 'Expired', Cancelled: 'Cancelled'
};
export const renewalTone = (s: string): 'good' | 'warn' | 'bad' | 'info' | 'neutral' =>
  s === 'Renewed' ? 'good' : s === 'Upcoming' ? 'info' : s === 'PendingRenewal' ? 'warn' : s === 'Expired' ? 'bad' : 'neutral';

export const FREQUENCIES = ['OneTime', 'Monthly', 'Quarterly', 'SemiAnnual', 'Annual', 'Other'];
export const FREQ_LABEL: Record<string, string> = { OneTime: 'One-time', Monthly: 'Monthly', Quarterly: 'Quarterly', SemiAnnual: 'Semi-annual', Annual: 'Annual', Other: 'Other' };

export const WINDOWS = [
  { value: 'overdue', label: 'Overdue' }, { value: 'd7', label: 'Within 7 days' }, { value: 'd30', label: '8–30 days' }, { value: 'd60', label: '31–60 days' },
  { value: 'd90', label: '61–90 days' }, { value: 'upcoming', label: 'Next 90 days' }, { value: 'expired', label: 'Expired' }
];

/** Configuration lists (Administration → Configuration). */
export const LISTS = {
  type: 'InventoryType', category: 'InventoryCategory', country: 'InventoryCountry', branch: 'InventoryBranch', department: 'Department', currency: 'Currency',
  criticality: 'InventoryCriticality', environment: 'InventoryEnvironment', licenseModel: 'LicenseModel', setupStep: 'SetupStep'
} as const;

export type Row = {
  id: number; ref: string; name: string; kind: Kind; typeCode: string; categoryCode?: string; vendor?: string; countryCode?: string; branchCode?: string; beneficiaryDepartmentCode?: string;
  holder?: string; holderUserId?: number; namedSeats: number; purchasedSeats?: number; unnamedSeatsInUse?: number; assignedSeats: number; availableSeats?: number;
  technicalOwner?: string; technicalTeam?: string; cost?: number; price?: number; currencyCode?: string; billingFrequency?: string; status: string; quantity: number;
  serialNumber?: string; model?: string; renewalRequired: boolean; renewalStatus: string; dueDate?: string; actionDate?: string; daysLeft?: number; noticeDays?: number; archivedAt?: string;
};

export type ClientRef = { id: number; code: string; name: string };
export type Assignment = { id: number; userId?: number; holder: string; holderIsUser: boolean; assignedOn: string; assignedBy?: string; returnedOn?: string; returnedBy?: string; conditionOnReturn?: string; notes?: string; open: boolean };
export type Renewal = {
  id: number; renewedAt: string; renewedBy?: string; previousStart?: string; previousExpiration?: string; previousNextRenewal?: string; newStart?: string; newExpiration?: string; newNextRenewal?: string;
  previousCost?: number; previousPrice?: number; newCost?: number; newPrice?: number; currencyCode?: string; notes?: string;
};

export type Item = {
  id: number; ref: string; name: string; kind: Kind; typeCode: string; categoryCode?: string; description?: string;
  vendor?: { id: number; name: string; contactPerson?: string; email?: string; phone?: string; website?: string; supportPortal?: string };
  status: string; criticalityCode?: string; quantity: number; isSerialized: boolean; purchaseDate?: string; activationDate?: string; expirationDate?: string;
  countryCode?: string; branchCode?: string; locationDetails?: string; purchasedBy?: UserRef; purchasingDepartmentCode?: string; businessOwner?: UserRef; businessOwnerDepartmentCode?: string;
  beneficiaryDepartmentCode?: string; beneficiaryClient?: ClientRef; otherBeneficiaryDepartments: string[]; otherBeneficiaryClients: ClientRef[];
  holder?: string; holderUserId?: number; technicalOwner?: UserRef; technicalTeam?: { id: number; name: string }; renewalOwner?: UserRef;
  product?: ClientRef; project?: ClientRef; relatedService?: string;
  cost?: number; price?: number; currencyCode?: string; billingFrequency?: string; financialHidden: boolean;
  renewalRequired: boolean; nextRenewalDate?: string; renewalFrequency?: string; autoRenew: boolean; noticeDays?: number; storedRenewalStatus: string; renewalStatus: string; renewalNotes?: string;
  dueDate?: string; noticeDeadline?: string; actionDate?: string; daysLeft?: number;
  manufacturer?: string; model?: string; serialNumber?: string; assetTag?: string; specifications?: string; processor?: string; memory?: string; storageCapacity?: string; storageType?: string;
  operatingSystem?: string; physicalCondition?: string; warrantyExpiry?: string; setupSteps: string[];
  publisher?: string; licenseModelCode?: string; licenseEdition?: string; subscriptionReference?: string; purchasedSeats?: number; unnamedSeatsInUse?: number; namedSeats: number;
  assignedSeats: number; availableSeats?: number; portalUrl?: string;
  serviceType?: string; accountReference?: string; serverName?: string; hostname?: string; virtualCpu?: string; publicIp?: string; privateIp?: string; hostingRegion?: string;
  environmentCode?: string; backupStatus?: string; monitoringStatus?: string; supportReference?: string;
  serviceReference?: string; contractReference?: string; serviceUrl?: string; supportContact?: string; notes?: string;
  archivedAt?: string; archiveReason?: string; createdAt: string; updatedAt?: string; createdBy?: string; updatedBy?: string;
  assignments: Assignment[]; renewals: Renewal[]; statuses: string[];
  permissions: { canEdit: boolean; canAssign: boolean; canReassign: boolean; canReturn: boolean; canRenew: boolean; canArchive: boolean; canRestore: boolean; canHistory: boolean; canSeeFinancial: boolean };
  version: string;
};

export type Options = {
  people: { id: number; name: string; account: string }[]; teams: { id: number; name: string }[]; vendors: { id: number; name: string; isActive: boolean }[];
  clients: ClientRef[]; products: ClientRef[]; projects: ClientRef[]; statuses: Record<Kind, string[]>; financial: boolean;
};

/** Days left as words: "in 12 days", "today", "3 days overdue". */
export function daysText(d?: number | null): string {
  if (d === null || d === undefined) return '';
  if (d === 0) return 'today';
  return d > 0 ? `in ${d} day${d === 1 ? '' : 's'}` : `${-d} day${d === -1 ? '' : 's'} overdue`;
}
