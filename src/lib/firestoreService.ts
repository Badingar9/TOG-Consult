import {
  collection,
  doc,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import {
  db,
  OperationType,
  handleFirestoreError,
  generateSlug,
} from './firebase';
import { GENERATED_IMAGES } from '../data/siteContent';

export type QuoteStatus = 'nouveau' | 'en_cours' | 'traite' | 'archive';

export interface QuoteRequestInput {
  fullName: string;
  organization: string;
  email: string;
  phone: string;
  sector: string;
  service: string;
  message: string;
}

export interface QuoteRequestRecord extends QuoteRequestInput {
  id: string;
  status: QuoteStatus;
  adminNotes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface BlogPostInput {
  title: string;
  slug: string;
  category: string;
  targetAudience: string;
  excerpt: string;
  content: string;
  coverImageUrl: string;
  authorName: string;
  readTimeMinutes: number;
  published: boolean;
}

export interface BlogPostRecord extends BlogPostInput {
  id: string;
  authorId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export const QUOTE_STATUS_OPTIONS: {
  value: QuoteStatus;
  label: string;
  textClass: string;
}[] = [
  { value: 'nouveau', label: 'Nouveau', textClass: 'text-[#0B1F3A]' },
  { value: 'en_cours', label: 'En cours', textClass: 'text-[#956715]' },
  { value: 'traite', label: 'Traité', textClass: 'text-[#1B6847]' },
  { value: 'archive', label: 'Archivé', textClass: 'text-[#4B5563]' },
];

export const BLOG_CATEGORIES = [
  'Comptabilité & OHADA',
  'Fiscalité & E-Tax',
  'Paie & Social',
  'ONG & Audits',
  'Logiciels Sage',
  'Conseils gestion',
] as const;

export const BLOG_TARGET_AUDIENCES = [
  'Tous publics',
  'PME et commerces',
  'ONG, associations et projets',
  'Indépendants et créateurs',
  'Dirigeants et DAF',
  'Équipes comptables et RH',
] as const;

export const PRESET_COVER_IMAGES = [
  { label: 'Bureau direction', url: GENERATED_IMAGES.heroEditorial },
  { label: 'Salle de conseil', url: GENERATED_IMAGES.aboutOffice },
  { label: 'Dossiers audit', url: GENERATED_IMAGES.servicesDesk },
  { label: 'Sans image', url: '' },
] as const;

export const FIELD_LIMITS = {
  quote: {
    fullNameMax: 120,
    organizationMax: 140,
    emailMax: 160,
    phoneMax: 40,
    sectorMax: 80,
    serviceMax: 100,
    messageMin: 15,
    messageMax: 3000,
    adminNotesMax: 1500,
  },
  blog: {
    titleMin: 3,
    titleMax: 160,
    slugMin: 3,
    slugMax: 140,
    categoryMin: 2,
    categoryMax: 60,
    targetAudienceMin: 2,
    targetAudienceMax: 100,
    excerptMin: 10,
    excerptMax: 420,
    contentMin: 30,
    contentMax: 25000,
    coverImageUrlMax: 350000,
    authorNameMin: 2,
    authorNameMax: 80,
    readTimeMin: 1,
    readTimeMax: 60,
  },
} as const;

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function toMillis(value: unknown): number {
  if (!value) return Date.now();
  if (typeof value === 'number') return value;
  if (typeof (value as Timestamp).toMillis === 'function') {
    return (value as Timestamp).toMillis();
  }
  return Date.now();
}

export function formatFrenchDate(ms: number): string {
  return new Date(ms).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export function estimateReadTime(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.min(60, Math.round(words / 200) || 1));
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= FIELD_LIMITS.blog.coverImageUrlMax;
  }
  try {
    return new URL(trimmed).protocol === 'https:';
  } catch {
    return false;
  }
}

export function getStatusLabel(status: QuoteStatus): string {
  return (
    QUOTE_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? status
  );
}

export function getStatusTextClass(status: QuoteStatus): string {
  return (
    QUOTE_STATUS_OPTIONS.find((item) => item.value === status)?.textClass ??
    'text-[#4B5563]'
  );
}

export async function createQuoteRequest(
  input: QuoteRequestInput,
): Promise<string> {
  const L = FIELD_LIMITS.quote;
  try {
    const ref = await addDoc(collection(db, 'quoteRequests'), {
      fullName: input.fullName.trim().slice(0, L.fullNameMax),
      organization: input.organization.trim().slice(0, L.organizationMax),
      email: input.email.trim().slice(0, L.emailMax),
      phone: input.phone.trim().slice(0, L.phoneMax),
      sector: input.sector.trim().slice(0, L.sectorMax),
      service: input.service.trim().slice(0, L.serviceMax),
      message: input.message.trim().slice(0, L.messageMax),
      status: 'nouveau',
      adminNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'quoteRequests');
  }
}

export async function listQuoteRequests(): Promise<QuoteRequestRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'quoteRequests'), limit(100)));
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          fullName: String(d.fullName ?? ''),
          organization: String(d.organization ?? ''),
          email: String(d.email ?? ''),
          phone: String(d.phone ?? ''),
          sector: String(d.sector ?? ''),
          service: String(d.service ?? ''),
          message: String(d.message ?? ''),
          status: (d.status as QuoteStatus) || 'nouveau',
          adminNotes: String(d.adminNotes ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'quoteRequests');
  }
}

