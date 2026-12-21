import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  MessageCircle,
  Loader2,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import {
  listPublishedBlogPosts,
  formatFrenchDate,
  type BlogPostRecord,
} from '../lib/firestoreService';
import {
  SITE_INFO,
  buildWhatsAppUrl,
  type PageRoute,
} from '../data/siteContent';
import { SafeImage } from '../components/SafeImage';
import { ArticleBody } from '../components/ArticleBody';
import { applySeoMeta, DEFAULT_OG_IMAGE_PATH } from '../lib/seo';

interface BlogPageProps {
  initialSlug?: string;
  onNavigate: (route: PageRoute, sectionId?: string) => void;
}

export function BlogPage({ initialSlug, onNavigate }: BlogPageProps) {
  const [posts, setPosts] = useState<BlogPostRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('toutes');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState<string | undefined>(initialSlug);

  useEffect(() => {
    setActiveSlug(initialSlug);
  }, [initialSlug]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const items = await listPublishedBlogPosts();
        if (active) setPosts(items);
      } catch {
        if (active) {
          setError(
            "Les articles n'ont pas pu être chargés pour le moment. Réessayez ultérieurement.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(posts.map((p) => p.category).filter(Boolean)),
    );
    return unique;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCat =
        selectedCategory === 'toutes' || post.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.targetAudience.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedCategory, searchQuery]);

  const activePost = useMemo(
    () =>
      activeSlug ? posts.find((p) => p.slug === activeSlug) ?? null : null,
    [posts, activeSlug],
  );

  // Dynamic article SEO metadata & BlogPosting structured data
  useEffect(() => {
    if (!activeSlug || loading) return;
    if (!activePost) {
      applySeoMeta({
        title: 'Article introuvable | Blog TOG Consult',
        description:
          "Cet article n'est pas publié ou a été déplacé. Consultez nos guides comptables et fiscaux sur le blog TOG Consult.",
        path: '/blog',
        robots: 'noindex, follow',
        jsonLd: null,
      });
      return;
    }

    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://gen-lang-client-0907657788.web.app';
    const articleUrl = `${origin}/blog/${encodeURIComponent(activePost.slug)}`;
    const safeCover =
      activePost.coverImageUrl && !activePost.coverImageUrl.startsWith('data:')
        ? activePost.coverImageUrl
        : DEFAULT_OG_IMAGE_PATH;

    applySeoMeta({
      title: `${activePost.title} | TOG Consult`,
      description: activePost.excerpt.slice(0, 160),
      path: `/blog/${encodeURIComponent(activePost.slug)}`,
      ogType: 'article',
      image: safeCover,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: activePost.title,
        description: activePost.excerpt,
        image: safeCover.startsWith('http') ? safeCover : `${origin}${safeCover}`,
        datePublished: new Date(activePost.createdAtMs).toISOString(),
        dateModified: new Date(activePost.updatedAtMs).toISOString(),
        author: {
          '@type': 'Person',
          name: activePost.authorName || SITE_INFO.owner,
        },
        publisher: {
          '@type': 'Organization',
          name: SITE_INFO.brand,
          logo: {
            '@type': 'ImageObject',
            url: `${origin}/assets/tog-logo-horizontal.png`,
          },
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': articleUrl,
        },
        inLanguage: 'fr',
      },
    });
  }, [activeSlug, activePost, loading]);

  // Article Reader View
  if (activeSlug && !loading && activePost) {
    return (
      <article className="bg-[#FAFAFA] py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-6 flex flex-col gap-8">
          <button
            type="button"
            onClick={() => onNavigate('blog')}
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#0B1F3A] hover:underline self-start cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Retour aux articles</span>
          </button>

          <header className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-8">
            <div className="flex flex-wrap items-center gap-2 text-[13px] text-[#4B5563]">
              <span className="font-semibold text-[#0B1F3A]">
                {activePost.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>Public : {activePost.targetAudience || 'Tous publics'}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatFrenchDate(activePost.createdAtMs)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {activePost.readTimeMinutes} min de lecture
              </span>
            </div>

            <h1 className="font-display text-[32px] leading-[40px] md:text-[44px] md:leading-[54px] font-semibold text-[#111827] text-balance">
              {activePost.title}
            </h1>

            <p className="font-body text-[18px] leading-[28px] text-[#4B5563] text-pretty">
              {activePost.excerpt}
            </p>

            <p className="text-[13px] font-medium text-[#4B5563]">
              Par <strong className="text-[#111827]">{activePost.authorName}</strong>{' '}
              — {SITE_INFO.brand}
            </p>
          </header>

          {activePost.coverImageUrl && (
            <div className="rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#ECEEF0] aspect-[16/9]">
              <SafeImage
                src={activePost.coverImageUrl}
                alt={activePost.title}
                className="w-full h-full object-cover"
                eager
              />
            </div>
          )}

          <div className="py-2">
            <ArticleBody content={activePost.content} />
          </div>

          <footer className="mt-4 pt-8 border-t border-[#E5E7EB]">
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-7 md:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-headline text-[22px] leading-[30px] font-semibold text-[#111827]">
                  Une question sur ce sujet ?
                </h2>
                <p className="font-body text-[14px] leading-5 text-[#4B5563]">
                  Discutons de votre situation comptable ou fiscale à N'Djamena.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[13px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Parler de votre besoin</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <a
                  href={buildWhatsAppUrl(
                    `Bonjour, je viens de lire votre article « ${activePost.title} » et j'aimerais échanger avec vous.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#0B1F3A] text-[#25D366] px-5 py-2.5 rounded font-label text-[13px] font-semibold hover:bg-[#143159] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Écrire sur WhatsApp</span>
                </a>
              </div>
            </div>
          </footer>
        </div>
      </article>
    );
  }

  return (
    <>
      {/* Blog Hero */}
      <section className="bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#143159] text-white py-14 md:py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col gap-3 max-w-3xl">
            <span className="font-label text-[12px] leading-4 font-medium uppercase tracking-[0.9px] text-[#DCE6F4]">
              Blog &amp; Notes pratiques
            </span>
            <h1 className="font-display text-[34px] leading-[42px] md:text-[46px] md:leading-[56px] font-semibold text-white text-balance">
              Repères comptables, fiscaux et sociaux au Tchad.
            </h1>
            <p className="font-body text-[17px] leading-[27px] text-[#DCE6F4] text-pretty">
              Guides concrets sur SYSCOHADA, E-Tax, Sage, la gestion de paie et
              le suivi financier des projets et ONG.
            </p>
          </div>
        </div>
      </section>

      {/* Filter Toolbar + Articles Grid */}
      <section className="py-12 md:py-16 bg-[#FAFAFA] min-h-[420px]">
        <div className="max-w-6xl mx-auto px-6 flex flex-col gap-10">
          {/* Toolbar */}
          {posts.length > 0 && (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E5E7EB] pb-6">
              <div
                role="tablist"
                aria-label="Filtrer les articles par catégorie"
                className="flex flex-wrap items-center gap-1.5 p-1 bg-[#ECEEF0] rounded-lg"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === 'toutes'}
                  onClick={() => setSelectedCategory('toutes')}
                  className={`px-3.5 py-2 rounded-md font-label text-[13px] leading-4 font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === 'toutes'
                      ? 'bg-white text-[#0B1F3A] shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  Tous
                </button>
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3.5 py-2 rounded-md font-label text-[13px] leading-4 font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-white text-[#0B1F3A] shadow-sm'
                          : 'text-[#4B5563] hover:text-[#111827]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-72">
                <Search
                  className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher un article..."
                  aria-label="Rechercher un article"
                  className="w-full rounded border border-[#E5E7EB] bg-white pl-9 pr-3.5 py-2 text-[14px] text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]"
                />
              </div>
            </div>
          )}

          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-[#4B5563]">
              <Loader2 className="w-6 h-6 animate-spin text-[#0B1F3A]" />
              <span className="text-[14px]">Chargement des articles...</span>
            </div>
          ) : error ? (
            <div
              role="alert"
              className="bg-white border border-[#E5E7EB] rounded-xl p-8 flex flex-col items-center gap-3 text-center max-w-xl mx-auto"
            >
              <AlertCircle
                className="w-6 h-6 text-[#BA1A1A]"
                aria-hidden="true"
              />
              <p className="text-[15px] text-[#4B5563]">{error}</p>
            </div>
          ) : activeSlug && !activePost ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center flex flex-col items-center gap-4 max-w-xl mx-auto">
              <h2 className="font-headline text-[26px] leading-[34px] font-semibold text-[#111827]">
                Article introuvable
              </h2>
              <p className="text-[15px] text-[#4B5563]">
                Cet article n'est pas publié ou a été déplacé.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('blog')}
                className="bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer"
              >
                Voir tous les articles
              </button>
            </div>
          ) : posts.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 md:p-14 text-center flex flex-col items-center gap-4 max-w-2xl mx-auto">
              <BookOpen
                className="w-8 h-8 text-[#0B1F3A]/70"
                aria-hidden="true"
              />
              <h2 className="font-headline text-[26px] leading-[34px] font-semibold text-[#111827]">
                Les premiers articles arrivent bientôt.
              </h2>
              <p className="font-body text-[15px] leading-6 text-[#4B5563] text-pretty">
                Cet espace rassemblera des guides pratiques sur la comptabilité
                SYSCOHADA, la paie, les déclarations E-Tax et le suivi des
                projets à N'Djamena.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="mt-1 inline-flex items-center gap-2 bg-[#0B1F3A] text-white px-5 py-2.5 rounded font-label text-[14px] font-semibold hover:bg-[#143159] transition-colors cursor-pointer"
              >
                <span>Poser une question</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-3">
              <p className="text-[16px] text-[#4B5563]">
                Aucun article ne correspond à votre recherche.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('toutes');
                  setSearchQuery('');
                }}
                className="text-[14px] font-semibold text-[#0B1F3A] hover:underline cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch">
              {filteredPosts.map((post) => (
                <article
                  key={post.id}
                  className="group bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col h-full hover:border-[#0B1F3A] transition-colors duration-150"
                >
                  {post.coverImageUrl ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('blog', post.slug)}
                      className="block w-full aspect-[16/10] overflow-hidden bg-[#ECEEF0] cursor-pointer"
                      aria-label={`Lire l'article : ${post.title}`}
                    >
                      <SafeImage
                        src={post.coverImageUrl}
                        alt={post.title}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                  ) : null}

                  <div className="p-6 flex flex-col justify-between flex-1 gap-5">
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#4B5563]">
                        <span className="font-semibold text-[#0B1F3A]">
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatFrenchDate(post.createdAtMs)}
                        </span>
                      </div>

                      <h2 className="font-headline text-[21px] leading-[29px] font-semibold text-[#111827] text-balance">
                        <button
                          type="button"
                          onClick={() => onNavigate('blog', post.slug)}
                          className="text-left hover:text-[#0B1F3A] transition-colors cursor-pointer"
                        >
                          {post.title}
                        </button>
                      </h2>

                      <p className="font-body text-[14px] leading-6 text-[#4B5563] text-pretty">
                        {post.excerpt}
                      </p>

                      <p className="text-[12px] text-[#4B5563]">
                        <span className="font-medium text-[#111827]">
                          Public cible :
                        </span>{' '}
                        {post.targetAudience || 'Tous publics'}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-2 text-[13px]">
                      <span className="text-[#4B5563] tabular-nums">
                        {post.readTimeMinutes} min de lecture
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('blog', post.slug)}
                        className="inline-flex items-center gap-1.5 font-label font-semibold text-[#0B1F3A] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        <span>Lire l'article</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
