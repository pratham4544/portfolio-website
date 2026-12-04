// Response helpers, escaping and URL validation.

import { SITE_ORIGIN } from './config.js';

export const json = (body, status = 200, extraHeaders = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extraHeaders },
});

export const base64Url = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');

export const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export function validUrl(value, { allowEmpty = false } = {}) {
  if (!value && allowEmpty) return true;
  try {
    const parsed = new URL(value, SITE_ORIGIN);
    return parsed.origin === SITE_ORIGIN && (value.startsWith('/') || value.startsWith(SITE_ORIGIN));
  } catch {
    return false;
  }
}

export function validCanonicalUrl(value) {
  if (!validUrl(value) || !value.startsWith(SITE_ORIGIN)) return false;
  try {
    const parsed = new URL(value);
    return !parsed.search && !parsed.hash;
  } catch { return false; }
}

export function canonicalUrlIsSelf(path, canonicalUrl) {
  try {
    const parsed = new URL(canonicalUrl);
    const expectedPath = path === '/' ? '/' : path.replace(/\/$/, '');
    return parsed.origin === SITE_ORIGIN && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  } catch { return false; }
}

export const escapeXml = (value) => String(value).replace(/[<>&'\"]/g, (character) => ({
  '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
}[character]));
