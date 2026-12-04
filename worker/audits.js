// SEO audits: rendered-page inspection, crawling and scoring.

import { DEFAULT_ROBOTS, MAX_CRAWL_PAGES, SITE_ORIGIN, issueSeverityWeight } from './config.js';
import { canonicalUrlIsSelf, validUrl } from './http.js';
import { getAssetText, getSettings } from './settings.js';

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

export async function runOnPageAudit(env, auditId) {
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

export async function queueAudit(env, triggerSource) {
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
