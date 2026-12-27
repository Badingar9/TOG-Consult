import { ArrowLeft } from 'lucide-react';
import { SITE_INFO, type PageRoute } from '../data/siteContent';

interface LegalPageProps {
  type: 'mentions-legales' | 'confidentialite';
  onNavigate: (route: PageRoute) => void;
}

export function LegalPage({ type, onNavigate }: LegalPageProps) {
  const isMentions = type === 'mentions-legales';

  return (
    <section className="py-14 md:py-20 bg-[#FAFAFA]">
      <div className="max-w-3xl mx-auto px-6 flex flex-col gap-8">
        <button
          type="button"
          onClick={() => onNavigate('accueil')}
          className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0B1F3A] hover:underline self-start cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Retour à l'accueil</span>
        </button>

        <div className="flex flex-col gap-2 border-b border-[#E5E7EB] pb-6">
          <span className="font-label text-[12px] leading-4 font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
            Informations réglementaires
          </span>
          <h1 className="font-headline text-[32px] leading-[40px] md:text-[40px] md:leading-[50px] font-semibold text-[#111827]">
            {isMentions ? 'Mentions légales' : 'Politique de confidentialité'}
          </h1>
        </div>

        {isMentions ? (
          <div className="flex flex-col gap-6 text-[16px] leading-7 text-[#4B5563]">
            <section className="flex flex-col gap-2">
              <h2 className="font-title text-[20px] font-semibold text-[#111827]">
                Éditeur et propriétaire du site
              </h2>
              <p>
                Le présent site est édité et conçu techniquement par{' '}
                <strong>Tech Service Tchad</strong>, une équipe de développeurs
                freelances (contact technique :{' '}
                <a
                  href="mailto:techservicetchad1@gmail.com"
                  className="text-[#0B1F3A] underline break-all"
                >
                  techservicetchad1@gmail.com
                </a>
                ).
              </p>
              <p>
                Cependant, le site, son exploitation et l'ensemble de ses
                contenus appartiennent exclusivement et en totalité à{' '}
                <strong>{SITE_INFO.brand}</strong>, représenté par{' '}
                <strong>{SITE_INFO.owner}</strong>, comptable exerçant à{' '}
                {SITE_INFO.location}, qui en détient tous les droits.
              </p>
              <p>
                Téléphone :{' '}
                <span className="tabular-nums">{SITE_INFO.phoneDisplay}</span>
                <br />
                E-mail : {SITE_INFO.email}
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-title text-[20px] font-semibold text-[#111827]">
                Objet du site
              </h2>
              <p>
                Ce site présente les services d'accompagnement comptable, de
                paie, de gestion commerciale, d'établissement des états
                financiers (DSF), d'appui aux ONG, de préparation aux audits et
                de conception de projets (micro-plans, projets d'associations et
                d'ONG) proposés par {SITE_INFO.brand} à N'Djamena.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-title text-[20px] font-semibold text-[#111827]">
                Propriété intellectuelle
              </h2>
              <p>
                Les textes, visuels, logo, structure et éléments graphiques de
                ce site sont la propriété exclusive de {SITE_INFO.brand}, qui
                jouit de la totalité des droits afférents. Toute reproduction,
                représentation ou utilisation sans autorisation préalable de{' '}
                {SITE_INFO.brand} est interdite.
              </p>
            </section>
          </div>
        ) : (
          <div className="flex flex-col gap-6 text-[16px] leading-7 text-[#4B5563]">
            <section className="flex flex-col gap-2">
              <h2 className="font-title text-[20px] font-semibold text-[#111827]">
                Engagement de discrétion
              </h2>
              <p>
                {SITE_INFO.brand} s'engage au respect strict du secret
                professionnel. Les documents comptables, pièces justificatives,
                données salariales et informations financières confiés dans le
                cadre d'une mission ne sont jamais partagés sans l'accord
                explicite du client.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-title text-[20px] font-semibold text-[#111827]">
                Données du formulaire de contact et assistant IA
              </h2>
              <p>
                Les informations saisies dans le formulaire de demande de devis
                (nom, organisation, téléphone, e-mail et description du besoin)
                sont enregistrées de façon sécurisée dans notre base de données
                Google Firebase Firestore afin de traiter votre demande (et
                peuvent déclencher un e-mail récapitulatif vers
                l'administrateur). Seul l'administrateur habilité peut consulter
                ces demandes.
              </p>
              <p>
                Les messages envoyés dans l'assistant IA sont transmis au
                service d'intelligence artificielle pour formuler une réponse :
                ne partagez jamais de mots de passe, de données bancaires ou de
                pièces comptables confidentielles dans le chat. Aucun traceur
                publicitaire n'est utilisé.
              </p>
            </section>

            <section className="flex flex-col gap-2">
              <h2 className="font-title text-[20px] font-semibold text-[#111827]">
                Vos droits et contact
              </h2>
              <p>
                Pour toute question relative à la confidentialité de vos données
                ou à la restitution de vos dossiers, vous pouvez écrire à{' '}
                <a
                  href={SITE_INFO.emailHref}
                  className="text-[#0B1F3A] underline"
                >
                  {SITE_INFO.email}
                </a>{' '}
                ou contacter le{' '}
                <span className="tabular-nums">{SITE_INFO.phoneDisplay}</span>.
              </p>
            </section>
          </div>
        )}
      </div>
    </section>
  );
}
