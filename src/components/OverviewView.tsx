import {
  Activity,
  AlertCircle,
  CalendarDays,
  Clock,
  FileText,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { DashboardMetrics } from '../types.ts';
import { formatDateIndo, formatDateTimeIndo } from '../lib/api.ts';
import { StatusLabel } from './StatusLabel.tsx';

interface OverviewViewProps {
  metrics: DashboardMetrics | null;
  loading: boolean;
  onGoVerify: () => void;
  onGoRequests: () => void;
  onGoGuestBook: () => void;
}

export function OverviewView({
  metrics,
  loading,
  onGoVerify,
  onGoRequests,
  onGoGuestBook,
}: OverviewViewProps) {
  if (loading && !metrics) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 rounded-2xl glass-card animate-pulse" />
        ))}
      </div>
    );
  }

  const statCards = [
    { label: 'Total Pengajuan', value: metrics?.totalRequests ?? 0, icon: FileText, tone: 'text-[#8BCBFF]' },
    { label: 'Menunggu Persetujuan', value: metrics?.pendingRequests ?? 0, icon: Clock, tone: 'text-amber-300' },
    { label: 'Pengajuan Disetujui', value: metrics?.approvedRequests ?? 0, icon: ShieldCheck, tone: 'text-[#318BFF]' },
    { label: 'Pengajuan Ditolak', value: metrics?.rejectedRequests ?? 0, icon: XCircle, tone: 'text-red-300' },
  ];

  const maxChart = Math.max(
    1,
    ...(metrics?.visitSeries.map((s) => s.total) ?? [1])
  );

  return (
    <div className="space-y-6">
      {/* Urgent Notification Banner */}
      {metrics && metrics.pendingRequests > 0 && (
        <div className="rounded-2xl bg-amber-500/12 border border-amber-400/35 backdrop-blur-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-amber-100">
                Ada {metrics.pendingRequests} pengajuan kunjungan yang menunggu persetujuan
              </p>
              <p className="text-xs text-amber-200/85 mt-0.5">
                Segera periksa identitas dan dokumen pendukung melalui menu Verifikasi Kunjungan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoVerify}
            className="px-4 py-2 text-xs font-bold btn-electric rounded-xl whitespace-nowrap shrink-0"
          >
            Periksa Sekarang
          </button>
        </div>
      )}

      {/* 4 Actual DB Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-2xl glass-card glass-card-hover p-5 flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-[#9EB7DC]">{c.label}</p>
                <p className="text-3xl font-extrabold text-[#F5F8FF] font-mono-tabular mt-1.5">
                  {c.value}
                </p>
              </div>
              <div
                className={`w-12 h-12 rounded-xl bg-[#145EFF]/15 border border-[#318BFF]/30 ${c.tone} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Real-Data Visit Chart (7-day period) */}
      <section className="rounded-2xl glass-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-[#F5F8FF]">
              Grafik Jumlah Kunjungan (7 Hari Terakhir)
            </h2>
            <p className="text-xs text-[#9EB7DC]">
              Data aktual pengajuan terjadwal dari database.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#B6CCF0]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-gradient-to-t from-[#145EFF] to-[#318BFF] shadow-[0_0_8px_rgba(49,139,255,0.6)]" />
              Pengajuan
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-4 items-end h-44 pt-4 border-b border-[#318BFF]/20 pb-2">
          {(metrics?.visitSeries ?? []).map((item) => {
            const totalPct = Math.round((item.total / maxChart) * 100);
            return (
              <div key={item.dateKey} className="flex flex-col items-center h-full justify-end">
                <div className="flex items-end justify-center w-full h-32">
                  <div
                    className="w-5 sm:w-8 rounded-t bg-gradient-to-t from-[#145EFF] to-[#318BFF] shadow-[0_0_12px_rgba(49,139,255,0.45)] transition-all duration-300"
                    style={{ height: item.total > 0 ? `${Math.max(8, totalPct)}%` : '2px' }}
                    title={`${item.dateKey}: ${item.total} pengajuan`}
                  />
                </div>
                <span className="mt-2 text-[11px] font-mono-tabular text-[#D6E4FF]">
                  {item.label}
                </span>
                <span className="text-[10px] font-mono-tabular text-[#9EB7DC]">
                  {item.total}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Requests + Upcoming Approved */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl glass-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#318BFF]/15 flex items-center justify-between gap-4">
            <h2 className="text-sm font-bold text-[#F5F8FF]">Daftar Pengajuan Terbaru</h2>
            <button
              type="button"
              onClick={onGoRequests}
              className="text-xs font-semibold text-[#8BCBFF] hover:text-[#F5F8FF] hover:underline transition-colors"
            >
              Lihat Semua
            </button>
          </div>
          {!metrics || metrics.recentRequests.length === 0 ? (
            <p className="p-8 text-center text-xs text-[#9EB7DC]">
              Belum ada pengajuan kunjungan yang masuk ke database.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#0B2454]/85 border-b border-[#318BFF]/20 text-xs text-[#8BCBFF]">
                    <th className="py-2.5 px-4 font-semibold">No. Registrasi</th>
                    <th className="py-2.5 px-4 font-semibold">Pengunjung</th>
                    <th className="py-2.5 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#318BFF]/12">
                  {metrics.recentRequests.map((r) => (
                    <tr
                      key={r.id}
                      className="bg-[#071734]/45 hover:bg-[#145EFF]/12 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono-tabular font-semibold text-[#8BCBFF] whitespace-nowrap">
                        {r.registrationNumber}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#F5F8FF]">{r.fullName}</p>
                        <p className="text-xs text-[#9EB7DC]">
                          {r.origin} · {formatDateIndo(r.visitDate)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <StatusLabel status={r.status} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Upcoming Approved Visits */}
          <div className="rounded-2xl glass-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#318BFF]/15 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#F5F8FF] flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#318BFF]" />
                <span>Jadwal Kunjungan Mendatang</span>
              </h2>
              <button
                type="button"
                onClick={onGoGuestBook}
                className="text-xs font-semibold text-[#8BCBFF] hover:text-[#F5F8FF] hover:underline transition-colors"
              >
                Buku Tamu
              </button>
            </div>
            {!metrics || metrics.upcomingApproved.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#9EB7DC]">
                Belum ada kunjungan disetujui yang terjadwal mendatang.
              </p>
            ) : (
              <ul className="divide-y divide-[#318BFF]/12">
                {metrics.upcomingApproved.map((u) => (
                  <li key={u.id} className="px-5 py-3.5 text-xs sm:text-sm hover:bg-[#145EFF]/10 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#F5F8FF] truncate">{u.fullName}</span>
                      <span className="font-mono-tabular text-xs font-semibold text-[#8BCBFF] shrink-0">
                        {formatDateIndo(u.visitDate)} · {u.visitTime}
                      </span>
                    </div>
                    <p className="text-xs text-[#9EB7DC] mt-0.5 truncate">
                      {u.origin} → {u.meetWith}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Admin Activity Log */}
          <div className="rounded-2xl glass-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#318BFF]/15">
              <h2 className="text-sm font-bold text-[#F5F8FF] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#318BFF]" />
                <span>Aktivitas Admin Terbaru</span>
              </h2>
            </div>
            {!metrics || metrics.recentActivities.length === 0 ? (
              <p className="p-6 text-center text-xs text-[#9EB7DC]">Belum ada aktivitas tercatat.</p>
            ) : (
              <ul className="divide-y divide-[#318BFF]/12">
                {metrics.recentActivities.slice(0, 5).map((a) => (
                  <li key={a.id} className="px-5 py-3 text-xs">
                    <p className="font-semibold text-[#F5F8FF]">{a.adminName}</p>
                    <p className="text-[#B6CCF0] mt-0.5">{a.details || a.action}</p>
                    <time className="text-[11px] font-mono-tabular text-[#9EB7DC]">
                      {formatDateTimeIndo(a.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
