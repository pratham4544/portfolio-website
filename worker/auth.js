// Admin authentication: password sessions, rate limiting state and Cloudflare Access.

import { createRemoteJWKSet, jwtVerify } from 'jose';
import { ADMIN_SESSION_SECONDS } from './config.js';
import { base64Url } from './http.js';

const jwksCache = new Map();

export const adminLoginAttempts = new Map();

export async function signAdminSession(secret, expires) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`seo-admin:${expires}`));
  return `${expires}.${base64Url(signature)}`;
}

export function constantTimeEqual(left, right) {
  const a = new TextEncoder().encode(left);
  const b = new TextEncoder().encode(right);
  let difference = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) difference |= (a[i] || 0) ^ (b[i] || 0);
  return difference === 0;
}

export function adminSessionCookie(value, request, maxAge = ADMIN_SESSION_SECONDS) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `seo_admin_session=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export async function hasValidAdminSession(request, secret) {
  if (!secret) return false;
  const cookie = request.headers.get('cookie') || '';
  const value = cookie.split(';').map((part) => part.trim()).find((part) => part.startsWith('seo_admin_session='))?.slice('seo_admin_session='.length);
  const match = value?.match(/^(\d+)\.([A-Za-z0-9_-]+)$/);
  if (!match || Number(match[1]) <= Math.floor(Date.now() / 1000)) return false;
  try { return constantTimeEqual(await signAdminSession(secret, match[1]), value); } catch { return false; }
}

export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  return !origin || origin === new URL(request.url).origin;
}

export async function requireAccess(request, env) {
  if (env.AUTH_PROVIDER === 'ec2-password') return true;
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
