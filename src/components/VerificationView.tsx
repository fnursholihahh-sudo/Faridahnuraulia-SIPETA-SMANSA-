import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  FileText,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { AdminAccount, VisitRequestRecord } from '../types.ts';
import { formatDateIndo, formatDateTimeIndo, formatFileSize } from '../lib/api.ts';
import { formatUserFriendlyFirestoreError } from '../lib/firebase.ts';
import { updateVisitRequestStatus } from '../lib/firestoreService.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface VerificationViewProps {
  admin: AdminAccount;
  requests: VisitRequestRecord[];
  loading: boolean;
}

export function VerificationView({ admin, requests, loading }: VerificationViewProps) {
  const queue = useMemo(
    () => requests.filter((r) => r.status === 'MENUNGGU PERSETUJUAN'),
    [requests]
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Confirm modal
  const [pendingDecision, setPendingDecision] = useState<'DISETUJUI' | 'DITOLAK' | null>(null);

  const current = useMemo(() => {
    if (queue.length === 0) return null;
    if (selectedId) {
      const found = queue.find((item) => item.id === selectedId);
      if (found) return found;
    }
    return queue[0];
  }, [queue, selectedId]);

  async function handleConfirmDecision() {
    if (!current || !pendingDecision) return;
    if (pendingDecision === 'DITOLAK' && note.trim().length < 5) {
      setErrorMsg('Alasan penolakan wajib diisi minimal 5 karakter.');
      setPendingDecision(null);
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const msg = await updateVisitRequestStatus(admin, current, pendingDecision, note.trim());
      setToastMsg(msg);
      setPendingDecision(null);
      setNote('');
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
      setPendingDecision(null);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && queue.length === 0) {
    return (
      <div className="p-10 text-center text-sm text-[#9EB7DC]">Memuat antrean verifikasi dari Firestore...</div>
    );
  }

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200"
        >
          {toastMsg}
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

      {queue.length === 0 ? (
        <div className="rounded-2xl glass-card p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-[#F5F8FF]">Semua Pengajuan Sudah Diverifikasi</h2>
          <p className="text-sm text-[#9EB7DC] mt-1">
            Saat ini tidak ada pengajuan kunjungan yang menunggu persetujuan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Queue */}
          <div className="lg:col-span-4 rounded-2xl glass-card overflow-hidden">
            <div className="px-4 py-3.5 border-b border-[#318BFF]/20 bg-[#0B2454]/80">
              <p className="text-xs font-bold text-[#8BCBFF]">
                Antrean Menunggu Persetujuan ({queue.length})
              </p>
            </div>
            <div className="divide-y divide-[#318BFF]/12 max-h-[600px] overflow-y-auto">
              {queue.map((item) => {
                const active = item.id === current?.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setNote('');
                      setErrorMsg(null);
                    }}
                    className={`w-full text-left p-4 transition-all duration-200 ${
                      active
                        ? 'bg-[#145EFF]/22 shadow-[inset_0_0_20px_rgba(49,139,255,0.2)]'
                        : 'hover:bg-[#145EFF]/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#8BCBFF]">
                        {item.registrationNumber}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#9EB7DC]">
                        {formatDateIndo(item.visitDate)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#F5F8FF] mt-1 truncate">
                      {item.fullName}
                    </p>
                    <p className="text-xs text-[#9EB7DC] truncate">{item.origin}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Verification Workspace */}
          {current && (
            <div className="lg:col-span-8 rounded-2xl glass-card p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#318BFF]/20 pb-4">
                <div>
                  <p className="text-xs font-mono-tabular font-bold text-[#8BCBFF]">
                    {current.registrationNumber}
                  </p>
                  <h2 className="text-xl font-extrabold text-[#F5F8FF] mt-0.5">
                    {current.fullName}
                  </h2>
                  <p className="text-xs text-[#9EB7DC] mt-0.5">
                    Diajukan {current.createdAt ? formatDateTimeIndo(current.createdAt) : 'Baru saja'}
                  </p>
                </div>
                <StatusLabel status={current.status} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="rounded-xl bg-[#050F26]/70 border border-[#318BFF]/20 p-4 space-y-2">
                  <p className="text-xs font-bold text-[#8BCBFF]">Identitas Pengunjung</p>
                  <p>
                    <span className="text-[#9EB7DC]">Instansi:</span>{' '}
                    <span className="font-medium text-[#F5F8FF]">{current.origin}</span>
                  </p>
                  <p>
                    <span className="text-[#9EB7DC]">Kategori:</span>{' '}
                    <span className="text-[#E6EEFF]">{current.category}</span>
                  </p>
                  <p>
                    <span className="text-[#9EB7DC]">Telepon:</span>{' '}
                    <span className="font-mono-tabular text-[#E6EEFF]">{current.phone || '-'}</span>
                  </p>
                  <p>
                    <span className="text-[#9EB7DC]">Email:</span>{' '}
                    <span className="text-[#E6EEFF] break-all">{current.email || '-'}</span>
                  </p>
                </div>

                <div className="rounded-xl bg-[#050F26]/70 border border-[#318BFF]/20 p-4 space-y-2">
                  <p className="text-xs font-bold text-[#8BCBFF]">Rencana Kunjungan</p>
                  <p>
                    <span className="text-[#9EB7DC]">Jadwal:</span>{' '}
                    <span className="font-mono-tabular font-semibold text-[#8BCBFF]">
                      {formatDateIndo(current.visitDate)} · {current.visitTime} WIB
                    </span>
                  </p>
                  <p>
                    <span className="text-[#9EB7DC]">Bertemu:</span>{' '}
                    <span className="text-[#E6EEFF]">{current.meetWith}</span>
                  </p>
                  <p>
                    <span className="text-[#9EB7DC]">Jumlah:</span>{' '}
                    <span className="font-mono-tabular text-[#E6EEFF]">
                      {current.visitorCount} orang
                    </span>
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[#318BFF]/20 bg-[#050F26]/60 p-4 text-sm">
                <p className="text-xs font-bold text-[#8BCBFF] mb-1">Tujuan &amp; Keterangan</p>
                <p className="font-medium text-[#F5F8FF]">{current.purpose}</p>
                {current.additionalNote && (
                  <p className="text-xs text-[#B6CCF0] mt-1.5">{current.additionalNote}</p>
                )}
              </div>

              {/* Document Metadata */}
              <div className="rounded-xl border border-[#318BFF]/25 bg-[#050F26]/60 p-4 flex items-center gap-3">
                <FileText className="w-5 h-5 text-[#318BFF] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F5F8FF]">Surat Pengantar / Pendukung</p>
                  <p className="text-xs text-[#9EB7DC] truncate">
                    {current.hasDocument
                      ? `${current.documentOriginalName} (${formatFileSize(current.documentSize)})`
                      : 'Pengunjung tidak melampirkan dokumen.'}
                  </p>
                </div>
              </div>

              {/* Decision Note */}
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1.5">
                  Catatan Admin (wajib diisi apabila menolak pengajuan)
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Tuliskan instruksi kedatangan jika disetujui, atau alasan jelas jika ditolak..."
                  className="w-full rounded-xl galaxy-input px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setPendingDecision('DITOLAK')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-red-100 bg-red-600/85 hover:bg-red-600 rounded-xl disabled:opacity-60 transition-colors"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Tolak Pengajuan</span>
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setPendingDecision('DISETUJUI')}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Setujui Kunjungan</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal */}
      {pendingDecision && current && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl glass-modal p-6">
            <h3 className="text-base font-bold text-[#F5F8FF]">
              Konfirmasi {pendingDecision === 'DISETUJUI' ? 'Persetujuan' : 'Penolakan'}
            </h3>
            <p className="text-sm text-[#B6CCF0] mt-2">
              Ubah status <strong className="text-[#8BCBFF]">{current.registrationNumber}</strong>{' '}
              atas nama <strong className="text-[#F5F8FF]">{current.fullName}</strong> menjadi{' '}
              <strong className="text-[#F5F8FF]">{pendingDecision}</strong>? Status akan langsung
              diperbarui pada halaman Cek Status pengunjung.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDecision(null)}
                className="px-4 py-2 text-sm font-semibold btn-glass rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmDecision()}
                className={`px-4 py-2 text-sm font-bold text-white rounded-xl disabled:opacity-60 transition-colors ${
                  pendingDecision === 'DITOLAK'
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'btn-electric'
                }`}
              >
                {submitting ? 'Memproses...' : 'Ya, Konfirmasi'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
