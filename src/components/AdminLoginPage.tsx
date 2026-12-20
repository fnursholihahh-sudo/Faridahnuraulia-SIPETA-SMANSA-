import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { ArrowLeft, Eye, EyeOff, Info, Lock, RefreshCw, UserPlus } from 'lucide-react';
import type { AdminAccount, SchoolSettings } from '../types.ts';
import {
  FIREBASE_PROJECT_ID,
  auth,
  authPersistenceReady,
  formatUserFriendlyFirestoreError,
} from '../lib/firebase.ts';
import {
  isAdminInitialized,
  registerInitialAdmin,
  resolveAdminProfile,
} from '../lib/firestoreService.ts';
import { SmansaMark } from './SipetaLogo.tsx';

interface AdminLoginPageProps {
  settings: SchoolSettings;
  onBackPublic: () => void;
  onLoginSuccess: (admin: AdminAccount) => void;
}

type AuthPageMode = 'checking' | 'setup' | 'login' | 'error';

export function AdminLoginPage({
  settings,
  onBackPublic,
  onLoginSuccess,
}: AdminLoginPageProps) {
  const [mode, setMode] = useState<AuthPageMode>('checking');

  // Setup fields (only shown once when no admin exists yet)
  const [fullName, setFullName] = useState('');

  // Shared Email & Password fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [providerDisabled, setProviderDisabled] = useState(false);

  const checkBootstrapStatus = useCallback(async () => {
    setMode('checking');
    setErrorMsg(null);
    try {
      const initialized = await isAdminInitialized();
      setMode(initialized ? 'login' : 'setup');
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
      setMode('error');
    }
  }, []);

  useEffect(() => {
    void checkBootstrapStatus();
  }, [checkBootstrapStatus]);

  function handleAuthError(err: unknown, context: 'setup' | 'login') {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code || '')
        : '';
    const raw = err instanceof Error ? err.message : String(err);

    if (
      code === 'auth/operation-not-allowed' ||
      raw.includes('OPERATION_NOT_ALLOWED') ||
      raw.includes('PASSWORD_LOGIN_DISABLED') ||
      raw.includes('operation-not-allowed')
    ) {
      setProviderDisabled(true);
      setErrorMsg(
        `Metode autentikasi Email/Password belum diaktifkan pada Firebase Console untuk project ${FIREBASE_PROJECT_ID}.`
      );
      return;
    }

    if (context === 'setup') {
      if (code === 'auth/email-already-in-use') {
        setErrorMsg(
          'Email tersebut sudah terdaftar di Firebase Authentication. Jika akun sudah dibuat sebelumnya, silakan periksa status konfigurasi atau gunakan email khusus lainnya.'
        );
      } else if (code === 'auth/weak-password') {
        setErrorMsg('Password terlalu lemah. Gunakan minimal 8 karakter.');
      } else if (code === 'auth/invalid-email') {
        setErrorMsg('Format email Admin Tata Usaha tidak valid.');
      } else if (raw.includes('sudah dibuat')) {
        setMode('login');
        setErrorMsg(raw);
      } else if (
        raw.includes('minimal') ||
        raw.includes('tidak valid') ||
        raw.includes('SIPETA SMANSA')
      ) {
        setErrorMsg(raw);
      } else {
        setErrorMsg(formatUserFriendlyFirestoreError(err));
      }
      return;
    }

    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-login-credentials'
    ) {
      setErrorMsg('Email atau password tidak sesuai.');
    } else if (code === 'auth/invalid-email') {
      setErrorMsg('Format email tidak valid.');
    } else if (code === 'auth/too-many-requests') {
      setErrorMsg(
        'Terlalu banyak percobaan login gagal. Silakan tunggu beberapa menit lalu coba kembali.'
      );
    } else if (
      raw.includes('SIPETA SMANSA') ||
      raw.includes('dinonaktifkan') ||
      raw.includes('Super Admin')
    ) {
      setErrorMsg(raw);
    } else {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    }
  }

  async function handleSetupSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setProviderDisabled(false);

    if (!fullName.trim() || !email.trim() || !password) {
      setErrorMsg('Lengkapi nama lengkap, email khusus Admin Tata Usaha, dan password.');
      return;
    }

    setSubmitting(true);
    try {
      await authPersistenceReady;
      const admin = await registerInitialAdmin({
        fullName,
        email,
        password,
      });
      setPassword('');
      onLoginSuccess(admin);
    } catch (err) {
      handleAuthError(err, 'setup');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setProviderDisabled(false);

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setErrorMsg('Masukkan email dan password admin.');
      return;
    }

    setSubmitting(true);
    try {
      await authPersistenceReady;
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const admin = await resolveAdminProfile(cred.user);
      if (!admin) {
        setErrorMsg('Akun ini tidak memiliki akses Super Admin SIPETA SMANSA.');
        return;
      }
      setPassword('');
      onLoginSuccess(admin);
    } catch (err) {
      handleAuthError(err, 'login');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-galaxy flex flex-col justify-center px-4 py-10">
      <div className="w-full max-w-md mx-auto relative z-10">
        <button
          type="button"
          onClick={onBackPublic}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#8BCBFF] hover:text-[#F5F8FF] mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Portal Pengunjung</span>
        </button>

        <div className="rounded-2xl glass-card overflow-hidden">
          <div className="bg-galaxy-hero border-b border-[#318BFF]/25 px-6 py-7 text-center">
            <SmansaMark className="w-14 h-14 mx-auto mb-3.5 glow-blue rounded-2xl" light />
            <h1 className="text-xl font-extrabold tracking-tight text-[#F5F8FF]">
              {mode === 'setup'
                ? 'Buat Akun Admin Utama'
                : `Login Admin ${settings.appName}`}
            </h1>
            <p className="text-xs text-[#9EB7DC] mt-1">{settings.schoolName}</p>
          </div>

          <div className="p-6 space-y-5">
            {mode === 'checking' && (
              <div className="py-6 text-center">
                <div className="w-7 h-7 border-2 border-[#318BFF] border-t-transparent rounded-full animate-spin mx-auto mb-3 glow-blue" />
                <p className="text-xs font-semibold text-[#9EB7DC]">Memeriksa status akun admin...</p>
              </div>
            )}

            {mode === 'error' && (
              <div className="space-y-4">
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-xs sm:text-sm text-red-200 leading-relaxed break-words"
                  >
                    {errorMsg}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => void checkBootstrapStatus()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold btn-electric rounded-xl"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Coba Lagi</span>
                </button>
              </div>
            )}

            {mode !== 'checking' && mode !== 'error' && (
              <>
                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-xs sm:text-sm text-red-200 leading-relaxed break-words"
                  >
                    {errorMsg}
                  </div>
                )}

                {providerDisabled && (
                  <div className="rounded-xl border border-amber-400/35 bg-amber-500/12 p-4 text-xs text-amber-100 space-y-2">
                    <div className="flex items-center gap-1.5 font-bold text-amber-200">
                      <Info className="w-4 h-4 shrink-0" />
                      <span>Aktivasi Email/Password di Firebase Console</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-amber-100/90 leading-relaxed">
                      <li>
                        Buka Firebase Console project{' '}
                        <span className="font-mono-tabular font-semibold text-[#F5F8FF]">
                          {FIREBASE_PROJECT_ID}
                        </span>{' '}
                        → <strong>Authentication</strong> → <strong>Sign-in method</strong>.
                      </li>
                      <li>
                        Aktifkan provider <strong>Email/Password</strong>, lalu klik{' '}
                        <strong>Save</strong>.
                      </li>
                      <li>
                        Kembali ke halaman ini lalu kirim formulir kembali.
                      </li>
                    </ol>
                  </div>
                )}

                {mode === 'setup' ? (
                  <form onSubmit={(e) => void handleSetupSubmit(e)} className="space-y-4">
                    <p className="text-xs text-[#B6CCF0] leading-relaxed">
                      Konfigurasi awal satu kali. Daftarkan akun tetap Admin Tata Usaha sebagai
                      Super Admin aplikasi menggunakan Firebase Authentication.
                    </p>

                    <div>
                      <label
                        htmlFor="setup-fullname"
                        className="block text-xs font-bold text-[#F5F8FF] mb-1.5"
                      >
                        Nama Lengkap
                      </label>
                      <input
                        id="setup-fullname"
                        type="text"
                        required
                        autoComplete="name"
                        disabled={submitting}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Admin Tata Usaha SMANSA"
                        className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="setup-email"
                        className="block text-xs font-bold text-[#F5F8FF] mb-1.5"
                      >
                        Email Khusus Admin Tata Usaha
                      </label>
                      <input
                        id="setup-email"
                        type="email"
                        required
                        autoComplete="email"
                        disabled={submitting}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@sipetasmansa.sch.id"
                        className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="setup-password"
                        className="block text-xs font-bold text-[#F5F8FF] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="setup-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={8}
                          autoComplete="new-password"
                          disabled={submitting}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimal 8 karakter"
                          className="w-full rounded-xl galaxy-input pl-3.5 pr-11 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] transition-colors"
                          aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
                    >
                      <UserPlus className="w-4 h-4 shrink-0" />
                      <span>{submitting ? 'Membuat Akun...' : 'Buat Akun Admin'}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-bold text-[#F5F8FF] mb-1.5"
                      >
                        Email
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        autoComplete="email"
                        disabled={submitting}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@sipetasmansa.sch.id"
                        className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-bold text-[#F5F8FF] mb-1.5"
                      >
                        Password
                      </label>
                      <div className="relative">
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          disabled={submitting}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Masukkan password"
                          className="w-full rounded-xl galaxy-input pl-3.5 pr-11 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] transition-colors"
                          aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
                    >
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>{submitting ? 'Memproses...' : 'Login'}</span>
                    </button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
