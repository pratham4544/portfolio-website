// Blog post parsing and validation.

import { BLOG_IMAGE, defaultSeoTitle } from './config.js';
import { validUrl } from './http.js';

export function normalizePost(row) {
  if (!row) return row;
  let tags = [];
  try { tags = JSON.parse(row.tags || '[]'); } catch { tags = []; }
  return { ...row, tags, content: (row.content || '').replace(/\\n/g, '\n') };
}

export function postFromBody(body) {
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

export function blogSeoFromBody(body, post, previousSeo = null) {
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
