import {
  ArrowRight,
  CalendarClock,
  ClipboardCheck,
  FileText,
  Mail,
  MapPin,
  Phone,
  SearchCheck,
  ShieldCheck,
} from 'lucide-react';
import type { SchoolSettings } from '../types.ts';
import { SmansaMark } from './SipetaLogo.tsx';

interface HomePageProps {
  settings: SchoolSettings;
  onGoSubmit: () => void;
  onGoStatus: () => void;
}

export function HomePage({ settings, onGoSubmit, onGoStatus }: HomePageProps) {
  const workflowSteps = [
    {
      num: '01',
      title: 'Ajukan Kunjungan',
      desc: 'Isi identitas pengunjung, jadwal kedatangan, tujuan, dan unggah surat pengantar jika diperlukan.',
    },
    {
      num: '02',
      title: 'Terima Nomor Registrasi',
      desc: 'Sistem membuat nomor registrasi unik secara otomatis sebagai bukti dan kode pelacakan status.',
    },
    {
      num: '03',
      title: 'Verifikasi Admin Sekolah',
      desc: 'Admin SMA Negeri 1 Bandung memeriksa data serta dokumen pengajuan lalu memberikan keputusan.',
    },
    {
      num: '04',
      title: 'Cek Status & Kehadiran',
      desc: 'Pantau status persetujuan di menu Cek Status. Setelah disetujui, hadir sesuai jadwal dan lakukan check-in.',
    },
  ];

  return (
    <div>
      {/* Galaxy Navy Blue Hero — Zero decorative photos */}
      <section className="bg-galaxy-hero border-b border-[#318BFF]/15 text-[#F5F8FF] overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 relative">
          <div className="max-w-3xl">
            <div className="flex items-center gap-3.5 mb-6">
              <SmansaMark className="w-12 h-12 shrink-0 glow-blue rounded-[12px]" light />
              <div>
                <p className="text-sm font-extrabold tracking-wide text-[#F5F8FF]">
                  {settings.schoolName}
                </p>
                <p className="text-xs text-[#8BCBFF] font-mono-tabular">
                  NPSN {settings.npsn} · {settings.address}
                </p>
              </div>
            </div>

            <p className="text-xs font-bold tracking-[0.16em] text-[#318BFF] uppercase mb-2.5 drop-shadow-[0_0_12px_rgba(49,139,255,0.45)]">
              {settings.appName}
            </p>
            <h1
              className="font-extrabold tracking-tight text-[#F5F8FF] leading-[1.12] mb-5"
              style={{ fontSize: 'clamp(1.95rem, 3.8vw, 3.15rem)', textWrap: 'balance' }}
            >
              Sistem Informasi Penerimaan Tamu {settings.schoolName}
            </h1>
            <p className="text-sm sm:text-base text-[#B6CCF0] leading-relaxed max-w-2xl mb-9">
              {settings.appDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={onGoSubmit}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold btn-electric rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BCBFF]"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>AJUKAN KUNJUNGAN</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
              <button
                type="button"
                onClick={onGoStatus}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-bold btn-glass rounded-xl whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8BCBFF]"
              >
                <SearchCheck className="w-4 h-4 text-[#8BCBFF] shrink-0" />
                <span>CEK STATUS</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Welcome & Dynamic Service Schedule */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl glass-card glass-card-hover p-6 sm:p-8">
            <p className="text-xs font-bold tracking-wider uppercase text-[#8BCBFF] mb-2">
              Sambutan
            </p>
            <h2 className="text-lg sm:text-xl font-bold text-[#F5F8FF] mb-3">
              {settings.welcomeTitle}
            </h2>
            <p className="text-sm text-[#B6CCF0] leading-relaxed">{settings.welcomeMessage}</p>
          </div>

          <div className="lg:col-span-5 rounded-2xl glass-card glass-card-hover p-6 sm:p-8">
            <div className="flex items-center gap-2.5 text-[#318BFF] mb-4">
              <CalendarClock className="w-5 h-5 shrink-0 drop-shadow-[0_0_8px_rgba(49,139,255,0.65)]" />
              <h2 className="text-base font-bold text-[#F5F8FF]">Informasi Pelayanan Kunjungan</h2>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between border-b border-[#318BFF]/15 pb-2.5 gap-3">
                <dt className="text-[#9EB7DC]">Hari Pelayanan</dt>
                <dd className="font-semibold text-[#F5F8FF] text-right">{settings.serviceDays}</dd>
              </div>
              <div className="flex items-center justify-between border-b border-[#318BFF]/15 pb-2.5 gap-3">
                <dt className="text-[#9EB7DC]">Jam Pelayanan</dt>
                <dd className="font-mono-tabular font-semibold text-[#8BCBFF] text-right">
                  {settings.serviceHours}
                </dd>
              </div>
              <div className="pt-1 text-xs text-[#B6CCF0] leading-relaxed">
                {settings.serviceNote}
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Workflow Steps */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="mb-8">
          <p className="text-xs font-bold tracking-wider uppercase text-[#8BCBFF] mb-1.5">
            Panduan Layanan
          </p>
          <h2 className="text-2xl font-extrabold tracking-tight text-[#F5F8FF]">
            Alur Pengajuan Kunjungan
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {workflowSteps.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl glass-card glass-card-hover p-5 flex flex-col"
            >
              <span className="font-mono-tabular text-xs font-bold text-[#318BFF] mb-3 tracking-wide">
                Langkah {step.num}
              </span>
              <h3 className="text-base font-bold text-[#F5F8FF] mb-2">{step.title}</h3>
              <p className="text-xs sm:text-sm text-[#9EB7DC] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dynamic Requirements & Visitor Rules */}
      <section className="border-y border-[#318BFF]/15 bg-[#050B1E]/40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl glass-card p-6 sm:p-7">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#145EFF] to-[#318BFF] text-[#F5F8FF] flex items-center justify-center shrink-0 glow-blue">
                  <ClipboardCheck className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-[#F5F8FF]">Persyaratan Kunjungan</h2>
              </div>
              <ol className="space-y-3">
                {settings.requirements.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-[#D6E4FF] leading-relaxed"
                  >
                    <span className="font-mono-tabular text-xs font-bold text-[#8BCBFF] bg-[#0B2454]/80 border border-[#318BFF]/30 rounded-lg w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl glass-card p-6 sm:p-7">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0B2454] to-[#145EFF] border border-[#318BFF]/40 text-[#8BCBFF] flex items-center justify-center shrink-0 glow-blue">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-[#F5F8FF]">Tata Tertib Pengunjung</h2>
              </div>
              <ol className="space-y-3">
                {settings.rules.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-sm text-[#D6E4FF] leading-relaxed"
                  >
                    <span className="font-mono-tabular text-xs font-bold text-[#8BCBFF] bg-[#0B2454]/80 border border-[#318BFF]/30 rounded-lg w-6 h-6 flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* School Contact Strip */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl glass-card p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-bold tracking-wider uppercase text-[#8BCBFF]">
              Informasi Kontak Sekolah
            </p>
            <h2 className="text-xl font-bold text-[#F5F8FF]">
              {settings.schoolName} (NPSN {settings.npsn})
            </h2>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm text-[#B6CCF0] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#318BFF] shrink-0" />
                {settings.address}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Phone className="w-4 h-4 text-[#318BFF] shrink-0" />
                {settings.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-4 h-4 text-[#318BFF] shrink-0" />
                {settings.email}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGoSubmit}
              className="px-5 py-2.5 text-sm font-bold btn-electric rounded-xl whitespace-nowrap"
            >
              AJUKAN KUNJUNGAN
            </button>
            <button
              type="button"
              onClick={onGoStatus}
              className="px-5 py-2.5 text-sm font-bold btn-glass rounded-xl whitespace-nowrap"
            >
              CEK STATUS
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
