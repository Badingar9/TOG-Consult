import { useState, useEffect, type ReactNode } from 'react';
import { Menu, X } from 'lucide-react';
import {
  SITE_INFO,
  FOOTER_EXPERTISE_LINKS,
  type PageRoute,
} from '../data/siteContent';
import { AiAssistantWidget } from './AiAssistantWidget';

interface LayoutProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
  children: ReactNode;
}

const NAV_ITEMS: { route: PageRoute; label: string }[] = [
  { route: 'accueil', label: 'Accueil' },
  { route: 'services', label: 'Services' },
  { route: 'a-propos', label: 'À propos' },
  { route: 'blog', label: 'Blog' },
  { route: 'contact', label: 'Contact' },
];

export function Layout({ currentRoute, onNavigate, children }: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [currentRoute]);

  const handleNavClick = (route: PageRoute, sectionId?: string) => {
    setMobileMenuOpen(false);
    onNavigate(route, sectionId);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#111827] font-body">
      {/* Top Utility Bar */}
      <div className="bg-gradient-to-r from-[#071529] via-[#0B1F3A] to-[#143159] text-[#DCE6F4] border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 py-1.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] leading-4 font-medium tracking-[0.25px] text-[#DCE6F4]">
            {SITE_INFO.location} · {SITE_INFO.framework}
          </span>
          <div className="hidden sm:flex items-center gap-6">
            <a
              href={SITE_INFO.phoneHref}
              className="text-[12px] leading-4 font-medium tracking-[0.25px] text-[#DCE6F4] hover:text-white transition-colors tabular-nums whitespace-nowrap"
            >
              {SITE_INFO.phoneDisplay}
            </a>
            <a
              href={SITE_INFO.emailHref}
              className="text-[12px] leading-4 font-medium tracking-[0.25px] text-[#DCE6F4] hover:text-white transition-colors whitespace-nowrap"
            >
              {SITE_INFO.email}
            </a>
          </div>
        </div>
      </div>

      {/* Deep-Blue Gradient Corporate Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#071529] via-[#0B1F3A] to-[#143159] text-white border-b border-white/15">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => handleNavClick('accueil')}
            className="flex items-center gap-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded cursor-pointer shrink-0"
          >
            <span className="inline-flex items-center justify-center w-10 h-10 rounded bg-[#F3F4F6] text-[#0B1F3A] font-headline font-semibold text-[18px] leading-none shrink-0">
              {SITE_INFO.initials}
            </span>
            <span className="flex flex-col">
              <span className="font-title text-[17px] leading-5 font-semibold text-white whitespace-nowrap">
                {SITE_INFO.brand}
              </span>
              <span className="hidden sm:block text-[12px] leading-4 font-medium text-[#DCE6F4] whitespace-nowrap">
                {SITE_INFO.owner} · {SITE_INFO.role}
              </span>
            </span>
          </button>

          <nav
            aria-label="Navigation principale"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = currentRoute === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`font-label text-[15px] leading-5 font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white rounded-sm ${
                    isActive
                      ? 'text-white underline underline-offset-4'
                      : 'text-[#DCE6F4] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="hidden sm:inline-flex items-center justify-center bg-[#F3F4F6] text-[#1F2937] px-5 py-2.5 rounded font-label text-[14px] leading-5 font-semibold transition-colors duration-150 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demander un devis
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-white/10 text-white border border-white/20 transition-colors duration-150 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            id="mobile-menu"
            className="md:hidden bg-[#071529] border-t border-white/15 px-6 py-4"
          >
            <nav
              aria-label="Navigation mobile"
              className="flex flex-col gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = currentRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => handleNavClick(item.route)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`py-2.5 text-left font-label text-[15px] leading-5 font-semibold cursor-pointer ${
                      isActive ? 'text-white' : 'text-[#DCE6F4] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <div className="pt-3 mt-2 border-t border-white/10 flex flex-col gap-1.5 text-[13px] text-[#DCE6F4]">
                <a href={SITE_INFO.phoneHref} className="tabular-nums hover:text-white">
                  {SITE_INFO.phoneDisplay}
                </a>
                <a href={SITE_INFO.emailHref} className="hover:text-white">
                  {SITE_INFO.email}
                </a>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {children}
      </main>

      {/* 4-Column Corporate Footer */}
      <footer className="bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-white py-12 border-t border-white/15">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex flex-col gap-2.5">
              <span className="font-title text-[20px] leading-7 font-semibold text-white">
                {SITE_INFO.brand}
              </span>
              <p className="font-body text-[14px] leading-5 text-[#DCE6F4] text-pretty">
                {SITE_INFO.owner} — Comptable à {SITE_INFO.location}. Vos
                documents et vos chiffres restent strictement confidentiels.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.6px] text-[#DCE6F4] pb-1">
                Navigation
              </span>
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNavClick(item.route)}
                  className={`text-left font-body text-[14px] leading-5 transition-colors cursor-pointer ${
                    currentRoute === item.route
                      ? 'text-white underline underline-offset-4'
                      : 'text-[#DCE6F4] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.6px] text-[#DCE6F4] pb-1">
                Expertises
              </span>
              {FOOTER_EXPERTISE_LINKS.map((link) => (
                <button
                  key={link.serviceId}
                  type="button"
                  onClick={() => handleNavClick('services', link.serviceId)}
                  className="text-left font-body text-[14px] leading-5 text-[#DCE6F4] hover:text-white transition-colors cursor-pointer"
                >
                  {link.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.6px] text-[#DCE6F4] pb-1">
                Nous joindre
              </span>
              <span className="font-body text-[14px] leading-5 text-[#DCE6F4]">
                {SITE_INFO.location}
              </span>
              <a
                href={SITE_INFO.phoneHref}
                className="font-body text-[14px] leading-5 text-white tabular-nums hover:underline"
              >
                {SITE_INFO.phoneDisplay}
              </a>
              <a
                href={SITE_INFO.emailHref}
                className="font-body text-[14px] leading-5 text-[#DCE6F4] hover:text-white break-all"
              >
                {SITE_INFO.email}
              </a>
              <span className="font-body text-[14px] leading-5 text-[#DCE6F4]">
                {SITE_INFO.hours}
              </span>
            </div>
          </div>

          <div className="pt-5 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <span className="font-label text-[12px] leading-4 font-medium text-[#DCE6F4]">
              © 2026 {SITE_INFO.brand} · {SITE_INFO.owner} — {SITE_INFO.location}
            </span>
            <div className="flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={() => handleNavClick('mentions-legales')}
                className="font-label text-[12px] leading-4 font-medium text-[#DCE6F4] hover:text-white transition-colors cursor-pointer"
              >
                Mentions légales
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('confidentialite')}
                className="font-label text-[12px] leading-4 font-medium text-[#DCE6F4] hover:text-white transition-colors cursor-pointer"
              >
                Confidentialité
              </button>
              <button
                type="button"
                onClick={() => handleNavClick('admin')}
                className="font-label text-[12px] leading-4 font-medium text-[#DCE6F4] hover:text-white transition-colors cursor-pointer"
              >
                Administration
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating AI Assistant Widget */}
      <AiAssistantWidget onNavigate={onNavigate} />
    </div>
  );
}
