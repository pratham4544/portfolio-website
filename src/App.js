import { Routes, Route, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './pages/Home';
import BlogList from './pages/BlogList';
import BlogPost from './pages/BlogPost';
import Certificates from './pages/Certificates';
import Social from './pages/Social';
import NotFound from './pages/NotFound';
import AdminSeo from './pages/AdminSeo';
import AdminBlog from './pages/AdminBlog';
import AdminSiteSettings from './pages/AdminSiteSettings';
import AdminAudits from './pages/AdminAudits';
import RequireAdmin from './components/admin/RequireAdmin';

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}

function App() {
  return (
    <HelmetProvider>
      <div className="min-h-screen">
        <ScrollToTop />
        <Navbar />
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
        <Footer />
      </div>
    </HelmetProvider>
  );
}

export default App;
