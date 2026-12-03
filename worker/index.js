import { createRemoteJWKSet, jwtVerify } from 'jose';

const SITE_ORIGIN = 'https://www.prathameshshete.in';
const BLOG_IMAGE = `${SITE_ORIGIN}/programmer.png`;
const jwksCache = new Map();
const adminLoginAttempts = new Map();
const ADMIN_SESSION_SECONDS = 12 * 60 * 60;
const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;
const ADMIN_LOGIN_MAX_ATTEMPTS = 5;
const editableFields = ['title', 'description', 'canonical_url', 'image_url', 'robots', 'keywords', 'focus_keyphrase', 'include_in_sitemap'];
const DEFAULT_ROBOTS = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
const DEFAULT_LLMS = `# Prathamesh Shete — AI/ML Engineer\n\n> AI/ML Engineer and Full-Stack Developer based in Pune, India. Open to full-time AI/ML Engineering opportunities.\n\nPrathamesh Shete builds practical AI products and production software. His work focuses on large language models, retrieval-augmented generation (RAG), AI evaluation, interview automation, and full-stack applications. He has a background in Electrical Engineering and works across Python, FastAPI, LangChain, React, Docker, and cloud infrastructure.\n\n## Hiring and contact\n- Availability: Open to full-time AI/ML Engineering roles.\n- Email: prathameshshete609@gmail.com\n- LinkedIn: https://linkedin.com/in/prathameshshete\n- GitHub: https://github.com/pratham4544\n- Location: Pune, Maharashtra, India\n- Resume: ${SITE_ORIGIN}/resume.pdf\n\n## Selected projects\n- AIETA AI Interviewer: https://github.com/pratham4544/AI_Interviewer_App\n- RAG Evaluator: https://github.com/pratham4544/RAG-Evaluator — ${SITE_ORIGIN.replace('www.', '')}/blog/measuring-rag-pipeline-quality-with-ragas\n- Vaishali AI Hiring Platform: https://screener.prathameshshete.in\n- Interview Platform: https://interview.prathameshshete.in\n- Chat with Bhagavad Gita: https://github.com/pratham4544/chat-with-gita\n\n## Portfolio pages\n- Portfolio, experience, skills, projects, and contact: ${SITE_ORIGIN}/\n- Projects: ${SITE_ORIGIN}/#featured-projects\n- Skills: ${SITE_ORIGIN}/#skills\n- Blog: ${SITE_ORIGIN}/blog\n- Certificates: ${SITE_ORIGIN}/certificates\n- Social profiles: ${SITE_ORIGIN}/social\n- Sitemap: ${SITE_ORIGIN}/sitemap.xml\n`;

const defaultSeoTitle = (title) => `${title.slice(0, 40).trim()} | Prathamesh Shete`;

const json = (body, status = 200, extraHeaders = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders },
});

const base64Url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');

async function signAdminSession(secret, expires) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`seo-admin:${expires}`));
  return `${expires}.${base64Url(signature)}`;
}

function constantTimeEqual(left, right) {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) difference |= (a[i] || 0) ^ (b[i] || 0);
  return difference === 0;
}

function adminSessionCookie(value, request, maxAge = ADMIN_SESSION_SECONDS) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `seo_admin_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

async function hasValidAdminSession(request, secret) {
  if (!secret) return false;
  const cookie = request.headers.get('cookie') || '';
  const value = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('seo_admin_session='))?.slice('seo_admin_session='.length);
  const match = value?.match(/^(\d+)\.([A-Za-z0-9_-]+)$/);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  try { return constantTimeEqual(await signAdminSession(secret, match[1]), value); } catch { return false; }
}

function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

async function findPage(env, path) {
  return env.SEO_DB.prepare('SELECT * FROM seo_pages WHERE path = ?').bind(path).first();
}

async function getSettings(env) {
  try {
    const { results } = await env.SEO_DB.prepare('SELECT setting_key, setting_value FROM site_settings').all();
    return Object.fromEntries(results.map(({ setting_key, setting_value }) => [setting_key, setting_value]));
  } catch { return {}; }
}

async function getAssetText(env, path, fallback) {
  try {
    const response = await env.ASSETS.fetch(new Request(`https://assets.local${path}`));
    return response.ok ? response.text() : fallback;
  } catch { return fallback; }
}

