import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { BellRing, X } from 'lucide-react';
import type {
  ActivityLogEntry,
  AdminAccount,
  GuestBookEntry,
  SchoolSettings,
  VisitRequestRecord,
} from './types.ts';
import { getLocalDateStr } from './lib/api.ts';
import { auth, authPersistenceReady, formatUserFriendlyFirestoreError } from './lib/firebase.ts';
import {
  DEFAULT_SCHOOL_SETTINGS,
  computeDashboardMetrics,
  fetchSchoolSettings,
  isInitialRegistrationInProgress,
  resolveAdminProfile,
  subscribeAdminActivities,
  subscribeAdminGuestBook,
  subscribeAdminRequests,
} from './lib/firestoreService.ts';
import { PublicShell, type PublicPageRoute } from './components/PublicShell.tsx';
import { HomePage } from './components/HomePage.tsx';
import { VisitRequestPage } from './components/VisitRequestPage.tsx';
import { StatusCheckPage } from './components/StatusCheckPage.tsx';
import { AdminLoginPage } from './components/AdminLoginPage.tsx';
import { DashboardLayout, type AdminTab } from './components/DashboardLayout.tsx';
import { OverviewView } from './components/OverviewView.tsx';
import { VisitRequestsView } from './components/VisitRequestsView.tsx';
import { VerificationView } from './components/VerificationView.tsx';
import { VisitorsDirectoryView } from './components/VisitorsDirectoryView.tsx';
import { GuestBookDigitalView } from './components/GuestBookDigitalView.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { SettingsView } from './components/SettingsView.tsx';

type TopRoute = 'beranda' | 'ajukan' | 'cek-status' | 'admin-login' | 'dashboard';

function readRouteFromHash(): TopRoute {
  const h = window.location.hash.replace('#', '');
  if (h === 'ajukan-kunjungan') return 'ajukan';
  if (h === 'cek-status') return 'cek-status';
  if (h === 'admin-login') return 'admin-login';
  if (h === 'dashboard') return 'dashboard';
  return 'beranda';
}

