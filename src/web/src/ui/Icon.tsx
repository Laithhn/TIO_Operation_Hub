// VITIP.ONE migration M3: the hub's icons are lucide icons, the framework's icon set (they were VtWebGuiIcons 2.4.0 glyphs).
// Pages keep their semantic names ("case", "escalation"...); the few VtWebGuiIcons names still used by pages ("IMPORT",
// "PDF"...) map here too. An unknown name shows the list glyph, as before.
import {
  AlertTriangle, Archive, ArrowRight, ArrowUpRight, BarChart3, Bell, Briefcase, Building2, Calendar, CheckCircle2, ChevronLeft, ChevronDown,
  Cloud, Code, Contact, Copy, Database, Download, Ellipsis, ExternalLink, Eye, File, FileImage, FileSpreadsheet, FileText, FileType,
  Filter, Folder, Goal, History, Info, KeyRound, LayoutDashboard, LifeBuoy, List, Lock, LogOut, Mail, Map, MapPin, Menu, Network,
  NotebookPen, Package, Paperclip, Pencil, Plus, Presentation, RotateCcw, Search, Server, Settings, Share2, Siren, Sheet, Table, Ticket,
  Trash2, Upload, User, Users, Wallet, X, XCircle, type LucideIcon
} from 'lucide-react';
import { BrandLogo } from '@vitip/web-framework/ui';

const ICONS: Record<string, LucideIcon> = {
  // the hub's semantic names
  dashboard: LayoutDashboard, clients: Building2, region: MapPin, project: Briefcase, server: Server, app: Package,
  matrix: Table, network: Network, case: LifeBuoy, ticket: Ticket, commitment: Goal, team: Users, handover: Share2,
  quality: CheckCircle2, report: BarChart3, admin: Settings, users: Users, role: Contact, list: List, history: History, archive: Archive,
  plus: Plus, search: Search, escalation: Siren, note: NotebookPen, user: User, chevron: ChevronLeft,
  down: ChevronDown, menu: Menu, close: X, online: Cloud, download: Download, signout: LogOut,
  lock: Lock, key: KeyRound, storage: Database, map: Map, filter: Filter, calendar: Calendar, warning: AlertTriangle,
  error: XCircle, ok: CheckCircle2, info: Info, edit: Pencil, delete: Trash2, copy: Copy, excel: FileSpreadsheet, attachment: Paperclip,
  payment: Wallet, bell: Bell,
  // VtWebGuiIcons names still used directly by pages and the attachment categories
  IMPORT: Upload, OPEN: ExternalLink, RESET: RotateCcw, MOREV: Ellipsis, ARROWTOPRIGHT: ArrowUpRight, ARROWRIGHT: ArrowRight,
  PDF: FileType, WORD: FileText, EXCEL: FileSpreadsheet, POWERPOINT: Presentation, HIERARCHY: Network, IMAGE: FileImage, EMAIL: Mail,
  TEXT: FileText, CODE: Code, PACKAGE: Package, FILE: File, FOLDER: Folder, VISIBLE: Eye, TABLE: Sheet
};

export function Icon({ name, size = 18, title }: { name: string; size?: number; title?: string }) {
  const Glyph = ICONS[name] ?? ICONS[name.toUpperCase()] ?? List;
  return (
    <Glyph className="ic" width={size} height={size} strokeWidth={2} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined}
      aria-label={title} focusable="false" />
  );
}

/** The VITRONIC logo, now the framework's brand logo (white version, for the navy sign-in header). */
export function Logo() {
  return <BrandLogo mode="dark" className="vt-logo h-6 w-auto" alt="" />;
}