async function saveSettings(env, values) {
  await env.SEO_DB.batch(Object.entries(values).map(([key, value]) => env.SEO_DB.prepare(
    `INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=CURRENT_TIMESTAMP`
  ).bind(key, value)));
}

const issueSeverityWeight = { critical: 30, high: 20, medium: 10, low: 4 };
const MAX_CRAWL_PAGES = 30;

function htmlAttribute(tag, name) {
  const match = tag.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}

function inspectRenderedHtml(html, path) {
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]*>/g, '').trim() || '';
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => tag);
  const meta = (name) => htmlAttribute(metas.find((tag) => htmlAttribute(tag, 'name').toLowerCase() === name) || '', 'content');
  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => tag).find((tag) => htmlAttribute(tag, 'rel').toLowerCase().split(/\s+/).includes('canonical'));
  const canonical = htmlAttribute(canonicalTag || '', 'href');
  const h1Count = [...html.matchAll(/<h1\b/gi)].length;
  const imageTags = [...html.matchAll(/<img\b[^>]*>/gi)].map(([tag]) => tag);
  const missingImageAlt = imageTags.filter((tag) => !/(?:^|\s)alt\s*=/i.test(tag)).length;
  const internalLinks = new Set();
  for (const [anchorTag] of html.matchAll(/<a\b[^>]*>/gi)) {
    const href = htmlAttribute(anchorTag, 'href');
    if (!href || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) continue;
    try {
      const target = new URL(href, `${SITE_ORIGIN}${path}`);
      if (target.origin !== SITE_ORIGIN) continue;
      const normalized = target.pathname === '/' ? '/' : target.pathname.replace(/\/$/, '');
      if (normalized.startsWith('/admin') || normalized.startsWith('/api') || /\.[a-z0-9]{2,5}$/i.test(normalized)) continue;
      internalLinks.add(normalized);
    } catch { /* Ignore malformed page links. */ }
  }
  const h1 = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => match[1].replace(/<[^>]*>/g, '').trim());
  const bodyText = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1]?.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() || '';
  return {
    title,
    description: meta('description'),
    robots: meta('robots'),
    canonical_url: canonical,
    h1_count: h1Count,
    h1_text: h1.slice(0, 3),
    image_count: imageTags.length,
    images_missing_alt: missingImageAlt,
    internal_links: [...internalLinks],
    not_found: h1.some((text) => ['page not found', 'post not found'].includes(text.toLowerCase())),
    body_text_sample: bodyText.slice(0, 240),
  };
}

function robotsPolicy(path, robotsText) {
  const groups = [];
  let group = null;
  for (const rawLine of String(robotsText || '').split(/\r?\n/)) {
    const line = rawLine.split('#', 1)[0].trim();
    if (!line) continue;
    const separator = line.indexOf(':');
    if (separator < 0) continue;
    const key = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    if (key === 'user-agent') {
      if (!group || group.hasRules) {
        group = { agents: [], rules: [], hasRules: false };
        groups.push(group);
      }
      group.agents.push(value.toLowerCase());
    } else if (group && ['allow', 'disallow', 'crawl-delay'].includes(key)) {
      group.hasRules = true;
      group.rules.push({ key, value });
    }
  }
  const specific = groups.filter((entry) => entry.agents.includes('prathamseostudio'));
  const wildcard = groups.filter((entry) => entry.agents.includes('*'));
  const matching = specific.length ? specific : wildcard;
  const rules = matching.flatMap((entry) => entry.rules);
  const pathRules = rules.filter((rule) => ['allow', 'disallow'].includes(rule.key) && rule.value).map((rule) => {
    const matchEnd = rule.value.endsWith('$');
    const expression = rule.value.slice(0, matchEnd ? -1 : undefined).split('*')
      .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*');
    return { ...rule, specificity: rule.value.replace(/[*$]/g, '').length, expression: new RegExp(`^${expression}${matchEnd ? '$' : ''}`) };
  });
  const matchingRules = pathRules.filter((rule) => rule.expression.test(path));
  matchingRules.sort((left, right) => right.specificity - left.specificity);
  const bestLength = matchingRules[0]?.specificity;
  const bestRules = matchingRules.filter((rule) => rule.specificity === bestLength);
  const blocked = bestRules.length > 0 && !bestRules.some((rule) => rule.key === 'allow');
  const crawlDelay = Number(rules.find((rule) => rule.key === 'crawl-delay')?.value || 0);
  return { allowed: !blocked, delayMs: Number.isFinite(crawlDelay) && crawlDelay > 0 ? crawlDelay * 1000 : 0 };
}

