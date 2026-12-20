import { useMemo, useState } from 'react';
import { History, Search, X } from 'lucide-react';
import type { VisitRequestRecord, VisitorSummary } from '../types.ts';
import { formatDateIndo } from '../lib/api.ts';
import { computeVisitorsDirectory } from '../lib/firestoreService.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface VisitorsDirectoryViewProps {
  requests: VisitRequestRecord[];
  loading: boolean;
}

export function VisitorsDirectoryView({ requests, loading }: VisitorsDirectoryViewProps) {
  const [search, setSearch] = useState('');
  const [selectedVisitor, setSelectedVisitor] = useState<VisitorSummary | null>(null);

  const visitors = useMemo(() => {
    const all = computeVisitorsDirectory(requests);
    const s = search.trim().toLowerCase();
    if (!s) return all;
    return all.filter(
      (v) =>
        v.fullName.toLowerCase().includes(s) ||
        v.origin.toLowerCase().includes(s) ||
        v.email.toLowerCase().includes(s) ||
        v.phone.toLowerCase().includes(s)
    );
  }, [requests, search]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#B6CCF0]">
          Daftar pengunjung terdaftar yang terhubung langsung dengan riwayat pengajuan kunjungan di
          Firestore.
        </p>
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8BCBFF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, instansi, email, atau HP..."
            className="w-full rounded-xl galaxy-input pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="rounded-2xl glass-card overflow-hidden">
        {loading && requests.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9EB7DC]">Memuat data pengunjung...</div>
        ) : visitors.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#9EB7DC]">
            Belum ada data pengunjung tercatat.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0B2454]/90 border-b border-[#318BFF]/25 text-xs font-bold text-[#8BCBFF]">
                  <th className="py-3 px-4">No.</th>
                  <th className="py-3 px-4">Nama Pengunjung</th>
                  <th className="py-3 px-4">Asal Instansi</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Kontak</th>
                  <th className="py-3 px-4 text-center">Pengajuan</th>
                  <th className="py-3 px-4 text-center">Selesai</th>
                  <th className="py-3 px-4">Terakhir Berkunjung</th>
                  <th className="py-3 px-4 text-right">Riwayat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#318BFF]/12">
                {visitors.map((v, idx) => (
                  <tr
                    key={v.id}
                    className="bg-[#071734]/45 hover:bg-[#145EFF]/12 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono-tabular text-[#9EB7DC]">{idx + 1}</td>
                    <td className="py-3 px-4 font-semibold text-[#F5F8FF]">{v.fullName}</td>
                    <td className="py-3 px-4 text-[#D6E4FF]">{v.origin}</td>
                    <td className="py-3 px-4 text-[#D6E4FF]">{v.category}</td>
                    <td className="py-3 px-4">
                      <p className="font-mono-tabular text-xs text-[#F5F8FF]">{v.phone || '-'}</p>
                      <p className="text-xs text-[#9EB7DC]">{v.email || '-'}</p>
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular font-semibold text-[#8BCBFF]">
                      {v.totalRequests}
                    </td>
                    <td className="py-3 px-4 text-center font-mono-tabular font-semibold text-emerald-300">
                      {v.completedVisits}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular text-[#D6E4FF] whitespace-nowrap">
                      {v.lastVisitDate ? formatDateIndo(v.lastVisitDate) : '-'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedVisitor(v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold btn-glass whitespace-nowrap"
                      >
                        <History className="w-3.5 h-3.5 text-[#8BCBFF]" />
                        <span>Lihat</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Visitor History Modal */}
      {selectedVisitor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#020612]/75 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl glass-modal max-h-[85vh] overflow-y-auto">
            <div className="sticky top-0 bg-[#081A3A]/95 backdrop-blur-md border-b border-[#318BFF]/20 px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#8BCBFF]">Riwayat Pengajuan Pengunjung</p>
                <h3 className="text-lg font-bold text-[#F5F8FF]">{selectedVisitor.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVisitor(null)}
                className="p-1.5 rounded-lg text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              {selectedVisitor.requests.length === 0 ? (
                <p className="text-sm text-[#9EB7DC] text-center py-6">Belum ada pengajuan.</p>
              ) : (
                <div className="space-y-3">
                  {selectedVisitor.requests.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl border border-[#318BFF]/20 bg-[#050F26]/70 p-4 text-sm space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-[#8BCBFF]">
                          {r.registrationNumber}
                        </span>
                        <StatusLabel status={r.status} compact />
                      </div>
                      <p className="font-medium text-[#F5F8FF]">{r.purpose}</p>
                      <p className="text-xs text-[#9EB7DC]">
                        Bertemu: {r.meetWith} · Jadwal: {formatDateIndo(r.visitDate)} {r.visitTime}{' '}
                        WIB
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
