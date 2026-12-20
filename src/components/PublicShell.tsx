import { useState, type ReactNode } from 'react';
import { Globe, Mail, MapPin, Menu, Phone, Shield, X } from 'lucide-react';
import type { SchoolSettings } from '../types.ts';
import { SmansaMark } from './SipetaLogo.tsx';

export type PublicPageRoute = 'beranda' | 'ajukan' | 'cek-status';

interface PublicShellProps {
  activeRoute: PublicPageRoute;
  settings: SchoolSettings;
  onNavigate: (route: PublicPageRoute) => void;
  onOpenAdminLogin: () => void;
  children: ReactNode;
}

export function PublicShell({
  activeRoute,
  settings,
  onNavigate,
  onOpenAdminLogin,
  children,
}: PublicShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: PublicPageRoute; label: string }> = [
    { id: 'beranda', label: 'BERANDA' },
    { id: 'ajukan', label: 'AJUKAN KUNJUNGAN' },
    { id: 'cek-status', label: 'CEK STATUS' },
  ];

  function handleNav(route: PublicPageRoute) {
    setMobileMenuOpen(false);
    onNavigate(route);
  }

  return (
    <div className="min-h-screen flex flex-col bg-galaxy text-[#F5F8FF]">
      {/* Top Bar — Deep Navy Glass, Clean 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-[#050B1E]/80 backdrop-blur-xl border-b border-[#318BFF]/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNav('beranda')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#318BFF] rounded-lg"
          >
            <SmansaMark className="w-8 h-8 shrink-0 glow-blue rounded-[10px]" light />
            <span className="text-base sm:text-lg font-extrabold tracking-tight text-[#F5F8FF]">
              SIPETA SMANSA
            </span>
          </button>

          {/* Main 3 visitor menus */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Menu Pengunjung">
            {navItems.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-xs font-bold tracking-wide py-1.5 border-b-2 transition-all duration-200 whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#318BFF] text-[#F5F8FF] drop-shadow-[0_0_8px_rgba(49,139,255,0.6)]'
                      : 'border-transparent text-[#9EB7DC] hover:text-[#F5F8FF] hover:border-[#318BFF]/40'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Single subtle link to separate admin login */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold btn-glass rounded-xl whitespace-nowrap shrink-0"
            >
              <Shield className="w-3.5 h-3.5 text-[#8BCBFF] shrink-0" />
              <span>Portal Admin</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-[#F5F8FF] hover:bg-[#145EFF]/20 transition-colors"
              aria-label="Buka atau tutup menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#318BFF]/20 bg-[#050B1E]/95 backdrop-blur-xl px-4 py-3 space-y-1.5">
            {navItems.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all duration-200 ${
                    active
                      ? 'sidebar-active-glow text-[#F5F8FF]'
                      : 'text-[#9EB7DC] hover:bg-[#145EFF]/15 hover:text-[#F5F8FF]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdminLogin();
              }}
              className="w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold btn-glass flex items-center gap-2 mt-2"
            >
              <Shield className="w-3.5 h-3.5 text-[#8BCBFF]" />
              <span>Login Admin Sekolah</span>
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 relative z-10">{children}</main>

      {/* Institutional Galaxy Footer */}
      <footer className="relative z-10 bg-[#050B1E]/90 backdrop-blur-md text-[#B6CCF0] border-t border-[#318BFF]/20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-5">
              <div className="flex items-center gap-3 mb-3">
                <SmansaMark className="w-9 h-9 shrink-0 glow-blue rounded-[10px]" light />
                <div>
                  <p className="text-base font-extrabold text-[#F5F8FF] tracking-tight">
                    {settings.appName}
                  </p>
                  <p className="text-xs text-[#8BCBFF]">
                    {settings.schoolName} · NPSN {settings.npsn}
                  </p>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-[#9EB7DC] leading-relaxed max-w-md">
                Sistem Informasi Penerimaan Tamu Digital resmi untuk mendukung ketertiban
                administrasi kunjungan di lingkungan {settings.schoolName}.
              </p>
            </div>

            <div className="md:col-span-4 space-y-2.5 text-xs sm:text-sm text-[#CFE0FA]">
              <p className="font-bold text-[#F5F8FF] mb-2">Kontak Sekolah</p>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#318BFF] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#318BFF] shrink-0" />
                <span className="font-mono-tabular">{settings.phone}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#318BFF] shrink-0" />
                <span>{settings.email}</span>
              </div>
              {settings.website && (
                <div className="flex items-center gap-2.5">
                  <Globe className="w-4 h-4 text-[#318BFF] shrink-0" />
                  <span className="truncate">{settings.website}</span>
                </div>
              )}
            </div>

            <div className="md:col-span-3 space-y-2 text-xs sm:text-sm">
              <p className="font-bold text-[#F5F8FF] mb-2">Navigasi</p>
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className="block text-[#9EB7DC] hover:text-[#8BCBFF] transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={onOpenAdminLogin}
                className="block text-[#9EB7DC] hover:text-[#8BCBFF] transition-colors pt-1"
              >
                Login Admin
              </button>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#318BFF]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9EB7DC]">
            <p>
              &copy; {new Date().getFullYear()} {settings.schoolName}. Seluruh hak dilindungi.
            </p>
            <p>
              Jam Pelayanan: {settings.serviceDays}, {settings.serviceHours}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
