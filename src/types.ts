export type AdminRole = 'super_admin' | 'admin';
export type AdminStatus = 'active' | 'inactive';

export interface AdminAccount {
  id: string;
  uid: string;
  fullName: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: string;
}

export type VisitStatus =
  | 'MENUNGGU PERSETUJUAN'
  | 'DISETUJUI'
  | 'DITOLAK'
  | 'SELESAI';

export const VISIT_STATUSES: readonly VisitStatus[] = [
  'MENUNGGU PERSETUJUAN',
  'DISETUJUI',
  'DITOLAK',
  'SELESAI',
] as const;

export interface SchoolSettings {
  appName: string;
  schoolName: string;
  npsn: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  welcomeTitle: string;
  welcomeMessage: string;
  appDescription: string;
  serviceDays: string;
  serviceHours: string;
  serviceNote: string;
  requirements: string[];
  rules: string[];
  targetUnits: string[];
  visitorCategories: string[];
  maxUploadMb: number;
  picTitle: string;
  picName: string;
  updatedAt: string;
}

export interface VisitHistoryEntry {
  id: string;
  requestId: string;
  oldStatus: string;
  newStatus: VisitStatus;
  note: string;
  actorName: string;
  createdAt: string;
}

export interface VisitRequestRecord {
  id: string;
  registrationNumber: string;
  fullName: string;
  origin: string;
  category: string;
  phone: string;
  email: string;
  purpose: string;
  meetWith: string;
  visitDate: string;
  visitTime: string;
  visitorCount: number;
  additionalNote: string;
  documentOriginalName: string | null;
  documentMime: string | null;
  documentSize: number | null;
  hasDocument: boolean;
  status: VisitStatus;
  adminNote: string;
  isWalkIn: boolean;
  reviewedByUid: string;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicStatusResponse {
  registrationNumber: string;
  fullName: string;
  origin: string;
  purpose: string;
  meetWith: string;
  visitDate: string;
  visitTime: string;
  visitorCount: number;
  submittedAt: string;
  updatedAt: string;
  status: VisitStatus;
  adminNote: string;
  history: Array<{
    oldStatus: string;
    newStatus: VisitStatus;
    note: string;
    actorName: string;
    createdAt: string;
  }>;
}

export interface VisitorSummary {
  id: string;
  fullName: string;
  origin: string;
  category: string;
  phone: string;
  email: string;
  totalRequests: number;
  completedVisits: number;
  lastVisitDate: string | null;
  createdAt: string;
  requests: VisitRequestRecord[];
}

export interface GuestBookEntry {
  id: string;
  requestId: string;
  registrationNumber: string;
  fullName: string;
  origin: string;
  purpose: string;
  meetWith: string;
  arrivalDate: string;
  checkInTime: string;
  checkOutTime: string | null;
  receivedByUid: string;
  receivedByName: string;
  isWalkIn: boolean;
  note: string;
  createdAt: string;
}

export interface ActivityLogEntry {
  id: string;
  adminUid: string;
  adminName: string;
  action: string;
  targetType: string;
  targetRef: string;
  details: string;
  createdAt: string;
}

export interface DashboardMetrics {
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  rejectedRequests: number;
  completedRequests: number;
  recentRequests: VisitRequestRecord[];
  urgentPending: VisitRequestRecord[];
  upcomingApproved: VisitRequestRecord[];
  recentActivities: ActivityLogEntry[];
  visitSeries: Array<{
    label: string;
    dateKey: string;
    total: number;
  }>;
}

export type ReportPeriod = 'harian' | 'mingguan' | 'bulanan' | 'tahunan' | 'rentang';

export interface ReportSummary {
  totalRequests: number;
  approved: number;
  rejected: number;
  pending: number;
  completed: number;
}

export interface ReportData {
  period: ReportPeriod;
  periodLabel: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  settings: SchoolSettings;
  summary: ReportSummary;
  rows: VisitRequestRecord[];
}
