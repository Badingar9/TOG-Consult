import { ArrowRight, ShieldCheck } from 'lucide-react';
import {
  SITE_INFO,
  TOOLS_MASTERED,
  COMMITMENTS,
  GENERATED_IMAGES,
  type PageRoute,
} from '../data/siteContent';
import { SafeImage } from '../components/SafeImage';
import { ToolIcon } from '../components/ToolIcon';

interface AboutPageProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

const TOOL_DETAILS: Record<(typeof TOOLS_MASTERED)[number], string> = {
  'Sage Saari':
    'Tenue courante, journaux auxiliaires, lettrage des tiers et éditions comptables.',
  'Sage Comptabilité i7':
    'Paramétrage analytique, rapprochements bancaires et préparation de clôture SYSCOHADA.',
  'Sage Paie':
    'Gestion mensuelle des variables, édition des bulletins et états sociaux CNPS.',
  'Sage Gestion commerciale':
    'Devis, bons de livraison, facturation, suivi des stocks et transfert comptable.',
  Excel:
    'Tableaux de suivi budgétaire ONG, analyses d’écarts, états préparatoires DSF et réconciliations.',
};

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <>
      {/* Editorial Split Intro */}
      <section className="py-14 md:py-20 bg-[#FAFAFA] border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center gap-5">
            <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
              À propos · {SITE_INFO.location}
            </span>
            <h1 className="font-display text-[34px] leading-[42px] md:text-[46px] md:leading-[56px] font-semibold text-[#111827] text-balance">
              La rigueur comptable au service des dirigeants et des projets.
            </h1>
            <p className="font-body text-[17px] leading-[27px] text-[#4B5563] text-pretty">
              Je suis <strong>{SITE_INFO.owner}</strong>, fondateur de{' '}
              <strong>{SITE_INFO.brand}</strong>. Basé à N'Djamena, j'accompagne
              les PME, commerces, associations et ONG dans la structuration de
              leur comptabilité, le suivi de leur paie et la préparation sereine
              de leurs clôtures et audits.
            </p>
            <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
              Mon approche repose sur une méthode directe et transparente : des
              écritures justifiées pièce par pièce, le respect strict des
              échéances fiscales (E-Tax) et sociales, et des explications claires
              pour que chaque dirigeant comprenne réellement ses chiffres.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-6 py-3 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#143159] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Prendre contact</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="inline-flex items-center justify-center gap-2 bg-white text-[#0B1F3A] border border-[#0B1F3A] px-6 py-3 rounded font-label text-[15px] leading-5 font-semibold hover:bg-[#DCE6F4] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Voir mes services</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#ECEEF0]">
              <SafeImage
                src={GENERATED_IMAGES.aboutOffice}
                alt="Salle de conseil et d'accompagnement comptable sobre et lumineuse"
                className="w-full h-full object-cover"
                eager
              />
            </div>
          </div>
        </div>
      </section>

      {/* Commitments Band */}
      <section className="py-14 md:py-20 bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-white">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.8px] text-[#DCE6F4]">
              Principes de travail
            </span>
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-white text-balance">
              Trois exigences qui guident chaque dossier.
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
        </div>
      </section>

      {/* Tools Matrix */}
      <section className="py-14 md:py-20 bg-white border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
              Environnement logiciel
            </span>
            <h2 className="font-headline text-[28px] leading-[36px] md:text-[36px] md:leading-[46px] font-semibold text-[#111827] text-balance">
              Maîtrise de la suite Sage et d'Excel
            </h2>
            <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
              J'interviens directement sur vos bases existantes ou je vous
              accompagne dans le paramétrage initial de vos outils de gestion.
            </p>
          </div>

          <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
            {TOOLS_MASTERED.map((tool, index) => (
              <div
                key={tool}
                className="py-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center"
              >
                <div className="md:col-span-4 flex items-center gap-3.5">
                  <span className="text-[12px] font-semibold text-[#0B1F3A] tabular-nums shrink-0">
                    0{index + 1}
                  </span>
                  <ToolIcon tool={tool} size="lg" />
                  <h3 className="font-title text-[17px] leading-6 font-semibold text-[#111827]">
                    {tool}
                  </h3>
                </div>
                <p className="md:col-span-8 font-body text-[15px] leading-6 text-[#4B5563]">
                  {TOOL_DETAILS[tool]}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Confidentiality Pledge */}
      <section className="py-14 md:py-20 bg-[#F4F4F5]">
        <div className="max-w-4xl mx-auto px-6">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-8 md:p-10 flex flex-col md:flex-row items-start gap-6">
            <div className="w-12 h-12 rounded-lg bg-[#DCE6F4] text-[#0B1F3A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-3">
              <h2 className="font-headline text-[26px] leading-[34px] font-semibold text-[#111827]">
                Engagement de secret professionnel
              </h2>
              <p className="font-body text-[16px] leading-6 text-[#4B5563] text-pretty">
                Confier sa comptabilité, ses bulletins de paie ou ses budgets de
                projet exige une discrétion absolue. Tous les documents transmis
                à TOG Consult sont traités de façon strictement confidentielle,
                ne sont jamais divulgués à des tiers sans votre autorisation
                écrite et peuvent être restitués à tout moment sur demande.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('confidentialite')}
                  className="font-label text-[13px] leading-5 font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                >
                  Consulter la politique de confidentialité →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