export default function App() {
  const [route, setRoute] = useState<TopRoute>(() => readRouteFromHash());
  const [booting, setBooting] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [currentAdmin, setCurrentAdmin] = useState<AdminAccount | null>(null);
  const [statusLookupCode, setStatusLookupCode] = useState('');

  // Shared live Firestore state for Admin Dashboard (single listener set)
  const [adminTab, setAdminTab] = useState<AdminTab>('dashboard');
  const [requests, setRequests] = useState<VisitRequestRecord[]>([]);
  const [guestBook, setGuestBook] = useState<GuestBookEntry[]>([]);
  const [activities, setActivities] = useState<ActivityLogEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [firestoreError, setFirestoreError] = useState<string | null>(null);

  const [liveToast, setLiveToast] = useState<{
    id: string;
    registrationNumber: string;
    fullName: string;
    origin: string;
  } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const initializedSnapshotRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set());

  const navigate = useCallback((next: TopRoute) => {
    setRoute(next);
    const hashMap: Record<TopRoute, string> = {
      beranda: '#beranda',
      ajukan: '#ajukan-kunjungan',
      'cek-status': '#cek-status',
      'admin-login': '#admin-login',
      dashboard: '#dashboard',
    };
    window.history.replaceState(null, '', hashMap[next]);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Load school settings once from Firestore
  useEffect(() => {
    let active = true;
    void fetchSchoolSettings().then((s) => {
      if (active) setSettings(s);
    });
    return () => {
      active = false;
    };
  }, []);

  // Auth Readiness Gate (Firebase Authentication with persistent local session)
  useEffect(() => {
    let active = true;
    let unsubAuth: (() => void) | undefined;

    void authPersistenceReady.finally(() => {
      if (!active) return;
      unsubAuth = onAuthStateChanged(auth, async (user) => {
        if (!active) return;
        if (!user) {
          setCurrentAdmin(null);
          setRequests([]);
          setGuestBook([]);
          setActivities([]);
          initializedSnapshotRef.current = false;
          seenIdsRef.current.clear();
          setAuthReady(true);
          setBooting(false);
          if (readRouteFromHash() === 'dashboard') {
            navigate('admin-login');
          }
          return;
        }

        if (isInitialRegistrationInProgress()) {
          return;
        }

        try {
          const profile = await resolveAdminProfile(user);
          if (!active) return;
          setCurrentAdmin(profile);
          if (profile && readRouteFromHash() === 'admin-login') {
            navigate('dashboard');
          }
        } catch (err) {
          if (!active) return;
          setCurrentAdmin(null);
          setFirestoreError(formatUserFriendlyFirestoreError(err));
          if (readRouteFromHash() === 'dashboard') {
            navigate('admin-login');
          }
        } finally {
          if (active) {
            setAuthReady(true);
            setBooting(false);
          }
        }
      });
    });

    return () => {
      active = false;
      if (unsubAuth) unsubAuth();
    };
  }, [navigate]);

  // Redirect already authenticated Super Admin directly from login page to dashboard
  useEffect(() => {
    if (authReady && currentAdmin && route === 'admin-login') {
      navigate('dashboard');
    }
  }, [authReady, currentAdmin, route, navigate]);

  useEffect(() => {
    const handleHashChange = () => {
      const next = readRouteFromHash();
      if (next === 'dashboard' && !currentAdmin) {
        navigate('admin-login');
      } else if (next === 'admin-login' && currentAdmin) {
        navigate('dashboard');
      } else {
        setRoute(next);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentAdmin, navigate]);

  // Single shared set of real-time Firestore onSnapshot listeners for authenticated admin
  const adminUid = currentAdmin?.uid;
  useEffect(() => {
    if (!authReady || !adminUid) return;

    setDataLoading(true);
    setFirestoreError(null);
    initializedSnapshotRef.current = false;
    seenIdsRef.current.clear();

    const unsubReqs = subscribeAdminRequests(
      (rows) => {
        setDataLoading(false);
        setFirestoreError(null);

        if (!initializedSnapshotRef.current) {
          seenIdsRef.current = new Set(rows.map((r) => r.id));
          initializedSnapshotRef.current = true;
        } else {
          // Detect newly arriving pending submissions from any device/browser
          const newestArrived = rows.find(
            (r) => !seenIdsRef.current.has(r.id) && r.status === 'MENUNGGU PERSETUJUAN'
          );
          rows.forEach((r) => seenIdsRef.current.add(r.id));

          if (newestArrived) {
            setLiveToast({
              id: newestArrived.id,
              registrationNumber: newestArrived.registrationNumber,
              fullName: newestArrived.fullName,
              origin: newestArrived.origin,
            });
            if (toastTimerRef.current !== null) {
              window.clearTimeout(toastTimerRef.current);
            }
            toastTimerRef.current = window.setTimeout(() => {
              setLiveToast(null);
            }, 9000);
          }
        }

        setRequests(rows);
      },
      (err) => {
        setDataLoading(false);
        setFirestoreError(formatUserFriendlyFirestoreError(err));
      }
    );

    const unsubGuestBook = subscribeAdminGuestBook(
      (rows) => setGuestBook(rows),
      (err) => console.warn('Guest book listener error:', err)
    );

    const unsubActivities = subscribeAdminActivities(
      (rows) => setActivities(rows),
      (err) => console.warn('Activity listener error:', err)
    );

    return () => {
      unsubReqs();
      unsubGuestBook();
      unsubActivities();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, [authReady, adminUid]);

  const metrics = useMemo(
    () => computeDashboardMetrics(requests, activities, getLocalDateStr()),
    [requests, activities]
  );

  function handleLoginSuccess(admin: AdminAccount) {
    setCurrentAdmin(admin);
    setAdminTab('dashboard');
    setFirestoreError(null);
    navigate('dashboard');
  }

  async function handleLogout() {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setLiveToast(null);
    try {
      await signOut(auth);
    } catch {
      // ignore
    }
    setCurrentAdmin(null);
    setRequests([]);
    setGuestBook([]);
    setActivities([]);
    setAdminTab('dashboard');
    navigate('admin-login');
  }

  if (booting) {
    return (
      <div className="min-h-screen bg-galaxy flex items-center justify-center p-6">
        <div className="relative z-10 text-center">
          <div className="w-9 h-9 border-2 border-[#318BFF] border-t-transparent rounded-full animate-spin mx-auto mb-3 glow-blue" />
          <p className="text-sm font-semibold text-[#F5F8FF]">Memuat SIPETA SMANSA...</p>
        </div>
      </div>
    );
  }

  // Separate Admin Login Page
  if (route === 'admin-login') {
    if (currentAdmin) {
      return (
        <div className="min-h-screen bg-galaxy flex items-center justify-center p-6">
          <div className="relative z-10 text-center">
            <div className="w-9 h-9 border-2 border-[#318BFF] border-t-transparent rounded-full animate-spin mx-auto mb-3 glow-blue" />
            <p className="text-sm font-semibold text-[#F5F8FF]">Membuka Dashboard Admin...</p>
          </div>
        </div>
      );
    }
    return (
      <AdminLoginPage
        settings={settings}
        onBackPublic={() => navigate('beranda')}
        onLoginSuccess={(admin) => handleLoginSuccess(admin)}
      />
    );
  }

  // Protected Admin Dashboard (Super Admin only)
  if (route === 'dashboard') {
    if (!currentAdmin || currentAdmin.role !== 'super_admin' || currentAdmin.status !== 'active') {
      return (
        <AdminLoginPage
          settings={settings}
          onBackPublic={() => navigate('beranda')}
          onLoginSuccess={(admin) => handleLoginSuccess(admin)}
        />
      );
    }

    return (
      <DashboardLayout
        admin={currentAdmin}
        settings={settings}
        activeTab={adminTab}
        pendingCount={metrics.pendingRequests}
        onSelectTab={(tab) => setAdminTab(tab)}
        onLogout={() => void handleLogout()}
      >
        {firestoreError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-sm text-red-200"
          >
            {firestoreError}
          </div>
        )}

        {adminTab === 'dashboard' && (
          <OverviewView
            metrics={metrics}
            loading={dataLoading}
            onGoVerify={() => setAdminTab('verifikasi')}
            onGoRequests={() => setAdminTab('pengajuan')}
            onGoGuestBook={() => setAdminTab('buku-tamu')}
          />
        )}

        {adminTab === 'pengajuan' && (
          <VisitRequestsView
            admin={currentAdmin}
            requests={requests}
            loading={dataLoading}
          />
        )}

        {adminTab === 'verifikasi' && (
          <VerificationView
            admin={currentAdmin}
            requests={requests}
            loading={dataLoading}
          />
        )}

        {adminTab === 'pengunjung' && <VisitorsDirectoryView requests={requests} loading={dataLoading} />}

        {adminTab === 'buku-tamu' && (
          <GuestBookDigitalView
            admin={currentAdmin}
            settings={settings}
            requests={requests}
            entries={guestBook}
            loading={dataLoading}
          />
        )}

        {adminTab === 'laporan' && (
          <ReportsView
            requests={requests}
            settings={settings}
          />
        )}

        {adminTab === 'pengaturan' && (
          <SettingsView
            currentAdmin={currentAdmin}
            settings={settings}
            onSettingsUpdated={(updated) => setSettings(updated)}
          />
        )}

        {liveToast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm rounded-2xl glass-modal p-4 border border-[#318BFF]/45 shadow-[0_18px_48px_rgba(5,11,30,0.75)]"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#145EFF]/25 border border-[#318BFF]/40 flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4 text-[#8BCBFF]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#8BCBFF]">
                  Pengajuan Kunjungan Baru
                </p>
                <p className="text-sm font-bold text-[#F5F8FF] truncate mt-0.5">
                  {liveToast.fullName}
                </p>
                <p className="text-xs text-[#B6CCF0] truncate">{liveToast.origin}</p>
                <p className="text-[11px] font-mono-tabular text-[#8BCBFF] mt-1">
                  {liveToast.registrationNumber}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminTab('verifikasi');
                      setLiveToast(null);
                    }}
                    className="px-3 py-1.5 text-xs font-bold btn-electric rounded-lg"
                  >
                    Buka Verifikasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setLiveToast(null)}
                    className="px-3 py-1.5 text-xs font-semibold btn-glass rounded-lg"
                  >
                    Tutup
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLiveToast(null)}
                aria-label="Tutup notifikasi"
                className="p-1 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </DashboardLayout>
    );
  }

  // Public Visitor Portal (BERANDA, AJUKAN KUNJUNGAN, CEK STATUS)
  const publicRoute: PublicPageRoute =
    route === 'ajukan' || route === 'cek-status' ? route : 'beranda';

  return (
    <PublicShell
      activeRoute={publicRoute}
      settings={settings}
      onNavigate={(r) => navigate(r)}
      onOpenAdminLogin={() => navigate(currentAdmin ? 'dashboard' : 'admin-login')}
    >
      {publicRoute === 'beranda' && (
        <HomePage
          settings={settings}
          onGoSubmit={() => navigate('ajukan')}
          onGoStatus={() => navigate('cek-status')}
        />
      )}

      {publicRoute === 'ajukan' && (
        <VisitRequestPage
          settings={settings}
          onGoHome={() => navigate('beranda')}
          onGoStatusWithCode={(code) => {
            setStatusLookupCode(code);
            navigate('cek-status');
          }}
        />
      )}

      {publicRoute === 'cek-status' && (
        <StatusCheckPage settings={settings} initialRegNumber={statusLookupCode} />
      )}
    </PublicShell>
  );
}
