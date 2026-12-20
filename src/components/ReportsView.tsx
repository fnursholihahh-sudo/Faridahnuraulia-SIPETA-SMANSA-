import { useMemo, useState } from 'react';
import { FileDown, Printer } from 'lucide-react';
import type {
  ReportPeriod,
  SchoolSettings,
  VisitRequestRecord,
  VisitStatus,
} from '../types.ts';
import {
  formatDateIndo,
  formatDateTimeIndo,
  getLocalDateStr,
  getLocalMonthStr,
} from '../lib/api.ts';
import { buildReportData } from '../lib/firestoreService.ts';
import { generateAndDownloadReportPDF } from '../lib/exportReports.ts';
import { SmansaMark } from './SipetaLogo.tsx';

function PrintStatusBadge({ status }: { status: VisitStatus }) {
  const cls =
    status === 'DISETUJUI'
      ? 'bg-blue-50 text-blue-900 border-blue-200'
      : status === 'DITOLAK'
      ? 'bg-red-50 text-red-800 border-red-200'
      : status === 'SELESAI'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : 'bg-amber-50 text-amber-800 border-amber-200';
  return (
    <span className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${cls}`}>
      {status}
    </span>
  );
}

interface ReportsViewProps {
  requests: VisitRequestRecord[];
  settings: SchoolSettings;
}

export function ReportsView({ requests, settings }: ReportsViewProps) {
  const today = getLocalDateStr();
  const [period, setPeriod] = useState<ReportPeriod>('bulanan');
  const [refDate, setRefDate] = useState(today);
  const [refMonth, setRefMonth] = useState(getLocalMonthStr());
  const [refYear, setRefYear] = useState(today.slice(0, 4));
  const [rangeStart, setRangeStart] = useState(today.slice(0, 8) + '01');
  const [rangeEnd, setRangeEnd] = useState(today);

  const report = useMemo(
    () =>
      buildReportData(requests, settings, {
        period,
        date: refDate,
        month: refMonth,
        year: refYear,
        startDate: rangeStart,
        endDate: rangeEnd,
      }),
    [requests, settings, period, refDate, refMonth, refYear, rangeStart, rangeEnd]
  );

  const periodTabs: Array<{ id: ReportPeriod; label: string }> = [
    { id: 'harian', label: 'Harian' },
    { id: 'mingguan', label: 'Mingguan' },
    { id: 'bulanan', label: 'Bulanan' },
    { id: 'tahunan', label: 'Tahunan' },
    { id: 'rentang', label: 'Rentang Tanggal' },
  ];

  const currentYear = new Date().getFullYear();
  const years = [currentYear - 2, currentYear - 1, currentYear, currentYear + 1].map(String);

  return (
    <div className="space-y-6">
      {/* Filter & PDF-Only Action Toolbar — Galaxy Glass */}
      <div className="rounded-2xl glass-card p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#050F26]/80 border border-[#318BFF]/20 rounded-xl w-fit max-w-full overflow-x-auto">
          {periodTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPeriod(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 whitespace-nowrap ${
                period === tab.id
                  ? 'sidebar-active-glow text-[#F5F8FF]'
                  : 'text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/15'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            {(period === 'harian' || period === 'mingguan') && (
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                  {period === 'harian' ? 'Pilih Tanggal' : 'Pilih Tanggal dalam Minggu'}
                </label>
                <input
                  type="date"
                  value={refDate}
                  onChange={(e) => setRefDate(e.target.value)}
                  className="rounded-xl galaxy-input px-3 py-2 text-sm"
                />
              </div>
            )}

            {period === 'bulanan' && (
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Pilih Bulan</label>
                <input
                  type="month"
                  value={refMonth}
                  onChange={(e) => setRefMonth(e.target.value)}
                  className="rounded-xl galaxy-input px-3 py-2 text-sm"
                />
              </div>
            )}

            {period === 'tahunan' && (
              <div>
                <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Pilih Tahun</label>
                <select
                  value={refYear}
                  onChange={(e) => setRefYear(e.target.value)}
                  className="rounded-xl galaxy-input px-3.5 py-2 text-sm"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {period === 'rentang' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-[#F5F8FF] mb-1">Dari Tanggal</label>
                  <input
                    type="date"
                    value={rangeStart}
                    onChange={(e) => setRangeStart(e.target.value)}
                    className="rounded-xl galaxy-input px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F5F8FF] mb-1">
                    Sampai Tanggal
                  </label>
                  <input
                    type="date"
                    value={rangeEnd}
                    onChange={(e) => setRangeEnd(e.target.value)}
                    className="rounded-xl galaxy-input px-3 py-2 text-sm"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => generateAndDownloadReportPDF(report, 'print')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold btn-glass rounded-xl whitespace-nowrap"
            >
              <Printer className="w-4 h-4 text-[#8BCBFF]" />
              <span>CETAK PDF</span>
            </button>
            <button
              type="button"
              onClick={() => generateAndDownloadReportPDF(report, 'download')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold btn-electric rounded-xl whitespace-nowrap"
            >
              <FileDown className="w-4 h-4" />
              <span>UNDUH PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Formal A4 White Paper Report Preview framed inside Galaxy Navy Blue ring */}
      <div className="rounded-2xl bg-white text-slate-900 border border-[#318BFF]/35 p-6 sm:p-8 print-only-container shadow-[0_20px_50px_-20px_rgba(20,94,255,0.35)]">
        <div className="space-y-6">
          {/* Kop Resmi */}
          <div className="border-b-2 border-[#0B2454] pb-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <SmansaMark className="w-14 h-14 shrink-0" />
            <div className="flex-1">
              <h2 className="text-lg sm:text-xl font-extrabold text-[#0B2454]">
                {report.settings.schoolName.toUpperCase()}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                NPSN: {report.settings.npsn} · {report.settings.address}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Telp: {report.settings.phone} · Email: {report.settings.email}
              </p>
            </div>
          </div>

          {/* Title */}
          <div className="text-center space-y-1">
            <h3 className="text-base sm:text-lg font-extrabold text-[#0B2454]">
              LAPORAN REKAPITULASI KUNJUNGAN TAMU {report.settings.schoolName.toUpperCase()}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Periode: <strong className="text-slate-900">{report.periodLabel}</strong>
            </p>
            <p className="text-xs text-slate-500 font-mono-tabular">
              Dibuat pada: {formatDateTimeIndo(report.generatedAt)}
            </p>
          </div>

          {/* 5 Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Total Pengajuan', val: report.summary.totalRequests },
              { label: 'Disetujui', val: report.summary.approved },
              { label: 'Ditolak', val: report.summary.rejected },
              { label: 'Menunggu', val: report.summary.pending },
              { label: 'Selesai', val: report.summary.completed },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center"
              >
                <p className="text-xl font-extrabold font-mono-tabular text-[#0B2454]">{s.val}</p>
                <p className="text-[11px] font-medium text-slate-600 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Report Table */}
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#0B2454] text-white">
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Nomor Registrasi</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Nama Pengunjung</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Asal Instansi</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Tujuan Kunjungan</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Tanggal Kunjungan</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Jam Kunjungan</th>
                  <th className="py-2.5 px-3 font-semibold whitespace-nowrap">Status Kunjungan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-500">
                      Tidak ada data kunjungan pada periode laporan yang dipilih.
                    </td>
                  </tr>
                ) : (
                  report.rows.map((r, idx) => (
                    <tr key={r.id} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                      <td className="py-2.5 px-3 font-mono-tabular font-bold text-[#0B2454] whitespace-nowrap">
                        {r.registrationNumber}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{r.fullName}</td>
                      <td className="py-2.5 px-3 text-slate-700">{r.origin}</td>
                      <td className="py-2.5 px-3 text-slate-700">{r.purpose}</td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {formatDateIndo(r.visitDate)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                        {r.visitTime}
                      </td>
                      <td className="py-2.5 px-3">
                        <PrintStatusBadge status={r.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-2">
            <p className="text-sm font-bold text-slate-900">
              Jumlah keseluruhan data: {report.rows.length} pengajuan kunjungan
            </p>

            <div className="text-sm text-slate-800 min-w-[230px]">
              <p>Bandung, {formatDateIndo(report.generatedAt.slice(0, 10))}</p>
              <p className="mt-0.5">{report.settings.picTitle},</p>
              <div className="h-14" />
              <p className="font-bold text-slate-900 underline underline-offset-4">
                {report.settings.picName}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
