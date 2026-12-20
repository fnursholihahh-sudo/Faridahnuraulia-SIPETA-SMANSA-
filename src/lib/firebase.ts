import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  browserLocalPersistence,
  getAuth,
  setPersistence,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Persist Firebase Authentication session across page refreshes and browser restarts
// until the admin explicitly signs out.
export const authPersistenceReady = setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Gagal mengatur persistensi sesi Firebase Auth:', err);
});

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const FIRESTORE_DATABASE_ID = firebaseConfig.firestoreDatabaseId;
export const BOOTSTRAPPED_SUPER_ADMIN_EMAIL = 'fnursholihahh@gmail.com';
export const SYSTEM_ADMIN_USERNAME = 'adminsmansa';
export const SYSTEM_ADMIN_EMAIL = 'admin@sipetasmansa.sch.id';
export const SYSTEM_ADMIN_DISPLAY_NAME = 'Admin Tata Usaha SMANSA';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatUserFriendlyFirestoreError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  let parsedError = raw;
  try {
    const obj = JSON.parse(raw) as { error?: string };
    if (typeof obj?.error === 'string') parsedError = obj.error;
  } catch {
    // plain message
  }
  const lower = parsedError.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Izin akses Firestore ditolak. Periksa aturan keamanan atau pastikan Anda login dengan akun admin yang berwenang.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Kuota harian Firebase Firestore telah tercapai. Silakan coba lagi setelah reset harian.';
  }
  if (lower.includes('client is offline') || lower.includes('unavailable')) {
    return 'Tidak dapat terhubung ke server Firebase Firestore. Periksa koneksi internet Anda lalu coba lagi.';
  }
  if (lower.includes('failed-precondition')) {
    return 'Operasi database memerlukan indeks atau konfigurasi tambahan di Firestore.';
  }
  return parsedError || 'Terjadi kesalahan saat mengakses database Firebase Firestore.';
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();
