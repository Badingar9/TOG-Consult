import { useState, useEffect } from 'react';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import {
  SERVICES,
  SERVICE_FILTER_OPTIONS,
  FAQS,
  GENERATED_IMAGES,
  buildWhatsAppUrl,
  type PageRoute,
  type ServiceCategory,
} from '../data/siteContent';
import { SafeImage } from '../components/SafeImage';
import { FaqAccordion } from '../components/FaqAccordion';
import { ToolIcon } from '../components/ToolIcon';

interface ServicesPageProps {
  initialSectionId?: string;
  onNavigate: (
    route: PageRoute,
    sectionId?: string,
    prefill?: { sector?: string; service?: string },
  ) => void;
}

export function ServicesPage({
  initialSectionId,
  onNavigate,
}: ServicesPageProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ServiceCategory>('toutes');

  useEffect(() => {
    if (initialSectionId) {
      setSelectedCategory('toutes');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(initialSectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [initialSectionId]);

  const filteredServices =
    selectedCategory === 'toutes'
      ? SERVICES
      : SERVICES.filter((service) => service.category === selectedCategory);

  return (
    <>
      {/* Services Hero */}
      <section className="relative overflow-hidden bg-[#071529] text-white py-14 md:py-20">
        <SafeImage
          src={GENERATED_IMAGES.servicesDesk}
          alt="Dossiers de révision comptable et financière"
          className="absolute inset-0 w-full h-full object-cover"
          eager
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#071529]/95 via-[#0B1F3A]/88 to-[#143159]/75"
          aria-hidden="true"
        />
        <div className="relative z-10 max-w-6xl mx-auto px-6">
          <div className="flex flex-col gap-4 max-w-3xl">
            <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.9px] text-[#DCE6F4]">
              Expertises · N'Djamena &amp; OHADA
            </span>
            <h1 className="font-display text-[34px] leading-[42px] md:text-[48px] md:leading-[58px] font-semibold text-white text-balance">
              Un accompagnement structuré à chaque étape de votre gestion.
            </h1>
            <p className="font-body text-[17px] leading-[27px] text-[#DCE6F4] text-pretty max-w-2xl">
              Découvrez le détail de nos sept domaines d'intervention, les
              livrables inclus et les outils utilisés pour sécuriser vos comptes
              et vos obligations.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Category Filter + Detailed Services */}
      <section className="py-12 md:py-16 bg-[#FAFAFA] border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-6">
            <div
              role="tablist"
              aria-label="Filtrer les services par domaine"
              className="flex flex-wrap items-center gap-1.5 p-1 bg-[#ECEEF0] rounded-lg"
            >
              {SERVICE_FILTER_OPTIONS.map((option) => {
                const isActive = selectedCategory === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(option.id)}
                    className={`px-3.5 py-2 rounded-md font-label text-[13px] leading-4 font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#0B1F3A] shadow-sm'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[13px] text-[#4B5563] tabular-nums">
              {filteredServices.length}{' '}
              {filteredServices.length > 1 ? 'expertises' : 'expertise'}
            </span>
          </div>

          <div className="flex flex-col divide-y divide-[#E5E7EB]">
            {filteredServices.map((service) => (
              <article
                key={service.id}
                id={service.id}
                className="scroll-mt-28 py-10 first:pt-2 last:pb-2 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
              >
                <div className="lg:col-span-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-[12px] font-medium text-[#4B5563]">
                    <span className="text-[#0B1F3A] font-semibold tabular-nums">
                      {service.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{service.categoryLabel}</span>
                  </div>
                  <h2 className="font-headline text-[26px] leading-[34px] md:text-[30px] md:leading-[38px] font-semibold text-[#111827] text-balance">
                    {service.title}
                  </h2>
                  <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
                    {service.fullDesc}
                  </p>
                  <p className="text-[13px] leading-5 text-[#4B5563] pt-1">
                    <span className="font-semibold text-[#111827]">
                      Public concerné :
                    </span>{' '}
                    {service.idealFor}
                  </p>
                </div>

                <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-6 md:p-8 flex flex-col gap-6">
                  <div className="flex flex-col gap-3">
                    <h3 className="font-title text-[16px] leading-6 font-semibold text-[#111827]">
                      Livrables inclus
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {service.deliverables.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[14px] leading-5 text-[#4B5563]"
                        >
                          <Check
                            className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-5 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#4B5563]">
                      <span className="font-semibold text-[#111827] mr-0.5">
                        Outils :
                      </span>
                      {service.tools.map((tool) => (
                        <span
                          key={tool}
                          className="inline-flex items-center gap-1.5 bg-[#F4F4F5] border border-[#E5E7EB] rounded px-2 py-1 text-[12px] font-medium text-[#111827] whitespace-nowrap"
                        >
                          <ToolIcon tool={tool} size="sm" />
                          <span>{tool}</span>
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate('contact', undefined, {
                          service: service.title,
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[13px] leading-5 font-semibold transition-colors duration-150 hover:bg-[#143159] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>Demander un devis</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Complete FAQ Section */}
      <section
        id="faq"
        className="scroll-mt-24 py-14 md:py-20 bg-[#F4F4F5] border-b border-[#E5E7EB]"
      >
        <div className="max-w-4xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
              Questions fréquentes
            </span>
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
              Tout savoir avant de démarrer
            </h2>
          </div>

          <FaqAccordion items={FAQS} defaultOpenId={FAQS[0]?.id} />
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-14 md:py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6 text-center flex flex-col items-center gap-4">
          <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
            Besoin d'un accompagnement sur mesure ?
          </h2>
          <p className="font-body text-[16px] leading-6 text-[#4B5563] max-w-xl text-pretty">
            Chaque mission fait l'objet d'un devis clair et gratuit, adapté au
            volume de vos pièces et à vos échéances.
          </p>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-6 py-3.5 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#143159] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Parler de votre besoin</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <a
              href={buildWhatsAppUrl(
                "Bonjour, j'aimerais recevoir un devis pour un accompagnement comptable.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-white text-[#128C7E] border border-[#128C7E]/70 px-6 py-3.5 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#25D366]/10 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Écrire sur WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