async function fetchRenderedPage(env, path) {
  if (!env.BROWSER) throw new Error('Cloudflare Browser Run binding is unavailable.');
  const response = await env.BROWSER.quickAction('content', {
    url: `${SITE_ORIGIN}${path}`,
    userAgent: 'PrathamSEOStudio/1.0',
    gotoOptions: { waitUntil: 'networkidle2', timeout: 25000 },
    rejectResourceTypes: ['image', 'media', 'font'],
  });
  if (!response.ok) throw new Error(`Browser Run returned ${response.status}.`);
  const html = await response.text();
  if (!html || html.length > 2_000_000) throw new Error('Rendered page was empty or exceeded the 2 MB audit limit.');
  return inspectRenderedHtml(html, path);
}

function buildPageIssues(page, allPages, blogPost, rendered = null, renderError = '', isOrphan = false, blockedByRobots = false) {
  const issues = [];
  const add = (code, severity, title, description, recommendation) => issues.push({
    code, severity, title, description, recommendation, page_path: page.path,
  });
  const seoTitle = String(rendered ? rendered.title : page.title || '').trim();
  const description = String(rendered ? rendered.description : page.description || '').trim();
  const canonical = String(rendered ? rendered.canonical_url : page.canonical_url || '').trim();
  if (!seoTitle) add('missing_title', 'critical', 'SEO title is missing', 'Search engines and visitors need a descriptive page title.', 'Add a clear, unique title that describes this page.');
  else if (seoTitle.length > 60) add('long_title', 'low', 'SEO title may be truncated', `The title is ${seoTitle.length} characters.`, 'Consider shortening it while keeping the page topic clear.');
  if (!description) add('missing_description', 'high', 'Meta description is missing', 'Search engines may create their own result snippet.', 'Write a concise summary that matches the page content.');
  else if (description.length > 160) add('long_description', 'low', 'Meta description may be truncated', `The description is ${description.length} characters.`, 'Consider shortening the summary while preserving its useful details.');
  if (!canonical) add('missing_canonical', 'high', 'Canonical URL is missing', 'A canonical URL identifies the preferred version of this page.', 'Set the canonical URL to the preferred public address.');
  else if (!validUrl(canonical)) add('external_canonical', 'high', 'Canonical URL points outside this site', 'The configured canonical is not on the portfolio domain.', 'Review the canonical URL and use the intended preferred page.');
  else if (!canonicalUrlIsSelf(page.path, canonical)) add('nonself_canonical', 'medium', 'Canonical points to a different URL', `The canonical for ${page.path} does not point to this exact URL.`, 'If this page is unique, set its canonical to its own clean URL. Otherwise keep it out of the sitemap.');
  if (page.robots?.startsWith('noindex') && Number(page.include_in_sitemap) === 1) {
    add('noindex_sitemap_setting', 'medium', 'Sitemap inclusion conflicts with noindex', 'This page is configured as noindex while its sitemap toggle is enabled.', 'Disable sitemap inclusion or change the robots directive if the page should be indexed.');
  }
  const sameTitle = allPages.filter((candidate) => candidate.path !== page.path && candidate.title?.trim() === seoTitle && seoTitle);
  if (sameTitle.length) add('duplicate_title', 'medium', 'SEO title is duplicated', `The same title is also used by ${sameTitle.map((entry) => entry.path).join(', ')}.`, 'Give each indexable page a title that reflects its own content.');
  const sameDescription = allPages.filter((candidate) => candidate.path !== page.path && candidate.description?.trim() === description && description);
  if (sameDescription.length) add('duplicate_description', 'low', 'Meta description is duplicated', `The same description is also used by ${sameDescription.map((entry) => entry.path).join(', ')}.`, 'Write a page-specific summary for this page.');
  if (blogPost) {
    const words = String(blogPost.content || '').replace(/!\[[^\]]*\]\([^)]*\)|\[[^\]]*\]\([^)]*\)|[#*_`>~-]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
    if (words < 300) add('short_blog_content', 'low', 'Blog post is relatively short', `The post contains about ${words} words. This is a review cue, not a ranking rule.`, 'Check whether the article fully answers its reader’s question; do not add filler to reach a word count.');
  }
  if (rendered) {
    if (rendered.not_found) add('rendered_not_found', 'high', 'Internal page renders a not-found screen', 'The browser-rendered page shows the site’s not-found heading.', 'Fix the destination or remove/update the internal link that points here.');
    if (rendered.h1_count === 0) add('missing_h1', 'medium', 'Rendered page has no H1 heading', 'The browser-rendered document contains no primary heading.', 'Add one visible H1 that describes the page content.');
    if (rendered.h1_count > 1) add('multiple_h1', 'low', 'Rendered page has multiple H1 headings', `The browser-rendered document contains ${rendered.h1_count} H1 headings.`, 'Review heading hierarchy so the main topic is clear.');
    if (rendered.images_missing_alt > 0) add('missing_image_alt', 'medium', 'Rendered images are missing alt attributes', `${rendered.images_missing_alt} of ${rendered.image_count} images have no alt attribute.`, 'Add concise alt text for informative images; use an empty alt value for decorative images.');
  }
  if (isOrphan) add('orphan_sitemap_page', 'medium', 'Page is in the sitemap but not linked from the homepage', 'The crawler did not discover an internal link path from the homepage to this indexable page.', 'Add a useful internal link from a relevant page, or remove the URL from the sitemap if it should not be indexed.');
  if (blockedByRobots) add('robots_blocked', 'low', 'Page was excluded by robots.txt', 'The configured robots.txt rules disallow the Pratham SEO Studio crawler from visiting this path.', 'Review robots.txt if this public page should be included in audits.');
  if (renderError) add('render_failed', 'medium', 'JavaScript rendering failed', renderError, 'Check Browser Run availability, site bot rules, and the page load timeout, then run the audit again.');
  const score = Math.max(0, 100 - issues.reduce((sum, issue) => sum + issueSeverityWeight[issue.severity], 0));
  return { issues, score, details: { title: seoTitle, description, canonical_url: canonical, robots: rendered?.robots || page.robots, rendered: Boolean(rendered), crawl: rendered ? { h1_count: rendered.h1_count, h1_text: rendered.h1_text, image_count: rendered.image_count, images_missing_alt: rendered.images_missing_alt, internal_links: rendered.internal_links, not_found: rendered.not_found, body_text_sample: rendered.body_text_sample } : null, render_error: renderError || null, issue_count: issues.length } };
}

