import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Save, Trash2, UserCog, X } from 'lucide-react';
import type { AdminAccount, AdminRole, SchoolSettings } from '../types.ts';
import { formatUserFriendlyFirestoreError } from '../lib/firebase.ts';
import {
  addAdminAccount,
  deleteAdminAccount,
  listAdmins,
  saveSchoolSettings,
  updateAdminStatus,
} from '../lib/firestoreService.ts';

interface SettingsViewProps {
  currentAdmin: AdminAccount;
  settings: SchoolSettings;
  onSettingsUpdated: (next: SchoolSettings) => void;
}

export function SettingsView({
  currentAdmin,
  settings,
  onSettingsUpdated,
}: SettingsViewProps) {
  const isSuperAdmin = currentAdmin.role === 'super_admin';

  // Settings form state
  const [schoolName, setSchoolName] = useState(settings.schoolName);
  const [npsn, setNpsn] = useState(settings.npsn);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [website, setWebsite] = useState(settings.website);
  const [welcomeTitle, setWelcomeTitle] = useState(settings.welcomeTitle);
  const [welcomeMessage, setWelcomeMessage] = useState(settings.welcomeMessage);
  const [appDescription, setAppDescription] = useState(settings.appDescription);
  const [serviceDays, setServiceDays] = useState(settings.serviceDays);
  const [serviceHours, setServiceHours] = useState(settings.serviceHours);
  const [serviceNote, setServiceNote] = useState(settings.serviceNote);
  const [requirementsText, setRequirementsText] = useState(settings.requirements.join('\n'));
  const [rulesText, setRulesText] = useState(settings.rules.join('\n'));
  const [targetUnitsText, setTargetUnitsText] = useState(settings.targetUnits.join('\n'));
  const [categoriesText, setCategoriesText] = useState(settings.visitorCategories.join('\n'));
  const [maxUploadMb, setMaxUploadMb] = useState(String(settings.maxUploadMb));
  const [picTitle, setPicTitle] = useState(settings.picTitle);
  const [picName, setPicName] = useState(settings.picName);

  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Admin accounts management (Firestore admins/{uid}, zero passwords)
  const [admins, setAdmins] = useState<AdminAccount[]>([]);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('admin');
  const [adminSaving, setAdminSaving] = useState(false);

  async function loadAdmins() {
    try {
      const rows = await listAdmins();
      setAdmins(rows);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void loadAdmins();
  }, []);

  function splitLines(txt: string): string[] {
    return txt
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setToastMsg(null);
    try {
      const saved = await saveSchoolSettings(currentAdmin, {
        appName: settings.appName,
        schoolName: schoolName.trim(),
        npsn: npsn.trim(),
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        website: website.trim(),
        welcomeTitle: welcomeTitle.trim(),
        welcomeMessage: welcomeMessage.trim(),
        appDescription: appDescription.trim(),
        serviceDays: serviceDays.trim(),
        serviceHours: serviceHours.trim(),
        serviceNote: serviceNote.trim(),
        requirements: splitLines(requirementsText),
        rules: splitLines(rulesText),
        targetUnits: splitLines(targetUnitsText),
        visitorCategories: splitLines(categoriesText),
        maxUploadMb: Number(maxUploadMb),
        picTitle: picTitle.trim(),
        picName: picName.trim(),
      });
      onSettingsUpdated(saved);
      setToastMsg('Pengaturan sekolah berhasil disimpan ke Firebase Firestore.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleAddAdmin(e: FormEvent) {
    e.preventDefault();
    setAdminSaving(true);
    setErrorMsg(null);
    try {
      const msg = await addAdminAccount({
        uid: newAdminUid.trim(),
        fullName: newAdminName.trim(),
        email: newAdminEmail.trim(),
        role: newAdminRole,
      });
      setToastMsg(msg);
      setAdminModalOpen(false);
      setNewAdminUid('');
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminRole('admin');
      await loadAdmins();
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    } finally {
      setAdminSaving(false);
    }
  }

  async function handleToggleAdminStatus(target: AdminAccount) {
    setErrorMsg(null);
    try {
      const nextStatus = target.status === 'active' ? 'inactive' : 'active';
      const msg = await updateAdminStatus(target, nextStatus);
      setToastMsg(msg);
      await loadAdmins();
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    }
  }

  async function handleDeleteAdmin(target: AdminAccount) {
    setErrorMsg(null);
    try {
      const msg = await deleteAdminAccount(target);
      setToastMsg(msg);
      await loadAdmins();
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    }
  }

  return (
    <div className="space-y-8">
      {toastMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200 flex items-center justify-between gap-3"
        >
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-sm text-red-200"
        >
          {errorMsg}
        </div>
      )}

      {/* Main School Settings Form */}
      <form onSubmit={handleSaveSettings} className="space-y-6">
        <div className="rounded-2xl glass-card p-6 space-y-4">
          <div className="border-b border-[#318BFF]/15 pb-3">
            <h2 className="text-base font-bold text-[#F5F8FF]">
              Profil Sekolah &amp; Informasi Kontak
            </h2>
            <p className="text-xs text-[#9EB7DC] mt-0.5">
              Perubahan langsung disimpan ke Firestore dan tampil pada Beranda, Formulir, serta
              Laporan PDF.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Nama Sekolah</label>
              <input
                type="text"
                required
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">NPSN</label>
              <input
                type="text"
                required
                value={npsn}
                onChange={(e) => setNpsn(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Alamat Sekolah</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Telepon</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Email Sekolah</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Website</label>
              <input
                type="text"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Maksimal Unggah Dokumen (MB)
              </label>
              <select
                value={maxUploadMb}
                onChange={(e) => setMaxUploadMb(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              >
                {[1, 2, 3, 4, 5].map((m) => (
                  <option key={m} value={m}>
                    {m} MB
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-[#F5F8FF] border-b border-[#318BFF]/15 pb-3">
            Informasi Beranda &amp; Pelayanan
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Hari Pelayanan</label>
              <input
                type="text"
                required
                value={serviceDays}
                onChange={(e) => setServiceDays(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Jam Pelayanan</label>
              <input
                type="text"
                required
                value={serviceHours}
                onChange={(e) => setServiceHours(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Catatan Jam Pelayanan
              </label>
              <input
                type="text"
                value={serviceNote}
                onChange={(e) => setServiceNote(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Judul Sambutan</label>
              <input
                type="text"
                value={welcomeTitle}
                onChange={(e) => setWelcomeTitle(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Teks Sambutan</label>
              <textarea
                rows={3}
                value={welcomeMessage}
                onChange={(e) => setWelcomeMessage(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Deskripsi Aplikasi pada Hero Beranda
              </label>
              <textarea
                rows={2}
                value={appDescription}
                onChange={(e) => setAppDescription(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-4">
          <div className="border-b border-[#318BFF]/15 pb-3">
            <h2 className="text-base font-bold text-[#F5F8FF]">
              Persyaratan, Tata Tertib, Pihak Tujuan &amp; Kategori Pengunjung
            </h2>
            <p className="text-xs text-[#9EB7DC] mt-0.5">
              Pisahkan setiap item dengan baris baru (Enter).
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Persyaratan Kunjungan (1 baris = 1 poin)
              </label>
              <textarea
                rows={5}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Tata Tertib Pengunjung (1 baris = 1 poin)
              </label>
              <textarea
                rows={5}
                value={rulesText}
                onChange={(e) => setRulesText(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Pihak / Bagian Sekolah yang Dapat Dituju
              </label>
              <textarea
                rows={5}
                value={targetUnitsText}
                onChange={(e) => setTargetUnitsText(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Kategori Pengunjung
              </label>
              <textarea
                rows={5}
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-[#F5F8FF] border-b border-[#318BFF]/15 pb-3">
            Pengesahan Laporan PDF
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Jabatan Penandatangan
              </label>
              <input
                type="text"
                value={picTitle}
                onChange={(e) => setPicTitle(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                Nama Penandatangan
              </label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Admin Accounts Section */}
      <section className="rounded-2xl glass-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#318BFF]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCog className="w-5 h-5 text-[#318BFF]" />
            <div>
              <h2 className="text-base font-bold text-[#F5F8FF]">Pengaturan Akun Admin (Firebase Auth)</h2>
              <p className="text-xs text-[#9EB7DC]">
                {isSuperAdmin
                  ? 'Kelola akses admin berdasarkan Firebase UID tanpa menyimpan password.'
                  : 'Hanya Admin Utama (Super Admin) yang dapat menambah atau menonaktifkan akun admin.'}
              </p>
            </div>
          </div>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setAdminModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold btn-electric rounded-xl whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Admin</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-[#0B2454]/90 border-b border-[#318BFF]/25 text-xs font-bold text-[#8BCBFF]">
                <th className="py-3 px-4">Nama Lengkap</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Peran</th>
                <th className="py-3 px-4">Status</th>
                {isSuperAdmin && <th className="py-3 px-4 text-right">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#318BFF]/12">
              {admins.map((a) => {
                const isSelf = a.uid === currentAdmin.uid;
                return (
                  <tr
                    key={a.uid}
                    className="bg-[#071734]/45 hover:bg-[#145EFF]/12 transition-colors"
                  >
                    <td className="py-3 px-4 font-semibold text-[#F5F8FF]">
                      {a.fullName}
                      {isSelf && (
                        <span className="ml-2 text-xs font-normal text-[#8BCBFF]">(Anda)</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#D6E4FF]">{a.email}</td>
                    <td className="py-3 px-4 font-medium text-[#E6EEFF]">
                      {a.role === 'super_admin' ? 'Admin Utama' : 'Admin Sekolah'}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-xs font-semibold ${
                          a.status === 'active' ? 'text-emerald-300' : 'text-[#9EB7DC]'
                        }`}
                      >
                        {a.status === 'active' ? 'Aktif' : 'Nonaktif'}
                      </span>
                    </td>
                    {isSuperAdmin && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {!isSelf && (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleToggleAdminStatus(a)}
                              className="px-2.5 py-1.5 text-xs font-semibold btn-glass rounded-lg"
                            >
                              {a.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAdmin(a)}
                              className="p-1.5 text-red-300 hover:bg-red-500/20 rounded-lg border border-transparent hover:border-red-400/35 transition-colors"
                              aria-label="Hapus akun admin"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Add Admin Modal */}
      {adminModalOpen && isSuperAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-modal p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#F5F8FF]">Tambah Akun Admin</h3>
              <button
                type="button"
                onClick={() => setAdminModalOpen(false)}
                className="p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#9EB7DC] mb-3">
              Masukkan Firebase Auth UID akun yang dibuat di Firebase Console (atau tampil pada
              pesan akses saat login pertama). Tidak ada password yang disimpan di sini.
            </p>
            <button
              type="button"
              onClick={() => {
                setNewAdminName('Admin Tata Usaha SMANSA');
                setNewAdminEmail('admin@sipetasmansa.sch.id');
                setNewAdminRole('super_admin');
              }}
              className="w-full mb-3.5 px-3 py-2 text-xs font-semibold btn-glass rounded-xl text-[#8BCBFF] hover:text-[#F5F8FF]"
            >
              Isi Data Admin Tata Usaha SMANSA (admin@sipetasmansa.sch.id)
            </button>
            <form onSubmit={handleAddAdmin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Firebase UID</label>
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Contoh: xYz123AbC..."
                  className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Email Identitas Firebase</label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Hak Akses</label>
                <select
                  value={newAdminRole}
                  onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                  className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
                >
                  <option value="admin">Admin Sekolah</option>
                  <option value="super_admin">Admin Utama (Super Admin)</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdminModalOpen(false)}
                  className="px-4 py-2 text-sm font-semibold btn-glass rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={adminSaving}
                  className="px-5 py-2 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
                >
                  {adminSaving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
