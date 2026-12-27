export type PageRoute =
  | 'accueil'
  | 'services'
  | 'a-propos'
  | 'blog'
  | 'contact'
  | 'admin'
  | 'mentions-legales'
  | 'confidentialite';

export type ServiceCategory =
  | 'toutes'
  | 'comptabilite-fiscalite'
  | 'paie-social'
  | 'ong-audit';

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  shortDesc: string;
  fullDesc: string;
  category: Exclude<ServiceCategory, 'toutes'>;
  categoryLabel: string;
  deliverables: string[];
  tools: string[];
  idealFor: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  featuredOnHome?: boolean;
}

export interface SectorItem {
  id: string;
  label: string;
  title: string;
  description: string;
  preselectedSector: string;
}

export interface CommitmentItem {
  number: string;
  kicker: string;
  title: string;
  description: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
}

export const SITE_INFO = {
  brand: 'TOG Consult',
  initials: 'TC',
  owner: 'Togyanouba Baringaye',
  role: 'Comptable',
  location: "N'Djamena, Tchad",
  framework: 'Référentiel OHADA & E-Tax',
  phoneDisplay: '(+235) 68 13 17 48',
  phoneHref: 'tel:+23568131748',
  whatsappNumber: '23568131748',
  email: 'togconsult80@gmail.com',
  emailHref: 'mailto:togconsult80@gmail.com',
  hours: 'Lundi au vendredi · Sur rendez-vous',
  defaultWhatsappMessage:
    "Bonjour, je vous contacte depuis votre site. J'aimerais discuter de mon besoin.",
} as const;

export const GENERATED_IMAGES = {
  heroEditorial: '/src/assets/images/hero_editorial_1797626894533.jpg',
  aboutOffice: '/src/assets/images/about_office_1797626894882.jpg',
  servicesDesk: '/src/assets/images/services_desk_1797626894492.jpg',
} as const;

export const BRAND_ASSETS = {
  logoHorizontal: '/assets/tog-logo-horizontal.png',
  logoMark: '/assets/tog-logo-mark.png',
  logoOriginal: '/assets/aistudio/logo_2b42243f.jpeg',
  favicon: '/assets/tog-favicon.png',
} as const;

export function buildWhatsAppUrl(message?: string): string {
  const text = encodeURIComponent(message || SITE_INFO.defaultWhatsappMessage);
  return `https://wa.me/${SITE_INFO.whatsappNumber}?text=${text}`;
}

