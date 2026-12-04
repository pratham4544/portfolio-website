// The /api/admin/* routes.

import { queueAudit } from './audits.js';
import { adminLoginAttempts, adminSessionCookie, constantTimeEqual, hasValidAdminSession, requireAccess, sameOrigin, signAdminSession } from './auth.js';
import { blogSeoFromBody, normalizePost, postFromBody } from './blog.js';
import { ADMIN_LOGIN_MAX_ATTEMPTS, ADMIN_LOGIN_WINDOW_MS, ADMIN_SESSION_SECONDS, DEFAULT_LLMS, DEFAULT_ROBOTS, SITE_ORIGIN, editableFields } from './config.js';
import { json, validCanonicalUrl, validUrl } from './http.js';
import { findPage, getAssetText, getSettings, saveSettings, validGoogleSettings } from './settings.js';

export async function handleAdminApi(request, env, url) {
  if (!(await requireAccess(request, env))) return json({ error: 'Cloudflare Access authentication required.' }, 401);

  if (url.pathname === '/api/admin/session' && request.method === 'GET') {
    return json({ configured: Boolean(env.ADMIN_PASSWORD), authenticated: await hasValidAdminSession(request, env.ADMIN_PASSWORD) });
  }
  if (url.pathname === '/api/admin/login' && request.method === 'POST') {
    if (!sameOrigin(request)) return json({ error: 'Login requests must come from this site.' }, 403);
    if (!env.ADMIN_PASSWORD) return json({ error: 'Admin password is not configured on this server.' }, 503);
    const key = request.headers.get('cf-connecting-ip') || 'local';
    const now = Date.now();
    const attempt = adminLoginAttempts.get(key);
    if (attempt && now - attempt.started < ADMIN_LOGIN_WINDOW_MS && attempt.count >= ADMIN_LOGIN_MAX_ATTEMPTS) {
      return json({ error: 'Too many login attempts. Try again in 15 minutes.' }, 429);
    }
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be JSON.' }, 400); }
    const password = typeof body?.password === 'string' ? body.password : '';
    const [providedDigest, expectedDigest] = await Promise.all([
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)),
      crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.ADMIN_PASSWORD)),
    ]);
    const encodeHex = (buffer) => [...new Uint8Array(buffer)].map((value) => value.toString(16).padStart(2, '0')).join('');
    if (!constantTimeEqual(encodeHex(providedDigest), encodeHex(expectedDigest))) {
      adminLoginAttempts.set(key, attempt && now - attempt.started < ADMIN_LOGIN_WINDOW_MS
        ? { started: attempt.started, count: attempt.count + 1 } : { started: now, count: 1 });
      return json({ error: 'Incorrect password.' }, 401);
    }
    adminLoginAttempts.delete(key);
    const expires = String(Math.floor(now / 1000) + ADMIN_SESSION_SECONDS);
    return json({ authenticated: true }, 200, { 'set-cookie': adminSessionCookie(await signAdminSession(env.ADMIN_PASSWORD, expires), request) });
  }
  if (url.pathname === '/api/admin/logout' && request.method === 'POST') {
    if (!sameOrigin(request)) return json({ error: 'Logout requests must come from this site.' }, 403);
    return json({ authenticated: false }, 200, { 'set-cookie': adminSessionCookie('', request, 0) + '; Expires=Thu, 01 Jan 1970 00:00:00 GMT' });
  }
  if (!env.ADMIN_PASSWORD) return json({ error: 'Admin password is not configured on this server.' }, 503);
  if (!(await hasValidAdminSession(request, env.ADMIN_PASSWORD))) return json({ error: 'Admin login required.' }, 401);

  if (url.pathname === '/api/admin/audits' && request.method === 'GET') {
    const { results } = await env.SEO_DB.prepare('SELECT * FROM seo_audits ORDER BY created_at DESC LIMIT 30').all();
    return json(results.map((audit) => ({ ...audit, summary: JSON.parse(audit.summary_json || '{}') })));
  }
  if (url.pathname === '/api/admin/audits' && request.method === 'POST') {
    const id = await queueAudit(env, 'manual');
    return json({ id, status: 'queued' }, 202);
  }
  const auditMatch = url.pathname.match(/^\/api\/admin\/audits\/([a-f0-9-]+)$/i);
  if (request.method === 'GET' && auditMatch) {
    const audit = await env.SEO_DB.prepare('SELECT * FROM seo_audits WHERE id = ?').bind(auditMatch[1]).first();
    if (!audit) return json({ error: 'Audit not found.' }, 404);
    const { results } = await env.SEO_DB.prepare('SELECT * FROM seo_audit_results WHERE audit_id = ? ORDER BY page_path').bind(audit.id).all();
    return json({ ...audit, summary: JSON.parse(audit.summary_json || '{}'), pages: results.map((result) => ({ ...result, details: JSON.parse(result.details_json || '{}') })) });
  }
  if (url.pathname === '/api/admin/issues' && request.method === 'GET') {
    const status = url.searchParams.get('status') || 'open';
    if (!['open', 'resolved', 'ignored', 'all'].includes(status)) return json({ error: 'Invalid issue status.' }, 400);
    const query = status === 'all'
      ? 'SELECT * FROM seo_issues ORDER BY CASE severity WHEN \'critical\' THEN 0 WHEN \'high\' THEN 1 WHEN \'medium\' THEN 2 ELSE 3 END, last_seen_at DESC LIMIT 300'
      : 'SELECT * FROM seo_issues WHERE status = ? ORDER BY CASE severity WHEN \'critical\' THEN 0 WHEN \'high\' THEN 1 WHEN \'medium\' THEN 2 ELSE 3 END, last_seen_at DESC LIMIT 300';
    const statement = env.SEO_DB.prepare(query);
    const { results } = status === 'all' ? await statement.all() : await statement.bind(status).all();
    return json(results);
  }
  const issueMatch = url.pathname.match(/^\/api\/admin\/issues\/([a-f0-9-]+)$/i);
  if (request.method === 'PATCH' && issueMatch) {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be JSON.' }, 400); }
    if (!['open', 'resolved', 'ignored'].includes(body.status)) return json({ error: 'Choose open, resolved, or ignored.' }, 400);
    const result = await env.SEO_DB.prepare('UPDATE seo_issues SET status=?, resolved_at=? WHERE id=?')
      .bind(body.status, body.status === 'resolved' ? new Date().toISOString() : null, issueMatch[1]).run();
    if (!result.meta.changes) return json({ error: 'Issue not found.' }, 404);
    return json({ id: issueMatch[1], status: body.status });
  }

  if (url.pathname === '/api/admin/site-settings' && request.method === 'GET') {
    const settings = await getSettings(env);
    return json({
      google_tag_id: settings.google_tag_id || '',
      google_tag_manager_id: settings.google_tag_manager_id || '',
      google_site_verification: settings.google_site_verification || '',
      robots_txt: settings.robots_txt || await getAssetText(env, '/robots.txt', DEFAULT_ROBOTS),
      llms_txt: settings.llms_txt || await getAssetText(env, '/llms.txt', DEFAULT_LLMS),
    });
  }

  if (url.pathname === '/api/admin/site-settings' && request.method === 'PUT') {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be JSON.' }, 400); }
    const settings = {
      google_tag_id: String(body.google_tag_id || '').trim(),
      google_tag_manager_id: String(body.google_tag_manager_id || '').trim(),
      google_site_verification: String(body.google_site_verification || '').trim(),
      robots_txt: String(body.robots_txt ?? DEFAULT_ROBOTS).trim(),
      llms_txt: String(body.llms_txt ?? DEFAULT_LLMS).trim(),
    };
    if (!validGoogleSettings(settings)) return json({ error: 'Check the Google tag IDs. Use one Google tag or one Tag Manager ID, and a valid Search Console verification token.' }, 400);
    if (!settings.robots_txt || settings.robots_txt.length > 20000 || !settings.llms_txt || settings.llms_txt.length > 50000) {
      return json({ error: 'robots.txt must be under 20,000 characters and llms.txt under 50,000 characters.' }, 400);
    }
    if (!/^Sitemap:\s*https:\/\/www\.prathameshshete\.in\/sitemap\.xml/im.test(settings.robots_txt)) {
      settings.robots_txt = `${settings.robots_txt}\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml`;
    }
    await saveSettings(env, settings);
    return json(settings);
  }

  if (url.pathname === '/api/admin/media' && request.method === 'POST') {
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string') return json({ error: 'Choose an image file.' }, 400);
    const allowed = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp'], ['image/avif', 'avif'], ['image/gif', 'gif']]);
    const extension = allowed.get(file.type);
    if (!extension) return json({ error: 'Use a JPG, PNG, WebP, AVIF, or GIF image.' }, 400);
    if (!file.size || file.size > 5 * 1024 * 1024) return json({ error: 'Image must be between 1 byte and 5 MB.' }, 400);
    if (!env.BLOG_MEDIA) return json({ error: 'The BLOG_MEDIA R2 bucket is not connected yet.' }, 503);
    const key = `blog/${crypto.randomUUID()}.${extension}`;
    await env.BLOG_MEDIA.put(key, file.stream(), { httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' } });
    return json({ key, url: `${SITE_ORIGIN}/media/${key}` }, 201);
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/seo') {
    const { results } = await env.SEO_DB.prepare('SELECT * FROM seo_pages ORDER BY path').all();
    return json(results);
  }

  if (request.method === 'PUT' && url.pathname === '/api/admin/seo') {
    const path = url.searchParams.get('path') || '';
    if (!path.startsWith('/') || path.startsWith('//') || path.includes('..')) return json({ error: 'Invalid page path.' }, 400);
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be JSON.' }, 400); }
    if (!body || typeof body !== 'object' || editableFields.some((field) => typeof body[field] !== 'string')) {
      return json({ error: 'Provide all SEO fields as text.' }, 400);
    }
    const data = Object.fromEntries(editableFields.map((field) => [field, body[field].trim()]));
    if (!data.title || data.title.length > 70) return json({ error: 'Title is required and must be 70 characters or fewer.' }, 400);
    if (data.description.length > 320 || data.keywords.length > 500 || data.focus_keyphrase.length > 120) return json({ error: 'Description, keywords, or focus keyphrase is too long.' }, 400);
    if (!['index, follow', 'noindex, follow', 'noindex, nofollow'].includes(data.robots)) return json({ error: 'Choose a valid robots directive.' }, 400);
    if (!['true', 'false'].includes(data.include_in_sitemap)) return json({ error: 'Choose whether to include this page in the sitemap.' }, 400);
    if (!validCanonicalUrl(data.canonical_url) || !validUrl(data.image_url, { allowEmpty: true })) {
      return json({ error: 'Canonical and image URLs must use this site’s origin.' }, 400);
    }
    if (path.startsWith('/blog/')) {
      const post = await env.SEO_DB.prepare('SELECT status FROM blog_posts WHERE slug = ?')
        .bind(path.slice('/blog/'.length)).first();
      if (post?.status === 'draft' && data.robots === 'index, follow') {
        return json({ error: 'Draft posts must remain noindex until they are published.' }, 400);
      }
    }
    await env.SEO_DB.prepare(
      `INSERT INTO seo_pages (path, title, description, canonical_url, image_url, robots, keywords, focus_keyphrase, include_in_sitemap, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(path) DO UPDATE SET title=excluded.title, description=excluded.description,
       canonical_url=excluded.canonical_url, image_url=excluded.image_url, robots=excluded.robots,
       keywords=excluded.keywords, focus_keyphrase=excluded.focus_keyphrase, include_in_sitemap=excluded.include_in_sitemap, updated_at=CURRENT_TIMESTAMP`
    ).bind(path, data.title, data.description, data.canonical_url, data.image_url, data.robots, data.keywords, data.focus_keyphrase, data.include_in_sitemap === 'true' ? 1 : 0).run();
    return json({ path, ...data, include_in_sitemap: data.include_in_sitemap === 'true' ? 1 : 0, updated_at: new Date().toISOString() });
  }

  if (request.method === 'GET' && url.pathname === '/api/admin/blog') {
    const { results } = await env.SEO_DB.prepare(
      `SELECT blog_posts.*, seo_pages.title AS seo_title, seo_pages.description AS seo_description,
       seo_pages.image_url AS seo_image_url, seo_pages.robots AS seo_robots, seo_pages.keywords AS seo_keywords,
       seo_pages.focus_keyphrase AS focus_keyphrase
       FROM blog_posts LEFT JOIN seo_pages ON seo_pages.path = '/blog/' || blog_posts.slug
       ORDER BY blog_posts.date DESC, blog_posts.created_at DESC`
    ).all();
    return json(results.map(normalizePost));
  }

  const blogMatch = url.pathname.match(/^\/api\/admin\/blog(?:\/([a-z0-9-]+))?$/);
  if (request.method === 'POST' && blogMatch && !blogMatch[1]) {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be JSON.' }, 400); }
    const parsed = postFromBody(body);
    if (parsed.error) return json({ error: parsed.error }, 400);
    const { post } = parsed;
    const seoResult = blogSeoFromBody(body, post);
    if (seoResult.error) return json({ error: seoResult.error }, 400);
    const seo = seoResult.seo;
    const path = `/blog/${post.slug}`;
    const exists = await env.SEO_DB.prepare('SELECT slug FROM blog_posts WHERE slug = ?').bind(post.slug).first();
    const redirectExists = await env.SEO_DB.prepare('SELECT old_slug FROM blog_redirects WHERE old_slug = ?').bind(post.slug).first();
    if (exists || redirectExists) return json({ error: 'That slug is already in use.' }, 409);
    await env.SEO_DB.batch([
      env.SEO_DB.prepare('INSERT INTO blog_posts (slug, title, date, excerpt, tags, content, status, featured_image_url, featured_image_alt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(post.slug, post.title, post.date, post.excerpt, JSON.stringify(post.tags), post.content, post.status, post.featured_image_url, post.featured_image_alt),
      env.SEO_DB.prepare(
        `INSERT INTO seo_pages (path, title, description, canonical_url, image_url, robots, keywords, focus_keyphrase)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(path) DO UPDATE SET title=excluded.title, description=excluded.description,
         canonical_url=excluded.canonical_url, image_url=excluded.image_url, robots=excluded.robots,
         keywords=excluded.keywords, focus_keyphrase=excluded.focus_keyphrase, updated_at=CURRENT_TIMESTAMP`
      ).bind(path, seo.title, seo.description, `${SITE_ORIGIN}${path}`, seo.image_url,
        seo.robots, seo.keywords, seo.focus_keyphrase),
    ]);
    return json({ ...post, seo_title: seo.title, seo_description: seo.description, seo_image_url: seo.image_url,
      seo_robots: seo.robots, seo_keywords: seo.keywords, focus_keyphrase: seo.focus_keyphrase }, 201);
  }

  if (request.method === 'PUT' && blogMatch?.[1]) {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'Request body must be JSON.' }, 400); }
    const oldSlug = blogMatch[1];
    const parsed = postFromBody({ ...body, slug: body.slug || oldSlug });
    if (parsed.error) return json({ error: parsed.error }, 400);
    const { post } = parsed;
    const previous = await env.SEO_DB.prepare('SELECT * FROM blog_posts WHERE slug = ?').bind(oldSlug).first();
    if (!previous) return json({ error: 'Post not found.' }, 404);
    const oldPath = `/blog/${oldSlug}`;
    const path = `/blog/${post.slug}`;
    const conflict = post.slug === oldSlug ? null
      : await env.SEO_DB.prepare('SELECT slug FROM blog_posts WHERE slug = ?').bind(post.slug).first();
    const reserved = post.slug === oldSlug ? null
      : await env.SEO_DB.prepare('SELECT old_slug FROM blog_redirects WHERE old_slug = ?').bind(post.slug).first();
    if (conflict || reserved) return json({ error: 'That slug is already in use.' }, 409);
    const oldSeo = await findPage(env, oldPath);
    const targetSeo = post.slug === oldSlug ? null : await findPage(env, path);
    const seo = oldSeo || targetSeo;
    const seoResult = blogSeoFromBody(body, post, seo);
    if (seoResult.error) return json({ error: seoResult.error }, 400);
    const seoFields = seoResult.seo;
    const previousCanonical = oldSeo?.canonical_url;
    const canonicalUrl = previousCanonical === `${SITE_ORIGIN}${oldPath}` || previousCanonical === `${SITE_ORIGIN}${oldPath}/`
      ? `${SITE_ORIGIN}${path}` : (seo?.canonical_url || `${SITE_ORIGIN}${path}`);
    const statements = [
      env.SEO_DB.prepare('UPDATE blog_posts SET slug=?, title=?, date=?, excerpt=?, tags=?, content=?, status=?, featured_image_url=?, featured_image_alt=?, updated_at=CURRENT_TIMESTAMP WHERE slug=?')
        .bind(post.slug, post.title, post.date, post.excerpt, JSON.stringify(post.tags), post.content, post.status, post.featured_image_url, post.featured_image_alt, oldSlug),
      env.SEO_DB.prepare(
        `INSERT INTO seo_pages (path, title, description, canonical_url, image_url, robots, keywords, focus_keyphrase)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(path) DO UPDATE SET title=excluded.title, description=excluded.description,
         canonical_url=excluded.canonical_url, image_url=excluded.image_url, robots=excluded.robots,
         keywords=excluded.keywords, focus_keyphrase=excluded.focus_keyphrase, updated_at=CURRENT_TIMESTAMP`
      ).bind(path, seoFields.title, seoFields.description, canonicalUrl, seoFields.image_url,
        seoFields.robots, seoFields.keywords, seoFields.focus_keyphrase),
    ];
    if (oldPath !== path) {
      statements.push(env.SEO_DB.prepare('DELETE FROM seo_pages WHERE path = ?').bind(oldPath));
      statements.push(env.SEO_DB.prepare('UPDATE blog_redirects SET new_slug = ? WHERE new_slug = ?').bind(post.slug, oldSlug));
      statements.push(env.SEO_DB.prepare('INSERT INTO blog_redirects (old_slug, new_slug) VALUES (?, ?)').bind(oldSlug, post.slug));
    }
    await env.SEO_DB.batch(statements);
    return json({ ...post, seo_title: seoFields.title, seo_description: seoFields.description, seo_image_url: seoFields.image_url,
      seo_robots: seoFields.robots, seo_keywords: seoFields.keywords, focus_keyphrase: seoFields.focus_keyphrase });
  }

  if (request.method === 'DELETE' && blogMatch?.[1]) {
    const path = `/blog/${blogMatch[1]}`;
    const post = await env.SEO_DB.prepare('SELECT slug FROM blog_posts WHERE slug = ?').bind(blogMatch[1]).first();
    if (!post) return json({ error: 'Post not found.' }, 404);
    await env.SEO_DB.batch([
      env.SEO_DB.prepare('DELETE FROM blog_posts WHERE slug = ?').bind(blogMatch[1]),
      env.SEO_DB.prepare('DELETE FROM seo_pages WHERE path = ?').bind(path),
      env.SEO_DB.prepare('DELETE FROM blog_redirects WHERE old_slug = ? OR new_slug = ?').bind(blogMatch[1], blogMatch[1]),
    ]);
    return json({ deleted: blogMatch[1] });
  }

  return json({ error: 'Not found.' }, 404);
}
