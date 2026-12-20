import { useMemo, useState, type FormEvent } from 'react';
import { LogIn, LogOut, UserPlus, X } from 'lucide-react';
import type {
  AdminAccount,
  GuestBookEntry,
  SchoolSettings,
  VisitRequestRecord,
} from '../types.ts';
import { formatDateIndo, getLocalDateStr, getLocalTimeStr } from '../lib/api.ts';
import { formatUserFriendlyFirestoreError } from '../lib/firebase.ts';
import {
  checkInApprovedRequest,
  checkOutGuestBook,
  createWalkInEntry,
} from '../lib/firestoreService.ts';

interface GuestBookDigitalViewProps {
  admin: AdminAccount;
  settings: SchoolSettings;
  requests: VisitRequestRecord[];
  entries: GuestBookEntry[];
  loading: boolean;
}

export function GuestBookDigitalView({
  admin,
  settings,
  requests,
  entries,
  loading,
}: GuestBookDigitalViewProps) {
  const [dateFilter, setDateFilter] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Check-in approved modal
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');
  const [checkInNote, setCheckInNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Walk-in modal
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [wName, setWName] = useState('');
  const [wOrigin, setWOrigin] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wEmail, setWEmail] = useState('');
  const [wPurpose, setWPurpose] = useState('');
  const [wMeetWith, setWMeetWith] = useState(settings.targetUnits[0] || 'Bagian Tata Usaha');
  const [wNote, setWNote] = useState('');

  const checkedInRegs = useMemo(
    () => new Set(entries.map((e) => e.registrationNumber)),
    [entries]
  );

  const eligibleApproved = useMemo(
    () =>
      requests.filter(
        (r) => r.status === 'DISETUJUI' && !checkedInRegs.has(r.registrationNumber)
      ),
    [requests, checkedInRegs]
  );

  const filteredEntries = useMemo(() => {
    if (!dateFilter) return entries;
    return entries.filter((e) => e.arrivalDate === dateFilter);
  }, [entries, dateFilter]);

  async function handleCheckInApproved(e: FormEvent) {
    e.preventDefault();
    const record = eligibleApproved.find((r) => r.id === selectedRequestId);
    if (!record) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const msg = await checkInApprovedRequest(
        admin,
        record,
        getLocalDateStr(),
        getLocalTimeStr(),
        checkInNote.trim()
      );
      setToastMsg(msg);
      setCheckInOpen(false);
      setCheckInNote('');
      setSelectedRequestId('');
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleWalkIn(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const msg = await createWalkInEntry(admin, {
        fullName: wName.trim(),
        origin: wOrigin.trim() || 'Umum',
        phone: wPhone.trim(),
        email: wEmail.trim(),
        purpose: wPurpose.trim(),
        meetWith: wMeetWith,
        arrivalDate: getLocalDateStr(),
        checkInTime: getLocalTimeStr(),
        note: wNote.trim(),
      });
      setToastMsg(msg);
      setWalkInOpen(false);
      setWName('');
      setWOrigin('');
      setWPhone('');
      setWEmail('');
      setWPurpose('');
      setWNote('');
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCheckOut(entry: GuestBookEntry) {
    setErrorMsg(null);
    try {
      const linked = requests.find((r) => r.registrationNumber === entry.registrationNumber);
      const msg = await checkOutGuestBook(admin, entry, linked, getLocalTimeStr());
      setToastMsg(msg);
    } catch (err) {
      setErrorMsg(formatUserFriendlyFirestoreError(err));
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="rounded-2xl glass-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter tanggal kedatangan"
            className="rounded-xl galaxy-input px-3 py-2 text-sm"
          />
          {dateFilter && (
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className="text-xs font-semibold text-[#8BCBFF] hover:text-[#F5F8FF] hover:underline transition-colors"
            >
              Tampilkan Semua Tanggal
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSelectedRequestId(eligibleApproved[0] ? eligibleApproved[0].id : '');
              setCheckInOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold btn-electric rounded-xl whitespace-nowrap"
          >
            <LogIn className="w-4 h-4" />
            <span>Check-in Pengajuan Disetujui ({eligibleApproved.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setWalkInOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold btn-glass rounded-xl whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4 text-[#8BCBFF]" />
            <span>Catat Tamu Langsung</span>
          </button>
        </div>
      </div>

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

      {/* Guestbook Table */}
      <div className="rounded-2xl glass-card overflow-hidden">
        {loading && entries.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9EB7DC]">Memuat buku tamu digital...</div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-[#F5F8FF]">Belum ada catatan kedatangan</p>
            <p className="text-xs text-[#9EB7DC] mt-1">
              Catat check-in dari pengajuan yang telah disetujui atau gunakan fitur Tamu Langsung.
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
                  <th className="py-3 px-3.5 whitespace-nowrap">Pihak Ditemui</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Tanggal</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Masuk</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Keluar</th>
                  <th className="py-3 px-3.5 whitespace-nowrap">Petugas</th>
                  <th className="py-3 px-3.5 whitespace-nowrap text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#318BFF]/12">
                {filteredEntries.map((g) => (
                  <tr
                    key={g.id}
                    className="bg-[#071734]/45 hover:bg-[#145EFF]/12 transition-colors"
                  >
                    <td className="py-3 px-3.5 font-mono-tabular font-bold text-[#8BCBFF] whitespace-nowrap">
                      {g.registrationNumber}
                      {g.isWalkIn ? (
                        <span className="block text-[10px] font-sans font-semibold text-amber-300">
                          Tamu Langsung
                        </span>
                      ) : null}
                    </td>
                    <td className="py-3 px-3.5 font-semibold text-[#F5F8FF]">{g.fullName}</td>
                    <td className="py-3 px-3.5 text-[#D6E4FF]">{g.origin}</td>
                    <td className="py-3 px-3.5 text-[#D6E4FF] max-w-[180px] truncate" title={g.purpose}>
                      {g.purpose}
                    </td>
                    <td className="py-3 px-3.5 text-[#D6E4FF]">{g.meetWith}</td>
                    <td className="py-3 px-3.5 font-mono-tabular text-[#D6E4FF] whitespace-nowrap">
                      {formatDateIndo(g.arrivalDate)}
                    </td>
                    <td className="py-3 px-3.5 font-mono-tabular font-semibold text-[#8BCBFF] whitespace-nowrap">
                      {g.checkInTime}
                    </td>
                    <td className="py-3 px-3.5 font-mono-tabular text-[#D6E4FF] whitespace-nowrap">
                      {g.checkOutTime || '-'}
                    </td>
                    <td className="py-3 px-3.5 text-[#9EB7DC] text-xs">{g.receivedByName}</td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      {g.checkOutTime ? (
                        <span className="text-xs font-semibold text-emerald-300">Selesai</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleCheckOut(g)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-emerald-100 bg-emerald-600/85 hover:bg-emerald-600 transition-colors"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Check-out</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Check-in Approved Modal */}
      {checkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-modal p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[#F5F8FF]">
                Check-in Pengajuan Disetujui
              </h3>
              <button
                type="button"
                onClick={() => setCheckInOpen(false)}
                className="p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {eligibleApproved.length === 0 ? (
              <p className="text-sm text-[#B6CCF0] py-4">
                Tidak ada pengajuan berstatus <strong className="text-[#8BCBFF]">DISETUJUI</strong>{' '}
                yang menunggu check-in. Setujui pengajuan terlebih dahulu pada menu Verifikasi
                Kunjungan.
              </p>
            ) : (
              <form onSubmit={handleCheckInApproved} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#F5F8FF] mb-1.5">
                    Pilih Pengajuan Disetujui
                  </label>
                  <select
                    required
                    value={selectedRequestId}
                    onChange={(e) => setSelectedRequestId(e.target.value)}
                    className="w-full rounded-xl galaxy-input px-3 py-2.5 text-sm"
                  >
                    {eligibleApproved.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.registrationNumber} — {item.fullName} ({formatDateIndo(item.visitDate)})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F5F8FF] mb-1.5">
                    Catatan Penerimaan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={checkInNote}
                    onChange={(e) => setCheckInNote(e.target.value)}
                    placeholder="Contoh: Kartu tamu nomor 04 telah diberikan"
                    className="w-full rounded-xl galaxy-input px-3.5 py-2 text-sm"
                  />
                </div>

                <p className="text-xs text-[#9EB7DC]">
                  Waktu check-in dicatat otomatis ({getLocalTimeStr()} WIB) pada tanggal{' '}
                  {formatDateIndo(getLocalDateStr())}.
                </p>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCheckInOpen(false)}
                    className="px-4 py-2 text-sm font-semibold btn-glass rounded-xl"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
                  >
                    {submitting ? 'Menyimpan...' : 'Catat Check-in'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Walk-in Modal */}
      {walkInOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl glass-modal p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#F5F8FF]">
                Catat Tamu Langsung (Prosedur Sekolah)
              </h3>
              <button
                type="button"
                onClick={() => setWalkInOpen(false)}
                className="p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#B6CCF0] mb-4">
              Gunakan fitur ini hanya dengan kewenangan admin untuk tamu mendadak yang hadir
              langsung sesuai prosedur {settings.schoolName}.
            </p>
            <form onSubmit={handleWalkIn} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                  Nama Pengunjung *
                </label>
                <input
                  type="text"
                  required
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                  Asal Instansi
                </label>
                <input
                  type="text"
                  value={wOrigin}
                  onChange={(e) => setWOrigin(e.target.value)}
                  placeholder="Umum"
                  className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Telepon</label>
                  <input
                    type="tel"
                    value={wPhone}
                    onChange={(e) => setWPhone(e.target.value)}
                    placeholder="Opsional"
                    className="w-full rounded-xl galaxy-input px-3 py-2 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Email</label>
                  <input
                    type="email"
                    value={wEmail}
                    onChange={(e) => setWEmail(e.target.value)}
                    placeholder="Opsional"
                    className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                  Tujuan Kunjungan *
                </label>
                <input
                  type="text"
                  required
                  value={wPurpose}
                  onChange={(e) => setWPurpose(e.target.value)}
                  className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                  Pihak yang Ditemui *
                </label>
                <select
                  value={wMeetWith}
                  onChange={(e) => setWMeetWith(e.target.value)}
                  className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
                >
                  {settings.targetUnits.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Catatan</label>
                <input
                  type="text"
                  value={wNote}
                  onChange={(e) => setWNote(e.target.value)}
                  placeholder="Alasan penerimaan langsung"
                  className="w-full rounded-xl galaxy-input px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWalkInOpen(false)}
                  className="px-4 py-2 text-sm font-semibold btn-glass rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-bold btn-electric rounded-xl disabled:opacity-60"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan & Check-in'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
