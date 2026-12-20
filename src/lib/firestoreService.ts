import type { User } from 'firebase/auth';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  ActivityLogEntry,
  AdminAccount,
  AdminRole,
  AdminStatus,
  DashboardMetrics,
  GuestBookEntry,
  PublicStatusResponse,
  ReportData,
  ReportPeriod,
  SchoolSettings,
  VisitHistoryEntry,
  VisitRequestRecord,
  VisitStatus,
  VisitorSummary,
} from '../types.ts';
import {
  BOOTSTRAPPED_SUPER_ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from './firebase.ts';

export const VISIT_REQUESTS_COL = 'visit_requests';
export const VISIT_STATUS_COL = 'visit_status';
export const ADMINS_COL = 'admins';
export const GUEST_BOOK_COL = 'guest_book';
export const SETTINGS_COL = 'school_settings';
export const SETTINGS_DOC_ID = 'main';
export const ACTIVITY_LOGS_COL = 'activity_logs';
export const APP_META_COL = 'app_meta';
export const ADMIN_BOOTSTRAP_DOC_ID = 'admin_bootstrap';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  appName: 'SIPETA SMANSA',
  schoolName: 'SMA Negeri 1 Bandung',
  npsn: '20219271',
  address: 'Jl. Ir. H. Juanda No. 93, Bandung',
  phone: '(022) 2503948',
  email: 'humas@sman1bdg.sch.id',
  website: 'https://sman1bdg.sch.id',
  welcomeTitle: 'Selamat Datang di Layanan Penerimaan Tamu Digital',
  welcomeMessage:
    'SIPETA SMANSA memudahkan tamu, orang tua siswa, alumni, dan instansi mitra dalam mengajukan kunjungan secara tertib, cepat, dan terpantau langsung oleh SMA Negeri 1 Bandung.',
  appDescription:
    'Sistem Informasi Penerimaan Tamu Digital SMA Negeri 1 Bandung untuk pengajuan kunjungan, verifikasi admin, buku tamu digital, dan rekap laporan PDF.',
  serviceDays: 'Senin – Jumat',
  serviceHours: '07.30 – 15.00 WIB',
  serviceNote: 'Kecuali hari libur nasional dan jadwal kegiatan khusus sekolah.',
  requirements: [
    'Mengisi formulir pengajuan kunjungan dengan data identitas yang valid.',
    'Menunjukkan nomor registrasi unik kepada petugas penerima tamu saat hadir.',
    'Membawa kartu identitas diri yang masih berlaku (KTP / SIM / Kartu Pelajar).',
    'Melampirkan surat tugas atau surat pengantar apabila mewakili instansi.',
  ],
  rules: [
    'Berpakaian rapi, sopan, dan mematuhi tata tertib lingkungan SMA Negeri 1 Bandung.',
    'Melapor kepada petugas keamanan/resepsionis dan mengenakan tanda pengenal tamu.',
    'Menunggu persetujuan jadwal sebelum datang berkunjung di luar keadaan darurat.',
    'Menjaga kebersihan, ketertiban, dan ketenangan selama berada di area sekolah.',
  ],
  targetUnits: [
    'Bagian Tata Usaha / Administrasi',
    'Kepala Sekolah',
    'Wakasek Kurikulum',
    'Wakasek Kesiswaan',
    'Wakasek Sarana & Prasarana',
    'Wakasek Humas',
    'Bimbingan Konseling (BK)',
    'Guru / Wali Kelas',
    'Perpustakaan',
    'Lainnya',
  ],
  visitorCategories: [
    'Orang Tua / Wali Siswa',
    'Instansi Pemerintah',
    'Perguruan Tinggi / Sekolah Lain',
    'Mahasiswa / Peneliti',
    'Alumni',
    'Mitra / Perusahaan',
    'Media / Pers',
    'Umum / Lainnya',
  ],
  maxUploadMb: 2,
  picTitle: 'Kepala Sub Bagian Tata Usaha',
  picName: 'Admin Penerimaan Tamu SMA Negeri 1 Bandung',
  updatedAt: '',
};

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function timestampToIso(val: unknown): string {
  if (!val) return '';
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

function generateRandomCode(len = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const buf = new Uint8Array(len);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(buf);
  } else {
    for (let i = 0; i < len; i += 1) {
      buf[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[buf[i] % chars.length];
  }
  return out;
}

export function generateRegistrationNumber(visitDate: string): string {
  const compactDate = visitDate.replace(/-/g, '').slice(0, 8);
  const stamp = /^\d{8}$/.test(compactDate)
    ? compactDate
    : new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `SMANSA-${stamp}-${generateRandomCode(4)}`;
}

function generateDocId(prefix: string): string {
  const rand = generateRandomCode(8).toLowerCase();
  return `${prefix}-${Date.now()}-${rand}`;
}

function mapVisitRequestDoc(id: string, data: Record<string, unknown>): VisitRequestRecord {
  const docName = typeof data.documentOriginalName === 'string' && data.documentOriginalName.length > 0
    ? data.documentOriginalName
    : null;
  const docMime = typeof data.documentMime === 'string' && data.documentMime.length > 0
    ? data.documentMime
    : null;
  const docSize = typeof data.documentSize === 'number' && data.documentSize > 0
    ? data.documentSize
    : null;

  return {
    id,
    registrationNumber: String(data.registrationNumber || id),
    fullName: String(data.fullName || ''),
    origin: String(data.origin || ''),
    category: String(data.category || ''),
    phone: String(data.phone || ''),
    email: String(data.email || ''),
    purpose: String(data.purpose || ''),
    meetWith: String(data.meetWith || ''),
    visitDate: String(data.visitDate || ''),
    visitTime: String(data.visitTime || ''),
    visitorCount: Number(data.visitorCount || 1),
    additionalNote: String(data.additionalNote || ''),
    documentOriginalName: docName,
    documentMime: docMime,
    documentSize: docSize,
    hasDocument: Boolean(data.hasDocument),
    status: (String(data.status || 'MENUNGGU PERSETUJUAN') as VisitStatus),
    adminNote: String(data.adminNote || ''),
    isWalkIn: Boolean(data.isWalkIn),
    reviewedByUid: String(data.reviewedByUid || ''),
    reviewedByName:
      typeof data.reviewedByName === 'string' && data.reviewedByName.length > 0
        ? data.reviewedByName
        : null,
    reviewedAt: data.reviewedAt ? timestampToIso(data.reviewedAt) : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapGuestBookDoc(id: string, data: Record<string, unknown>): GuestBookEntry {
  return {
    id,
    requestId: String(data.requestId || ''),
    registrationNumber: String(data.registrationNumber || ''),
    fullName: String(data.fullName || ''),
    origin: String(data.origin || ''),
    purpose: String(data.purpose || ''),
    meetWith: String(data.meetWith || ''),
    arrivalDate: String(data.arrivalDate || ''),
    checkInTime: String(data.checkInTime || ''),
    checkOutTime:
      typeof data.checkOutTime === 'string' && data.checkOutTime.length > 0
        ? data.checkOutTime
        : null,
    receivedByUid: String(data.receivedByUid || ''),
    receivedByName: String(data.receivedByName || ''),
    isWalkIn: Boolean(data.isWalkIn),
    note: String(data.note || ''),
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapActivityDoc(id: string, data: Record<string, unknown>): ActivityLogEntry {
  return {
    id,
    adminUid: String(data.adminUid || ''),
    adminName: String(data.adminName || ''),
    action: String(data.action || ''),
    targetType: String(data.targetType || ''),
    targetRef: String(data.targetRef || ''),
    details: String(data.details || ''),
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapAdminDoc(uid: string, data: Record<string, unknown>): AdminAccount {
  return {
    id: uid,
    uid,
    fullName: String(data.fullName || 'Admin'),
    email: String(data.email || ''),
    role: data.role === 'super_admin' ? 'super_admin' : 'admin',
    status: data.status === 'inactive' ? 'inactive' : 'active',
    createdAt: timestampToIso(data.createdAt),
  };
}

function mapSettingsDoc(data: Record<string, unknown>): SchoolSettings {
  return {
    appName: String(data.appName || DEFAULT_SCHOOL_SETTINGS.appName),
    schoolName: String(data.schoolName || DEFAULT_SCHOOL_SETTINGS.schoolName),
    npsn: String(data.npsn || DEFAULT_SCHOOL_SETTINGS.npsn),
    address: String(data.address || DEFAULT_SCHOOL_SETTINGS.address),
    phone: String(data.phone || DEFAULT_SCHOOL_SETTINGS.phone),
    email: String(data.email || DEFAULT_SCHOOL_SETTINGS.email),
    website: String(data.website || DEFAULT_SCHOOL_SETTINGS.website),
    welcomeTitle: String(data.welcomeTitle || DEFAULT_SCHOOL_SETTINGS.welcomeTitle),
    welcomeMessage: String(data.welcomeMessage || DEFAULT_SCHOOL_SETTINGS.welcomeMessage),
    appDescription: String(data.appDescription || DEFAULT_SCHOOL_SETTINGS.appDescription),
    serviceDays: String(data.serviceDays || DEFAULT_SCHOOL_SETTINGS.serviceDays),
    serviceHours: String(data.serviceHours || DEFAULT_SCHOOL_SETTINGS.serviceHours),
    serviceNote: String(data.serviceNote || DEFAULT_SCHOOL_SETTINGS.serviceNote),
    requirements: Array.isArray(data.requirements)
      ? data.requirements.filter((x): x is string => typeof x === 'string')
      : DEFAULT_SCHOOL_SETTINGS.requirements,
    rules: Array.isArray(data.rules)
      ? data.rules.filter((x): x is string => typeof x === 'string')
      : DEFAULT_SCHOOL_SETTINGS.rules,
    targetUnits: Array.isArray(data.targetUnits)
      ? data.targetUnits.filter((x): x is string => typeof x === 'string')
      : DEFAULT_SCHOOL_SETTINGS.targetUnits,
    visitorCategories: Array.isArray(data.visitorCategories)
      ? data.visitorCategories.filter((x): x is string => typeof x === 'string')
      : DEFAULT_SCHOOL_SETTINGS.visitorCategories,
    maxUploadMb:
      typeof data.maxUploadMb === 'number' && data.maxUploadMb >= 1 && data.maxUploadMb <= 5
        ? data.maxUploadMb
        : DEFAULT_SCHOOL_SETTINGS.maxUploadMb,
    picTitle: String(data.picTitle || DEFAULT_SCHOOL_SETTINGS.picTitle),
    picName: String(data.picName || DEFAULT_SCHOOL_SETTINGS.picName),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

// ==================== PUBLIC OPERATIONS ====================

export async function fetchSchoolSettings(): Promise<SchoolSettings> {
  const path = `${SETTINGS_COL}/${SETTINGS_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, SETTINGS_COL, SETTINGS_DOC_ID));
    if (!snap.exists()) return DEFAULT_SCHOOL_SETTINGS;
    return mapSettingsDoc(snap.data() as Record<string, unknown>);
  } catch (err) {
    console.warn('Menggunakan profil default sekolah karena pengaturan belum terbaca:', err);
    void path;
    return DEFAULT_SCHOOL_SETTINGS;
  }
}

export interface SubmitVisitRequestInput {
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
  documentMeta: { name: string; mime: string; size: number } | null;
  consentAccurate: boolean;
  consentRules: boolean;
  consentPrivacy: boolean;
}

export async function submitPublicVisitRequest(input: SubmitVisitRequestInput): Promise<{
  registrationNumber: string;
  summary: {
    registrationNumber: string;
    fullName: string;
    origin: string;
    category: string;
    purpose: string;
    meetWith: string;
    visitDate: string;
    visitTime: string;
    visitorCount: number;
    hasDocument: boolean;
    documentName: string | null;
    status: VisitStatus;
    submittedAt: string;
  };
}> {
  const fullName = input.fullName.trim().slice(0, 120);
  const origin = input.origin.trim().slice(0, 140);
  const category = input.category.trim().slice(0, 80);
  const phone = input.phone.replace(/[\s\-().]/g, '').trim().slice(0, 25);
  const email = input.email.trim().toLowerCase().slice(0, 160);
  const purpose = input.purpose.trim().slice(0, 250);
  const meetWith = input.meetWith.trim().slice(0, 140);
  const visitDate = input.visitDate.trim().slice(0, 10);
  const visitTime = input.visitTime.trim().slice(0, 5);
  const visitorCount = Math.min(100, Math.max(1, Math.round(Number(input.visitorCount) || 1)));
  const additionalNote = input.additionalNote.trim().slice(0, 500);

  const hasDocument = Boolean(input.documentMeta);
  const docName = input.documentMeta ? input.documentMeta.name.slice(0, 160) : '';
  const docMime = input.documentMeta ? input.documentMeta.mime.slice(0, 80) : '';
  const docSize = input.documentMeta ? Math.min(10485760, Math.max(0, input.documentMeta.size)) : 0;

  const registrationNumber = generateRegistrationNumber(visitDate);
  const requestPath = `${VISIT_REQUESTS_COL}/${registrationNumber}`;

  try {
    const batch = writeBatch(db);

    batch.set(doc(db, VISIT_REQUESTS_COL, registrationNumber), {
      registrationNumber,
      fullName,
      origin,
      category,
      phone,
      email,
      purpose,
      meetWith,
      visitDate,
      visitTime,
      visitorCount,
      additionalNote,
      hasDocument,
      documentOriginalName: docName,
      documentMime: docMime,
      documentSize: docSize,
      status: 'MENUNGGU PERSETUJUAN',
      adminNote: '',
      isWalkIn: false,
      consentAccurate: input.consentAccurate === true,
      consentRules: input.consentRules === true,
      consentPrivacy: input.consentPrivacy === true,
      reviewedByUid: '',
      reviewedByName: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, VISIT_STATUS_COL, registrationNumber), {
      registrationNumber,
      fullName,
      origin,
      purpose,
      meetWith,
      visitDate,
      visitTime,
      visitorCount,
      status: 'MENUNGGU PERSETUJUAN',
      adminNote: '',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, VISIT_STATUS_COL, registrationNumber, 'history', 'initial'), {
      oldStatus: '',
      newStatus: 'MENUNGGU PERSETUJUAN',
      note: 'Pengajuan kunjungan diterima oleh sistem SIPETA SMANSA.',
      actorName: 'Sistem',
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      registrationNumber,
      summary: {
        registrationNumber,
        fullName,
        origin,
        category,
        purpose,
        meetWith,
        visitDate,
        visitTime,
        visitorCount,
        hasDocument,
        documentName: hasDocument ? docName : null,
        status: 'MENUNGGU PERSETUJUAN',
        submittedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, requestPath);
  }
}

export function subscribePublicStatus(
  regNumberRaw: string,
  onUpdate: (data: PublicStatusResponse | null) => void,
  onError: (message: string) => void
): Unsubscribe {
  const regNumber = regNumberRaw.trim().toUpperCase();
  if (!/^SMANSA-[A-Z0-9\-]+$/.test(regNumber)) {
    onError('Format nomor registrasi tidak valid. Gunakan format seperti SMANSA-20261220-XXXX.');
    return () => {};
  }

  let latestStatus: Omit<PublicStatusResponse, 'history'> | null = null;
  let latestHistory: PublicStatusResponse['history'] = [];
  let unsubHistory: Unsubscribe | null = null;

  const emit = () => {
    if (!latestStatus) {
      onUpdate(null);
      return;
    }
    onUpdate({
      ...latestStatus,
      history: latestHistory,
    });
  };

  const statusPath = `${VISIT_STATUS_COL}/${regNumber}`;
  const unsubStatus = onSnapshot(
    doc(db, VISIT_STATUS_COL, regNumber),
    (snap) => {
      if (!snap.exists()) {
        latestStatus = null;
        latestHistory = [];
        if (unsubHistory) {
          unsubHistory();
          unsubHistory = null;
        }
        onUpdate(null);
        return;
      }

      const d = snap.data() as Record<string, unknown>;
      latestStatus = {
        registrationNumber: String(d.registrationNumber || regNumber),
        fullName: String(d.fullName || ''),
        origin: String(d.origin || ''),
        purpose: String(d.purpose || ''),
        meetWith: String(d.meetWith || ''),
        visitDate: String(d.visitDate || ''),
        visitTime: String(d.visitTime || ''),
        visitorCount: Number(d.visitorCount || 1),
        submittedAt: timestampToIso(d.submittedAt),
        updatedAt: timestampToIso(d.updatedAt),
        status: String(d.status || 'MENUNGGU PERSETUJUAN') as VisitStatus,
        adminNote: String(d.adminNote || ''),
      };
      emit();

      if (!unsubHistory) {
        const histPath = `${VISIT_STATUS_COL}/${regNumber}/history`;
        const histQuery = query(
          collection(db, VISIT_STATUS_COL, regNumber, 'history'),
          orderBy('createdAt', 'asc'),
          limit(50)
        );
        unsubHistory = onSnapshot(
          histQuery,
          (hSnap) => {
            latestHistory = hSnap.docs.map((docSnap) => {
              const hd = docSnap.data() as Record<string, unknown>;
              return {
                oldStatus: String(hd.oldStatus || ''),
                newStatus: String(hd.newStatus || 'MENUNGGU PERSETUJUAN') as VisitStatus,
                note: String(hd.note || ''),
                actorName: String(hd.actorName || 'Sistem'),
                createdAt: timestampToIso(hd.createdAt),
              };
            });
            emit();
          },
          (err) => {
            console.warn('History listener error:', histPath, err);
          }
        );
      }
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, statusPath);
      } catch {
        onError('Gagal memeriksa status pengajuan dari database Firebase Firestore.');
      }
    }
  );

  return () => {
    unsubStatus();
    if (unsubHistory) unsubHistory();
  };
}

// ==================== ADMIN BOOTSTRAP & AUTH RESOLUTION ====================

export async function isAdminInitialized(): Promise<boolean> {
  const path = `${APP_META_COL}/${ADMIN_BOOTSTRAP_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, APP_META_COL, ADMIN_BOOTSTRAP_DOC_ID));
    return snap.exists() && snap.data()?.initialized === true;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

let registrationInProgress = false;

export function isInitialRegistrationInProgress(): boolean {
  return registrationInProgress;
}

export async function registerInitialAdmin(input: {
  fullName: string;
  email: string;
  password: string;
}): Promise<AdminAccount> {
  const fullName = input.fullName.trim().slice(0, 120);
  const email = input.email.trim().toLowerCase().slice(0, 160);
  const password = input.password;

  if (fullName.length < 2) {
    throw new Error('Nama lengkap minimal 2 karakter.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Format email Admin Tata Usaha tidak valid.');
  }
  if (password.length < 8) {
    throw new Error('Password minimal 8 karakter agar akun tetap aman.');
  }

  // Re-check atomic lock before calling Firebase Auth
  const alreadyInitialized = await isAdminInitialized();
  if (alreadyInitialized) {
    throw new Error('Akun admin utama sudah dibuat. Silakan login menggunakan email dan password.');
  }

  registrationInProgress = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const uid = cred.user.uid;
    const adminPath = `${ADMINS_COL}/${uid}`;

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, ADMINS_COL, uid), {
        uid,
        fullName,
        email,
        role: 'super_admin',
        status: 'active',
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, APP_META_COL, ADMIN_BOOTSTRAP_DOC_ID), {
        initialized: true,
        createdAt: serverTimestamp(),
      });
      await batch.commit();

      return {
        id: uid,
        uid,
        fullName,
        email,
        role: 'super_admin',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
    } catch (err) {
      // Do not leave a half-initialized signed-in session if Firestore rejected the batch
      try {
        await signOut(auth);
      } catch {
        // ignore sign-out error
      }
      handleFirestoreError(err, OperationType.WRITE, adminPath);
    }
  } finally {
    registrationInProgress = false;
  }
}

export async function resolveAdminProfile(user: User): Promise<AdminAccount | null> {
  const uid = user.uid;
  const email = (user.email || '').toLowerCase();
  const docPath = `${ADMINS_COL}/${uid}`;

  try {
    const snap = await getDoc(doc(db, ADMINS_COL, uid));
    if (snap.exists()) {
      const account = mapAdminDoc(uid, snap.data() as Record<string, unknown>);
      if (account.status !== 'active') {
        await signOut(auth);
        throw new Error('Akun admin Anda sedang dinonaktifkan.');
      }
      if (account.role !== 'super_admin') {
        await signOut(auth);
        throw new Error('Akses dashboard SIPETA SMANSA dibatasi khusus untuk akun Super Admin.');
      }
      return account;
    }

    // Preserve verified owner email access if already configured in Firebase Auth
    if (user.emailVerified && email === BOOTSTRAPPED_SUPER_ADMIN_EMAIL.toLowerCase()) {
      const fullName = (user.displayName || 'Admin Utama SMAN 1 Bandung').trim().slice(0, 120);
      await setDoc(doc(db, ADMINS_COL, uid), {
        uid,
        fullName,
        email,
        role: 'super_admin',
        status: 'active',
        createdAt: serverTimestamp(),
      });
      return {
        id: uid,
        uid,
        fullName,
        email,
        role: 'super_admin',
        status: 'active',
        createdAt: new Date().toISOString(),
      };
    }

    await signOut(auth);
    throw new Error(
      `Akun (${email || uid}) belum terdaftar sebagai Super Admin SIPETA SMANSA.`
    );
  } catch (err) {
    if (err instanceof Error && err.message.includes('SIPETA SMANSA')) {
      throw err;
    }
    if (err instanceof Error && err.message.includes('dinonaktifkan')) {
      throw err;
    }
    if (err instanceof Error && err.message.includes('Super Admin')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}

// ==================== ADMIN REAL-TIME LISTENERS ====================

export function subscribeAdminRequests(
  onData: (rows: VisitRequestRecord[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, VISIT_REQUESTS_COL),
    orderBy('createdAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) =>
        mapVisitRequestDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, VISIT_REQUESTS_COL);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeAdminGuestBook(
  onData: (rows: GuestBookEntry[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, GUEST_BOOK_COL), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) =>
        mapGuestBookDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, GUEST_BOOK_COL);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export function subscribeAdminActivities(
  onData: (rows: ActivityLogEntry[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, ACTIVITY_LOGS_COL), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) =>
        mapActivityDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(rows);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, ACTIVITY_LOGS_COL);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export async function fetchRequestHistory(regNumber: string): Promise<VisitHistoryEntry[]> {
  const path = `${VISIT_STATUS_COL}/${regNumber}/history`;
  try {
    const q = query(
      collection(db, VISIT_STATUS_COL, regNumber, 'history'),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const hd = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        requestId: regNumber,
        oldStatus: String(hd.oldStatus || ''),
        newStatus: String(hd.newStatus || 'MENUNGGU PERSETUJUAN') as VisitStatus,
        note: String(hd.note || ''),
        actorName: String(hd.actorName || 'Sistem'),
        createdAt: timestampToIso(hd.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// ==================== ADMIN MUTATIONS ====================

export async function updateVisitRequestStatus(
  admin: AdminAccount,
  record: VisitRequestRecord,
  nextStatus: VisitStatus,
  adminNoteRaw: string
): Promise<string> {
  const adminNote = adminNoteRaw.trim().slice(0, 500);
  if (nextStatus === 'DITOLAK' && adminNote.length < 5) {
    throw new Error('Alasan penolakan wajib diisi minimal 5 karakter.');
  }

  const regNumber = record.registrationNumber;
  const reqPath = `${VISIT_REQUESTS_COL}/${regNumber}`;

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, VISIT_REQUESTS_COL, regNumber), {
      status: nextStatus,
      adminNote,
      reviewedByUid: admin.uid,
      reviewedByName: admin.fullName,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, VISIT_STATUS_COL, regNumber), {
      status: nextStatus,
      adminNote,
      updatedAt: serverTimestamp(),
    });

    const histId = generateDocId('h');
    batch.set(doc(db, VISIT_STATUS_COL, regNumber, 'history', histId), {
      oldStatus: record.status,
      newStatus: nextStatus,
      note:
        adminNote ||
        (nextStatus === record.status
          ? 'Catatan admin diperbarui.'
          : `Status diperbarui menjadi ${nextStatus}.`),
      actorName: admin.fullName,
      createdAt: serverTimestamp(),
    });

    const logId = generateDocId('log');
    batch.set(doc(db, ACTIVITY_LOGS_COL, logId), {
      adminUid: admin.uid,
      adminName: admin.fullName,
      action: nextStatus === record.status ? 'UPDATE_CATATAN' : `UBAH_STATUS_${nextStatus}`,
      targetType: 'visit_requests',
      targetRef: regNumber,
      details:
        nextStatus === record.status
          ? `Memperbarui catatan pada ${regNumber}.`
          : `Mengubah status ${regNumber} dari ${record.status} ke ${nextStatus}.`,
      createdAt: serverTimestamp(),
    });

    await batch.commit();
    return nextStatus === record.status
      ? 'Catatan admin berhasil diperbarui.'
      : `Status pengajuan ${regNumber} berhasil diperbarui menjadi ${nextStatus}.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, reqPath);
  }
}

export async function deleteVisitRequest(
  admin: AdminAccount,
  record: VisitRequestRecord
): Promise<string> {
  const regNumber = record.registrationNumber;
  const reqPath = `${VISIT_REQUESTS_COL}/${regNumber}`;
  try {
    const histSnap = await getDocs(
      query(collection(db, VISIT_STATUS_COL, regNumber, 'history'), limit(50))
    );
    const batch = writeBatch(db);
    histSnap.docs.forEach((hd) => {
      batch.delete(hd.ref);
    });
    batch.delete(doc(db, VISIT_REQUESTS_COL, regNumber));
    batch.delete(doc(db, VISIT_STATUS_COL, regNumber));
    batch.set(doc(db, ACTIVITY_LOGS_COL, generateDocId('log')), {
      adminUid: admin.uid,
      adminName: admin.fullName,
      action: 'HAPUS_PENGAJUAN',
      targetType: 'visit_requests',
      targetRef: regNumber,
      details: `Menghapus pengajuan ${regNumber} atas nama ${record.fullName}.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return `Pengajuan ${regNumber} berhasil dihapus dari Firestore.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, reqPath);
  }
}

export async function checkInApprovedRequest(
  admin: AdminAccount,
  record: VisitRequestRecord,
  arrivalDate: string,
  checkInTime: string,
  noteRaw: string
): Promise<string> {
  const entryId = generateDocId('gb');
  const note = noteRaw.trim().slice(0, 500);
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, GUEST_BOOK_COL, entryId), {
      requestId: record.registrationNumber,
      registrationNumber: record.registrationNumber,
      fullName: record.fullName,
      origin: record.origin,
      purpose: record.purpose,
      meetWith: record.meetWith,
      arrivalDate,
      checkInTime,
      checkOutTime: '',
      receivedByUid: admin.uid,
      receivedByName: admin.fullName,
      isWalkIn: false,
      note,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, ACTIVITY_LOGS_COL, generateDocId('log')), {
      adminUid: admin.uid,
      adminName: admin.fullName,
      action: 'CHECK_IN',
      targetType: 'guest_book',
      targetRef: record.registrationNumber,
      details: `Check-in pengunjung ${record.fullName} (${record.registrationNumber}).`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return `Check-in ${record.fullName} (${record.registrationNumber}) berhasil dicatat.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${GUEST_BOOK_COL}/${entryId}`);
  }
}

export async function createWalkInEntry(
  admin: AdminAccount,
  payload: {
    fullName: string;
    origin: string;
    phone: string;
    email: string;
    purpose: string;
    meetWith: string;
    arrivalDate: string;
    checkInTime: string;
    note: string;
  }
): Promise<string> {
  const registrationNumber = generateRegistrationNumber(payload.arrivalDate);
  const fullName = payload.fullName.trim().slice(0, 120);
  const origin = (payload.origin.trim() || 'Umum').slice(0, 140);
  const phone = payload.phone.trim().slice(0, 25);
  const email = payload.email.trim().toLowerCase().slice(0, 160);
  const purpose = payload.purpose.trim().slice(0, 250);
  const meetWith = payload.meetWith.trim().slice(0, 140);
  const note = payload.note.trim().slice(0, 500);

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, VISIT_REQUESTS_COL, registrationNumber), {
      registrationNumber,
      fullName,
      origin,
      category: 'Tamu Langsung (Walk-in)',
      phone,
      email,
      purpose,
      meetWith,
      visitDate: payload.arrivalDate,
      visitTime: payload.checkInTime,
      visitorCount: 1,
      additionalNote: note,
      hasDocument: false,
      documentOriginalName: '',
      documentMime: '',
      documentSize: 0,
      status: 'DISETUJUI',
      adminNote: note || 'Diterima langsung oleh admin sekolah.',
      isWalkIn: true,
      consentAccurate: true,
      consentRules: true,
      consentPrivacy: true,
      reviewedByUid: admin.uid,
      reviewedByName: admin.fullName,
      reviewedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, VISIT_STATUS_COL, registrationNumber), {
      registrationNumber,
      fullName,
      origin,
      purpose,
      meetWith,
      visitDate: payload.arrivalDate,
      visitTime: payload.checkInTime,
      visitorCount: 1,
      status: 'DISETUJUI',
      adminNote: note || 'Diterima langsung oleh admin sekolah.',
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, VISIT_STATUS_COL, registrationNumber, 'history', 'initial'), {
      oldStatus: '',
      newStatus: 'DISETUJUI',
      note: 'Tamu langsung dicatat dan disetujui oleh admin sekolah.',
      actorName: admin.fullName,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, GUEST_BOOK_COL, generateDocId('gb')), {
      requestId: registrationNumber,
      registrationNumber,
      fullName,
      origin,
      purpose,
      meetWith,
      arrivalDate: payload.arrivalDate,
      checkInTime: payload.checkInTime,
      checkOutTime: '',
      receivedByUid: admin.uid,
      receivedByName: admin.fullName,
      isWalkIn: true,
      note,
      createdAt: serverTimestamp(),
    });
    batch.set(doc(db, ACTIVITY_LOGS_COL, generateDocId('log')), {
      adminUid: admin.uid,
      adminName: admin.fullName,
      action: 'WALK_IN',
      targetType: 'guest_book',
      targetRef: registrationNumber,
      details: `Tamu langsung ${fullName} dicatat (${registrationNumber}).`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return `Tamu langsung ${fullName} (${registrationNumber}) berhasil dicatat.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${VISIT_REQUESTS_COL}/${registrationNumber}`);
  }
}

export async function checkOutGuestBook(
  admin: AdminAccount,
  entry: GuestBookEntry,
  linkedRequest: VisitRequestRecord | undefined,
  checkOutTime: string
): Promise<string> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, GUEST_BOOK_COL, entry.id), {
      checkOutTime,
      note: entry.note,
    });
    if (linkedRequest && linkedRequest.status !== 'SELESAI') {
      batch.update(doc(db, VISIT_REQUESTS_COL, linkedRequest.registrationNumber), {
        status: 'SELESAI',
        adminNote: linkedRequest.adminNote,
        reviewedByUid: admin.uid,
        reviewedByName: admin.fullName,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, VISIT_STATUS_COL, linkedRequest.registrationNumber), {
        status: 'SELESAI',
        adminNote: linkedRequest.adminNote,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, VISIT_STATUS_COL, linkedRequest.registrationNumber, 'history', generateDocId('h')), {
        oldStatus: linkedRequest.status,
        newStatus: 'SELESAI',
        note: `Kunjungan selesai (check-out pukul ${checkOutTime} WIB).`,
        actorName: admin.fullName,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, ACTIVITY_LOGS_COL, generateDocId('log')), {
      adminUid: admin.uid,
      adminName: admin.fullName,
      action: 'CHECK_OUT',
      targetType: 'guest_book',
      targetRef: entry.registrationNumber,
      details: `Check-out ${entry.fullName} pukul ${checkOutTime} WIB.`,
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return `Check-out ${entry.fullName} berhasil dicatat.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${GUEST_BOOK_COL}/${entry.id}`);
  }
}

// ==================== SETTINGS & ADMINS ====================

export async function saveSchoolSettings(
  admin: AdminAccount,
  settings: Omit<SchoolSettings, 'updatedAt'>
): Promise<SchoolSettings> {
  const path = `${SETTINGS_COL}/${SETTINGS_DOC_ID}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, SETTINGS_COL, SETTINGS_DOC_ID), {
      ...settings,
      maxUploadMb: Math.min(5, Math.max(1, Number(settings.maxUploadMb) || 2)),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, ACTIVITY_LOGS_COL, generateDocId('log')), {
      adminUid: admin.uid,
      adminName: admin.fullName,
      action: 'UPDATE_PENGATURAN',
      targetType: 'school_settings',
      targetRef: SETTINGS_DOC_ID,
      details: 'Memperbarui profil dan pengaturan layanan SIPETA SMANSA.',
      createdAt: serverTimestamp(),
    });
    await batch.commit();
    return {
      ...settings,
      updatedAt: new Date().toISOString(),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listAdmins(): Promise<AdminAccount[]> {
  try {
    const snap = await getDocs(query(collection(db, ADMINS_COL), limit(100)));
    return snap.docs.map((d) => mapAdminDoc(d.id, d.data() as Record<string, unknown>));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, ADMINS_COL);
  }
}

export async function addAdminAccount(payload: {
  uid: string;
  fullName: string;
  email: string;
  role: AdminRole;
}): Promise<string> {
  const uid = payload.uid.trim();
  if (!/^[a-zA-Z0-9_\-]{6,128}$/.test(uid)) {
    throw new Error('UID Firebase tidak valid. Gunakan UID dari Firebase Authentication.');
  }
  const path = `${ADMINS_COL}/${uid}`;
  try {
    await setDoc(doc(db, ADMINS_COL, uid), {
      uid,
      fullName: payload.fullName.trim().slice(0, 120),
      email: payload.email.trim().toLowerCase().slice(0, 160),
      role: payload.role,
      status: 'active',
      createdAt: serverTimestamp(),
    });
    return `Akun admin ${payload.fullName.trim()} berhasil ditambahkan.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAdminStatus(target: AdminAccount, status: AdminStatus): Promise<string> {
  const path = `${ADMINS_COL}/${target.uid}`;
  try {
    await updateDoc(doc(db, ADMINS_COL, target.uid), {
      fullName: target.fullName,
      email: target.email,
      role: target.role,
      status,
    });
    return `Status admin ${target.fullName} diubah menjadi ${status === 'active' ? 'Aktif' : 'Nonaktif'}.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteAdminAccount(target: AdminAccount): Promise<string> {
  const path = `${ADMINS_COL}/${target.uid}`;
  try {
    await deleteDoc(doc(db, ADMINS_COL, target.uid));
    return `Akun admin ${target.fullName} berhasil dihapus.`;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ==================== PURE AGGREGATIONS FROM LIVE FIRESTORE ====================

function addDaysLocal(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function computeDashboardMetrics(
  requests: VisitRequestRecord[],
  activities: ActivityLogEntry[],
  todayStr: string
): DashboardMetrics {
  const pending = requests.filter((r) => r.status === 'MENUNGGU PERSETUJUAN');
  const approved = requests.filter((r) => r.status === 'DISETUJUI');
  const rejected = requests.filter((r) => r.status === 'DITOLAK');
  const completed = requests.filter((r) => r.status === 'SELESAI');

  const visitSeries = Array.from({ length: 7 }, (_, i) => {
    const dk = addDaysLocal(todayStr, i - 6);
    const parts = dk.split('-');
    const label = `${parts[2]}/${parts[1]}`;
    const total = requests.filter((r) => r.visitDate === dk).length;
    return { label, dateKey: dk, total };
  });

  const upcomingApproved = [...approved]
    .filter((r) => r.visitDate >= todayStr)
    .sort((a, b) => (a.visitDate + a.visitTime).localeCompare(b.visitDate + b.visitTime))
    .slice(0, 6);

  return {
    totalRequests: requests.length,
    pendingRequests: pending.length,
    approvedRequests: approved.length,
    rejectedRequests: rejected.length,
    completedRequests: completed.length,
    recentRequests: requests.slice(0, 6),
    urgentPending: pending.slice(0, 5),
    upcomingApproved,
    recentActivities: activities.slice(0, 8),
    visitSeries,
  };
}

export function computeVisitorsDirectory(requests: VisitRequestRecord[]): VisitorSummary[] {
  const map = new Map<string, VisitorSummary>();
  for (const r of requests) {
    const key = (r.email || r.phone || r.fullName).trim().toLowerCase();
    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        id: key,
        fullName: r.fullName,
        origin: r.origin,
        category: r.category,
        phone: r.phone,
        email: r.email,
        totalRequests: 1,
        completedVisits: r.status === 'SELESAI' ? 1 : 0,
        lastVisitDate: r.visitDate || null,
        createdAt: r.createdAt,
        requests: [r],
      });
    } else {
      existing.totalRequests += 1;
      if (r.status === 'SELESAI') existing.completedVisits += 1;
      if (!existing.lastVisitDate || r.visitDate > existing.lastVisitDate) {
        existing.lastVisitDate = r.visitDate;
      }
      existing.requests.push(r);
    }
  }
  return Array.from(map.values()).sort((a, b) =>
    (b.lastVisitDate || '').localeCompare(a.lastVisitDate || '')
  );
}

export function buildReportData(
  requests: VisitRequestRecord[],
  settings: SchoolSettings,
  params: {
    period: ReportPeriod;
    date: string;
    month: string;
    year: string;
    startDate: string;
    endDate: string;
  }
): ReportData {
  let startDate = params.date;
  let endDate = params.date;
  let periodLabel = params.date;

  if (params.period === 'harian') {
    const [y, m, d] = params.date.split('-').map(Number);
    periodLabel = `${d} ${MONTHS_ID[(m || 1) - 1]} ${y}`;
  } else if (params.period === 'mingguan') {
    const [y, m, d] = params.date.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const day = dt.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    const s = new Date(dt);
    s.setDate(dt.getDate() + diff);
    const e = new Date(s);
    e.setDate(s.getDate() + 6);
    const fmt = (o: Date) =>
      `${o.getFullYear()}-${String(o.getMonth() + 1).padStart(2, '0')}-${String(
        o.getDate()
      ).padStart(2, '0')}`;
    startDate = fmt(s);
    endDate = fmt(e);
    periodLabel = `${startDate} s.d. ${endDate}`;
  } else if (params.period === 'bulanan') {
    const [y, m] = params.month.split('-').map(Number);
    const lastDay = new Date(y, m || 1, 0).getDate();
    startDate = `${params.month}-01`;
    endDate = `${params.month}-${String(lastDay).padStart(2, '0')}`;
    periodLabel = `${MONTHS_ID[(m || 1) - 1]} ${y}`;
  } else if (params.period === 'tahunan') {
    startDate = `${params.year}-01-01`;
    endDate = `${params.year}-12-31`;
    periodLabel = `Tahun ${params.year}`;
  } else {
    startDate = params.startDate <= params.endDate ? params.startDate : params.endDate;
    endDate = params.startDate <= params.endDate ? params.endDate : params.startDate;
    periodLabel = `${startDate} s.d. ${endDate}`;
  }

  const rows = requests
    .filter((r) => r.visitDate >= startDate && r.visitDate <= endDate)
    .sort((a, b) => (a.visitDate + a.visitTime).localeCompare(b.visitDate + b.visitTime));

  return {
    period: params.period,
    periodLabel,
    startDate,
    endDate,
    generatedAt: new Date().toISOString(),
    settings,
    summary: {
      totalRequests: rows.length,
      approved: rows.filter((r) => r.status === 'DISETUJUI').length,
      rejected: rows.filter((r) => r.status === 'DITOLAK').length,
      pending: rows.filter((r) => r.status === 'MENUNGGU PERSETUJUAN').length,
      completed: rows.filter((r) => r.status === 'SELESAI').length,
    },
    rows,
  };
}
