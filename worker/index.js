// Cloudflare Worker entry: routes requests, runs scheduled audits and consumes the audit queue.
import { handleAdminApi } from './admin-api.js';
import { queueAudit, runOnPageAudit } from './audits.js';
import { requireAccess } from './auth.js';
import { normalizePost } from './blog.js';
import { DEFAULT_LLMS, DEFAULT_ROBOTS, SITE_ORIGIN } from './config.js';
import { json } from './http.js';
import { renderNotFound, renderPage, renderSitemap } from './render.js';
import { findPage, getAssetText, getSettings } from './settings.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (env.ENVIRONMENT !== 'development' && (url.protocol !== 'https:' || url.hostname !== 'www.prathameshshete.in')) {
        const canonical = new URL(`${url.pathname}${url.search}`, SITE_ORIGIN);
        return Response.redirect(canonical, request.method === 'GET' || request.method === 'HEAD' ? 301 : 308);
      }
      if ((request.method === 'GET' || request.method === 'HEAD') && url.pathname.length > 1 && url.pathname.endsWith('/')) {
        const canonical = new URL(request.url);
        canonical.pathname = canonical.pathname.replace(/\/+$/, '');
        return Response.redirect(canonical, 301);
      }
      if (request.method === 'GET' && ['/robots.txt', '/llms.txt', '/llm.txt'].includes(url.pathname)) {
        const settings = await getSettings(env);
        const body = url.pathname === '/robots.txt'
          ? (settings.robots_txt || await getAssetText(env, '/robots.txt', DEFAULT_ROBOTS))
          : (settings.llms_txt || await getAssetText(env, '/llms.txt', DEFAULT_LLMS));
        return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=300' } });
      }
      const mediaMatch = url.pathname.match(/^\/media\/(blog\/[a-f0-9-]+\.(?:jpg|png|webp|avif|gif))$/i);
      if (request.method === 'GET' && mediaMatch) {
        if (!env.BLOG_MEDIA) return new Response('Not found', { status: 404 });
        const object = await env.BLOG_MEDIA.get(mediaMatch[1]);
        if (!object) return new Response('Not found', { status: 404 });
        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set('etag', object.httpEtag);
        headers.set('cache-control', 'public, max-age=31536000, immutable');
        headers.set('x-content-type-options', 'nosniff');
        return new Response(object.body, { headers });
      }
      if (url.pathname === '/sitemap.xml' && request.method === 'GET') return await renderSitemap(env, request);
      if (url.pathname.startsWith('/api/admin/')) return await handleAdminApi(request, env, url);
      if (url.pathname.startsWith('/api/')) {
        if (request.method === 'GET' && url.pathname === '/api/blog') {
          const { results } = await env.SEO_DB.prepare(
            "SELECT slug, title, date, excerpt, tags, content, featured_image_url, featured_image_alt FROM blog_posts WHERE status = 'published' ORDER BY date DESC, created_at DESC"
          ).all();
          return json(results.map(normalizePost));
        }
        const blogMatch = url.pathname.match(/^\/api\/blog\/([a-z0-9-]+)$/);
        if (request.method === 'GET' && blogMatch) {
          const row = await env.SEO_DB.prepare("SELECT * FROM blog_posts WHERE slug = ? AND status = 'published'")
            .bind(blogMatch[1]).first();
          if (!row) {
            const redirect = await env.SEO_DB.prepare('SELECT new_slug FROM blog_redirects WHERE old_slug = ?')
              .bind(blogMatch[1]).first();
            if (redirect) return Response.redirect(new URL(`/api/blog/${redirect.new_slug}`, request.url), 301);
          }
          return row ? json(normalizePost(row)) : json({ error: 'Post not found.' }, 404);
        }
        if (request.method !== 'GET' || url.pathname !== '/api/seo') return json({ error: 'Not found.' }, 404);
        const path = url.searchParams.get('path') || '/';
        const page = await findPage(env, path);
        return page ? json(page) : json({ error: 'SEO entry not found.' }, 404);
      }
      if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) {
        if (!(await requireAccess(request, env))) return new Response('Sign in through Cloudflare Access to open the SEO manager.', { status: 401 });
      }
      const blogPath = url.pathname.match(/^\/blog\/([a-z0-9-]+)$/);
      if ((request.method === 'GET' || request.method === 'HEAD') && blogPath) {
        const redirect = await env.SEO_DB.prepare('SELECT new_slug FROM blog_redirects WHERE old_slug = ?')
          .bind(blogPath[1]).first();
        if (redirect) return Response.redirect(new URL(`/blog/${redirect.new_slug}`, request.url), 301);
        const post = await env.SEO_DB.prepare("SELECT slug FROM blog_posts WHERE slug = ? AND status = 'published'")
          .bind(blogPath[1]).first();
        if (!post) return await renderNotFound(request, env, url);
      }
      const publicRoute = ['/', '/blog', '/certificates', '/social'].includes(url.pathname) || Boolean(blogPath);
      const adminRoute = ['/admin', '/admin/blog', '/admin/settings', '/admin/audits'].includes(url.pathname);
      if (/\.[a-z0-9]{1,8}$/i.test(url.pathname)) {
        const asset = await env.ASSETS.fetch(request);
        return asset.headers.get('content-type')?.includes('text/html')
          ? new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-robots-tag': 'noindex' } })
          : asset;
      }
      if (!publicRoute && !adminRoute) return await renderNotFound(request, env, url);
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } });
      return await renderPage(request, env, url);
    } catch (error) {
      console.error('SEO manager request failed', error);
      return json({ error: 'SEO service is unavailable. Check the D1 binding and migration.' }, 500);
    }
  },
  async scheduled(controller, env) {
    await queueAudit(env, 'scheduled');
  },
  async queue(batch, env) {
    for (const message of batch.messages) {
      try {
        await runOnPageAudit(env, message.body.auditId);
        message.ack();
      } catch (error) {
        console.error('Could not process SEO audit queue message', error);
        message.retry({ delaySeconds: 60 });
      }
    }
  },
};
