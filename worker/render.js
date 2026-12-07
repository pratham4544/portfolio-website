// Server-side rendering of pages, the sitemap and not-found responses.

import { BLOG_IMAGE, SITE_ORIGIN } from './config.js';
import { canonicalUrlIsSelf, escapeHtml, escapeXml } from './http.js';
import { crawlableContent } from './seo-content.js';
import { findPage, getSettings, injectGoogle } from './settings.js';

async function injectCrawlableContent(html, env, pathname) {
  if (pathname.startsWith('/admin')) return html;
  try {
    const content = await crawlableContent(env, pathname);
    return content ? html.replace('<div id="root"></div>', `<div id="root">${content}</div>`) : html;
  } catch (error) {
    console.error('Could not build crawlable page content', error);
    return html;
  }
}

// Generated share images are 1200x630; drop the size hints for any other image.
function imageSizeTags(html, image) {
  const generated = /\/images\/(og|blog)\/[a-z0-9-]+\.png$/.test(image);
  if (generated) return html;
  return html.replace(/<meta\s+property="og:image:(width|height)"[^>]*>\s*/gi, '');
}

function metaTag(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, replacement) : html.replace('</head>', `${replacement}\n</head>`);
}

export async function renderSitemap(env, request) {
  try {
    const { results } = await env.SEO_DB.prepare(
      "SELECT path, canonical_url, updated_at FROM seo_pages WHERE include_in_sitemap = 1 AND robots NOT LIKE 'noindex%' ORDER BY path"
    ).all();
    const urls = results.filter((page) => canonicalUrlIsSelf(page.path, page.canonical_url)).map((page) => `  <url><loc>${escapeXml(page.canonical_url)}</loc>${page.updated_at ? `<lastmod>${escapeXml(String(page.updated_at).slice(0, 10))}</lastmod>` : ''}</url>`);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`, {
      headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=300' },
    });
  } catch (error) {
    console.error('Could not build the sitemap from D1; serving the static sitemap.', error);
    return env.ASSETS.fetch(request);
  }
}

export async function renderNotFound(request, env, url) {
  const root = await env.ASSETS.fetch(new Request(new URL('/', request.url), { headers: request.headers }));
  let html = await root.text();
  html = html.replace(/<title>[^<]*<\/title>/i, '<title>Page not found | Prathamesh Shete</title>');
  html = metaTag(html, /<meta\s+name="description"[^>]*>/i, '<meta name="description" content="The page you requested could not be found." />');
  html = metaTag(html, /<meta\s+name="robots"[^>]*>/i, '<meta name="robots" content="noindex, follow" />');
  html = html.replace(/<link\s+rel="canonical"[^>]*>/i, '');
  html = html.replace('<div id="root"></div>', '<div id="root"><main><h1>Page not found</h1><p>The page you requested could not be found.</p><a href="/">Return to the home page</a></main></div>');
  html = html.replace('</head>', '<script>window.__SEO_WORKER__=true;</script>\n</head>');
  const headers = new Headers(root.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');
  headers.set('cache-control', 'no-store');
  if (!url.pathname.startsWith('/admin')) html = injectGoogle(html, await getSettings(env));
  return new Response(html, { status: 404, headers });
}

export async function renderPage(request, env, url) {
  const response = await env.ASSETS.fetch(request);
  if (!response.headers.get('content-type')?.includes('text/html')) return response;
  let page;
  const settings = await getSettings(env);
  try {
    page = await findPage(env, url.pathname);
  } catch (error) {
    console.error('Could not read SEO metadata from D1', error);
  }
  if (!page) {
    const html = await response.text();
    let fallbackHtml = html.replace('</head>', '<script>window.__SEO_WORKER__=true;</script>\n</head>');
    if (url.pathname.startsWith('/admin') || url.pathname.startsWith('/blog/')) {
      fallbackHtml = metaTag(fallbackHtml, /<meta\s+name="robots"[^>]*>/i, '<meta name="robots" content="noindex, nofollow" />');
    } else {
      const canonical = escapeHtml(`${SITE_ORIGIN}${url.pathname === '/' ? '/' : url.pathname}`);
      let publicHtml = metaTag(html, /<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
      publicHtml = metaTag(publicHtml, /<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${canonical}" />`);
      publicHtml = await injectCrawlableContent(publicHtml, env, url.pathname);
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      headers.delete('etag');
      headers.set('cache-control', 'no-cache');
      return new Response(injectGoogle(publicHtml, settings), { status: response.status, headers });
    }
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');
    headers.set('cache-control', 'no-cache');
    if (!url.pathname.startsWith('/admin')) fallbackHtml = injectGoogle(fallbackHtml, settings);
    return new Response(fallbackHtml, { status: response.status, headers });
  }

  let html = await response.text();
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const canonical = escapeHtml(page.canonical_url);
  const image = escapeHtml(page.image_url || BLOG_IMAGE);
  const robots = url.pathname === '/admin' || url.pathname.startsWith('/admin/')
    ? 'noindex, nofollow'
    : escapeHtml(page.robots === 'index, follow' ? 'index, follow, max-image-preview:large, max-snippet:-1' : page.robots);
  const keywords = escapeHtml(page.keywords);
  html = html.replace(/<title>[^<]*<\/title>/i, `<title>${title}</title>`);
  html = metaTag(html, /<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${description}" />`);
  html = metaTag(html, /<meta\s+name="robots"[^>]*>/i, `<meta name="robots" content="${robots}" />`);
  html = metaTag(html, /<meta\s+name="keywords"[^>]*>/i, `<meta name="keywords" content="${keywords}" />`);
  html = metaTag(html, /<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}" />`);
  html = metaTag(html, /<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${title}" />`);
  html = metaTag(html, /<meta\s+property="og:type"[^>]*>/i, `<meta property="og:type" content="${url.pathname.startsWith('/blog/') ? 'article' : 'website'}" />`);
  html = metaTag(html, /<meta\s+property="og:site_name"[^>]*>/i, '<meta property="og:site_name" content="Prathamesh Shete" />');
  html = metaTag(html, /<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${description}" />`);
  html = metaTag(html, /<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${canonical}" />`);
  html = metaTag(html, /<meta\s+property="og:image"[^>]*>/i, `<meta property="og:image" content="${image}" />`);
  html = metaTag(html, /<meta\s+property="og:image:alt"[^>]*>/i, `<meta property="og:image:alt" content="${title}" />`);
  html = imageSizeTags(html, page.image_url || BLOG_IMAGE);
  html = metaTag(html, /<meta\s+name="twitter:title"[^>]*>/i, `<meta name="twitter:title" content="${title}" />`);
  html = metaTag(html, /<meta\s+name="twitter:description"[^>]*>/i, `<meta name="twitter:description" content="${description}" />`);
  html = metaTag(html, /<meta\s+name="twitter:image"[^>]*>/i, `<meta name="twitter:image" content="${image}" />`);
  html = metaTag(html, /<meta\s+name="twitter:card"[^>]*>/i, '<meta name="twitter:card" content="summary_large_image" />');
  const bootstrap = JSON.stringify(page).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  html = html.replace('</head>', `<script>window.__SEO_WORKER__=true;window.__SEO_DATA__=${bootstrap};</script>\n</head>`);
  const blogPath = url.pathname.match(/^\/blog\/([a-z0-9-]+)$/);
  if (blogPath) {
    const post = await env.SEO_DB.prepare("SELECT title, date, updated_at, featured_image_url FROM blog_posts WHERE slug = ? AND status = 'published'")
      .bind(blogPath[1]).first();
    if (post) {
      const schema = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: post.title,
        description: page.description,
        image: post.featured_image_url ? [post.featured_image_url] : (page.image_url ? [page.image_url] : undefined),
        datePublished: post.date,
        dateModified: post.updated_at || post.date,
        author: { '@type': 'Person', '@id': `${SITE_ORIGIN}/#person`, name: 'Prathamesh Shete', url: `${SITE_ORIGIN}/`, jobTitle: 'AI Engineer' },
        publisher: { '@id': `${SITE_ORIGIN}/#person` },
        inLanguage: 'en-IN',
        mainEntityOfPage: { '@type': 'WebPage', '@id': page.canonical_url },
      }).replace(/</g, '\\u003c');
      const breadcrumbs = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_ORIGIN}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: page.canonical_url },
        ],
      }).replace(/</g, '\\u003c');
      html = html.replace('</head>', `<script type="application/ld+json">${schema}</script>\n<script type="application/ld+json">${breadcrumbs}</script>\n</head>`);
    }
  }
  html = await injectCrawlableContent(html, env, url.pathname);
  if (!url.pathname.startsWith('/admin')) html = injectGoogle(html, settings);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');
  headers.set('cache-control', 'no-cache');
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) headers.set('x-robots-tag', 'noindex, nofollow');
  return new Response(html, { status: response.status, headers });
}