export const SERVICES: ServiceItem[] = [
  {
    id: 'comptabilite',
    number: '01',
    title: 'Comptabilité sur Sage',
    shortDesc:
      'Saisie des écritures, suivi des comptes tiers, rapprochements bancaires, caisse et états périodiques.',
    fullDesc:
      "Nous assurons la tenue courante de votre comptabilité générale et auxiliaire conformément au référentiel SYSCOHADA. Chaque pièce justificative est classée, contrôlée et imputée pour garantir des balances fiables à tout moment de l'exercice.",
    category: 'comptabilite-fiscalite',
    categoryLabel: 'Comptabilité & Fiscalité',
    deliverables: [
      'Journaux d’achats, ventes, banque et caisse tenus à jour',
      'Lettrage et suivi rigoureux des comptes clients et fournisseurs',
      'Rapprochements bancaires mensuels documentés',
      'Balances âgées, grands livres et états périodiques clairs',
    ],
    tools: ['Sage Comptabilité i7', 'Sage Saari', 'Excel'],
    idealFor: 'PME, commerces, prestataires de services et indépendants',
  },
  {
    id: 'paie',
    number: '02',
    title: 'Paie et déclarations sociales',
    shortDesc:
      'Bulletins de paie, états de paie et déclarations sociales préparés dans les délais avec Sage Paie.',
    fullDesc:
      "De l'intégration des variables mensuelles à l'édition des bulletins conformes à la législation sociale tchadienne, nous sécurisons le traitement de votre paie et la préparation de vos obligations sociales et fiscales sur salaires.",
    category: 'paie-social',
    categoryLabel: 'Paie & Social',
    deliverables: [
      'Bulletins de paie mensuels vérifiés et prêts à remettre',
      'Livres et états récapitulatifs de paie par service ou projet',
      'Préparation des déclarations sociales (CNPS) et retenues à la source',
      'Écritures comptables de paie prêtes à intégrer dans Sage',
    ],
    tools: ['Sage Paie', 'Excel'],
    idealFor: 'PME avec salariés, ONG nationales et internationales, projets',
  },
  {
    id: 'gestion-commerciale',
    number: '03',
    title: 'Gestion commerciale',
    shortDesc:
      'Paramétrage de Sage Gestion commerciale, facturation, achats et contrôle des stocks.',
    fullDesc:
      'Nous structurons et paramétrons votre chaîne commerciale dans Sage afin de fluidifier vos devis, commandes, bons de livraison, factures et suivis de stocks tout en assurant une liaison propre avec la comptabilité.',
    category: 'comptabilite-fiscalite',
    categoryLabel: 'Comptabilité & Fiscalité',
    deliverables: [
      'Paramétrage des fichiers articles, clients, fournisseurs et dépôts',
      'Circuit complet devis, commandes, livraisons et facturation',
      'Suivi des entrées/sorties de stock et valorisation périodique',
      'Interface comptable automatique vers Sage Comptabilité',
    ],
    tools: ['Sage Gestion commerciale', 'Sage Comptabilité i7', 'Excel'],
    idealFor: 'Commerces, grossistes, entreprises de distribution et PME',
  },
  {
    id: 'dsf',
    number: '04',
    title: 'États financiers et DSF',
    shortDesc:
      "États financiers de fin d'exercice, établissement de la DSF et déclarations sur E-Tax.",
    fullDesc:
      "À la clôture de l'exercice, nous effectuons les travaux d'inventaire, d'amortissement et de régularisation pour produire des états financiers conformes SYSCOHADA et accompagner le dépôt de votre Déclaration Statistique et Fiscale sur la plateforme E-Tax.",
    category: 'comptabilite-fiscalite',
    categoryLabel: 'Comptabilité & Fiscalité',
    deliverables: [
      'Travaux de clôture, dotations aux amortissements et provisions',
      'Bilan, compte de résultat, TFT et notes annexes SYSCOHADA',
      'Montage et contrôle de la DSF annuelle',
      'Assistance au dépôt et au suivi des déclarations sur E-Tax',
    ],
    tools: ['Sage Comptabilité i7', 'Sage Saari', 'Excel', 'E-Tax'],
    idealFor: 'Sociétés soumises au régime réel ou simplifié à N’Djamena',
  },
  {
    id: 'projets-ong',
    number: '05',
    title: 'Appui aux projets et ONG',
    shortDesc:
      'Suivi budgétaire, analyse des écarts, rapports financiers périodiques et conformité des pièces.',
    fullDesc:
      "Les projets financés par des bailleurs exigent une traçabilité irréprochable. Nous accompagnons les équipes financières d'associations et d'ONG dans le suivi des lignes budgétaires, la vérification d'éligibilité des dépenses et la production de rapports périodiques lisibles.",
    category: 'ong-audit',
    categoryLabel: 'ONG & Audit',
    deliverables: [
      'Tableaux de suivi budgétaire et analyse mensuelle des écarts',
      'Vérification de la conformité des pièces justificatives bailleurs',
      'Préparation des rapports financiers périodiques et appels de fonds',
      'Réconciliation entre comptabilité générale et analytique projet',
    ],
    tools: ['Excel', 'Sage Comptabilité i7', 'Sage Paie'],
    idealFor: 'ONG locales et internationales, associations, programmes bailleurs',
  },
  {
    id: 'audit',
    number: '06',
    title: "Audit et préparation d'audit",
    shortDesc:
      'Revue des comptes, contrôle interne et constitution des dossiers pour audits internes ou bailleurs.',
    fullDesc:
      "Avant l'intervention de vos commissaires aux comptes ou auditeurs de bailleurs, nous effectuons une revue méthodique de vos cycles comptables, identifions les anomalies potentielles et constituons un dossier justificatif ordonné pour des échanges sereins.",
    category: 'ong-audit',
    categoryLabel: 'ONG & Audit',
    deliverables: [
      'Revue analytique et sondages de contrôle sur les pièces clés',
      'Évaluation pratique des procédures de caisse, banque et achats',
      'Dossier de révision structuré et indexé pour les auditeurs',
      'Plan de recommandations opérationnelles et suivi des corrections',
    ],
    tools: ['Excel', 'Sage Comptabilité i7', 'Sage Saari'],
    idealFor: 'ONG, projets financés, PME en croissance ou en restructuration',
  },
  {
    id: 'conception-projets',
    number: '07',
    title: 'Conception de projets & micro-plans',
    shortDesc:
      'Élaboration de micro-plans, montage de projets associatifs et ONG, cadre logique et budgets prévisionnels.',
    fullDesc:
      "Nous accompagnons les porteurs d'idées, associations et ONG de la définition du besoin jusqu'à la rédaction complète du dossier de financement. Chaque micro-plan ou projet est structuré selon les standards des partenaires techniques et financiers : objectifs mesurables, activités planifiées, chronogramme, cadre logique et budget détaillé.",
    category: 'ong-audit',
    categoryLabel: 'ONG & Audit',
    deliverables: [
      'Rédaction de micro-plans et notes conceptuelles structurées',
      'Montage de dossiers de projets pour associations, ONG et bailleurs',
      'Cadre logique, indicateurs de suivi et chronogramme des activités',
      'Budget prévisionnel détaillé, plan de financement et viabilité',
    ],
    tools: ['Word', 'Excel'],
    idealFor:
      'Associations, ONG locales, groupements, entrepreneurs et porteurs de projets',
  },
];

