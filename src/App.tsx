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

function parseHash(): { route: PageRoute; sectionId?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { route: 'accueil' };
  const [routePart, sectionPart] = raw.split('/');
  if (VALID_ROUTES.includes(routePart as PageRoute)) {
    return { route: routePart as PageRoute, sectionId: sectionPart };
  }
  return { route: 'accueil' };
}

export default function App() {
  const initial = parseHash();
  const [currentRoute, setCurrentRoute] = useState<PageRoute>(initial.route);
  const [sectionId, setSectionId] = useState<string | undefined>(
    initial.sectionId,
  );
  const [contactPrefill, setContactPrefill] = useState<
    { sector?: string; service?: string } | undefined
  >(undefined);

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHash();
      setCurrentRoute(next.route);
      setSectionId(next.sectionId);
      if (!next.sectionId) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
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

      const nextHash =
        route === 'accueil'
          ? '#accueil'
          : nextSectionId
            ? `#${route}/${nextSectionId}`
            : `#${route}`;
      if (window.location.hash !== nextHash) {
        window.history.pushState(null, '', nextHash);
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
