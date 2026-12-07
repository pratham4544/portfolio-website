import { Routes, Route, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
const Home = lazy(() => import('./pages/Home'));
const BlogList = lazy(() => import('./pages/BlogList'));
const BlogPost = lazy(() => import('./pages/BlogPost'));
const Certificates = lazy(() => import('./pages/Certificates'));
const Social = lazy(() => import('./pages/Social'));
const NotFound = lazy(() => import('./pages/NotFound'));

// Admin screens load only when someone opens /admin, so visitors never download them.
const RequireAdmin = lazy(() => import('./components/admin/RequireAdmin'));
const AdminSeo = lazy(() => import('./pages/admin/AdminSeo'));
const AdminBlog = lazy(() => import('./pages/admin/AdminBlog'));
const AdminSiteSettings = lazy(() => import('./pages/admin/AdminSiteSettings'));
const AdminAudits = lazy(() => import('./pages/admin/AdminAudits'));

function ScrollToTop() {
  const { pathname, hash, state } = useLocation();
  const jumpingToSection = Boolean(hash || state?.scrollTo);

  useEffect(() => {
    if (!jumpingToSection) window.scrollTo(0, 0);
    // Only on page changes: Home clears the section state afterwards without leaving the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}

function App() {
  return (
    <HelmetProvider>
      <div className="flex min-h-screen flex-col">
        <ScrollToTop />
        <Navbar />
        <div className="flex-1">
          <Suspense fallback={<main className="min-h-screen bg-paper" />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/blog" element={<BlogList />} />
              <Route path="/blog/:slug" element={<BlogPost />} />
              <Route path="/certificates" element={<Certificates />} />
              <Route path="/social" element={<Social />} />
              <Route path="/admin" element={<RequireAdmin />}>
                <Route index element={<AdminSeo />} />
                <Route path="blog" element={<AdminBlog />} />
                <Route path="settings" element={<AdminSiteSettings />} />
                <Route path="audits" element={<AdminAudits />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </div>
        <Footer />
      </div>
    </HelmetProvider>
  );
}

export default App;
