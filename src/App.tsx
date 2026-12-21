import { useState, useEffect, useCallback } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ServicesPage } from './pages/ServicesPage';
import { AboutPage } from './pages/AboutPage';
import { BlogPage } from './pages/BlogPage';
import { ContactPage } from './pages/ContactPage';
import { AdminPage } from './pages/AdminPage';
import { LegalPage } from './pages/LegalPage';
import { applySeoMeta, ROUTE_SEO_META } from './lib/seo';
import type { PageRoute } from './data/siteContent';

const VALID_ROUTES: PageRoute[] = [
  'accueil',
  'services',
  'a-propos',
  'blog',
  'contact',
  'admin',
  'mentions-legales',
  'confidentialite',
];

function buildRoutePath(route: PageRoute, sectionId?: string): string {
  if (route === 'accueil') return '/';
  if (route === 'blog' && sectionId) {
    return `/blog/${encodeURIComponent(sectionId)}`;
  }
  return `/${route}`;
}

function parseLocation(): {
  route: PageRoute;
  sectionId?: string;
  upgradedFromHash?: string;
} {
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim();

  // First check clean URL paths (e.g. /services, /blog/mon-article, /admin)
  if (pathname !== '/') {
    const segments = pathname.slice(1).split('/').filter(Boolean);
    const routePart = segments[0];
    if (VALID_ROUTES.includes(routePart as PageRoute)) {
      const route = routePart as PageRoute;
      if (route === 'blog' && segments[1]) {
        return { route, sectionId: decodeURIComponent(segments[1]) };
      }
      if (route === 'services' && rawHash) {
        return { route, sectionId: rawHash };
      }
      return { route, sectionId: undefined };
    }
  }

  // Backward compatibility for legacy hash links (e.g. #admin, #services/dsf, #blog/slug)
  if (rawHash) {
    const [routePart, sectionPart] = rawHash.split('/');
    if (VALID_ROUTES.includes(routePart as PageRoute)) {
      const route = routePart as PageRoute;
      const cleanPath =
        route === 'services' && sectionPart
          ? `/services#${sectionPart}`
          : buildRoutePath(route, sectionPart);
      return {
        route,
        sectionId: sectionPart,
        upgradedFromHash: cleanPath,
      };
    }
  }

  return { route: 'accueil' };
}

export default function App() {
  const initial = parseLocation();
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(initial.route);
  const [sectionId, setSectionId] = useState<string | undefined>(
    initial.sectionId,
  );
  const [contactPrefill, setContactPrefill] = useState<
    { sector?: string; service?: string } | undefined
  >(undefined);

  // Normalize legacy #route URLs into clean History API paths on initial load
  useEffect(() => {
    const parsed = parseLocation();
    if (parsed.upgradedFromHash) {
      window.history.replaceState(null, '', parsed.upgradedFromHash);
    }
  }, []);

  // Update dynamic <title>, meta description, canonical URL, OpenGraph, and robots tag per route
  useEffect(() => {
    // Individual blog articles manage their own title/description/JSON-LD inside BlogPage
    if (currentRoute === 'blog' && sectionId) return;
    const meta = ROUTE_SEO_META[currentRoute];
    applySeoMeta({
      ...meta,
      path: buildRoutePath(currentRoute),
      jsonLd: null,
    });
  }, [currentRoute, sectionId]);

  useEffect(() => {
    const onPopState = () => {
      const next = parseLocation();
      setCurrentRoute(next.route);
      setSectionId(next.sectionId);
      if (!next.sectionId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = useCallback(
    (
      route: PageRoute,
      nextSectionId?: string,
      prefill?: { sector?: string; service?: string },
    ) => {
      setCurrentRoute(route);
      setSectionId(nextSectionId);
      setContactPrefill(prefill);

      const nextUrl =
        route === 'services' && nextSectionId
          ? `/services#${nextSectionId}`
          : buildRoutePath(route, nextSectionId);
      const currentFull =
        window.location.pathname + window.location.hash;
      if (currentFull !== nextUrl) {
        window.history.pushState(null, '', nextUrl);
      }

      if (!nextSectionId || route === 'blog') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [],
  );

  return (
    <ErrorBoundary>
      <Layout currentRoute={currentRoute} onNavigate={handleNavigate}>
        {currentRoute === 'accueil' && <HomePage onNavigate={handleNavigate} />}
        {currentRoute === 'services' && (
          <ServicesPage
            initialSectionId={sectionId}
            onNavigate={handleNavigate}
          />
        )}
        {currentRoute === 'a-propos' && (
          <AboutPage onNavigate={handleNavigate} />
        )}
        {currentRoute === 'blog' && (
          <BlogPage initialSlug={sectionId} onNavigate={handleNavigate} />
        )}
        {currentRoute === 'contact' && <ContactPage prefill={contactPrefill} />}
        {currentRoute === 'admin' && <AdminPage onNavigate={handleNavigate} />}
        {(currentRoute === 'mentions-legales' ||
          currentRoute === 'confidentialite') && (
          <LegalPage type={currentRoute} onNavigate={handleNavigate} />
        )}
      </Layout>
    </ErrorBoundary>
  );
}