async function runOnPageAudit(env, auditId) {
  try {
    await env.SEO_DB.prepare("UPDATE seo_audits SET status='running', started_at=CURRENT_TIMESTAMP WHERE id=?").bind(auditId).run();
    const { results: pages } = await env.SEO_DB.prepare('SELECT * FROM seo_pages ORDER BY path').all();
    const { results: posts } = await env.SEO_DB.prepare('SELECT slug, status, content FROM blog_posts').all();
    const postsByPath = new Map(posts.map((post) => [`/blog/${post.slug}`, post]));
    const pageByPath = new Map(pages.map((page) => [page.path, page]));
    const settings = await getSettings(env);
    const robotsText = settings.robots_txt || await getAssetText(env, '/robots.txt', DEFAULT_ROBOTS);
    const crawlQueue = ['/'];
    const renderedByPath = new Map();
    const renderErrors = new Map();
    const robotsBlockedPaths = new Set();
    const visited = new Set();
    const crawlStartedAt = Date.now();
    let lastRenderedAt = 0;
    const crawlQueueAdd = (path) => { if (!visited.has(path) && !crawlQueue.includes(path)) crawlQueue.push(path); };
    const crawlQueuedPages = async () => {
      while (crawlQueue.length && visited.size < MAX_CRAWL_PAGES) {
        const path = crawlQueue.shift();
        if (visited.has(path) || !path.startsWith('/') || path.length > 300 || path.startsWith('//') || path.startsWith('/admin') || path.startsWith('/api')) continue;
        const policy = robotsPolicy(path, robotsText);
        if (!policy.allowed) {
          visited.add(path);
          robotsBlockedPaths.add(path);
          continue;
        }
        if (lastRenderedAt && policy.delayMs) {
          const waitMs = Math.max(0, policy.delayMs - (Date.now() - lastRenderedAt));
          if (Date.now() + waitMs - crawlStartedAt > 8 * 60 * 1000) {
            crawlQueue.unshift(path);
            break;
          }
          if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
        }
        lastRenderedAt = Date.now();
        visited.add(path);
        try {
          const rendered = await fetchRenderedPage(env, path);
          renderedByPath.set(path, rendered);
          for (const link of rendered.internal_links) crawlQueueAdd(link);
        } catch (error) {
          console.error(`Could not render ${path} during SEO audit`, error);
          renderErrors.set(path, String(error?.message || 'Browser rendering failed.').slice(0, 300));
        }
      }
    };
    await crawlQueuedPages();
    const homepageCrawlComplete = crawlQueue.length === 0;
    const homepageReachable = new Set(visited);
    for (const page of pages) {
      if (postsByPath.get(page.path)?.status === 'draft') continue;
      crawlQueueAdd(page.path);
    }
    await crawlQueuedPages();
    const orphanPaths = new Set(homepageCrawlComplete
      ? pages.filter((page) => Number(page.include_in_sitemap) === 1 && !page.robots?.startsWith('noindex') && !homepageReachable.has(page.path)).map((page) => page.path)
      : []);
    const crawlPaths = [...new Set([...pages.filter((page) => postsByPath.get(page.path)?.status !== 'draft').map((page) => page.path), ...renderedByPath.keys(), ...renderErrors.keys()])];
    const effectivePages = crawlPaths.map((path) => {
      const stored = pageByPath.get(path) || { path, include_in_sitemap: 0, robots: 'index, follow' };
      const rendered = renderedByPath.get(path);
      return { ...stored, title: rendered ? rendered.title : stored.title || '', description: rendered ? rendered.description : stored.description || '' };
    });
    const results = crawlPaths.map((path) => {
      const page = pageByPath.get(path) || { path, include_in_sitemap: 0, robots: renderedByPath.get(path)?.robots || 'index, follow', canonical_url: renderedByPath.get(path)?.canonical_url || `${SITE_ORIGIN}${path}` };
      return { page, ...buildPageIssues(page, effectivePages, postsByPath.get(path), renderedByPath.get(path), renderErrors.get(path) || '', orphanPaths.has(path), robotsBlockedPaths.has(path)) };
    });
    const issues = results.flatMap((result) => result.issues);
    const score = results.length ? Math.round(results.reduce((total, result) => total + result.score, 0) / results.length) : 100;
    const counts = issues.reduce((all, issue) => ({ ...all, [issue.severity]: (all[issue.severity] || 0) + 1 }), {});
    const statements = results.map((result) => env.SEO_DB.prepare(
      'INSERT INTO seo_audit_results (audit_id, page_path, seo_score, issue_count, details_json) VALUES (?, ?, ?, ?, ?)'
    ).bind(auditId, result.page.path, result.score, result.issues.length, JSON.stringify({ ...result.details, issues: result.issues })));
    for (const issue of issues) {
      const issueKey = `${issue.code}:${issue.page_path}`;
      statements.push(env.SEO_DB.prepare(
        `INSERT INTO seo_issues (id, issue_key, page_path, severity, title, description, recommendation, status, last_audit_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?)
         ON CONFLICT(issue_key) DO UPDATE SET severity=excluded.severity, title=excluded.title,
         description=excluded.description, recommendation=excluded.recommendation,
         status=CASE WHEN seo_issues.status='ignored' THEN 'ignored' ELSE 'open' END,
         last_seen_at=CURRENT_TIMESTAMP, resolved_at=NULL, last_audit_id=excluded.last_audit_id`
      ).bind(crypto.randomUUID(), issueKey, issue.page_path, issue.severity, issue.title, issue.description, issue.recommendation, auditId));
    }
    if (statements.length) {
      for (let offset = 0; offset < statements.length; offset += 80) await env.SEO_DB.batch(statements.slice(offset, offset + 80));
    }
    await env.SEO_DB.prepare("UPDATE seo_issues SET status='resolved', resolved_at=CURRENT_TIMESTAMP WHERE status='open' AND last_audit_id != ?")
      .bind(auditId).run();
    const summary = {
      severity_counts: counts,
      issue_count: issues.length,
      pages_with_issues: results.filter((result) => result.issues.length).length,
      pages_rendered: renderedByPath.size,
      render_failures: renderErrors.size,
      crawl_limit_reached: crawlQueue.length > 0,
    };
    await env.SEO_DB.prepare(
      `UPDATE seo_audits SET status='completed', total_pages=?, healthy_pages=?, issue_count=?, seo_score=?, summary_json=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).bind(results.length, results.filter((result) => !result.issues.length).length, issues.length, score, JSON.stringify(summary), auditId).run();
  } catch (error) {
    console.error(`SEO audit ${auditId} failed`, error);
    await env.SEO_DB.prepare("UPDATE seo_audits SET status='failed', summary_json=?, completed_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(JSON.stringify({ error: 'Audit failed. Check Worker logs and D1 availability.' }), auditId).run();
  }
}

async function queueAudit(env, triggerSource) {
  const id = crypto.randomUUID();
  await env.SEO_DB.prepare("INSERT INTO seo_audits (id, trigger_source, status) VALUES (?, ?, 'queued')").bind(id, triggerSource).run();
  try {
    await env.SEO_AUDIT_QUEUE.send({ auditId: id });
  } catch (error) {
    await env.SEO_DB.prepare("UPDATE seo_audits SET status='failed', summary_json=?, completed_at=CURRENT_TIMESTAMP WHERE id=?")
      .bind(JSON.stringify({ error: 'Could not enqueue the audit. Check the SEO_AUDIT_QUEUE binding.' }), id).run();
    throw error;
  }
  return id;
}

function validGoogleSettings(settings) {
  const tag = settings.google_tag_id || '';
  const manager = settings.google_tag_manager_id || '';
  const verification = settings.google_site_verification || '';
  return (!tag || /^(G-[A-Z0-9]+|AW-[0-9]+|DC-[0-9]+|GT-[A-Z0-9]+)$/.test(tag))
    && (!manager || /^GTM-[A-Z0-9]+$/.test(manager))
    && (!tag || !manager)
    && (!verification || /^[A-Za-z0-9_-]{8,200}$/.test(verification));
}

function injectGoogle(html, settings) {
  const additions = [];
  if (settings.google_site_verification) additions.push(`<meta name="google-site-verification" content="${escapeHtml(settings.google_site_verification)}" />`);
  if (settings.google_tag_id) {
    const id = encodeURIComponent(settings.google_tag_id);
    additions.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${id}');</script>`);
  } else if (settings.google_tag_manager_id) {
    const id = settings.google_tag_manager_id;
    additions.push(`<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');</script>`);
    html = html.replace(/<body([^>]*)>/i, `<body$1><noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${id}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`);
  }
  if (additions.length) html = html.replace('</head>', `${additions.join('\n')}\n</head>`);
  return html;
}

