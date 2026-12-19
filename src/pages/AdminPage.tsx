import {
  useState,
  useEffect,
  useMemo,
  useRef,
  type FormEvent,
  type ChangeEvent,
} from 'react';
import {
  onAuthStateChanged,
  type MultiFactorResolver,
  type User,
} from 'firebase/auth';
import {
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  MessageCircle,
  Mail,
  Phone,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  ArrowLeft,
  Save,
  Bold,
  Italic,
  Heading2,
  List,
  Upload,
  X,
} from 'lucide-react';
import {
  auth,
  checkIsAdmin,
  signInAdminWithGoogle,
  signOutAdmin,
  generateSlug,
  isMfaRequiredError,
  getMfaResolverFromError,
  getTotpHintsFromResolver,
  resolveTotpSignIn,
  getEnrolledMfaFactors,
  getAuthErrorMessageFr,
  isValidTotpCode,
} from '../lib/firebase';
import {
  listQuoteRequests,
  updateQuoteRequest,
  deleteQuoteRequest,
  listAllBlogPosts,
  createBlogPost,
  updateBlogPost,
  toggleBlogPostPublished,
  deleteBlogPost,
  QUOTE_STATUS_OPTIONS,
  BLOG_CATEGORIES,
  BLOG_TARGET_AUDIENCES,
  PRESET_COVER_IMAGES,
  FIELD_LIMITS,
  formatFrenchDate,
  estimateReadTime,
  isSafeImageUrl,
  getStatusLabel,
  getStatusTextClass,
  type QuoteRequestRecord,
  type QuoteStatus,
  type BlogPostRecord,
  type BlogPostInput,
} from '../lib/firestoreService';
import {
  GENERATED_IMAGES,
  BRAND_ASSETS,
  type PageRoute,
} from '../data/siteContent';
import { ArticleBody } from '../components/ArticleBody';
import { SafeImage } from '../components/SafeImage';
import { AdminMfaPanel } from '../components/AdminMfaPanel';
import {
  uploadBlogCoverImage,
  type UploadedImageResult,
} from '../lib/imageUpload';