export const SERVICE_FILTER_OPTIONS: {
  id: ServiceCategory;
  label: string;
}[] = [
  { id: 'toutes', label: 'Toutes les expertises' },
  { id: 'comptabilite-fiscalite', label: 'Comptabilité & Fiscalité' },
  { id: 'paie-social', label: 'Paie & Social' },
  { id: 'ong-audit', label: 'ONG & Audit' },
];

export const COMMITMENTS: CommitmentItem[] = [
  {
    number: '01',
    kicker: 'FIABILITÉ',
    title: 'Rapprochement pièce par pièce',
    description:
      'Vos chiffres sont contrôlés, rapprochés et vérifiables, pièce par pièce.',
  },
  {
    number: '02',
    kicker: 'CONFORMITÉ',
    title: 'Échéances tenues',
    description:
      'Vos déclarations fiscales et sociales sont préparées dans les délais, sans stress.',
  },
  {
    number: '03',
    kicker: 'CLARTÉ',
    title: 'Lecture simple',
    description:
      'Vous comprenez votre situation financière et vous pouvez décider en confiance.',
  },
];

export const SECTORS: SectorItem[] = [
  {
    id: 'pme',
    label: 'Entreprises locales',
    title: 'PME et commerces',
    description:
      "Concentrez-vous sur votre activité, nous nous occupons de vos comptes.",
    preselectedSector: 'PME / Commerce',
  },
  {
    id: 'ong',
    label: 'Secteur associatif',
    title: 'ONG, associations et projets',
    description: 'Des comptes prêts pour vos bailleurs et vos audits.',
    preselectedSector: 'ONG / Association / Projet',
  },
  {
    id: 'independants',
    label: 'Nouvelles activités',
    title: 'Indépendants et créateurs',
    description: 'Une comptabilité simple et en règle dès le départ.',
    preselectedSector: 'Indépendant / Créateur',
  },
];