function normalizePost(row) {
  if (!row) return row;
  let tags = [];
  try { tags = JSON.parse(row.tags || '[]'); } catch { tags = []; }
  return { ...row, tags, content: (row.content || '').replace(/\\n/g, '\n') };
}

function postFromBody(body) {
  if (!body || typeof body !== 'object') return { error: 'Post data must be an object.' };
  const post = {
    slug: String(body.slug || '').trim().toLowerCase(),
    title: String(body.title || '').trim(),
    date: String(body.date || '').trim(),
    excerpt: String(body.excerpt || '').trim(),
    tags: Array.isArray(body.tags) ? body.tags.map((tag) => String(tag).trim()).filter(Boolean) : null,
    content: String(body.content || '').trim(),
    status: String(body.status || 'draft'),
    featured_image_url: String(body.featured_image_url || '').trim(),
    featured_image_alt: String(body.featured_image_alt || '').trim(),
  };
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)) return { error: 'Use a URL-safe slug with lowercase letters, numbers, and hyphens.' };
  if (!post.title || post.title.length > 160) return { error: 'Title is required and must be 160 characters or fewer.' };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) return { error: 'Enter a valid publication date.' };
  const parsedDate = new Date(`${post.date}T00:00:00.000Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== post.date) return { error: 'Enter a valid publication date.' };
  if (!post.excerpt || post.excerpt.length > 400) return { error: 'Excerpt is required and must be 400 characters or fewer.' };
  if (!post.tags || post.tags.length > 12 || post.tags.some((tag) => tag.length > 40)) return { error: 'Add up to 12 tags, each no longer than 40 characters.' };
  if (!post.content || post.content.length > 100000) return { error: 'Article content is required and must be under 100,000 characters.' };
  if (!['draft', 'published'].includes(post.status)) return { error: 'Choose draft or published status.' };
  if (!validUrl(post.featured_image_url, { allowEmpty: true })) return { error: 'Featured image URL must use this site’s origin.' };
  if (post.featured_image_alt.length > 250) return { error: 'Featured image alt text must be 250 characters or fewer.' };
  if (post.featured_image_url && !post.featured_image_alt) post.featured_image_alt = post.title;
  return { post };
}

function blogSeoFromBody(body, post, previousSeo = null) {
  const seo = {
    title: String(body.seo_title ?? previousSeo?.title ?? defaultSeoTitle(post.title)).trim(),
    description: String(body.seo_description ?? previousSeo?.description ?? post.excerpt).trim(),
    image_url: String(body.seo_image_url ?? previousSeo?.image_url ?? BLOG_IMAGE).trim(),
    robots: String(body.seo_robots ?? previousSeo?.robots ?? 'index, follow').trim(),
    keywords: String(body.seo_keywords ?? previousSeo?.keywords ?? post.tags.join(', ')).trim(),
    focus_keyphrase: String(body.focus_keyphrase ?? previousSeo?.focus_keyphrase ?? '').trim(),
  };
  if (!seo.title || seo.title.length > 70) return { error: 'SEO title is required and must be 70 characters or fewer.' };
  if (seo.description.length > 320 || seo.keywords.length > 500 || seo.focus_keyphrase.length > 120) {
    return { error: 'SEO description, keywords, or focus keyphrase is too long.' };
  }
  if (!validUrl(seo.image_url, { allowEmpty: true })) return { error: 'Social image URL must use this site’s origin.' };
  if (!['index, follow', 'noindex, follow', 'noindex, nofollow'].includes(seo.robots)) return { error: 'Choose a valid robots directive.' };
  if (post.status === 'draft') seo.robots = 'noindex, nofollow';
  return { seo };
}

async function requireAccess(request, env) {
  if (env.ENVIRONMENT === 'development') return true;
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || env.ACCESS_AUD.startsWith('replace-')) return false;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return false;
  try {
    let jwks = jwksCache.get(env.ACCESS_TEAM_DOMAIN);
    if (!jwks) {
      jwks = createRemoteJWKSet(new URL(`${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`));
      jwksCache.set(env.ACCESS_TEAM_DOMAIN, jwks);
    }
    await jwtVerify(token, jwks, { issuer: env.ACCESS_TEAM_DOMAIN, audience: env.ACCESS_AUD });
    return true;
  } catch {
    return false;
  }
}

function validUrl(value, { allowEmpty = false } = {}) {
  if (!value && allowEmpty) return true;
  try {
    const parsed = new URL(value, SITE_ORIGIN);
    return parsed.origin === SITE_ORIGIN && (value.startsWith('/') || value.startsWith(SITE_ORIGIN));
  } catch {
    return false;
  }
}

function validCanonicalUrl(value) {
  if (!validUrl(value) || !value.startsWith(SITE_ORIGIN)) return false;
  try {
    const parsed = new URL(value);
    return !parsed.search && !parsed.hash;
  } catch { return false; }
}

function canonicalUrlIsSelf(path, canonicalUrl) {
  try {
    const parsed = new URL(canonicalUrl);
    const expectedPath = path === '/' ? '/' : path.replace(/\/$/, '');
    return parsed.origin === SITE_ORIGIN && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  } catch { return false; }
}

async function handleAdminApi(request, env, url) {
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

function metaTag(html, pattern, replacement) {
  return pattern.test(html) ? html.replace(pattern, replacement) : html.replace('</head>', `${replacement}\n</head>`);
}

const escapeXml = (value) => String(value).replace(/[<>&'\"]/g, (character) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
}[character]));

async function renderSitemap(env, request) {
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

async function renderNotFound(request, env, url) {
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

async function renderPage(request, env, url) {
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
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      headers.delete('content-encoding');
      headers.delete('etag');
      return new Response(injectGoogle(html, settings), { status: response.status, headers });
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
    : escapeHtml(page.robots);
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
        author: { '@type': 'Person', name: 'Prathamesh Shete', url: SITE_ORIGIN },
        mainEntityOfPage: { '@type': 'WebPage', '@id': page.canonical_url },
      }).replace(/</g, '\\u003c');
      html = html.replace('</head>', `<script type="application/ld+json">${schema}</script>\n</head>`);
    }
  }
  if (!url.pathname.startsWith('/admin')) html = injectGoogle(html, settings);
  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  headers.delete('etag');
  headers.set('cache-control', 'no-cache');
  if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) headers.set('x-robots-tag', 'noindex, nofollow');
  return new Response(html, { status: response.status, headers });
}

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