interface AdminPageProps {
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

type AdminTab = 'devis' | 'blog';

const EMPTY_BLOG_FORM: BlogPostInput = {
  title: '',
  slug: '',
  category: BLOG_CATEGORIES[0],
  targetAudience: BLOG_TARGET_AUDIENCES[0],
  excerpt: '',
  content: '',
  coverImageUrl: GENERATED_IMAGES.heroEditorial,
  authorName: 'Togyanouba Baringaye',
  readTimeMinutes: 3,
  published: true,
};

function sanitizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

function sanitizePhoneForTel(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

function isSafeEmailForMailto(email: string): boolean {
  return /^[^\s@?&#<>"]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email.trim());
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // MFA sign-in challenge & enrollment panel state
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(
    null,
  );
  const [mfaHintUid, setMfaHintUid] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState('');
  const [mfaVerifying, setMfaVerifying] = useState(false);
  const [showMfaPanel, setShowMfaPanel] = useState(false);
  const [mfaFactorCount, setMfaFactorCount] = useState(0);

  const [activeTab, setActiveTab] = useState<AdminTab>('devis');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Quotes state
  const [quotes, setQuotes] = useState<QuoteRequestRecord[]>([]);
  const [quoteStatusFilter, setQuoteStatusFilter] = useState<
    QuoteStatus | 'tous'
  >('tous');
  const [quoteSearch, setQuoteSearch] = useState('');
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<QuoteStatus>('nouveau');
  const [draftNotes, setDraftNotes] = useState('');
  const [savingQuote, setSavingQuote] = useState(false);
  const [confirmDeleteQuoteId, setConfirmDeleteQuoteId] = useState<
    string | null
  >(null);

  // Blog state
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [editingPostId, setEditingPostId] = useState<string | 'new' | null>(
    null,
  );
  const [blogForm, setBlogForm] = useState<BlogPostInput>(EMPTY_BLOG_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [blogPreview, setBlogPreview] = useState(false);
  const [blogFormErrors, setBlogFormErrors] = useState<Record<string, string>>(
    {},
  );
  const [savingPost, setSavingPost] = useState(false);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(
    null,
  );
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverUploadError, setCoverUploadError] = useState<string | null>(null);
  const [coverUploadInfo, setCoverUploadInfo] = useState<{
    sizeKb: number;
    mode: UploadedImageResult['mode'];
  } | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  const TEXT_COLOR_SWATCHES = [
    { key: 'bleu', label: 'Bleu marine', hex: '#0B1F3A' },
    { key: 'vert', label: 'Vert', hex: '#1B6847' },
    { key: 'ambre', label: 'Ambre', hex: '#956715' },
    { key: 'rouge', label: 'Rouge', hex: '#BA1A1A' },
    { key: 'gris', label: 'Gris', hex: '#4B5563' },
  ] as const;

  const applyContentFormat = (
    prefix: string,
    suffix: string,
    placeholder: string,
  ) => {
    const el = contentRef.current;
    const current = blogForm.content;
    const start = el ? el.selectionStart : current.length;
    const end = el ? el.selectionEnd : current.length;
    const selected = current.slice(start, end) || placeholder;
    const nextContent =
      current.slice(0, start) + prefix + selected + suffix + current.slice(end);
    setBlogForm((prev) => ({
      ...prev,
      content: nextContent,
      readTimeMinutes: estimateReadTime(nextContent),
    }));
    window.requestAnimationFrame(() => {
      if (el) {
        el.focus();
        const cursorStart = start + prefix.length;
        el.setSelectionRange(cursorStart, cursorStart + selected.length);
      }
    });
  };

  const notify = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const ok = await checkIsAdmin(nextUser);
        setIsAdmin(ok);
        setMfaFactorCount(getEnrolledMfaFactors(nextUser).length);
        setMfaResolver(null);
        setMfaHintUid(null);
        setMfaCode('');
      } else {
        setIsAdmin(false);
        setMfaFactorCount(0);
        setShowMfaPanel(false);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const loadAllAdminData = async () => {
    setLoadingData(true);
    setDataError(null);
    try {
      const [quoteItems, blogItems] = await Promise.all([
        listQuoteRequests(),
        listAllBlogPosts(),
      ]);
      setQuotes(quoteItems);
      setPosts(blogItems);
      if (quoteItems.length > 0 && !selectedQuoteId) {
        setSelectedQuoteId(quoteItems[0].id);
        setDraftStatus(quoteItems[0].status);
        setDraftNotes(quoteItems[0].adminNotes);
      }
    } catch {
      setDataError(
        "Impossible de lire les données Firestore. Vérifiez que les règles de sécurité sont déployées et que votre compte est autorisé.",
      );
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (authReady && user && isAdmin) {
      void loadAllAdminData();
    }
  }, [authReady, user, isAdmin]);

  const selectedQuote = useMemo(
    () => quotes.find((q) => q.id === selectedQuoteId) ?? null,
    [quotes, selectedQuoteId],
  );

  useEffect(() => {
    if (selectedQuote) {
      setDraftStatus(selectedQuote.status);
      setDraftNotes(selectedQuote.adminNotes);
      setConfirmDeleteQuoteId(null);
    }
  }, [selectedQuote]);

  const filteredQuotes = useMemo(() => {
    const q = quoteSearch.trim().toLowerCase();
    return quotes.filter((item) => {
      if (quoteStatusFilter !== 'tous' && item.status !== quoteStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q)
      );
    });
  }, [quotes, quoteStatusFilter, quoteSearch]);

  const counts = useMemo(() => {
    return {
      totalQuotes: quotes.length,
      newQuotes: quotes.filter((q) => q.status === 'nouveau').length,
      inProgressQuotes: quotes.filter((q) => q.status === 'en_cours').length,
      publishedPosts: posts.filter((p) => p.published).length,
    };
  }, [quotes, posts]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInAdminWithGoogle();
      setMfaResolver(null);
      setMfaHintUid(null);
      setMfaCode('');
    } catch (err) {
      if (isMfaRequiredError(err)) {
        const resolver = getMfaResolverFromError(err);
        const totpHints = getTotpHintsFromResolver(resolver);
        if (totpHints.length === 0) {
          setAuthError(
            "Ce compte exige un second facteur non pris en charge par cette interface. Utilisez une application d'authentification TOTP.",
          );
          return;
        }
        setMfaResolver(resolver);
        setMfaHintUid(totpHints[0].uid);
        setMfaCode('');
        return;
      }
      setAuthError(getAuthErrorMessageFr(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleVerifyMfa = async (event: FormEvent) => {
    event.preventDefault();
    if (!mfaResolver || !mfaHintUid) return;
    const cleaned = mfaCode.replace(/\s+/g, '');
    if (!isValidTotpCode(cleaned)) {
      setAuthError('Veuillez saisir les 6 chiffres affichés dans votre application.');
      return;
    }

    setAuthError(null);
    setMfaVerifying(true);
    try {
      await resolveTotpSignIn(mfaResolver, mfaHintUid, cleaned);
      setMfaResolver(null);
      setMfaHintUid(null);
      setMfaCode('');
    } catch (err) {
      setAuthError(getAuthErrorMessageFr(err));
    } finally {
      setMfaVerifying(false);
    }
  };

  const handleCancelMfa = () => {
    setMfaResolver(null);
    setMfaHintUid(null);
    setMfaCode('');
    setAuthError(null);
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setQuotes([]);
    setPosts([]);
    setSelectedQuoteId(null);
    setEditingPostId(null);
    setShowMfaPanel(false);
    setMfaResolver(null);
    setMfaHintUid(null);
    setMfaCode('');
  };

  const handleSaveQuote = async () => {
    if (!selectedQuote) return;
    setSavingQuote(true);
    try {
      await updateQuoteRequest(selectedQuote.id, {
        status: draftStatus,
        adminNotes: draftNotes,
      });
      setQuotes((prev) =>
        prev.map((q) =>
          q.id === selectedQuote.id
            ? {
                ...q,
                status: draftStatus,
                adminNotes: draftNotes.trim(),
                updatedAtMs: Date.now(),
              }
            : q,
        ),
      );
      notify('Demande mise à jour.');
    } catch {
      setDataError('Impossible de sauvegarder les modifications.');
    } finally {
      setSavingQuote(false);
    }
  };

  const handleDeleteQuote = async (id: string) => {
    try {
      await deleteQuoteRequest(id);
      const remaining = quotes.filter((q) => q.id !== id);
      setQuotes(remaining);
      setConfirmDeleteQuoteId(null);
      if (selectedQuoteId === id) {
        setSelectedQuoteId(remaining[0]?.id ?? null);
      }
      notify('Demande supprimée.');
    } catch {
      setDataError('Suppression impossible.');
    }
  };

  const openNewPostEditor = () => {
    setEditingPostId('new');
    setBlogForm(EMPTY_BLOG_FORM);
    setSlugTouched(false);
    setBlogPreview(false);
    setBlogFormErrors({});
    setCoverUploadError(null);
    setCoverUploadInfo(null);
  };

  const openEditPostEditor = (post: BlogPostRecord) => {
    setEditingPostId(post.id);
    setBlogForm({
      title: post.title,
      slug: post.slug,
      category: post.category,
      targetAudience: post.targetAudience || BLOG_TARGET_AUDIENCES[0],
      excerpt: post.excerpt,
      content: post.content,
      coverImageUrl: post.coverImageUrl,
      authorName: post.authorName,
      readTimeMinutes: post.readTimeMinutes,
      published: post.published,
    });
    setSlugTouched(true);
    setBlogPreview(false);
    setBlogFormErrors({});
    setCoverUploadError(null);
    setCoverUploadInfo(null);
  };

  const handleCoverFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setUploadingCover(true);
    setCoverUploadError(null);
    setBlogFormErrors((prev) => {
      if (!prev.coverImageUrl) return prev;
      const next = { ...prev };
      delete next.coverImageUrl;
      return next;
    });

    try {
      const result = await uploadBlogCoverImage(file, user.uid);
      setBlogForm((prev) => ({ ...prev, coverImageUrl: result.url }));
      setCoverUploadInfo({ sizeKb: result.sizeKb, mode: result.mode });
      notify(`Image importée (${result.sizeKb} Ko).`);
    } catch (err) {
      setCoverUploadError(
        err instanceof Error
          ? err.message
          : "Impossible d'importer cette image.",
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const handleClearCoverImage = () => {
    setBlogForm((prev) => ({ ...prev, coverImageUrl: '' }));
    setCoverUploadInfo(null);
    setCoverUploadError(null);
    setBlogFormErrors((prev) => {
      if (!prev.coverImageUrl) return prev;
      const next = { ...prev };
      delete next.coverImageUrl;
      return next;
    });
  };

  const validateBlogForm = (): boolean => {
    const L = FIELD_LIMITS.blog;
    const errs: Record<string, string> = {};
    if (blogForm.title.trim().length < L.titleMin) {
      errs.title = `Titre requis (${L.titleMin} caractères minimum).`;
    }
    const candidateSlug = generateSlug(blogForm.slug || blogForm.title);
    if (candidateSlug.length < L.slugMin) {
      errs.slug = 'Slug trop court (3 caractères minimum).';
    }
    if (blogForm.category.trim().length < L.categoryMin) {
      errs.category = 'Catégorie requise.';
    }
    if (blogForm.targetAudience.trim().length < L.targetAudienceMin) {
      errs.targetAudience = 'Public cible requis (2 caractères minimum).';
    }
    if (blogForm.excerpt.trim().length < L.excerptMin) {
      errs.excerpt = `Résumé requis (${L.excerptMin} caractères minimum).`;
    }
    if (blogForm.content.trim().length < L.contentMin) {
      errs.content = `Contenu requis (${L.contentMin} caractères minimum).`;
    }
    if (
      blogForm.coverImageUrl.trim() &&
      !isSafeImageUrl(blogForm.coverImageUrl)
    ) {
      errs.coverImageUrl =
        "Importez une image depuis votre appareil, choisissez une image intégrée ou indiquez une URL https:// valide.";
    }
    if (blogForm.authorName.trim().length < L.authorNameMin) {
      errs.authorName = 'Nom de l’auteur requis.';
    }
    setBlogFormErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveBlogPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !editingPostId) return;
    if (!validateBlogForm()) return;

    setSavingPost(true);
    setDataError(null);
    const payload: BlogPostInput = {
      ...blogForm,
      slug: generateSlug(blogForm.slug || blogForm.title),
      readTimeMinutes:
        blogForm.readTimeMinutes > 0
          ? blogForm.readTimeMinutes
          : estimateReadTime(blogForm.content),
    };

    try {
      if (editingPostId === 'new') {
        await createBlogPost(payload, user.uid);
        notify('Article créé avec succès.');
      } else {
        await updateBlogPost(editingPostId, payload);
        notify('Article mis à jour.');
      }
      const fresh = await listAllBlogPosts();
      setPosts(fresh);
      setEditingPostId(null);
    } catch {
      setDataError(
        "Impossible d'enregistrer l'article. Vérifiez les droits administrateur et la longueur des champs.",
      );
    } finally {
      setSavingPost(false);
    }
  };

  const handleTogglePublished = async (post: BlogPostRecord) => {
    try {
      const next = !post.published;
      await toggleBlogPostPublished(post, next);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id
            ? { ...p, published: next, updatedAtMs: Date.now() }
            : p,
        ),
      );
      notify(next ? 'Article publié.' : 'Article repassé en brouillon.');
    } catch {
      setDataError('Impossible de changer le statut de publication.');
    }
  };

  const handleDeletePost = async (id: string) => {
    try {
      await deleteBlogPost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeletePostId(null);
      notify('Article supprimé.');
    } catch {
      setDataError('Suppression de l’article impossible.');
    }
  };

  const handleCreateStarterArticle = async () => {
    if (!user) return;
    setSavingPost(true);
    try {
      await createBlogPost(
        {
          title: 'Préparer sereinement sa DSF et ses déclarations sur E-Tax',
          slug: 'preparer-sereinement-sa-dsf-et-declarations-e-tax',
          category: 'Fiscalité & E-Tax',
          targetAudience: 'PME et commerces',
          excerpt:
            "Les étapes clés pour clôturer votre exercice SYSCOHADA sans précipitation et fiabiliser vos états financiers avant le dépôt annuel à N'Djamena.",
          content:
            "Clôturer un exercice comptable demande une organisation continue tout au long de l'année. Une bonne anticipation évite les redressements, les retards et les écarts de dernière minute.\n\n## 1. Rassembler et rapprocher les pièces\n\nAvant toute écriture d'inventaire, vérifiez l'exhaustivité des relevés bancaires, des journaux de caisse, des factures clients et fournisseurs ainsi que des déclarations sociales mensuelles.\n\n## 2. Contrôler les comptes de tiers\n\n- Lettrer les comptes clients et isoler les créances douteuses.\n- Vérifier les soldes fournisseurs avec les factures non parvenues.\n- Rapprocher les acomptes d'impôts et les retenues à la source déjà versées.\n\n## 3. Sécuriser le dépôt sur E-Tax\n\nUne fois le bilan, le compte de résultat et les notes annexes validés selon le référentiel SYSCOHADA, préparez vos tableaux de correspondance avant la saisie sur la plateforme E-Tax afin d'éviter toute erreur de report.",
          coverImageUrl: GENERATED_IMAGES.servicesDesk,
          authorName: 'Togyanouba Baringaye',
          readTimeMinutes: 3,
          published: true,
        },
        user.uid,
      );
      const fresh = await listAllBlogPosts();
      setPosts(fresh);
      notify('Article exemple créé et publié.');
    } catch {
      setDataError("Impossible de créer l'article exemple.");
    } finally {
      setSavingPost(false);
    }
  };

  // Loading auth gate
  if (!authReady) {
    return (
      <section className="min-h-[60vh] bg-[#FAFAFA] flex flex-col items-center justify-center gap-3 p-6 text-[#4B5563]">
        <Loader2 className="w-6 h-6 animate-spin text-[#0B1F3A]" />
        <span className="text-[14px]">Vérification de la session...</span>
      </section>
    );
  }

  // Signed-out login screen
  if (!user) {
    return (
      <section className="min-h-[70vh] bg-[#FAFAFA] py-16 px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-xl p-8 md:p-10 flex flex-col gap-6">
          <div className="bg-gradient-to-r from-[#071529] via-[#0B1F3A] to-[#143159] rounded-lg px-4 py-3.5 flex items-center justify-center">
            <img
              src={BRAND_ASSETS.logoHorizontal}
              alt="TOG Consult — Comptabilité & Gestion"
              className="h-11 w-auto object-contain"
            />
          </div>
          <div className="flex flex-col gap-2">
            <span className="font-label text-[12px] font-semibold uppercase tracking-[0.8px] text-[#0B1F3A]">
              {mfaResolver
                ? 'Vérification en 2 étapes'
                : 'Espace administration'}
            </span>
            <h1 className="font-headline text-[30px] leading-[38px] font-semibold text-[#111827]">
              {mfaResolver
                ? 'Code de sécurité MFA'
                : 'Connexion administrateur'}
            </h1>
            <p className="font-body text-[15px] leading-6 text-[#4B5563]">
              {mfaResolver
                ? "Saisissez le code à 6 chiffres affiché dans votre application d'authentification (Google Authenticator, Authy, Microsoft Authenticator)."
                : 'Connectez-vous avec votre compte Google administrateur pour consulter les demandes de devis et gérer les articles du blog.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-lg border border-[#BA1A1A]/30 bg-[#BA1A1A]/5 p-3.5 text-[13px] text-[#7F1D1D] flex items-start gap-2"
            >
              <AlertCircle
                className="w-4 h-4 shrink-0 mt-0.5 text-[#BA1A1A]"
                aria-hidden="true"
              />
              <span>{authError}</span>
            </div>
          )}

          {mfaResolver ? (
            <form onSubmit={handleVerifyMfa} className="flex flex-col gap-4">
              {getTotpHintsFromResolver(mfaResolver).length > 1 && (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="mfa-hint-select"
                    className="text-[13px] font-medium text-[#374151]"
                  >
                    Appareil d'authentification
                  </label>
                  <select
                    id="mfa-hint-select"
                    value={mfaHintUid ?? ''}
                    onChange={(e) => setMfaHintUid(e.target.value)}
                    className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2.5 text-[14px] text-[#111827] focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                  >
                    {getTotpHintsFromResolver(mfaResolver).map((hint) => (
                      <option key={hint.uid} value={hint.uid}>
                        {hint.displayName || "Application d'authentification"}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="mfa-login-code"
                  className="text-[13px] font-semibold text-[#111827]"
                >
                  Code à 6 chiffres
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    id="mfa-login-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    maxLength={6}
                    pattern="\d{6}"
                    required
                    value={mfaCode}
                    onChange={(e) =>
                      setMfaCode(
                        e.target.value.replace(/[^\d]/g, '').slice(0, 6),
                      )
                    }
                    placeholder="000000"
                    className="w-full rounded-md border border-[#D1D5DB] bg-white pl-10 pr-4 py-3 text-[20px] tracking-[0.3em] font-semibold text-[#0B1F3A] tabular-nums focus:border-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={mfaVerifying || mfaCode.length !== 6}
                className="w-full inline-flex items-center justify-center gap-2.5 bg-[#0B1F3A] text-white px-5 py-3 rounded font-label text-[15px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-50"
              >
                {mfaVerifying ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Vérifier et se connecter</span>
              </button>

              <button
                type="button"
                onClick={handleCancelMfa}
                className="w-full text-[13px] font-medium text-[#4B5563] hover:text-[#111827] py-1 cursor-pointer"
              >
                Annuler et utiliser un autre compte
              </button>
            </form>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="w-full inline-flex items-center justify-center gap-2.5 bg-[#0B1F3A] text-white px-5 py-3 rounded font-label text-[15px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-60"
            >
              {signingIn && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              <span>Se connecter avec Google</span>
            </button>
          )}

          <p className="text-[12px] leading-5 text-[#4B5563] text-center">
            Accès strictement réservé à l'administrateur TOG Consult.
          </p>
        </div>
      </section>
    );
  }

  // Signed-in but unauthorized
  if (!isAdmin) {
    return (
      <section className="min-h-[70vh] bg-[#FAFAFA] py-16 px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-[#E5E7EB] rounded-xl p-8 flex flex-col gap-5 text-center items-center">
          <ShieldAlert
            className="w-9 h-9 text-[#BA1A1A]"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-[28px] leading-[36px] font-semibold text-[#111827]">
              Accès non autorisé
            </h1>
            <p className="text-[14px] leading-6 text-[#4B5563]">
              Le compte{' '}
              <strong className="text-[#111827]">{user.email}</strong> n'est pas
              habilité à accéder à l'espace administrateur.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Se déconnecter</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('accueil')}
              className="text-[14px] font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
            >
              Accueil
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="bg-[#FAFAFA] min-h-[75vh] pb-16">
      {/* Admin Top Header Band */}
      <section className="bg-gradient-to-r from-[#071529] via-[#0B1F3A] to-[#143159] text-white py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-1">
            <span className="font-label text-[12px] font-medium uppercase tracking-[0.8px] text-[#DCE6F4]">
              Administration · {user.email}
            </span>
            <h1 className="font-headline text-[28px] leading-[36px] md:text-[34px] md:leading-[42px] font-semibold text-white">
              Tableau de bord TOG Consult
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowMfaPanel(true)}
              className={`inline-flex items-center gap-2 border px-4 py-2 rounded font-label text-[13px] font-semibold transition-colors cursor-pointer ${
                mfaFactorCount > 0
                  ? 'bg-[#1B6847]/25 text-white border-[#34D399]/40 hover:bg-[#1B6847]/40'
                  : 'bg-white/10 text-white border-white/25 hover:bg-white/20'
              }`}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {mfaFactorCount > 0 ? 'MFA active' : 'Sécurité 2FA'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void loadAllAdminData()}
              disabled={loadingData}
              className="inline-flex items-center gap-2 bg-white/10 text-white border border-white/25 px-4 py-2 rounded font-label text-[13px] font-semibold hover:bg-white/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Actualiser</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 bg-[#F3F4F6] text-[#1F2937] px-4 py-2 rounded font-label text-[13px] font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>
      </section>

      {showMfaPanel && user && (
        <AdminMfaPanel
          user={user}
          onClose={() => setShowMfaPanel(false)}
          onFactorsChanged={(count) => setMfaFactorCount(count)}
          onNotify={notify}
        />
      )}

      <div className="max-w-6xl mx-auto px-6 pt-8 flex flex-col gap-8">
        {/* Notifications */}
        {toastMessage && (
          <div
            role="status"
            className="rounded-lg border border-[#1B6847]/30 bg-white px-4 py-3 flex items-center gap-2.5 text-[14px] font-medium text-[#1B6847]"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{toastMessage}</span>
          </div>
        )}

        {dataError && (
          <div
            role="alert"
            className="rounded-lg border border-[#BA1A1A]/30 bg-[#BA1A1A]/5 px-4 py-3 flex items-start gap-2.5 text-[14px] text-[#7F1D1D]"
          >
            <AlertCircle
              className="w-5 h-5 shrink-0 mt-0.5 text-[#BA1A1A]"
              aria-hidden="true"
            />
            <span>{dataError}</span>
          </div>
        )}

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-1">
            <span className="text-[12px] font-medium text-[#4B5563]">
              Total demandes
            </span>
            <span className="font-headline text-[30px] leading-10 font-semibold text-[#111827] tabular-nums">
              {counts.totalQuotes}
            </span>
          </div>
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-1">
            <span className="text-[12px] font-medium text-[#4B5563]">
              Nouvelles demandes
            </span>
            <span className="font-headline text-[30px] leading-10 font-semibold text-[#0B1F3A] tabular-nums">
              {counts.newQuotes}
            </span>
          </div>
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-1">
            <span className="text-[12px] font-medium text-[#4B5563]">
              En cours de traitement
            </span>
            <span className="font-headline text-[30px] leading-10 font-semibold text-[#956715] tabular-nums">
              {counts.inProgressQuotes}
            </span>
          </div>
          <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-1">
            <span className="text-[12px] font-medium text-[#4B5563]">
              Articles publiés
            </span>
            <span className="font-headline text-[30px] leading-10 font-semibold text-[#1B6847] tabular-nums">
              {counts.publishedPosts}
            </span>
          </div>
        </div>

        {/* Workspace Tab Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div
            role="tablist"
            aria-label="Sections d'administration"
            className="flex items-center gap-1 p-1 bg-[#ECEEF0] rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'devis'}
              onClick={() => {
                setActiveTab('devis');
                setEditingPostId(null);
              }}
              className={`px-4 py-2 rounded-md font-label text-[14px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'devis'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Demandes de devis ({quotes.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'blog'}
              onClick={() => setActiveTab('blog')}
              className={`px-4 py-2 rounded-md font-label text-[14px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'blog'
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Gestion du blog ({posts.length})
            </button>
          </div>

          {activeTab === 'blog' && editingPostId === null && (
            <button
              type="button"
              onClick={openNewPostEditor}
              className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Nouvel article</span>
            </button>
          )}
        </div>

        {/* ======================================================= */}
        {/* TAB 1: DEMANDES DE DEVIS                                */}
        {/* ======================================================= */}
        {activeTab === 'devis' && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuoteStatusFilter('tous')}
                  className={`px-3 py-1.5 rounded text-[13px] font-semibold cursor-pointer transition-colors ${
                    quoteStatusFilter === 'tous'
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  Toutes
                </button>
                {QUOTE_STATUS_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setQuoteStatusFilter(opt.value)}
                    className={`px-3 py-1.5 rounded text-[13px] font-semibold cursor-pointer transition-colors ${
                      quoteStatusFilter === opt.value
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={quoteSearch}
                onChange={(e) => setQuoteSearch(e.target.value)}
                placeholder="Rechercher nom, service, contact..."
                aria-label="Rechercher une demande de devis"
                className="w-full sm:w-72 rounded border border-[#E5E7EB] bg-white px-3.5 py-2 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
              />
            </div>

            {loadingData && quotes.length === 0 ? (
              <div className="py-12 flex items-center justify-center gap-2 text-[#4B5563]">
                <Loader2 className="w-5 h-5 animate-spin text-[#0B1F3A]" />
                <span>Chargement des demandes...</span>
              </div>
            ) : filteredQuotes.length === 0 ? (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center text-[#4B5563]">
                Aucune demande de devis ne correspond à cette vue.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* List */}
                <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden divide-y divide-[#E5E7EB]">
                  {filteredQuotes.map((item) => {
                    const isSelected = item.id === selectedQuoteId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedQuoteId(item.id)}
                        className={`w-full text-left p-4 flex flex-col gap-1.5 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#DCE6F4]/55'
                            : 'hover:bg-[#F4F4F5]'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-title text-[16px] font-semibold text-[#111827] truncate">
                            {item.fullName}
                          </span>
                          <span
                            className={`text-[12px] font-semibold shrink-0 ${getStatusTextClass(item.status)}`}
                          >
                            {getStatusLabel(item.status)}
                          </span>
                        </div>
                        <span className="text-[13px] text-[#4B5563] truncate">
                          {item.service}
                          {item.organization ? ` · ${item.organization}` : ''}
                        </span>
                        <span className="text-[12px] text-[#6B7280] tabular-nums">
                          {formatFrenchDate(item.createdAtMs)}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Detail Panel */}
                {selectedQuote && (
                  <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl p-6 md:p-8 flex flex-col gap-6">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#E5E7EB] pb-5">
                      <div className="flex flex-col gap-1">
                        <span className="text-[12px] text-[#4B5563] tabular-nums">
                          Réf. {selectedQuote.id.slice(0, 8).toUpperCase()} ·
                          Reçue le {formatFrenchDate(selectedQuote.createdAtMs)}
                        </span>
                        <h2 className="font-headline text-[24px] leading-[32px] font-semibold text-[#111827]">
                          {selectedQuote.fullName}
                        </h2>
                        <p className="text-[14px] text-[#4B5563]">
                          {selectedQuote.organization || 'Particulier / N/C'} ·{' '}
                          {selectedQuote.sector}
                        </p>
                      </div>
                      <span
                        className={`text-[13px] font-semibold ${getStatusTextClass(selectedQuote.status)}`}
                      >
                        {getStatusLabel(selectedQuote.status)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[14px]">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[12px] text-[#4B5563]">
                          Service demandé
                        </span>
                        <span className="font-semibold text-[#111827]">
                          {selectedQuote.service}
                        </span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="text-[12px] text-[#4B5563]">
                          Coordonnées
                        </span>
                        <div className="flex flex-col gap-1">
                          {selectedQuote.phone && (
                            sanitizePhoneForTel(selectedQuote.phone) ? (
                              <a
                                href={`tel:${sanitizePhoneForTel(selectedQuote.phone)}`}
                                className="inline-flex items-center gap-1.5 text-[#0B1F3A] font-medium hover:underline tabular-nums"
                              >
                                <Phone
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                {selectedQuote.phone}
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[#111827] font-medium tabular-nums">
                                <Phone
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                {selectedQuote.phone}
                              </span>
                            )
                          )}
                          {selectedQuote.email && (
                            isSafeEmailForMailto(selectedQuote.email) ? (
                              <a
                                href={`mailto:${selectedQuote.email.trim()}`}
                                className="inline-flex items-center gap-1.5 text-[#0B1F3A] font-medium hover:underline break-all"
                              >
                                <Mail
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                {selectedQuote.email}
                              </a>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[#111827] font-medium break-all">
                                <Mail
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                {selectedQuote.email}
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="bg-[#F4F4F5] border border-[#E5E7EB] rounded-lg p-5 flex flex-col gap-1.5">
                      <span className="text-[12px] font-semibold text-[#4B5563]">
                        Message du client
                      </span>
                      <p className="text-[15px] leading-6 text-[#111827] whitespace-pre-wrap">
                        {selectedQuote.message}
                      </p>
                    </div>

                    {/* Quick reply links */}
                    <div className="flex flex-wrap gap-3">
                      {selectedQuote.phone && (
                        <a
                          href={`https://wa.me/${sanitizePhoneForWhatsApp(selectedQuote.phone)}?text=${encodeURIComponent(`Bonjour ${selectedQuote.fullName}, merci pour votre demande de devis auprès de TOG Consult concernant « ${selectedQuote.service} ».`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 bg-[#0B1F3A] text-[#25D366] px-4 py-2 rounded font-label text-[13px] font-semibold hover:bg-[#143159] transition-colors"
                        >
                          <MessageCircle
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                          <span>Répondre sur WhatsApp</span>
                        </a>
                      )}
                      {selectedQuote.email &&
                        isSafeEmailForMailto(selectedQuote.email) && (
                          <a
                            href={`mailto:${selectedQuote.email.trim()}?subject=${encodeURIComponent(`Votre demande de devis — ${selectedQuote.service}`)}`}
                            className="inline-flex items-center gap-2 bg-white text-[#0B1F3A] border border-[#0B1F3A] px-4 py-2 rounded font-label text-[13px] font-semibold hover:bg-[#DCE6F4] transition-colors"
                          >
                            <Mail className="w-4 h-4" aria-hidden="true" />
                            <span>Répondre par e-mail</span>
                          </a>
                        )}
                    </div>

                    {/* Status & Notes Form */}
                    <div className="pt-5 border-t border-[#E5E7EB] flex flex-col gap-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                        <label
                          htmlFor="quoteStatusSelect"
                          className="text-[13px] font-semibold text-[#111827] shrink-0"
                        >
                          Statut :
                        </label>
                        <select
                          id="quoteStatusSelect"
                          value={draftStatus}
                          onChange={(e) =>
                            setDraftStatus(e.target.value as QuoteStatus)
                          }
                          className="rounded border border-[#E5E7EB] bg-[#FAFAFA] px-3 py-2 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        >
                          {QUOTE_STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="adminNotes"
                          className="text-[13px] font-semibold text-[#111827]"
                        >
                          Notes internes
                        </label>
                        <textarea
                          id="adminNotes"
                          rows={3}
                          maxLength={FIELD_LIMITS.quote.adminNotesMax}
                          value={draftNotes}
                          onChange={(e) => setDraftNotes(e.target.value)}
                          placeholder="Suivi, rendez-vous fixé, montant proposé..."
                          className="w-full rounded border border-[#E5E7EB] bg-[#FAFAFA] px-3.5 py-2.5 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          disabled={savingQuote}
                          onClick={handleSaveQuote}
                          className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {savingQuote ? (
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Save className="w-4 h-4" aria-hidden="true" />
                          )}
                          <span>Enregistrer le suivi</span>
                        </button>

                        {confirmDeleteQuoteId === selectedQuote.id ? (
                          <div className="flex items-center gap-2 text-[13px]">
                            <span className="text-[#7F1D1D]">Confirmer ?</span>
                            <button
                              type="button"
                              onClick={() =>
                                void handleDeleteQuote(selectedQuote.id)
                              }
                              className="text-white bg-[#BA1A1A] px-3 py-1.5 rounded font-semibold cursor-pointer"
                            >
                              Supprimer
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteQuoteId(null)}
                              className="text-[#4B5563] px-2 py-1.5 cursor-pointer"
                            >
                              Annuler
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteQuoteId(selectedQuote.id)
                            }
                            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#BA1A1A] hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                            <span>Supprimer</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================================================= */}
        {/* TAB 2: GESTION DU BLOG                                  */}
        {/* ======================================================= */}
        {activeTab === 'blog' && editingPostId === null && (
          <div className="flex flex-col gap-5">
            {posts.length === 0 ? (
              <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center flex flex-col items-center gap-4">
                <h2 className="font-headline text-[24px] leading-[32px] font-semibold text-[#111827]">
                  Aucun article pour le moment
                </h2>
                <p className="text-[15px] text-[#4B5563] max-w-md">
                  Rédigez votre premier article ou générez un exemple prêt à
                  modifier pour alimenter votre page Blog.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={openNewPostEditor}
                    className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Rédiger un article</span>
                  </button>
                  <button
                    type="button"
                    disabled={savingPost}
                    onClick={() => void handleCreateStarterArticle()}
                    className="inline-flex items-center gap-2 bg-white text-[#0B1F3A] border border-[#0B1F3A] px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#DCE6F4] cursor-pointer disabled:opacity-60"
                  >
                    <span>Créer un article exemple</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden divide-y divide-[#E5E7EB]">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="p-5 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#4B5563]">
                        <span
                          className={`font-semibold ${
                            post.published
                              ? 'text-[#1B6847]'
                              : 'text-[#956715]'
                          }`}
                        >
                          {post.published ? 'Publié' : 'Brouillon'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.targetAudience || 'Tous publics'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatFrenchDate(post.updatedAtMs)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {post.readTimeMinutes} min
                        </span>
                      </div>
                      <h3 className="font-title text-[18px] font-semibold text-[#111827] truncate">
                        {post.title}
                      </h3>
                      <p className="text-[14px] text-[#4B5563] line-clamp-1">
                        {post.excerpt}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleTogglePublished(post)}
                        className="inline-flex items-center gap-1.5 border border-[#E5E7EB] bg-[#FAFAFA] hover:bg-[#ECEEF0] text-[#111827] px-3 py-1.5 rounded text-[13px] font-medium cursor-pointer whitespace-nowrap"
                      >
                        {post.published ? (
                          <>
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                            <span>Dépublier</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-4 h-4" aria-hidden="true" />
                            <span>Publier</span>
                          </>
                        )}
                      </button>

                      {post.published && (
                        <button
                          type="button"
                          onClick={() => onNavigate('blog', post.slug)}
                          className="border border-[#E5E7EB] bg-white hover:bg-[#F4F4F5] text-[#0B1F3A] px-3 py-1.5 rounded text-[13px] font-medium cursor-pointer whitespace-nowrap"
                        >
                          Voir
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openEditPostEditor(post)}
                        className="inline-flex items-center gap-1.5 border border-[#0B1F3A] bg-white hover:bg-[#DCE6F4] text-[#0B1F3A] px-3 py-1.5 rounded text-[13px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-4 h-4" aria-hidden="true" />
                        <span>Modifier</span>
                      </button>

                      {confirmDeletePostId === post.id ? (
                        <div className="flex items-center gap-1.5 text-[13px]">
                          <button
                            type="button"
                            onClick={() => void handleDeletePost(post.id)}
                            className="bg-[#BA1A1A] text-white px-2.5 py-1.5 rounded font-semibold cursor-pointer"
                          >
                            Confirmer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeletePostId(null)}
                            className="text-[#4B5563] px-2 py-1.5 cursor-pointer"
                          >
                            Annuler
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Supprimer ${post.title}`}
                          onClick={() => setConfirmDeletePostId(post.id)}
                          className="inline-flex items-center justify-center p-2 text-[#BA1A1A] hover:bg-[#BA1A1A]/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Blog Article Editor */}
        {activeTab === 'blog' && editingPostId !== null && (
          <form
            onSubmit={handleSaveBlogPost}
            noValidate
            className="bg-white border border-[#E5E7EB] rounded-xl p-6 md:p-8 flex flex-col gap-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setEditingPostId(null)}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Retour</span>
                </button>
                <span className="text-[#E5E7EB]" aria-hidden="true">
                  |
                </span>
                <h2 className="font-headline text-[24px] leading-[32px] font-semibold text-[#111827]">
                  {editingPostId === 'new'
                    ? 'Nouvel article'
                    : "Modifier l'article"}
                </h2>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#ECEEF0] rounded-lg">
                <button
                  type="button"
                  onClick={() => setBlogPreview(false)}
                  className={`px-3 py-1.5 rounded text-[13px] font-semibold cursor-pointer ${
                    !blogPreview ? 'bg-white text-[#0B1F3A]' : 'text-[#4B5563]'
                  }`}
                >
                  Édition
                </button>
                <button
                  type="button"
                  onClick={() => setBlogPreview(true)}
                  className={`px-3 py-1.5 rounded text-[13px] font-semibold cursor-pointer ${
                    blogPreview ? 'bg-white text-[#0B1F3A]' : 'text-[#4B5563]'
                  }`}
                >
                  Aperçu
                </button>
              </div>
            </div>

            {blogPreview ? (
              <div className="max-w-3xl flex flex-col gap-5 py-2">
                <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#4B5563]">
                  <span className="font-semibold text-[#0B1F3A]">
                    {blogForm.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Public : {blogForm.targetAudience || 'Tous publics'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {blogForm.readTimeMinutes} min de lecture
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{blogForm.authorName}</span>
                </div>
                <h3 className="font-display text-[32px] leading-[40px] font-semibold text-[#111827]">
                  {blogForm.title || 'Titre de votre article'}
                </h3>
                <p className="text-[18px] leading-[28px] text-[#4B5563]">
                  {blogForm.excerpt}
                </p>
                {blogForm.coverImageUrl && (
                  <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F4F5]">
                    <SafeImage
                      src={blogForm.coverImageUrl}
                      alt={blogForm.title || 'Image de couverture'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="border-t border-[#E5E7EB] pt-5">
                  <ArticleBody
                    content={
                      blogForm.content ||
                      'Le contenu de votre article apparaîtra ici.'
                    }
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="postTitle"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Titre de l'article <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      id="postTitle"
                      type="text"
                      maxLength={FIELD_LIMITS.blog.titleMax}
                      value={blogForm.title}
                      onChange={(e) => {
                        const title = e.target.value;
                        setBlogForm((prev) => ({
                          ...prev,
                          title,
                          slug: slugTouched ? prev.slug : generateSlug(title),
                        }));
                      }}
                      className={`rounded border px-3.5 py-2.5 text-[15px] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                        blogFormErrors.title
                          ? 'border-[#BA1A1A]'
                          : 'border-[#E5E7EB]'
                      }`}
                    />
                    {blogFormErrors.title && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {blogFormErrors.title}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="postSlug"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Slug (URL) <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      id="postSlug"
                      type="text"
                      maxLength={FIELD_LIMITS.blog.slugMax}
                      value={blogForm.slug}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setBlogForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                        }));
                      }}
                      placeholder="mon-article-comptable"
                      className={`rounded border px-3.5 py-2.5 text-[15px] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                        blogFormErrors.slug
                          ? 'border-[#BA1A1A]'
                          : 'border-[#E5E7EB]'
                      }`}
                    />
                    {blogFormErrors.slug && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {blogFormErrors.slug}
                      </span>
                    )}
                  </div>
                </div>

                {/* Dedicated metadata row: Catégorie, Public cible, Temps de lecture */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F4F4F5] border border-[#E5E7EB] rounded-lg p-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="postCategory"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Catégorie <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <select
                      id="postCategory"
                      value={blogForm.category}
                      onChange={(e) =>
                        setBlogForm((prev) => ({
                          ...prev,
                          category: e.target.value,
                        }))
                      }
                      className="rounded border border-[#E5E7EB] px-3.5 py-2.5 text-[15px] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    >
                      {BLOG_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {blogFormErrors.category && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {blogFormErrors.category}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="postTargetAudience"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Public cible <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      id="postTargetAudience"
                      type="text"
                      list="blog-target-audience-options"
                      maxLength={FIELD_LIMITS.blog.targetAudienceMax}
                      value={blogForm.targetAudience}
                      onChange={(e) =>
                        setBlogForm((prev) => ({
                          ...prev,
                          targetAudience: e.target.value,
                        }))
                      }
                      placeholder="Ex. PME et commerces"
                      className={`rounded border px-3.5 py-2.5 text-[15px] bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                        blogFormErrors.targetAudience
                          ? 'border-[#BA1A1A]'
                          : 'border-[#E5E7EB]'
                      }`}
                    />
                    <datalist id="blog-target-audience-options">
                      {BLOG_TARGET_AUDIENCES.map((aud) => (
                        <option key={aud} value={aud} />
                      ))}
                    </datalist>
                    {blogFormErrors.targetAudience && (
                      <span className="text-[12px] text-[#BA1A1A]">
                        {blogFormErrors.targetAudience}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="postReadTime"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Temps de lecture (min){' '}
                      <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <input
                      id="postReadTime"
                      type="number"
                      min={1}
                      max={60}
                      value={blogForm.readTimeMinutes}
                      onChange={(e) =>
                        setBlogForm((prev) => ({
                          ...prev,
                          readTimeMinutes: Math.max(
                            1,
                            Math.min(60, Number(e.target.value) || 1),
                          ),
                        }))
                      }
                      className="rounded border border-[#E5E7EB] px-3.5 py-2.5 text-[15px] bg-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 max-w-sm">
                  <label
                    htmlFor="postAuthor"
                    className="text-[13px] font-semibold text-[#111827]"
                  >
                    Auteur
                  </label>
                  <input
                    id="postAuthor"
                    type="text"
                    maxLength={FIELD_LIMITS.blog.authorNameMax}
                    value={blogForm.authorName}
                    onChange={(e) =>
                      setBlogForm((prev) => ({
                        ...prev,
                        authorName: e.target.value,
                      }))
                    }
                    className="rounded border border-[#E5E7EB] px-3.5 py-2.5 text-[15px] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                  {blogFormErrors.authorName && (
                    <span className="text-[12px] text-[#BA1A1A]">
                      {blogFormErrors.authorName}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="postExcerpt"
                    className="text-[13px] font-semibold text-[#111827]"
                  >
                    Résumé (extrait affiché sur la page Blog){' '}
                    <span className="text-[#BA1A1A]">*</span>
                  </label>
                  <textarea
                    id="postExcerpt"
                    rows={2}
                    maxLength={FIELD_LIMITS.blog.excerptMax}
                    value={blogForm.excerpt}
                    onChange={(e) =>
                      setBlogForm((prev) => ({
                        ...prev,
                        excerpt: e.target.value,
                      }))
                    }
                    className={`rounded border px-3.5 py-2.5 text-[15px] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                      blogFormErrors.excerpt
                        ? 'border-[#BA1A1A]'
                        : 'border-[#E5E7EB]'
                    }`}
                  />
                  {blogFormErrors.excerpt && (
                    <span className="text-[12px] text-[#BA1A1A]">
                      {blogFormErrors.excerpt}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <span className="text-[13px] font-semibold text-[#111827]">
                    Image de couverture
                  </span>

                  <input
                    ref={coverFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleCoverFileChange}
                    className="sr-only"
                    aria-label="Importer une image de couverture depuis votre appareil"
                  />

                  {/* Local upload trigger */}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={uploadingCover}
                      onClick={() => coverFileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded border border-[#0B1F3A] bg-white text-[#0B1F3A] text-[13px] font-semibold hover:bg-[#DCE6F4] transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {uploadingCover ? (
                        <Loader2
                          className="w-4 h-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Upload className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>
                        {uploadingCover
                          ? 'Compression et import...'
                          : 'Choisir une image (PC / téléphone)'}
                      </span>
                    </button>
                    <span className="text-[12px] text-[#4B5563]">
                      JPG, PNG ou WebP · redimensionnée automatiquement pour un
                      affichage rapide.
                    </span>
                  </div>

                  {coverUploadError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded border border-[#BA1A1A]/30 bg-[#BA1A1A]/5 px-3 py-2 text-[12px] text-[#BA1A1A]"
                    >
                      <AlertCircle
                        className="w-4 h-4 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{coverUploadError}</span>
                    </div>
                  )}

                  {/* Active cover preview */}
                  {blogForm.coverImageUrl && (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-lg border border-[#E5E7EB] bg-[#F4F4F5] p-3">
                      <div className="aspect-[16/9] w-full sm:w-48 shrink-0 overflow-hidden rounded border border-[#E5E7EB] bg-white">
                        <SafeImage
                          src={blogForm.coverImageUrl}
                          alt="Aperçu de l'image de couverture"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex flex-col gap-2 min-w-0">
                        <span className="text-[13px] font-semibold text-[#111827]">
                          {coverUploadInfo
                            ? `Image importée · ${coverUploadInfo.sizeKb} Ko`
                            : blogForm.coverImageUrl.startsWith('data:')
                              ? 'Image importée depuis un appareil'
                              : PRESET_COVER_IMAGES.find(
                                  (p) => p.url === blogForm.coverImageUrl,
                                )?.label || 'Image externe sélectionnée'}
                        </span>
                        {coverUploadInfo?.mode === 'inline' && (
                          <span className="text-[12px] text-[#4B5563]">
                            Format compressé optimisé pour la lecture mobile.
                          </span>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={uploadingCover}
                            onClick={() => coverFileInputRef.current?.click()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#0B1F3A] hover:border-[#0B1F3A] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Changer</span>
                          </button>
                          <button
                            type="button"
                            disabled={uploadingCover}
                            onClick={handleClearCoverImage}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#BA1A1A] hover:bg-[#BA1A1A]/5 hover:border-[#BA1A1A]/40 transition-colors cursor-pointer disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Retirer</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Built-in presets */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[12px] text-[#4B5563]">
                      Ou choisir une image intégrée :
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {PRESET_COVER_IMAGES.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setCoverUploadInfo(null);
                            setCoverUploadError(null);
                            setBlogForm((prev) => ({
                              ...prev,
                              coverImageUrl: preset.url,
                            }));
                          }}
                          className={`px-3 py-1.5 rounded text-[12px] font-semibold cursor-pointer border transition-colors ${
                            blogForm.coverImageUrl === preset.url
                              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                              : 'bg-[#FAFAFA] text-[#4B5563] border-[#E5E7EB] hover:text-[#111827]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Optional external URL (never displays raw base64) */}
                  <input
                    type="url"
                    maxLength={FIELD_LIMITS.blog.coverImageUrlMax}
                    value={
                      blogForm.coverImageUrl.startsWith('data:')
                        ? ''
                        : blogForm.coverImageUrl
                    }
                    onChange={(e) => {
                      setCoverUploadInfo(null);
                      setCoverUploadError(null);
                      setBlogForm((prev) => ({
                        ...prev,
                        coverImageUrl: e.target.value,
                      }));
                    }}
                    placeholder="Ou collez une URL https://..."
                    className="rounded border border-[#E5E7EB] px-3.5 py-2 text-[14px] bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                  />
                  {blogFormErrors.coverImageUrl && (
                    <span className="text-[12px] text-[#BA1A1A]">
                      {blogFormErrors.coverImageUrl}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <label
                      htmlFor="postContent"
                      className="text-[13px] font-semibold text-[#111827]"
                    >
                      Contenu de l'article{' '}
                      <span className="text-[#BA1A1A]">*</span>
                    </label>
                    <span className="text-[12px] text-[#4B5563]">
                      Sélectionnez un texte puis cliquez sur un bouton ci-dessous
                    </span>
                  </div>

                  {/* Formatting Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 bg-[#F4F4F5] border border-[#E5E7EB] rounded-t-lg p-2">
                    <button
                      type="button"
                      title="Mettre en gras (**texte**)"
                      aria-label="Mettre en gras"
                      onClick={() => applyContentFormat('**', '**', 'texte en gras')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#111827] hover:bg-[#DCE6F4] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                    >
                      <Bold className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Gras</span>
                    </button>
                    <button
                      type="button"
                      title="Mettre en italique (*texte*)"
                      aria-label="Mettre en italique"
                      onClick={() => applyContentFormat('*', '*', 'texte en italique')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#111827] hover:bg-[#DCE6F4] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                    >
                      <Italic className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Italique</span>
                    </button>
                    <button
                      type="button"
                      title="Insérer un sous-titre (## Titre)"
                      aria-label="Insérer un sous-titre"
                      onClick={() =>
                        applyContentFormat('\n\n## ', '\n\n', 'Sous-titre')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#111827] hover:bg-[#DCE6F4] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                    >
                      <Heading2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Titre</span>
                    </button>
                    <button
                      type="button"
                      title="Insérer un élément de liste (- Élément)"
                      aria-label="Insérer une liste"
                      onClick={() => applyContentFormat('\n- ', '', 'Élément de liste')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#111827] hover:bg-[#DCE6F4] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                    >
                      <List className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Liste</span>
                    </button>

                    <span
                      className="h-5 w-px bg-[#D1D5DB] mx-1 hidden sm:inline-block"
                      aria-hidden="true"
                    />

                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[12px] font-medium text-[#4B5563] mr-1">
                        Couleur :
                      </span>
                      {TEXT_COLOR_SWATCHES.map((swatch) => (
                        <button
                          key={swatch.key}
                          type="button"
                          title={`Colorer en ${swatch.label.toLowerCase()} ([couleur:${swatch.key}]texte[/couleur])`}
                          aria-label={`Colorer en ${swatch.label.toLowerCase()}`}
                          onClick={() =>
                            applyContentFormat(
                              `[couleur:${swatch.key}]`,
                              '[/couleur]',
                              'texte coloré',
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-white border border-[#E5E7EB] text-[12px] font-medium text-[#111827] hover:border-[#0B1F3A] transition-colors cursor-pointer"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: swatch.hex }}
                            aria-hidden="true"
                          />
                          <span>{swatch.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    ref={contentRef}
                    id="postContent"
                    rows={12}
                    maxLength={FIELD_LIMITS.blog.contentMax}
                    value={blogForm.content}
                    onChange={(e) => {
                      const content = e.target.value;
                      setBlogForm((prev) => ({
                        ...prev,
                        content,
                        readTimeMinutes: estimateReadTime(content),
                      }));
                    }}
                    className={`rounded-b-lg -mt-2 border px-3.5 py-3 text-[15px] leading-6 bg-[#FAFAFA] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] ${
                      blogFormErrors.content
                        ? 'border-[#BA1A1A]'
                        : 'border-[#E5E7EB]'
                    }`}
                  />
                  <p className="text-[12px] text-[#4B5563]">
                    Astuce : <code className="font-mono">**gras**</code> ·{' '}
                    <code className="font-mono">*italique*</code> ·{' '}
                    <code className="font-mono">
                      [couleur:vert]texte[/couleur]
                    </code>{' '}
                    (bleu, vert, ambre, rouge, gris) · passez sur{' '}
                    <strong>Aperçu</strong> pour vérifier le rendu.
                  </p>
                  {blogFormErrors.content && (
                    <span className="text-[12px] text-[#BA1A1A]">
                      {blogFormErrors.content}
                    </span>
                  )}
                </div>

                <label className="inline-flex items-center gap-2.5 text-[14px] font-medium text-[#111827] cursor-pointer self-start">
                  <input
                    type="checkbox"
                    checked={blogForm.published}
                    onChange={(e) =>
                      setBlogForm((prev) => ({
                        ...prev,
                        published: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 rounded border-[#E5E7EB] text-[#0B1F3A] focus:ring-[#0B1F3A]"
                  />
                  <span>Publier immédiatement sur la page Blog</span>
                </label>
              </div>
            )}

            <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingPost || uploadingCover}
                className="inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-6 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingPost ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {editingPostId === 'new'
                    ? "Créer l'article"
                    : 'Enregistrer les modifications'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setEditingPostId(null)}
                className="px-4 py-2.5 text-[14px] font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer"
              >
                Annuler
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
