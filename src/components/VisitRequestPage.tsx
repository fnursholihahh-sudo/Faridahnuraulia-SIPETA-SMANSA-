import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  CheckCircle2,
  Copy,
  FileUp,
  SearchCheck,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type { SchoolSettings, VisitStatus } from '../types.ts';
import { formatDateIndo, getLocalDateStr } from '../lib/api.ts';
import { submitPublicVisitRequest } from '../lib/firestoreService.ts';
import { formatUserFriendlyFirestoreError } from '../lib/firebase.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface VisitRequestPageProps {
  settings: SchoolSettings;
  onGoStatusWithCode: (regNumber: string) => void;
  onGoHome: () => void;
}

interface SubmissionSummary {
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
}

export function VisitRequestPage({
  settings,
  onGoStatusWithCode,
  onGoHome,
}: VisitRequestPageProps) {
  const todayStr = getLocalDateStr();
  const maxBytes = settings.maxUploadMb * 1024 * 1024;
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Visitor identity
  const [fullName, setFullName] = useState('');
  const [origin, setOrigin] = useState('');
  const [category, setCategory] = useState(
    settings.visitorCategories[0] || 'Umum / Lainnya'
  );
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');

  // Visit info
  const [purpose, setPurpose] = useState('');
  const [meetWith, setMeetWith] = useState(
    settings.targetUnits[0] || 'Bagian Tata Usaha / Administrasi'
  );
  const [visitDate, setVisitDate] = useState(todayStr);
  const [visitTime, setVisitTime] = useState('09:00');
  const [visitorCount, setVisitorCount] = useState('1');
  const [additionalNote, setAdditionalNote] = useState('');

  // Document
  const [docPayload, setDocPayload] = useState<{
    name: string;
    mime: string;
    size: number;
    dataBase64: string;
  } | null>(null);

  // Consents
  const [consentAccurate, setConsentAccurate] = useState(false);
  const [consentRules, setConsentRules] = useState(false);
  const [consentPrivacy, setConsentPrivacy] = useState(false);

  // State
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<SubmissionSummary | null>(null);
  const [copied, setCopied] = useState(false);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      setErrorMsg('Format file tidak diizinkan. Unggah dokumen berformat PDF, JPG, atau PNG.');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (file.size > maxBytes) {
      setErrorMsg(
        `Ukuran file melebihi batas maksimal ${settings.maxUploadMb} MB. Pilih file yang lebih kecil.`
      );
      if (fileRef.current) fileRef.current.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDocPayload({
          name: file.name,
          mime: file.type,
          size: file.size,
          dataBase64: reader.result,
        });
      }
    };
    reader.onerror = () => setErrorMsg('Gagal membaca dokumen yang dipilih.');
    reader.readAsDataURL(file);
  }

  function validateForm(): string | null {
    if (fullName.trim().length < 2) return 'Nama lengkap wajib diisi minimal 2 karakter.';
    if (origin.trim().length < 2)
      return 'Asal instansi atau organisasi wajib diisi (isi "Umum" jika kunjungan pribadi).';
    if (!category) return 'Kategori pengunjung wajib dipilih.';
    const cleanedPhone = phone.replace(/[\s\-().]/g, '');
    if (!/^\+?[0-9]{9,15}$/.test(cleanedPhone))
      return 'Nomor telepon / WhatsApp tidak valid (gunakan 9–15 digit angka).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()))
      return 'Format alamat email tidak valid.';
    if (purpose.trim().length < 5)
      return 'Tujuan kunjungan wajib diisi secara jelas (minimal 5 karakter).';
    if (!meetWith.trim()) return 'Pihak yang ingin ditemui wajib dipilih.';
    if (!visitDate || visitDate < getLocalDateStr())
      return 'Tanggal kunjungan tidak boleh memilih tanggal yang sudah berlalu.';
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(visitTime)) return 'Jam kunjungan tidak valid.';
    const countNum = Number(visitorCount);
    if (!Number.isInteger(countNum) || countNum < 1 || countNum > 100)
      return 'Jumlah pengunjung harus antara 1 sampai 100 orang.';
    if (!consentAccurate || !consentRules || !consentPrivacy)
      return 'Centang ketiga kotak persetujuan persyaratan kunjungan sebelum mengirim pengajuan.';
    return null;
  }

  function handleOpenConfirm(e: FormEvent) {
    e.preventDefault();
    const err = validateForm();
    if (err) {
      setErrorMsg(err);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setErrorMsg(null);
    setConfirmOpen(true);
  }

  async function handleConfirmSubmit() {
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await submitPublicVisitRequest({
        fullName: fullName.trim(),
        origin: origin.trim(),
        category,
        phone: phone.trim(),
        email: email.trim(),
        purpose: purpose.trim(),
        meetWith,
        visitDate,
        visitTime,
        visitorCount: Number(visitorCount),
        additionalNote: additionalNote.trim(),
        consentAccurate,
        consentRules,
        consentPrivacy,
        documentMeta: docPayload
          ? {
              name: docPayload.name,
              mime: docPayload.mime,
              size: docPayload.size,
            }
          : null,
      });

      setConfirmOpen(false);
      setSubmittedSummary(res.summary);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setConfirmOpen(false);
      setErrorMsg(formatUserFriendlyFirestoreError(err));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForm() {
    setSubmittedSummary(null);
    setFullName('');
    setOrigin('');
    setPhone('');
    setEmail('');
    setPurpose('');
    setAdditionalNote('');
    setVisitDate(getLocalDateStr());
    setVisitTime('09:00');
    setVisitorCount('1');
    setDocPayload(null);
    if (fileRef.current) fileRef.current.value = '';
    setConsentAccurate(false);
    setConsentRules(false);
    setConsentPrivacy(false);
    setCopied(false);
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  if (submittedSummary) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="rounded-2xl glass-card overflow-hidden">
          <div className="bg-galaxy-hero border-b border-[#318BFF]/25 text-[#F5F8FF] p-6 sm:p-8">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#145EFF] to-[#318BFF] flex items-center justify-center shrink-0 glow-blue">
                <CheckCircle2 className="w-6 h-6 text-[#F5F8FF]" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#F5F8FF]">
                  Pengajuan Kunjungan Berhasil Dikirim
                </h1>
                <p className="text-sm text-[#B6CCF0] mt-1">
                  Data pengajuan Anda telah tersimpan di database {settings.schoolName}. Simpan
                  nomor registrasi di bawah ini untuk memantau status persetujuan.
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Highlighted Registration Number */}
            <div className="rounded-xl bg-[#050F26]/80 border border-[#318BFF]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 glow-blue">
              <div>
                <p className="text-xs font-bold text-[#8BCBFF]">Nomor Registrasi Unik Anda</p>
                <p className="text-2xl sm:text-3xl font-extrabold font-mono-tabular text-[#F5F8FF] tracking-wide mt-1">
                  {submittedSummary.registrationNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyCode(submittedSummary.registrationNumber)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold btn-glass rounded-xl whitespace-nowrap"
              >
                <Copy className="w-4 h-4 text-[#8BCBFF]" />
                <span>{copied ? 'Berhasil Disalin' : 'Salin Nomor'}</span>
              </button>
            </div>

            {/* Summary */}
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#318BFF]/15 pb-2.5 gap-4">
                <span className="text-[#9EB7DC]">Status Pengajuan</span>
                <StatusLabel status={submittedSummary.status} />
              </div>
              <div className="flex justify-between border-b border-[#318BFF]/15 pb-2.5 gap-4">
                <span className="text-[#9EB7DC]">Nama Pengunjung</span>
                <span className="font-semibold text-[#F5F8FF] text-right">
                  {submittedSummary.fullName}
                </span>
              </div>
              <div className="flex justify-between border-b border-[#318BFF]/15 pb-2.5 gap-4">
                <span className="text-[#9EB7DC]">Asal Instansi</span>
                <span className="text-[#E6EEFF] text-right">{submittedSummary.origin}</span>
              </div>
              <div className="flex justify-between border-b border-[#318BFF]/15 pb-2.5 gap-4">
                <span className="text-[#9EB7DC]">Tujuan Kunjungan</span>
                <span className="text-[#E6EEFF] text-right">{submittedSummary.purpose}</span>
              </div>
              <div className="flex justify-between border-b border-[#318BFF]/15 pb-2.5 gap-4">
                <span className="text-[#9EB7DC]">Pihak yang Ditemui</span>
                <span className="text-[#E6EEFF] text-right">{submittedSummary.meetWith}</span>
              </div>
              <div className="flex justify-between border-b border-[#318BFF]/15 pb-2.5 gap-4">
                <span className="text-[#9EB7DC]">Jadwal Kunjungan</span>
                <span className="font-mono-tabular text-[#8BCBFF] text-right">
                  {formatDateIndo(submittedSummary.visitDate)} · {submittedSummary.visitTime} WIB
                </span>
              </div>
              <div className="flex justify-between pb-1 gap-4">
                <span className="text-[#9EB7DC]">Jumlah Pengunjung</span>
                <span className="font-mono-tabular text-[#F5F8FF]">
                  {submittedSummary.visitorCount} orang
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#145EFF]/12 border border-[#318BFF]/30 p-4 text-xs sm:text-sm text-[#D6E4FF] leading-relaxed">
              <p className="font-bold text-[#8BCBFF] mb-1">Petunjuk Pemeriksaan Status:</p>
              <p>
                Buka menu <strong className="text-[#F5F8FF]">CEK STATUS</strong> lalu masukkan nomor
                registrasi{' '}
                <span className="font-mono-tabular font-bold text-[#F5F8FF]">
                  {submittedSummary.registrationNumber}
                </span>{' '}
                untuk melihat keputusan admin sekolah (Disetujui / Ditolak) beserta catatannya.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onGoStatusWithCode(submittedSummary.registrationNumber)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold btn-electric rounded-xl"
              >
                <SearchCheck className="w-4 h-4" />
                <span>Cek Status Sekarang</span>
              </button>
              <button
                type="button"
                onClick={handleResetForm}
                className="px-5 py-2.5 text-sm font-semibold btn-glass rounded-xl"
              >
                Ajukan Kunjungan Baru
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="px-5 py-2.5 text-sm font-medium text-[#9EB7DC] hover:text-[#F5F8FF] transition-colors"
              >
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-7">
        <p className="text-xs font-bold tracking-wider uppercase text-[#8BCBFF] mb-1.5">
          {settings.schoolName} · Pelayanan {settings.serviceDays}, {settings.serviceHours}
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F8FF]">
          Formulir Pengajuan Kunjungan
        </h1>
        <p className="text-sm text-[#9EB7DC] mt-1.5">
          Lengkapi seluruh kolom wajib di bawah ini dengan data yang benar untuk mendapatkan nomor
          registrasi kunjungan.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-sm text-red-200"
        >
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleOpenConfirm} className="space-y-6">
        {/* Bagian 1: Identitas Pengunjung */}
        <section className="rounded-2xl glass-card p-6 sm:p-7 space-y-4">
          <div className="border-b border-[#318BFF]/15 pb-3">
            <h2 className="text-base font-bold text-[#F5F8FF]">01. Identitas Pengunjung</h2>
            <p className="text-xs text-[#9EB7DC] mt-0.5">
              Data pribadi hanya digunakan untuk keperluan verifikasi dan administrasi sekolah.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="req-name" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Nama Lengkap <span className="text-red-400">*</span>
              </label>
              <input
                id="req-name"
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Masukkan nama lengkap sesuai kartu identitas"
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="req-origin" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Asal Instansi / Organisasi <span className="text-red-400">*</span>
              </label>
              <input
                id="req-origin"
                type="text"
                required
                maxLength={140}
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder='Contoh: Dinas Pendidikan / "Umum"'
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="req-category" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Kategori Pengunjung <span className="text-red-400">*</span>
              </label>
              <select
                id="req-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              >
                {settings.visitorCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-phone" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Nomor Telepon / WhatsApp Aktif <span className="text-red-400">*</span>
              </label>
              <input
                id="req-phone"
                type="tel"
                required
                maxLength={20}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 081234567890"
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label htmlFor="req-email" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Alamat Email <span className="text-red-400">*</span>
              </label>
              <input
                id="req-email"
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Bagian 2: Informasi Kunjungan */}
        <section className="rounded-2xl glass-card p-6 sm:p-7 space-y-4">
          <div className="border-b border-[#318BFF]/15 pb-3">
            <h2 className="text-base font-bold text-[#F5F8FF]">02. Informasi Kunjungan</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="req-purpose" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Tujuan Kunjungan <span className="text-red-400">*</span>
              </label>
              <input
                id="req-purpose"
                type="text"
                required
                maxLength={250}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Jelaskan keperluan kunjungan secara ringkas dan jelas"
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="req-meet" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Pihak yang Ingin Ditemui <span className="text-red-400">*</span>
              </label>
              <select
                id="req-meet"
                value={meetWith}
                onChange={(e) => setMeetWith(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              >
                {settings.targetUnits.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="req-date" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Tanggal Kunjungan <span className="text-red-400">*</span>
              </label>
              <input
                id="req-date"
                type="date"
                required
                min={todayStr}
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label htmlFor="req-time" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Jam Kunjungan <span className="text-red-400">*</span>
              </label>
              <input
                id="req-time"
                type="time"
                required
                value={visitTime}
                onChange={(e) => setVisitTime(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label htmlFor="req-count" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Jumlah Pengunjung <span className="text-red-400">*</span>
              </label>
              <input
                id="req-count"
                type="number"
                required
                min={1}
                max={100}
                value={visitorCount}
                onChange={(e) => setVisitorCount(e.target.value)}
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm font-mono-tabular"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="req-note" className="block text-sm font-semibold text-[#F5F8FF] mb-1.5">
                Keterangan Tambahan{' '}
                <span className="text-xs font-normal text-[#9EB7DC]">(Opsional)</span>
              </label>
              <textarea
                id="req-note"
                rows={3}
                maxLength={500}
                value={additionalNote}
                onChange={(e) => setAdditionalNote(e.target.value)}
                placeholder="Informasi tambahan mengenai nama rombongan, agenda, atau keperluan khusus..."
                className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Bagian 3: Dokumen Pendukung */}
        <section className="rounded-2xl glass-card p-6 sm:p-7 space-y-4">
          <div className="border-b border-[#318BFF]/15 pb-3">
            <h2 className="text-base font-bold text-[#F5F8FF]">03. Dokumen Pendukung</h2>
            <p className="text-xs text-[#9EB7DC] mt-0.5">
              Unggah surat permohonan atau surat pengantar apabila diperlukan. Format: PDF, JPG,
              atau PNG (maksimal {settings.maxUploadMb} MB).
            </p>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={handleFileChange}
            className="hidden"
          />

          {docPayload ? (
            <div className="rounded-xl border border-[#318BFF]/30 bg-[#050F26]/75 px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#F5F8FF] truncate">{docPayload.name}</p>
                <p className="text-xs text-[#8BCBFF] font-mono-tabular">
                  {(docPayload.size / 1024).toFixed(1)} KB · Tervalidasi
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDocPayload(null);
                  if (fileRef.current) fileRef.current.value = '';
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-300 bg-red-500/15 border border-red-400/35 rounded-lg hover:bg-red-500/25 shrink-0 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full rounded-xl border-2 border-dashed border-[#318BFF]/35 hover:border-[#318BFF] bg-[#050F26]/55 hover:bg-[#145EFF]/10 p-6 flex flex-col items-center justify-center text-center transition-all duration-200"
            >
              <FileUp className="w-6 h-6 text-[#318BFF] mb-2" />
              <span className="text-sm font-semibold text-[#F5F8FF]">
                Pilih Dokumen Pendukung (Opsional)
              </span>
              <span className="text-xs text-[#9EB7DC] mt-1">
                PDF, JPG, atau PNG · Maksimal {settings.maxUploadMb} MB
              </span>
            </button>
          )}
        </section>

        {/* Bagian 4: Persyaratan */}
        <section className="rounded-2xl glass-card p-6 sm:p-7 space-y-3.5">
          <div className="border-b border-[#318BFF]/15 pb-3">
            <h2 className="text-base font-bold text-[#F5F8FF]">04. Pernyataan &amp; Persyaratan</h2>
          </div>

          <label className="flex items-start gap-3 text-sm text-[#D6E4FF] cursor-pointer">
            <input
              type="checkbox"
              checked={consentAccurate}
              onChange={(e) => setConsentAccurate(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[#145EFF] bg-[#050F26] border-[#318BFF]/40"
            />
            <span>Saya menyatakan bahwa seluruh data yang diisi pada formulir ini adalah benar dan dapat dipertanggungjawabkan.</span>
          </label>

          <label className="flex items-start gap-3 text-sm text-[#D6E4FF] cursor-pointer">
            <input
              type="checkbox"
              checked={consentRules}
              onChange={(e) => setConsentRules(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[#145EFF] bg-[#050F26] border-[#318BFF]/40"
            />
            <span>Saya menyetujui ketentuan dan tata tertib kunjungan yang berlaku di {settings.schoolName}.</span>
          </label>

          <label className="flex items-start gap-3 text-sm text-[#D6E4FF] cursor-pointer">
            <input
              type="checkbox"
              checked={consentPrivacy}
              onChange={(e) => setConsentPrivacy(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded accent-[#145EFF] bg-[#050F26] border-[#318BFF]/40"
            />
            <span>Saya memberikan persetujuan pemrosesan data pribadi dan dokumen pendukung untuk keperluan administrasi penerimaan tamu sekolah.</span>
          </label>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onGoHome}
            className="px-5 py-3 text-sm font-semibold btn-glass rounded-xl"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-7 py-3 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
          >
            <Send className="w-4 h-4 shrink-0" />
            <span>KIRIM PENGAJUAN</span>
          </button>
        </div>
      </form>

      {/* Konfirmasi Sebelum Pengajuan Dikirim */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-modal p-6">
            <div className="flex items-center justify-between gap-4 mb-3">
              <h3 className="text-lg font-bold text-[#F5F8FF]">Konfirmasi Pengajuan</h3>
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
                aria-label="Tutup konfirmasi"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-[#B6CCF0] mb-4">
              Pastikan ringkasan data kunjungan berikut sudah benar sebelum dikirim ke admin{' '}
              {settings.schoolName}.
            </p>
            <div className="rounded-xl bg-[#050F26]/80 border border-[#318BFF]/25 p-4 space-y-2 text-xs sm:text-sm mb-5">
              <div className="flex justify-between gap-3">
                <span className="text-[#9EB7DC]">Nama</span>
                <span className="font-semibold text-[#F5F8FF] text-right">{fullName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#9EB7DC]">Instansi</span>
                <span className="text-[#E6EEFF] text-right">{origin}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#9EB7DC]">Tujuan</span>
                <span className="text-[#E6EEFF] text-right">{purpose}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#9EB7DC]">Jadwal</span>
                <span className="font-mono-tabular text-[#8BCBFF] text-right">
                  {formatDateIndo(visitDate)} · {visitTime}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#9EB7DC]">Dokumen</span>
                <span className="text-[#E6EEFF] text-right truncate max-w-[180px]">
                  {docPayload ? docPayload.name : 'Tidak ada'}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 text-sm font-semibold btn-glass rounded-xl"
              >
                Periksa Kembali
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmSubmit()}
                className="px-5 py-2 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
              >
                {submitting ? 'Mengirim...' : 'Ya, Kirim Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