export const TOOLS_MASTERED = [
  'Sage Saari',
  'Sage Comptabilité i7',
  'Sage Paie',
  'Sage Gestion commerciale',
  'Excel',
] as const;

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    title: 'Premier échange',
    description:
      "Vous nous expliquez votre besoin, par WhatsApp ou par téléphone.",
  },
  {
    number: '02',
    title: 'Devis',
    description:
      'Nous vous proposons une mission claire, avec un périmètre défini et un prix.',
  },
  {
    number: '03',
    title: 'Mission',
    description:
      'Nous travaillons sur vos documents, avec un suivi régulier.',
  },
  {
    number: '04',
    title: 'Livrables',
    description:
      'Vous recevez vos états, déclarations ou rapports, et nous restons disponibles pour vos questions.',
  },
];

export const FAQS: FaqItem[] = [
  {
    id: 'faq-devis',
    question: 'Comment obtenir un devis ?',
    answer:
      'Écrivez-nous sur WhatsApp ou via le formulaire en décrivant votre besoin. Le devis est gratuit et sans engagement.',
    featuredOnHome: true,
  },
  {
    id: 'faq-logiciel',
    question: 'Travaillez-vous avec mon logiciel actuel ?',
    answer:
      'Nous maîtrisons plusieurs solutions Sage (Saari, Comptabilité i7, Paie, Gestion commerciale). Si vous utilisez un autre outil ou Excel, parlons-en pour voir comment procéder.',
    featuredOnHome: true,
  },
  {
    id: 'faq-donnees',
    question: 'Mes données sont-elles protégées ?',
    answer:
      'Oui. Vos documents sont traités avec discrétion et ne sont jamais partagés sans votre accord.',
    featuredOnHome: true,
  },
  {
    id: 'faq-distance',
    question: 'Intervenez-vous dans nos locaux ou à distance ?',
    answer:
      "Les deux formules sont possibles selon votre organisation à N'Djamena : intervention sur site pour le classement et la saisie, ou travail à distance sur pièces numérisées avec points réguliers.",
  },
  {
    id: 'faq-rattrapage',
    question: 'Pouvez-vous reprendre une comptabilité en retard ?',
    answer:
      "Oui. Nous réalisons d'abord un état des lieux des pièces disponibles et des exercices concernés, puis nous établissons un calendrier réaliste de mise à jour avant la clôture ou un contrôle.",
  },
  {
    id: 'faq-bailleurs',
    question: 'Avez-vous l’habitude des exigences des bailleurs de fonds ?',
    answer:
      'Oui. Le suivi budgétaire, la vérification de conformité des pièces justificatives et la préparation des dossiers d’audit font partie intégrante de notre accompagnement auprès des ONG et projets.',
  },
];

export const FOOTER_EXPERTISE_LINKS = [
  { label: 'Comptabilité sur Sage', serviceId: 'comptabilite' },
  { label: 'Paie et déclarations sociales', serviceId: 'paie' },
  { label: 'États financiers et DSF', serviceId: 'dsf' },
  { label: 'Appui ONG & Audit', serviceId: 'audit' },
  { label: 'Conception de projets & micro-plans', serviceId: 'conception-projets' },
] as const;

export const SECTOR_SELECT_OPTIONS = [
  'PME / Commerce',
  'ONG / Association / Projet',
  'Indépendant / Créateur',
  'Autre organisation',
] as const;

export const SERVICE_SELECT_OPTIONS = [
  'Comptabilité sur Sage',
  'Paie et déclarations sociales',
  'Gestion commerciale',
  'États financiers et DSF',
  'Appui aux projets et ONG',
  "Audit et préparation d'audit",
  'Conception de projets & micro-plans',
  'Autre demande / Conseil',
] as const;
