import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  VISIT_STATUSES,
  type AdminAccount,
  type VisitHistoryEntry,
  type VisitRequestRecord,
  type VisitStatus,
} from '../types.ts';
import {
  formatDateIndo,
  formatDateTimeIndo,
  formatFileSize,
} from '../lib/api.ts';
import { formatUserFriendlyFirestoreError } from '../lib/firebase.ts';
import {
  deleteVisitRequest,
  fetchRequestHistory,
  updateVisitRequestStatus,
} from '../lib/firestoreService.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface VisitRequestsViewProps {
  admin: AdminAccount;
  requests: VisitRequestRecord[];
  loading: boolean;
}

export function VisitRequestsView({ admin, requests, loading }: VisitRequestsViewProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [originFilter, setOriginFilter] = useState('');

  // Detail modal
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [history, setHistory] = useState<VisitHistoryEntry[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);

  // Action confirmation modal
  const [actionTarget, setActionTarget] = useState<{
    req: VisitRequestRecord;
    nextStatus: VisitStatus;
  } | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState<VisitRequestRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const selected = useMemo(
    () => (selectedId ? requests.find((r) => r.id === selectedId) ?? null : null),
    [requests, selectedId]
  );

  const filteredRequests = useMemo(() => {
    const s = search.trim().toLowerCase();
    const o = originFilter.trim().toLowerCase();
    return requests.filter((r) => {
      if (s && !r.fullName.toLowerCase().includes(s) && !r.registrationNumber.toLowerCase().includes(s)) {
        return false;
      }
      if (statusFilter && r.status !== statusFilter) return false;
      if (dateFilter && r.visitDate !== dateFilter) return false;
      if (o && !r.origin.toLowerCase().includes(o)) return false;
      return true;
    });
  }, [requests, search, statusFilter, dateFilter, originFilter]);

  async function openDetail(item: VisitRequestRecord) {
    setSelectedId(item.id);
    setHistory([]);
    setDetailLoading(true);
    setErrorMsg(null);
    try {
      const h = await fetchRequestHistory(item.registrationNumber);
      setHistory(h);
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    } finally {
      setDetailLoading(false);
    }
  }

  function openStatusAction(req: VisitRequestRecord, nextStatus: VisitStatus) {
    setActionTarget({ req, nextStatus });
    setAdminNote(req.adminNote || '');
    setActionError(null);
  }

  async function handleConfirmAction() {
    if (!actionTarget) return;
    if (actionTarget.nextStatus === 'DITOLAK' && adminNote.trim().length < 5) {
      setActionError('Alasan penolakan wajib diisi minimal 5 karakter.');
      return;
    }

    setActionLoading(true);
    setActionError(null);
    try {
      const msg = await updateVisitRequestStatus(
        admin,
        actionTarget.req,
        actionTarget.nextStatus,
        adminNote.trim()
      );
      setToastMsg(msg);
      setActionTarget(null);
      if (selectedId === actionTarget.req.id) {
        const h = await fetchRequestHistory(actionTarget.req.registrationNumber);
        setHistory(h);
      }
    } catch (err) {
      setActionError(formatUserFriendlyFirestoreError(err));
    } finally {
      setActionLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setErrorMsg(null);
    try {
      const msg = await deleteVisitRequest(admin, deleteTarget);
      setToastMsg(msg);
      if (selectedId === deleteTarget.id) setSelectedId(null);
      setDeleteTarget(null);
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    } finally {
      setDeleting(false);
    }
  }

  function resetFilters() {
    setSearch('');
    setStatusFilter('');
    setDateFilter('');
    setOriginFilter('');
  }

  return (
    <div className="space-y-5">
      {toastMsg && (
        <div
          role="status"
          className="rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200 flex items-center justify-between gap-3"
        >
          <span>{toastMsg}</span>
          <button type="button" onClick={() => setToastMsg(null)} aria-label="Tutup">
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

      {/* Search & Filters */}
      <div className="rounded-2xl glass-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4">
          <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
            Cari Nama / No. Registrasi
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-[#8BCBFF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nama atau SMANSA-..."
              className="w-full rounded-xl galaxy-input pl-9 pr-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
            Tanggal Kunjungan
          </label>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
          />
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
          >
            <option value="">Semua Status</option>
            {VISIT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Asal Instansi</label>
          <input
            type="text"
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            placeholder="Filter instansi..."
            className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
          />
        </div>

        <div className="lg:col-span-2">
          <button
            type="button"
            onClick={resetFilters}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl btn-glass px-3 py-2 text-sm font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#8BCBFF]" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl glass-card overflow-hidden">
        {loading && requests.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9EB7DC]">Memuat data pengajuan dari Firestore...</div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#F5F8FF]">Tidak ada pengajuan ditemukan</p>
            <p className="text-xs text-[#9EB7DC] mt-1">
              Belum ada pengajuan yang sesuai dengan filter pencarian.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0B2454]/90 border-b border-[#318BFF]/25 text-xs font-bold text-[#8BCBFF]">
                  <th className="py-3 px-3.5 whitespace-nowrap">Nomor Registrasi</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Nama Pengunjung</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Asal Instansi</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Tujuan Kunjungan</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Tanggal</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Waktu Pengajuan</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Status</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#318BFF]/12">
                {filteredRequests.map((r) => (
                  <tr
                    key={r.id}
                    className="bg-[#071734]/45 hover:bg-[#145EFF]/12 transition-colors"
                  >
                    <td className="py-3 px-3.5 font-mono-tabular font-bold text-[#8BCBFF] whitespace-nowrap">
                      {r.registrationNumber}
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-[#F5F8FF]">{r.fullName}</td>
                    <td className="py-3 px-3.5 text-[#D6E4FF]">{r.origin}</td>
                    <td className="py-3 px-3.5 text-[#D6E4FF] max-w-[200px] truncate" title={r.purpose}>
                      {r.purpose}
                    </td>
                    <td className="py-3 px-3.5 font-mono-tabular text-[#D6E4FF] whitespace-nowrap">
                      {formatDateIndo(r.visitDate)} · {r.visitTime}
                    </td>
                    <td className="py-3 px-3.5 font-mono-tabular text-[#9EB7DC] whitespace-nowrap text-xs">
                      {r.createdAt ? formatDateTimeIndo(r.createdAt) : 'Baru saja'}
                    </td>
                    <td className="py-3 px-3.5">
                      <StatusLabel status={r.status} compact />
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(r)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold btn-glass"
                          title="Lihat detail"
                        >
                          <Eye className="w-3.5 h-3.5 text-[#8BCBFF]" />
                          <span>Detail</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="p-1.5 rounded-lg text-red-300 hover:bg-red-500/20 border border-transparent hover:border-red-400/35 transition-colors"
                          title="Hapus pengajuan"
                          aria-label="Hapus pengajuan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl glass-modal max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-[#081A3A]/95 backdrop-blur-md border-b border-[#318BFF]/20 px-6 py-4 flex items-center justify-between gap-4 z-10">
              <div>
                <p className="text-xs font-semibold text-[#8BCBFF]">Detail Pengajuan Kunjungan</p>
                <h2 className="text-lg font-extrabold font-mono-tabular text-[#F5F8FF]">
                  {selected.registrationNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
                aria-label="Tutup detail"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <StatusLabel status={selected.status} />
                <div className="flex flex-wrap items-center gap-2">
                  {selected.status === 'MENUNGGU PERSETUJUAN' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openStatusAction(selected, 'DISETUJUI')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold btn-electric rounded-xl"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Setujui</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openStatusAction(selected, 'DITOLAK')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-100 bg-red-600/85 hover:bg-red-600 rounded-xl transition-colors"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Tolak</span>
                      </button>
                    </>
                  )}
                  {selected.status === 'DISETUJUI' && (
                    <button
                      type="button"
                      onClick={() => openStatusAction(selected, 'SELESAI')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-100 bg-emerald-600/85 hover:bg-emerald-600 rounded-xl transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Tandai Selesai</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openStatusAction(selected, selected.status)}
                    className="px-3.5 py-2 text-xs font-semibold btn-glass rounded-xl"
                  >
                    Perbarui Catatan
                  </button>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[#050F26]/75 border border-[#318BFF]/20 rounded-xl p-4">
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Nama Lengkap</dt>
                  <dd className="font-semibold text-[#F5F8FF]">{selected.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Kategori</dt>
                  <dd className="text-[#E6EEFF]">{selected.category}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Asal Instansi</dt>
                  <dd className="text-[#E6EEFF]">{selected.origin}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Telepon / WhatsApp</dt>
                  <dd className="font-mono-tabular text-[#E6EEFF]">{selected.phone || '-'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#9EB7DC]">Email</dt>
                  <dd className="text-[#E6EEFF]">{selected.email || '-'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#9EB7DC]">Tujuan Kunjungan</dt>
                  <dd className="font-medium text-[#F5F8FF]">{selected.purpose}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Pihak yang Ditemui</dt>
                  <dd className="text-[#E6EEFF]">{selected.meetWith}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Jadwal Kunjungan</dt>
                  <dd className="font-mono-tabular font-semibold text-[#8BCBFF]">
                    {formatDateIndo(selected.visitDate)} · {selected.visitTime} WIB
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Jumlah Pengunjung</dt>
                  <dd className="font-mono-tabular text-[#E6EEFF]">
                    {selected.visitorCount} orang
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Tipe</dt>
                  <dd className="text-[#E6EEFF]">
                    {selected.isWalkIn ? 'Tamu Langsung (Walk-in)' : 'Pengajuan Online'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9EB7DC]">Waktu Pengajuan</dt>
                  <dd className="font-mono-tabular text-[#E6EEFF]">
                    {selected.createdAt ? formatDateTimeIndo(selected.createdAt) : 'Baru saja'}
                  </dd>
                </div>
                {selected.reviewedByName && (
                  <div>
                    <dt className="text-xs text-[#9EB7DC]">Diverifikasi Oleh</dt>
                    <dd className="font-medium text-[#E6EEFF]">{selected.reviewedByName}</dd>
                  </div>
                )}
                {selected.reviewedAt && (
                  <div>
                    <dt className="text-xs text-[#9EB7DC]">Waktu Keputusan</dt>
                    <dd className="font-mono-tabular text-[#E6EEFF]">
                      {formatDateTimeIndo(selected.reviewedAt)}
                    </dd>
                  </div>
                )}
                {selected.additionalNote && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#9EB7DC]">Keterangan Tambahan</dt>
                    <dd className="text-[#D6E4FF]">{selected.additionalNote}</dd>
                  </div>
                )}
              </dl>

              {/* Document Metadata */}
              <div className="rounded-xl border border-[#318BFF]/25 bg-[#050F26]/60 p-4 flex items-center gap-3">
                <FileText className="w-5 h-5 text-[#318BFF] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#F5F8FF]">Dokumen Pendukung</p>
                  <p className="text-xs text-[#9EB7DC] truncate">
                    {selected.hasDocument
                      ? `${selected.documentOriginalName} (${formatFileSize(selected.documentSize)}) — metadata tercatat (file fisik tidak disimpan di dokumen Firestore)`
                      : 'Tidak ada dokumen pendukung dilampirkan.'}
                  </p>
                </div>
              </div>

              {/* Admin Note */}
              <div className="rounded-xl border border-[#318BFF]/20 bg-[#050F26]/65 p-4">
                <p className="text-xs font-bold text-[#8BCBFF] mb-1">Catatan Admin</p>
                <p className="text-sm text-[#E6EEFF]">
                  {selected.adminNote || 'Belum ada catatan admin.'}
                </p>
              </div>

              {/* History */}
              <div>
                <h3 className="text-xs font-bold text-[#8BCBFF] mb-3">
                  Riwayat Perubahan Status
                </h3>
                {detailLoading ? (
                  <p className="text-xs text-[#9EB7DC]">Memuat riwayat...</p>
                ) : (
                  <ol className="space-y-3">
                    {history.map((h) => (
                      <li
                        key={h.id}
                        className="text-xs border-b border-[#318BFF]/15 pb-2.5 last:border-b-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <StatusLabel status={h.newStatus} compact />
                          <span className="font-mono-tabular text-[#9EB7DC]">
                            {h.createdAt ? formatDateTimeIndo(h.createdAt) : ''} · {h.actorName}
                          </span>
                        </div>
                        {h.note && <p className="text-[#D6E4FF] mt-1">{h.note}</p>}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Action Confirmation Modal */}
      {actionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-modal p-6">
            <h3 className="text-base font-bold text-[#F5F8FF]">
              {actionTarget.nextStatus === actionTarget.req.status
                ? 'Perbarui Catatan Admin'
                : `Konfirmasi Status: ${actionTarget.nextStatus}`}
            </h3>
            <p className="text-xs sm:text-sm text-[#B6CCF0] mt-1.5">
              Pengajuan{' '}
              <span className="font-mono-tabular font-bold text-[#8BCBFF]">
                {actionTarget.req.registrationNumber}
              </span>{' '}
              atas nama <strong className="text-[#F5F8FF]">{actionTarget.req.fullName}</strong>.
            </p>

            {actionError && (
              <div className="mt-3 rounded-lg border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                {actionError}
              </div>
            )}

            <div className="mt-4">
              <label className="block text-xs font-bold text-[#F5F8FF] mb-1.5">
                {actionTarget.nextStatus === 'DITOLAK'
                  ? 'Alasan Penolakan (Wajib diisi) *'
                  : 'Catatan untuk Pengunjung (Opsional)'}
              </label>
              <textarea
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder={
                  actionTarget.nextStatus === 'DITOLAK'
                    ? 'Jelaskan alasan penolakan agar pengunjung memahami...'
                    : 'Contoh: Silakan hadir tepat waktu dan bawa KTP.'
                }
                className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
              />
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActionTarget(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold btn-glass rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => void handleConfirmAction()}
                className={`px-4 py-2 text-xs sm:text-sm font-bold text-white rounded-xl disabled:opacity-60 transition-all ${
                  actionTarget.nextStatus === 'DITOLAK'
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'btn-electric'
                }`}
              >
                {actionLoading ? 'Menyimpan...' : 'Simpan Keputusan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl glass-modal p-6">
            <h3 className="text-base font-bold text-[#F5F8FF]">Hapus Data Pengajuan?</h3>
            <p className="text-sm text-[#B6CCF0] mt-2">
              Pengajuan{' '}
              <span className="font-mono-tabular font-semibold text-[#8BCBFF]">
                {deleteTarget.registrationNumber}
              </span>{' '}
              atas nama <strong className="text-[#F5F8FF]">{deleteTarget.fullName}</strong> akan
              dihapus permanen dari Firestore.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-semibold btn-glass rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-500 rounded-xl disabled:opacity-60 transition-colors"
              >
                {deleting ? 'Menghapus...' : 'Ya, Hapus'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
