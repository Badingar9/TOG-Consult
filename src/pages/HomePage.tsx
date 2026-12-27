import { ArrowRight, MessageCircle } from 'lucide-react';
import {
  SERVICES,
  COMMITMENTS,
  SECTORS,
  TOOLS_MASTERED,
  PROCESS_STEPS,
  FAQS,
  GENERATED_IMAGES,
  buildWhatsAppUrl,
  type PageRoute,
} from '../data/siteContent';
import { SafeImage } from '../components/SafeImage';
import { FaqAccordion } from '../components/FaqAccordion';
import { ToolIcon } from '../components/ToolIcon';

interface HomePageProps {
  onNavigate: (
    route: PageRoute,
    sectionId?: string,
    prefill?: { sector?: string; service?: string },
  ) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const homeFaqs = FAQS.filter((faq) => faq.featuredOnHome);
  const whatsappHref = buildWhatsAppUrl();

  return (
    <>
      {/* Section 1: Full-Bleed Editorial Hero */}
      <section className="relative overflow-hidden bg-[#071529] text-white min-h-[520px] md:min-h-[580px] flex items-center">
        <SafeImage
          src={GENERATED_IMAGES.heroEditorial}
          alt="Espace de travail comptable sobre et ordonné"
          className="absolute inset-0 w-full h-full object-cover"
          eager
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#071529]/95 via-[#0B1F3A]/85 to-[#143159]/68"
          aria-hidden="true"
        />

        <div className="relative z-10 w-full max-w-6xl mx-auto px-6 py-14 md:py-20">
          <div className="max-w-2xl flex flex-col gap-6">
            <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.9px] text-[#DCE6F4]">
              Comptabilité · Paie · DSF · Audit · N'Djamena
            </span>

            <h1 className="font-display text-[36px] leading-[44px] sm:text-[46px] sm:leading-[56px] md:text-[52px] md:leading-[64px] font-semibold text-white text-balance">
              Des comptes fiables, des déclarations dans les délais.
            </h1>

            <p className="font-body text-[17px] md:text-[18px] leading-[28px] text-[#DCE6F4] text-pretty">
              Comptabilité, paie, DSF et suivi de gestion pour les entreprises
              et organisations de N'Djamena. Nous sommes TOG Consult, cabinet
              comptable spécialiste des logiciels Sage.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center justify-center gap-2 bg-[#F3F4F6] text-[#1F2937] px-6 py-3.5 rounded font-label text-[15px] leading-5 font-semibold transition-colors duration-150 hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white cursor-pointer whitespace-nowrap"
              >
                <span>Parler de votre besoin</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-transparent text-[#25D366] border border-[#25D366]/65 px-6 py-3.5 rounded font-label text-[15px] leading-5 font-semibold transition-colors duration-150 hover:bg-[#25D366]/10 hover:text-[#3FE07A] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Écrire sur WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Asymmetric Editorial Services Index */}
      <section
        id="services"
        className="py-14 md:py-20 bg-[#F4F4F5] border-b border-[#E5E7EB]"
      >
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
          <div className="lg:col-span-5 flex flex-col gap-4 lg:sticky lg:top-28">
            <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
              Nos services
            </span>
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
              Sept expertises, un même niveau d'exigence.
            </h2>
            <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
              Un accompagnement comptable adapté à votre structure, de la tenue
              courante sur Sage jusqu'à la clôture annuelle et la préparation
              aux audits.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex items-center justify-center gap-2 bg-white text-[#0B1F3A] border border-[#0B1F3A] px-5 py-2.5 rounded font-label text-[13px] leading-5 font-semibold transition-colors duration-150 hover:bg-[#DCE6F4] cursor-pointer whitespace-nowrap"
              >
                <span>Tous nos services</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
            {SERVICES.map((service) => (
              <button
                key={service.id}
                type="button"
                onClick={() => onNavigate('services', service.id)}
                className="group w-full text-left py-6 px-4 flex items-start justify-between gap-4 transition-colors duration-150 hover:bg-white rounded cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0B1F3A]"
              >
                <div className="flex items-start gap-4">
                  <span className="font-label text-[13px] leading-5 font-semibold text-[#0B1F3A] tabular-nums pt-0.5 shrink-0">
                    {service.number}
                  </span>
                  <div className="flex flex-col gap-1">
                    <h3 className="font-title text-[20px] leading-7 font-semibold text-[#111827] group-hover:text-[#0B1F3A] transition-colors">
                      {service.title}
                    </h3>
                    <p className="font-body text-[14px] leading-5 text-[#4B5563] text-pretty">
                      {service.shortDesc}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="w-5 h-5 text-[#6B7280] group-hover:text-[#0B1F3A] group-hover:translate-x-0.5 shrink-0 mt-1 transition-all duration-150"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Deep-Blue Gradient Engagements & Confidentiality Statement */}
      <section className="py-14 md:py-20 bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-white">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.8px] text-[#DCE6F4]">
              Nos engagements
            </span>
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-white text-balance">
              Des comptes contrôlés, prêts pour vos décisions.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 border-t border-white/15 pt-10">
            {COMMITMENTS.map((item, idx) => (
              <div
                key={item.number}
                className={`flex flex-col gap-2 ${
                  idx > 0
                    ? 'md:border-l md:border-white/15 md:pl-8'
                    : 'md:pr-8'
                } ${idx === 1 ? 'md:pr-8' : ''}`}
              >
                <span className="font-label text-[12px] leading-4 font-medium text-[#DCE6F4] tabular-nums tracking-[0.6px]">
                  {item.number} · {item.kicker}
                </span>
                <h3 className="font-title text-[20px] leading-7 font-semibold text-white">
                  {item.title}
                </h3>
                <p className="font-body text-[16px] leading-6 text-[#DCE6F4] text-pretty">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          {/* Confidentiality Statement Panel */}
          <div className="bg-white/5 border border-white/15 rounded-xl p-7 md:p-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex flex-col gap-1.5 max-w-2xl">
              <h3 className="font-headline text-[24px] leading-[32px] font-semibold text-white text-balance">
                Vos données restent confidentielles.
              </h3>
              <p className="font-body text-[16px] leading-6 text-[#DCE6F4] text-pretty">
                Vos documents et vos chiffres sont traités avec discrétion et ne
                sont jamais partagés sans votre accord. Nous nous engageons au
                secret professionnel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('a-propos')}
              className="shrink-0 inline-flex items-center justify-center gap-2 bg-[#F3F4F6] text-[#1F2937] px-6 py-3.5 rounded font-label text-[13px] leading-5 font-semibold transition-colors duration-150 hover:bg-white cursor-pointer whitespace-nowrap"
            >
              <span>Découvrir notre parcours</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Pour qui nous travaillons & Maîtrise des outils */}
      <section className="py-14 md:py-20 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-6 flex flex-col gap-1.5">
              <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
                Secteurs accompagnés
              </span>
              <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
                Pour qui nous travaillons
              </h2>
            </div>
            <p className="lg:col-span-6 font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
              Chaque organisation a ses propres obligations fiscales, sociales
              ou de bailleurs. Nous adaptons notre suivi à votre réalité à
              N'Djamena.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {SECTORS.map((sector) => (
              <button
                key={sector.id}
                type="button"
                onClick={() =>
                  onNavigate('contact', undefined, {
                    sector: sector.preselectedSector,
                  })
                }
                className="group text-left h-full bg-[#F4F4F5] border border-[#E5E7EB] rounded-lg p-7 flex flex-col justify-between gap-6 hover:border-[#0B1F3A] transition-colors duration-150 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1F3A]"
              >
                <div className="flex flex-col gap-2">
                  <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.6px] text-[#4B5563]">
                    {sector.label}
                  </span>
                  <h3 className="font-title text-[20px] leading-7 font-semibold text-[#111827]">
                    {sector.title}
                  </h3>
                  <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
                    {sector.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 font-label text-[13px] leading-5 font-semibold text-[#0B1F3A]">
                  <span>Demander un devis</span>
                  <ArrowRight
                    className="w-4 h-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            ))}
          </div>

          {/* Bandeau outils Sage */}
          <div className="bg-[#ECEEF0] border border-[#E5E7EB] rounded-lg p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col gap-1 max-w-sm shrink-0">
              <h3 className="font-title text-[20px] leading-7 font-semibold text-[#111827]">
                Maîtrise des outils
              </h3>
              <p className="font-body text-[14px] leading-5 text-[#4B5563] text-pretty">
                Nous travaillons sur les outils que vous utilisez déjà, ou nous
                vous aidons à les mettre en place.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {TOOLS_MASTERED.map((tool) => (
                <div
                  key={tool}
                  className="inline-flex items-center gap-2.5 bg-white border border-[#E5E7EB] rounded-lg px-3.5 py-2 text-[14px] leading-5 font-medium text-[#111827]"
                >
                  <ToolIcon tool={tool} size="md" />
                  <span className="whitespace-nowrap">{tool}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Comment ça se passe */}
      <section
        id="methode"
        className="py-14 md:py-20 bg-[#F4F4F5] border-b border-[#E5E7EB]"
      >
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
              Méthode
            </span>
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
              Comment ça se passe
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="border-t-2 border-[#0B1F3A] pt-4 flex flex-col gap-1.5"
              >
                <span className="font-label text-[12px] leading-4 font-semibold text-[#0B1F3A] tabular-nums">
                  {step.number}
                </span>
                <h3 className="font-title text-[17px] leading-6 font-semibold text-[#111827]">
                  {step.title}
                </h3>
                <p className="font-body text-[14px] leading-5 text-[#4B5563] text-pretty">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: FAQ & CTA Final */}
      <section className="py-14 md:py-20 bg-[#FAFAFA]">
        <div className="max-w-4xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
                Questions fréquentes
              </span>
              <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
                Réponses rapides
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('services', 'faq')}
              className="font-label text-[13px] leading-5 font-semibold text-[#0B1F3A] hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
            >
              Voir toutes les questions →
            </button>
          </div>

          <FaqAccordion items={homeFaqs} defaultOpenId={homeFaqs[0]?.id} />

          {/* CTA Final */}
          <div className="bg-[#F4F4F5] border border-[#E5E7EB] rounded-xl p-8 md:p-10 text-center flex flex-col items-center gap-4 mt-2">
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
              Parlons de vos comptes.
            </h2>
            <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty max-w-xl">
              Décrivez-nous votre besoin, nous vous répondons rapidement.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-4 w-full sm:w-auto pt-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-[#25D366] px-6 py-3.5 rounded font-label text-[15px] leading-5 font-semibold transition-colors duration-150 hover:bg-[#143159] whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Écrire sur WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center justify-center gap-2 bg-white text-[#0B1F3A] border border-[#0B1F3A] px-6 py-3.5 rounded font-label text-[15px] leading-5 font-semibold transition-colors duration-150 hover:bg-[#DCE6F4] cursor-pointer whitespace-nowrap"
              >
                <span>Demander un devis gratuit</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
