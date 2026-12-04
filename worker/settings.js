// Page SEO records, site settings and Google tag injection.

import { escapeHtml } from './http.js';

export async function findPage(env, path) {
  return env.SEO_DB.prepare('SELECT * FROM seo_pages WHERE path = ?').bind(path).first();
}

export async function getSettings(env) {
  try {
    const { results } = await env.SEO_DB.prepare('SELECT setting_key, setting_value FROM site_settings').all();
    return Object.fromEntries(results.map(({ setting_key, setting_value }) => [setting_key, setting_value]));
  } catch { return {}; }
}

export async function getAssetText(env, path, fallback) {
  try {
    const response = await env.ASSETS.fetch(new Request(`https://assets.local${path}`));
    return response.ok ? response.text() : fallback;
  } catch { return fallback; }
}

export async function saveSettings(env, values) {
  await env.SEO_DB.batch(Object.entries(values).map(([key, value]) => env.SEO_DB.prepare(
    `INSERT INTO site_settings (setting_key, setting_value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)
     ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=CURRENT_TIMESTAMP`
  ).bind(key, value)));
}

export function validGoogleSettings(settings) {
  const tag = settings.google_tag_id || '';
  const manager = settings.google_tag_manager_id || '';
  const verification = settings.google_site_verification || '';
  return (!tag || /^(G-[A-Z0-9]+|AW-[0-9]+|DC-[0-9]+|GT-[A-Z0-9]+)$/.test(tag))
    && (!manager || /^GTM-[A-Z0-9]+$/.test(manager))
    && (!tag || !manager)
    && (!verification || /^[A-Za-z0-9_-]{8,200}$/.test(verification));
}

export function injectGoogle(html, settings) {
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
