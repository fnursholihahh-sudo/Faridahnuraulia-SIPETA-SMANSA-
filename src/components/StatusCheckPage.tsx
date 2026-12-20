import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Clock, SearchCheck } from 'lucide-react';
import type { PublicStatusResponse, SchoolSettings } from '../types.ts';
import {
  STATUS_STYLE_MAP,
  formatDateIndo,
  formatDateTimeIndo,
} from '../lib/api.ts';
import { subscribePublicStatus } from '../lib/firestoreService.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface StatusCheckPageProps {
  settings: SchoolSettings;
  initialRegNumber?: string;
}

export function StatusCheckPage({ settings, initialRegNumber = '' }: StatusCheckPageProps) {
  const [regInput, setRegInput] = useState(initialRegNumber);
  const [activeCode, setActiveCode] = useState(initialRegNumber.trim().toUpperCase());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PublicStatusResponse | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  function startLookup(codeRaw: string) {
    const cleaned = codeRaw.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg('Masukkan nomor registrasi Anda terlebih dahulu.');
      setResult(null);
      return;
    }

    if (unsubRef.current) {
      unsubRef.current();
      unsubRef.current = null;
    }

    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    setActiveCode(cleaned);

    unsubRef.current = subscribePublicStatus(
      cleaned,
      (data) => {
        setLoading(false);
        if (!data) {
          setResult(null);
          setErrorMsg(
            `Nomor registrasi ${cleaned} tidak ditemukan di database ${settings.schoolName}. Periksa kembali kode Anda.`
          );
          return;
        }
        setErrorMsg(null);
        setResult(data);
      },
      (msg) => {
        setLoading(false);
        setResult(null);
        setErrorMsg(msg);
      }
    );
  }

  useEffect(() => {
    if (initialRegNumber) {
      setRegInput(initialRegNumber);
      startLookup(initialRegNumber);
    }
    return () => {
      if (unsubRef.current) {
        unsubRef.current();
        unsubRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRegNumber]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    startLookup(regInput);
  }

  void activeCode;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <div className="mb-7">
        <p className="text-xs font-bold tracking-wider uppercase text-[#8BCBFF] mb-1.5">
          {settings.appName} · {settings.schoolName}
        </p>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F5F8FF]">
          Cek Status Pengajuan Kunjungan
        </h1>
        <p className="text-sm text-[#9EB7DC] mt-1.5">
          Masukkan nomor registrasi unik yang Anda peroleh setelah mengirim formulir pengajuan
          kunjungan.
        </p>
      </div>

      {/* Search Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl glass-card p-5 sm:p-6 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={regInput}
          onChange={(e) => setRegInput(e.target.value.toUpperCase())}
          placeholder="Contoh: SMANSA-20261220-XXXX"
          aria-label="Nomor registrasi kunjungan"
          className="flex-1 rounded-xl galaxy-input px-4 py-3 text-sm font-mono-tabular font-semibold uppercase tracking-wide"
        />
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold btn-electric rounded-xl disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <SearchCheck className="w-4 h-4 shrink-0" />
          <span>{loading ? 'Memeriksa...' : 'Periksa Status'}</span>
        </button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-400/35 bg-red-500/15 px-5 py-4 text-sm text-red-200"
        >
          {errorMsg}
        </div>
      )}

      {result && (
        <div className="mt-6 space-y-5">
          <div className="rounded-2xl glass-card overflow-hidden">
            <div className="px-6 py-5 border-b border-[#318BFF]/20 bg-[#0B2454]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#8BCBFF]">Nomor Registrasi</p>
                <p className="text-xl font-extrabold font-mono-tabular text-[#F5F8FF] mt-0.5">
                  {result.registrationNumber}
                </p>
              </div>
              <StatusLabel status={result.status} />
            </div>

            <div className="p-6 space-y-5">
              {/* Status explanation */}
              <div
                className={`rounded-xl border p-4 text-xs sm:text-sm ${
                  STATUS_STYLE_MAP[result.status].bg
                } ${STATUS_STYLE_MAP[result.status].border} ${
                  STATUS_STYLE_MAP[result.status].text
                }`}
              >
                <p className="font-bold mb-0.5">Keterangan Status: {result.status}</p>
                <p>{STATUS_STYLE_MAP[result.status].desc}</p>
              </div>

              {/* Allowed non-sensitive details only (NO email, NO phone, NO document) */}
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="border-b border-[#318BFF]/15 pb-2.5">
                  <dt className="text-xs text-[#9EB7DC]">Nama Pengunjung</dt>
                  <dd className="font-semibold text-[#F5F8FF] mt-0.5">{result.fullName}</dd>
                </div>
                <div className="border-b border-[#318BFF]/15 pb-2.5">
                  <dt className="text-xs text-[#9EB7DC]">Asal Instansi</dt>
                  <dd className="font-medium text-[#E6EEFF] mt-0.5">{result.origin}</dd>
                </div>
                <div className="border-b border-[#318BFF]/15 pb-2.5 sm:col-span-2">
                  <dt className="text-xs text-[#9EB7DC]">Tujuan Kunjungan</dt>
                  <dd className="font-medium text-[#E6EEFF] mt-0.5">{result.purpose}</dd>
                </div>
                <div className="border-b border-[#318BFF]/15 pb-2.5">
                  <dt className="text-xs text-[#9EB7DC]">Tanggal Pengajuan</dt>
                  <dd className="font-mono-tabular text-[#D6E4FF] mt-0.5">
                    {formatDateTimeIndo(result.submittedAt)}
                  </dd>
                </div>
                <div className="border-b border-[#318BFF]/15 pb-2.5">
                  <dt className="text-xs text-[#9EB7DC]">Jadwal Kunjungan</dt>
                  <dd className="font-mono-tabular font-semibold text-[#8BCBFF] mt-0.5">
                    {formatDateIndo(result.visitDate)} · {result.visitTime} WIB
                  </dd>
                </div>
              </dl>

              {/* Admin Note */}
              <div className="rounded-xl border border-[#318BFF]/25 bg-[#050F26]/65 p-4">
                <p className="text-xs font-bold text-[#8BCBFF] mb-1">
                  {result.status === 'DITOLAK'
                    ? 'Alasan Penolakan / Catatan Admin'
                    : 'Catatan dari Admin Sekolah'}
                </p>
                <p className="text-sm text-[#E6EEFF] leading-relaxed">
                  {result.adminNote ||
                    (result.status === 'MENUNGGU PERSETUJUAN'
                      ? 'Belum ada keputusan dari admin sekolah. Silakan periksa kembali secara berkala.'
                      : 'Tidak ada catatan tambahan dari admin.')}
                </p>
              </div>
            </div>
          </div>

          {/* Status History Timeline */}
          <div className="rounded-2xl glass-card p-6">
            <h2 className="text-sm font-bold text-[#F5F8FF] mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#318BFF]" />
              <span>Riwayat Perubahan Status</span>
            </h2>
            <ol className="space-y-4">
              {result.history.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm">
                  <span className="mt-1.5 w-2.5 h-2.5 rounded-full bg-[#318BFF] shadow-[0_0_8px_rgba(49,139,255,0.8)] shrink-0" />
                  <div className="min-w-0 flex-1 border-b border-[#318BFF]/15 pb-3 last:border-b-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusLabel status={item.newStatus} compact />
                      <time className="text-xs font-mono-tabular text-[#9EB7DC]">
                        {formatDateTimeIndo(item.createdAt)}
                      </time>
                    </div>
                    {item.note && (
                      <p className="text-xs sm:text-sm text-[#B6CCF0] mt-1.5">{item.note}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
