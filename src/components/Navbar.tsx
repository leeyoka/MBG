import { useEffect, useState } from 'react';
import { Globe, Menu, X } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { Language, useLanguage } from '../context/LanguageContext';

export interface NavItem {
  id: string;
  label: string;
  labelId: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', labelId: 'Beranda' },
  { id: 'users', label: 'Users', labelId: 'Pengguna' },
  { id: 'solutions', label: 'Solutions', labelId: 'Solusi' },
  { id: 'prototype', label: 'Prototype', labelId: 'Prototipe' },
  { id: 'demo', label: 'Demo', labelId: 'Demo' },
  { id: 'progress', label: 'Progress', labelId: 'Progres' },
  { id: 'team', label: 'Team', labelId: 'Tim' },
];

interface NavbarProps {
  activeSection: string;
  onNavigate: (id: string) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { lang, setLang } = useLanguage();

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  const renderLanguageSwitch = (compact = false) => (
    <div
      role="group"
      aria-label={lang === 'id' ? 'Pilih bahasa' : 'Select language'}
      className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE6D8] border border-[#1F2933]/15 shrink-0 shadow-xs"
    >
      <Globe className="w-3.5 h-3.5 text-[#2F8F5B] ml-2 mr-1 hidden xl:block shrink-0" aria-hidden="true" />
      {(['en', 'id'] as Language[]).map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLang(code)}
            aria-pressed={active}
            title={code === 'en' ? 'English Mode' : 'Mode Bahasa Indonesia'}
            className={`min-h-[34px] ${
              compact ? 'px-2 sm:px-2.5' : 'px-3'
            } py-1 rounded-lg text-[11px] sm:text-xs font-bold uppercase whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'bg-[#14281D] text-white shadow-xs'
                : 'text-[#52606D] hover:text-[#14281D]'
            }`}
          >
            {code.toUpperCase()}
          </button>
        );
      })}
    </div>
  );

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-200 ${
        scrolled
          ? 'bg-[#FFF8F0]/95 backdrop-blur-md border-b border-[#1F2933]/10 py-2.5 shadow-sm'
          : 'bg-[#FFF8F0]/90 backdrop-blur-sm border-b border-[#1F2933]/5 py-3'
      }`}
    >
      {/* Scroll-linked reading progress indicator */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#2F8F5B] via-[#FF8A3D] to-[#FFD166] origin-left"
      />

      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 xl:gap-6">
        {/* Zone 1: Single-line Expressive Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('home');
          }}
          className="font-display text-base sm:text-lg xl:text-xl font-bold tracking-tight text-[#14281D] whitespace-nowrap shrink-0"
        >
          Meal Builder{' '}
          <span className="font-editorial text-[#2F8F5B]">&amp; Guardian</span>
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label={lang === 'id' ? 'Navigasi utama' : 'Primary navigation'}
          className="hidden lg:flex items-center gap-3.5 xl:gap-6 min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            const itemLabel = lang === 'id' ? item.labelId : item.label;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-[13px] xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#2F8F5B] font-semibold'
                    : 'text-[#52606D] hover:text-[#1F2933]'
                }`}
              >
                {itemLabel}
                {isActive && (
                  <motion.span
                    layoutId="nav-active-bar"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-0.5 rounded-full bg-[#2F8F5B]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch + Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {renderLanguageSwitch(true)}

          <motion.a
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            href="#demo"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('demo');
            }}
            className="hidden sm:inline-flex items-center justify-center min-h-[38px] xl:min-h-[40px] px-3 xl:px-4 py-1.5 xl:py-2 rounded-xl bg-[#2F8F5B] text-white text-xs xl:text-sm font-semibold whitespace-nowrap shrink-0 hover:bg-[#257449] transition-colors duration-150 shadow-sm"
          >
            {lang === 'id' ? 'Buka Demo' : 'Launch Demo'}
          </motion.a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={
              mobileOpen
                ? lang === 'id'
                  ? 'Tutup menu navigasi'
                  : 'Close navigation menu'
                : lang === 'id'
                ? 'Buka menu navigasi'
                : 'Open navigation menu'
            }
            className="lg:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl border border-[#1F2933]/15 bg-white text-[#1F2933] hover:bg-[#F5EDE1] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Mobile & Portrait Tablet Navigation Drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-drawer"
          aria-label={lang === 'id' ? 'Navigasi seluler' : 'Mobile navigation'}
          className="lg:hidden border-t border-[#1F2933]/10 bg-[#FFF8F0] px-4 py-4 max-h-[80svh] overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-3 pb-3 mb-3 border-b border-[#1F2933]/10">
            <span className="text-xs font-semibold text-[#52606D]">
              {lang === 'id' ? 'Mode Bahasa' : 'Language Mode'}
            </span>
            {renderLanguageSwitch(false)}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between transition-colors ${
                    isActive
                      ? 'bg-[#2F8F5B] text-white'
                      : 'bg-white text-[#1F2933] border border-[#1F2933]/10 hover:bg-[#F5EDE1]'
                  }`}
                >
                  <span>{lang === 'id' ? item.labelId : item.label}</span>
                </a>
              );
            })}
          </div>
          <a
            href="#demo"
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('demo');
            }}
            className="w-full min-h-[44px] inline-flex items-center justify-center rounded-xl bg-[#FF8A3D] text-[#1F2933] font-semibold text-sm hover:bg-[#f27b2d] transition-colors"
          >
            {lang === 'id' ? 'Buka Demo Interaktif' : 'Launch Interactive Demo'}
          </a>
        </nav>
      )}
    </header>
  );
}