export async function updateQuoteRequest(
  id: string,
  updates: { status: QuoteStatus; adminNotes: string },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'quoteRequests', id), {
      status: updates.status,
      adminNotes: updates.adminNotes
        .trim()
        .slice(0, FIELD_LIMITS.quote.adminNotesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `quoteRequests/${id}`);
  }
}

export async function deleteQuoteRequest(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'quoteRequests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `quoteRequests/${id}`);
  }
}

function mapBlogPost(id: string, d: Record<string, unknown>): BlogPostRecord {
  return {
    id,
    title: String(d.title ?? ''),
    slug: String(d.slug ?? ''),
    category: String(d.category ?? ''),
    targetAudience: String(d.targetAudience ?? 'Tous publics'),
    excerpt: String(d.excerpt ?? ''),
    content: String(d.content ?? ''),
    coverImageUrl: String(d.coverImageUrl ?? ''),
    authorName: String(d.authorName ?? 'Togyanouba Baringaye'),
    authorId: String(d.authorId ?? ''),
    readTimeMinutes: Number(d.readTimeMinutes ?? 1),
    published: Boolean(d.published),
    createdAtMs: toMillis(d.createdAt),
    updatedAtMs: toMillis(d.updatedAt),
  };
}

export async function listPublishedBlogPosts(): Promise<BlogPostRecord[]> {
  try {
    const q = query(
      collection(db, 'blogPosts'),
      where('published', '==', true),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((s) => mapBlogPost(s.id, s.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blogPosts');
  }
}

export async function listAllBlogPosts(): Promise<BlogPostRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'blogPosts'), limit(100)));
    return snap.docs
      .map((s) => mapBlogPost(s.id, s.data()))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'blogPosts');
  }
}

function cleanBlogInput(input: BlogPostInput): BlogPostInput {
  const L = FIELD_LIMITS.blog;
  const rawSlug = generateSlug(input.slug || input.title);
  const safeSlug = SLUG_REGEX.test(rawSlug)
    ? rawSlug.slice(0, L.slugMax)
    : `article-${Date.now()}`;
  const rawCover = input.coverImageUrl.trim().slice(0, L.coverImageUrlMax);
  const readTime = Math.round(
    Number.isFinite(input.readTimeMinutes)
      ? input.readTimeMinutes
      : estimateReadTime(input.content),
  );
  return {
    title: input.title.trim().slice(0, L.titleMax),
    slug: safeSlug,
    category: input.category.trim().slice(0, L.categoryMax),
    targetAudience: (input.targetAudience.trim() || 'Tous publics').slice(
      0,
      L.targetAudienceMax,
    ),
    excerpt: input.excerpt.trim().slice(0, L.excerptMax),
    content: input.content.trim().slice(0, L.contentMax),
    coverImageUrl: isSafeImageUrl(rawCover) ? rawCover : '',
    authorName: input.authorName.trim().slice(0, L.authorNameMax),
    readTimeMinutes: Math.max(L.readTimeMin, Math.min(L.readTimeMax, readTime)),
    published: Boolean(input.published),
  };
}

export async function createBlogPost(
  input: BlogPostInput,
  authorUid: string,
): Promise<string> {
  const clean = cleanBlogInput(input);
  try {
    const ref = await addDoc(collection(db, 'blogPosts'), {
      ...clean,
      authorId: authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'blogPosts');
  }
}

export async function updateBlogPost(
  id: string,
  input: BlogPostInput,
): Promise<void> {
  const clean = cleanBlogInput(input);
  try {
    await updateDoc(doc(db, 'blogPosts', id), {
      title: clean.title,
      slug: clean.slug,
      category: clean.category,
      targetAudience: clean.targetAudience,
      excerpt: clean.excerpt,
      content: clean.content,
      coverImageUrl: clean.coverImageUrl,
      authorName: clean.authorName,
      readTimeMinutes: clean.readTimeMinutes,
      published: clean.published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blogPosts/${id}`);
  }
}

export async function toggleBlogPostPublished(
  post: BlogPostRecord,
  published: boolean,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'blogPosts', post.id), {
      published,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `blogPosts/${post.id}`);
  }
}

export async function deleteBlogPost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blogPosts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `blogPosts/${id}`);
  }
}
