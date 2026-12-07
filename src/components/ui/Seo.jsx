import { useEffect, useState } from 'react';

const SITE_URL = typeof window === 'undefined' ? 'https://www.prathameshshete.in' : window.location.origin;
const DEFAULT_IMAGE = `${SITE_URL}/images/og/home.png`;
const GENERATED_IMAGE = /\/images\/(og|blog)\/[a-z0-9-]+\.png$/;
const expandRobots = (robots) => (robots === 'index, follow' ? 'index, follow, max-image-preview:large, max-snippet:-1' : robots);

function setMeta(selector, attributes) {
  let element = document.head.querySelector(selector);
  if (!element) {
    element = document.createElement('meta');
    document.head.appendChild(element);
  }
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
}

function setCanonical(url) {
  let element = document.head.querySelector('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.href = url;
}

const Seo = ({ title, description, path = '/', image = DEFAULT_IMAGE }) => {
  const [managedSeo, setManagedSeo] = useState(() => (
    typeof window !== 'undefined' && window.__SEO_DATA__?.path === path ? window.__SEO_DATA__ : null
  ));

  useEffect(() => {
    let active = true;
    fetch(`/api/seo?path=${encodeURIComponent(path)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => { if (active && data) setManagedSeo(data); })
      .catch(() => {});
    return () => { active = false; };
  }, [path]);

  const pageSeo = managedSeo?.path === path ? managedSeo : null;
  const pageTitle = pageSeo?.title || title;
  const pageDescription = pageSeo?.description || description;
  const pageImage = pageSeo?.image_url || image;
  const url = pageSeo?.canonical_url || `${SITE_URL}${path}`;
  const openGraphType = path.startsWith('/blog/') ? 'article' : 'website';

  useEffect(() => {
    document.title = pageTitle;
    setMeta('meta[name="description"]', { name: 'description', content: pageDescription });
    setMeta('meta[name="robots"]', { name: 'robots', content: expandRobots(pageSeo?.robots || 'index, follow') });
    if (pageSeo?.keywords) setMeta('meta[name="keywords"]', { name: 'keywords', content: pageSeo.keywords });
    else document.head.querySelector('meta[name="keywords"]')?.remove();
    setCanonical(url);
    setMeta('meta[property="og:type"]', { property: 'og:type', content: openGraphType });
    setMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'Prathamesh Shete' });
    setMeta('meta[property="og:url"]', { property: 'og:url', content: url });
    setMeta('meta[property="og:title"]', { property: 'og:title', content: pageTitle });
    setMeta('meta[property="og:description"]', { property: 'og:description', content: pageDescription });
    setMeta('meta[property="og:image"]', { property: 'og:image', content: pageImage });
    setMeta('meta[property="og:image:alt"]', { property: 'og:image:alt', content: pageTitle });
    if (GENERATED_IMAGE.test(pageImage)) {
      setMeta('meta[property="og:image:width"]', { property: 'og:image:width', content: '1200' });
      setMeta('meta[property="og:image:height"]', { property: 'og:image:height', content: '630' });
    } else {
      document.head.querySelectorAll('meta[property="og:image:width"], meta[property="og:image:height"]').forEach((node) => node.remove());
    }
    setMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    setMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: pageTitle });
    setMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: pageDescription });
    setMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: pageImage });
  }, [openGraphType, pageDescription, pageImage, pageSeo?.keywords, pageSeo?.robots, pageTitle, url]);

  return null;
};

export default Seo;
