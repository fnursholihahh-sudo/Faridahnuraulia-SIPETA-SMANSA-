import { useState, type ReactNode } from 'react';
import {
  Bell,
  BookOpenCheck,
  ClipboardCheck,
  FileBarChart2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { AdminAccount, SchoolSettings } from '../types.ts';
import { SmansaMark } from './SipetaLogo.tsx';

export type AdminTab =
  | 'dashboard'
  | 'pengajuan'
  | 'verifikasi'
  | 'pengunjung'
  | 'buku-tamu'
  | 'laporan'
  | 'pengaturan';

interface DashboardLayoutProps {
  admin: AdminAccount;
  settings: SchoolSettings;
  activeTab: AdminTab;
  pendingCount: number;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
  children: ReactNode;
}

const TAB_TITLES: Record<AdminTab, string> = {
  dashboard: 'Dashboard',
  pengajuan: 'Data Pengajuan',
  verifikasi: 'Verifikasi Kunjungan',
  pengunjung: 'Data Pengunjung',
  'buku-tamu': 'Buku Tamu Digital',
  laporan: 'Laporan Kunjungan',
  pengaturan: 'Pengaturan',
};

export function DashboardLayout({
  admin,
  settings,
  activeTab,
  pendingCount,
  onSelectTab,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'pengajuan', label: 'Data Pengajuan', icon: FileText },
    {
      id: 'verifikasi',
      label: 'Verifikasi Kunjungan',
      icon: ClipboardCheck,
      badge: pendingCount,
    },
    { id: 'pengunjung', label: 'Data Pengunjung', icon: Users },
    { id: 'buku-tamu', label: 'Buku Tamu Digital', icon: BookOpenCheck },
    { id: 'laporan', label: 'Laporan Kunjungan', icon: FileBarChart2 },
    { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
  ];

  function handleSelect(tab: AdminTab) {
    onSelectTab(tab);
    setMobileOpen(false);
  }

  const sidebar = (
    <div className="h-full flex flex-col bg-navy-sidebar border-r border-[#318BFF]/20 text-[#F5F8FF]">
      <div className="h-16 px-5 flex items-center gap-3 border-b border-[#318BFF]/15 shrink-0">
        <SmansaMark className="w-8 h-8 shrink-0 glow-blue rounded-[10px]" light />
        <div className="min-w-0">
          <p className="text-sm font-extrabold tracking-tight text-[#F5F8FF] leading-tight">
            SIPETA SMANSA
          </p>
          <p className="text-[11px] text-[#8BCBFF] truncate">{settings.schoolName}</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto" aria-label="Navigasi Admin">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 text-left ${
                active
                  ? 'sidebar-active-glow text-[#F5F8FF] font-semibold'
                  : 'text-[#B6CCF0] hover:bg-[#145EFF]/15 hover:text-[#F5F8FF]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#F5F8FF]' : 'text-[#318BFF]'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.badge && item.badge > 0 ? (
                <span
                  className={`font-mono-tabular text-[11px] font-bold px-1.5 py-0.5 rounded-md ${
                    active
                      ? 'bg-[#F5F8FF]/20 text-[#F5F8FF]'
                      : 'bg-amber-400/20 border border-amber-400/40 text-amber-300'
                  }`}
                >
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#318BFF]/15 shrink-0 space-y-2">
        <div className="px-3.5 py-2.5 rounded-xl bg-[#0B2454]/55 border border-[#318BFF]/20">
          <p className="text-xs font-semibold text-[#F5F8FF] truncate">{admin.fullName}</p>
          <p className="text-[11px] text-[#8BCBFF] truncate">
            {admin.role === 'super_admin' ? 'Admin Utama' : 'Admin Sekolah'}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/20 hover:text-red-100 border border-transparent hover:border-red-400/30 transition-all duration-200"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-galaxy text-[#F5F8FF] flex">
      <aside className="hidden lg:block w-64 shrink-0 no-print relative z-20">
        <div className="sticky top-0 h-screen">{sidebar}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#020612]/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg text-[#F5F8FF] hover:bg-[#145EFF]/25 z-20 transition-colors"
              aria-label="Tutup menu"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        <header className="h-16 bg-[#050B1E]/75 backdrop-blur-xl border-b border-[#318BFF]/20 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 no-print sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
              aria-label="Buka menu navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base sm:text-lg font-extrabold text-[#F5F8FF] truncate tracking-tight">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleSelect('verifikasi')}
              aria-label="Notifikasi pengajuan kunjungan"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap ${
                pendingCount > 0
                  ? 'bg-amber-500/15 border-amber-400/35 text-amber-300 hover:bg-amber-500/25'
                  : 'bg-[#0B2454]/60 border-[#318BFF]/25 text-[#9EB7DC] hover:text-[#F5F8FF] hover:bg-[#145EFF]/20'
              }`}
            >
              <Bell className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono-tabular">{pendingCount}</span>
              <span className="hidden sm:inline">
                {pendingCount > 0 ? 'perlu diperiksa' : 'menunggu'}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
