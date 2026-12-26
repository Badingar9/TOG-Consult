import type { PageRoute } from '../data/siteContent';

export const DEFAULT_PUBLIC_ORIGIN = 'https://gen-lang-client-0907657788.web.app';
export const DEFAULT_OG_IMAGE_PATH = '/assets/og-tog-consult.png';

export interface SeoConfig {
  title: string;
  description: string;
  path: string;
  ogType?: 'website' | 'article';
  image?: string;
  robots?: string;
  jsonLd?: Record<string, unknown> | null;
}

export const ROUTE_SEO_META: Record<PageRoute, Omit<SeoConfig, 'path'>> = {
  accueil: {
    title: "TOG Consult — Comptabilité, Paie, DSF & Audit | N'Djamena",
    description:
      "Cabinet de comptabilité à N'Djamena/Tchad : tenue sur Sage, paie CNPS, DSF E-Tax, appui aux ONG et préparation d'audit. Demandez un devis gratuit.",
    ogType: 'website',
  },
  services: {
    title: "Services comptables, Paie, DSF & Audit | TOG Consult N'Djamena",
    description:
      "Découvrez nos 7 expertises au Tchad : comptabilité sur Sage, paie et CNPS, gestion commerciale, DSF SYSCOHADA sur E-Tax, appui ONG, audit et conception de projets (micro-plans, associations et ONG).",
    ogType: 'website',
  },
  'a-propos': {
    title: "À propos de TOG Consult | Comptabilité & Audit N'Djamena",
    description:
      "Cabinet comptable basé à N'Djamena maîtrisant Sage Saari, i7, Paie, Gestion commerciale, Excel et E-Tax. Rigueur, confidentialité et accompagnement sur mesure.",
    ogType: 'website',
  },
  blog: {
    title: 'Blog comptable, fiscal SYSCOHADA & E-Tax | TOG Consult',
    description:
      "Guides pratiques et conseils sur la comptabilité SYSCOHADA, la paie, les déclarations fiscales E-Tax, les logiciels Sage et la gestion d'ONG au Tchad.",
    ogType: 'website',
  },
  contact: {
    title: "Contact & Devis gratuit — Comptable à N'Djamena | TOG Consult",
    description:
      "Demandez un devis gratuit et sans engagement pour votre comptabilité, paie, DSF ou audit à N'Djamena. Réponse rapide via formulaire, e-mail ou WhatsApp.",
    ogType: 'website',
  },
  admin: {
    title: 'Administration | TOG Consult',
    description: 'Espace réservé à la gestion interne TOG Consult.',
    ogType: 'website',
    robots: 'noindex, nofollow',
  },
  'mentions-legales': {
    title: 'Mentions légales | TOG Consult',
    description:
      'Mentions légales, éditeur technique (Tech Service Tchad) et propriété exclusive du site TOG Consult à N’Djamena, Tchad.',
    ogType: 'website',
  },
  confidentialite: {
    title: 'Politique de confidentialité | TOG Consult',
    description:
      'Engagements de secret professionnel et protection des données du formulaire de contact et de l’assistant IA de TOG Consult.',
    ogType: 'website',
  },
};

function getOrigin(): string {
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return DEFAULT_PUBLIC_ORIGIN;
}

function toAbsoluteUrl(value: string, origin: string): string {
  const trimmed = value.trim();
  if (!trimmed) return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  if (trimmed.startsWith('data:')) return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  try {
    const parsed = new URL(trimmed, origin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  } catch {
    return `${origin}${DEFAULT_OG_IMAGE_PATH}`;
  }
}

function setMetaTag(
  selector: string,
  attrName: 'name' | 'property',
  attrValue: string,
  content: string,
) {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attrName, attrValue);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function setCanonicalLink(url: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

const DYNAMIC_JSON_LD_ID = 'tog-dynamic-jsonld';

function setDynamicJsonLd(payload?: Record<string, unknown> | null) {
  const existing = document.getElementById(DYNAMIC_JSON_LD_ID);
  if (!payload) {
    existing?.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.id = DYNAMIC_JSON_LD_ID;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function applySeoMeta(config: SeoConfig): void {
  if (typeof document === 'undefined') return;
  const origin = getOrigin();
  const normalizedPath = config.path.startsWith('/')
    ? config.path
    : `/${config.path}`;
  const canonicalUrl = `${origin}${normalizedPath}`;
  const imageUrl = toAbsoluteUrl(config.image || DEFAULT_OG_IMAGE_PATH, origin);
  const robots = config.robots || 'index, follow';

  document.title = config.title;
  setCanonicalLink(canonicalUrl);

  setMetaTag('meta[name="description"]', 'name', 'description', config.description);
  setMetaTag('meta[name="robots"]', 'name', 'robots', robots);

  setMetaTag('meta[property="og:type"]', 'property', 'og:type', config.ogType || 'website');
  setMetaTag('meta[property="og:title"]', 'property', 'og:title', config.title);
  setMetaTag('meta[property="og:description"]', 'property', 'og:description', config.description);
  setMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  setMetaTag('meta[property="og:image"]', 'property', 'og:image', imageUrl);

  setMetaTag('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', config.title);
  setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', config.description);
  setMetaTag('meta[name="twitter:image"]', 'name', 'twitter:image', imageUrl);

  setDynamicJsonLd(config.jsonLd);
}
