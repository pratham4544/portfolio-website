import Database from 'better-sqlite3';
import cron from 'node-cron';
import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.js';
import { runOnPageAudit } from '../worker/audits.js';
import { SITE_ORIGIN } from '../worker/config.js';
import { SqliteD1 } from './sqlite-d1.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const buildDirectory = path.join(root, 'build');
const databasePath = path.resolve(process.env.DATABASE_PATH || path.join(root, 'data', 'portfolio.sqlite'));
const mediaDirectory = path.resolve(process.env.MEDIA_DIRECTORY || path.join(root, 'data', 'media'));
const publicOrigin = new URL(process.env.PUBLIC_ORIGIN || SITE_ORIGIN).origin;
const adminPassword = process.env.ADMIN_PASSWORD || '';
const port = Number(process.env.PORT || 8787);
const host = process.env.HOST || '127.0.0.1';
const maxRequestBytes = 6 * 1024 * 1024;

if (!adminPassword) throw new Error('Set ADMIN_PASSWORD before starting the EC2 server.');
if (process.env.NODE_ENV === 'production' && adminPassword.length < 16) {
  throw new Error('In production, ADMIN_PASSWORD must be at least 16 characters long.');
}

await mkdir(path.dirname(databasePath), { recursive: true });
await mkdir(mediaDirectory, { recursive: true });
const database = new Database(databasePath);
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');
database.pragma('busy_timeout = 5000');

const safeMediaPath = (key) => {
  if (!/^blog\/[a-f0-9-]+\.(jpg|png|webp|avif|gif)$/i.test(key)) return null;
  const destination = path.resolve(mediaDirectory, key);
  return destination.startsWith(`${mediaDirectory}${path.sep}`) ? destination : null;
};

const assets = {
  async fetch(request) {
    const url = new URL(request.url);
    let relativePath;
    try {
      relativePath = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    } catch {
      return new Response('Not found', { status: 404 });
    }

    const requestedPath = path.resolve(buildDirectory, relativePath || 'index.html');
    const inBuildDirectory = requestedPath === buildDirectory || requestedPath.startsWith(`${buildDirectory}${path.sep}`);
    let filePath = inBuildDirectory ? requestedPath : path.join(buildDirectory, 'index.html');
    let fileInfo;
    try {
      fileInfo = await stat(filePath);
      if (!fileInfo.isFile()) throw new Error('Not a file');
    } catch {
      if (path.extname(url.pathname)) return new Response('Not found', { status: 404 });
      filePath = path.join(buildDirectory, 'index.html');
      try {
        fileInfo = await stat(filePath);
      } catch {
        return new Response('Build not found. Run npm run build.', { status: 503 });
      }
    }

    const contentTypes = {
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.ico': 'image/x-icon',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.js': 'text/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.svg': 'image/svg+xml',
      '.txt': 'text/plain; charset=utf-8',
      '.webp': 'image/webp',
      '.xml': 'application/xml; charset=utf-8',
    };
    const headers = {
      'content-type': contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'content-length': String(fileInfo.size),
      'x-content-type-options': 'nosniff',
    };
    if (request.method === 'HEAD') return new Response(null, { headers });
    return new Response(Readable.toWeb(createReadStream(filePath)), { headers });
  },
};

const blogMedia = {
  async put(key, stream, options = {}) {
    const filePath = safeMediaPath(key);
    if (!filePath) throw new Error('Invalid blog media path.');
    await mkdir(path.dirname(filePath), { recursive: true });
    const content = await new Response(stream).arrayBuffer();
    await writeFile(filePath, new Uint8Array(content), { flag: 'wx' });
    return { key };
  },

  async get(key) {
    const filePath = safeMediaPath(key);
    if (!filePath) return null;
    let fileInfo;
    try {
      fileInfo = await stat(filePath);
    } catch (error) {
      if (error.code === 'ENOENT') return null;
      throw error;
    }

    const digest = createHash('sha256').update(await readFile(filePath)).digest('hex');
    const extension = path.extname(filePath).toLowerCase();
    const contentTypes = { '.avif': 'image/avif', '.gif': 'image/gif', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
    return {
      body: Readable.toWeb(createReadStream(filePath)),
      httpEtag: `"${digest}"`,
      writeHttpMetadata(headers) {
        headers.set('content-type', contentTypes[extension] || 'application/octet-stream');
        headers.set('content-length', String(fileInfo.size));
      },
    };
  },
};

const db = new SqliteD1(database);
const env = {
  ADMIN_PASSWORD: adminPassword,
  AUTH_PROVIDER: 'ec2-password',
  BLOG_MEDIA: blogMedia,
  ENVIRONMENT: process.env.NODE_ENV === 'production' ? 'production' : 'development',
  PUBLIC_ORIGIN: publicOrigin,
  SEO_AUDIT_QUEUE: {
    async send(message) {
      scheduleAudit(message.auditId);
    },
  },
  SEO_DB: db,
  SITE_ORIGIN: publicOrigin,
  ASSETS: assets,
  BROWSER: {
    async quickAction(action, options) {
      if (action !== 'content') throw new Error(`Unsupported browser action: ${action}`);
      const browser = await getBrowser();
      const page = await browser.newPage({ userAgent: options.userAgent });
      try {
        await page.route('**/*', (route) => (
          ['image', 'media', 'font'].includes(route.request().resourceType()) ? route.abort() : route.continue()
        ));
        const response = await page.goto(options.url, {
          waitUntil: options.gotoOptions?.waitUntil === 'networkidle2' ? 'networkidle' : options.gotoOptions?.waitUntil,
          timeout: options.gotoOptions?.timeout || 25000,
        });
        return {
          ok: Boolean(response?.ok()),
          status: response?.status() || 0,
          text: () => page.content(),
        };
      } finally {
        await page.close();
      }
    },
  },
};

let browserPromise;
const activeAudits = new Set();
function getBrowser() {
  if (!browserPromise) {
    browserPromise = chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    }).catch((error) => {
      browserPromise = null;
      throw error;
    });
  }
  return browserPromise;
}

function scheduleAudit(auditId) {
  if (activeAudits.has(auditId)) return;
  activeAudits.add(auditId);
  setImmediate(() => {
    runOnPageAudit(env, auditId)
      .catch((error) => console.error(`SEO audit ${auditId} failed unexpectedly`, error))
      .finally(() => activeAudits.delete(auditId));
  });
}

async function toWebRequest(incoming) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(incoming.headers)) {
    if (name === 'host' || name === 'connection' || name === 'transfer-encoding' || value === undefined) continue;
    headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }

  const remoteAddress = incoming.socket.remoteAddress || 'local';
  const isLoopbackProxy = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddress);
  const forwardedIp = isLoopbackProxy ? headers.get('x-real-ip')?.trim() : '';
  headers.set('cf-connecting-ip', forwardedIp || remoteAddress);

  let body;
  if (!['GET', 'HEAD'].includes(incoming.method)) {
    const contentLength = Number(headers.get('content-length') || 0);
    if (contentLength > maxRequestBytes) {
      return { error: new Response('Request body is too large.', { status: 413 }) };
    }
    const chunks = [];
    let bytes = 0;
    for await (const chunk of incoming) {
      bytes += chunk.length;
      if (bytes > maxRequestBytes) return { error: new Response('Request body is too large.', { status: 413 }) };
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks);
  }

  return {
    request: new Request(new URL(incoming.url || '/', publicOrigin), {
      method: incoming.method,
      headers,
      body,
    }),
  };
}

function sendWebResponse(outgoing, response) {
  outgoing.statusCode = response.status;
  response.headers.forEach((value, name) => {
    if (name !== 'set-cookie') outgoing.setHeader(name, value);
  });
  const cookies = response.headers.getSetCookie?.() || [];
  if (cookies.length) outgoing.setHeader('set-cookie', cookies);
  if (!response.body || outgoing.req.method === 'HEAD') {
    response.body?.cancel();
    outgoing.end();
    return;
  }
  Readable.fromWeb(response.body).pipe(outgoing);
}

const server = createServer(async (incoming, outgoing) => {
  try {
    const { request, error } = await toWebRequest(incoming);
    if (error) {
      sendWebResponse(outgoing, error);
      return;
    }
    sendWebResponse(outgoing, await worker.fetch(request, env));
  } catch (error) {
    console.error('EC2 request failed', error);
    if (!outgoing.headersSent) {
      outgoing.writeHead(500, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      outgoing.end(JSON.stringify({ error: 'The site could not process this request.' }));
    } else {
      outgoing.destroy(error);
    }
  }
});

for (const { id } of database.prepare("SELECT id FROM seo_audits WHERE status = 'queued'").all()) {
  scheduleAudit(id);
}

cron.schedule('0 2 * * *', async () => {
  try {
    const id = crypto.randomUUID();
    await database.prepare("INSERT INTO seo_audits (id, trigger_source, status) VALUES (?, 'scheduled', 'queued')").run(id);
    scheduleAudit(id);
  } catch (error) {
    console.error('Could not start the scheduled SEO audit', error);
  }
}, { timezone: 'Asia/Kolkata' });

server.listen(port, host, () => {
  console.log(`Portfolio server listening on ${host}:${port}`);
});

async function shutdown() {
  server.close();
  cron.getTasks().forEach((task) => task.stop());
  if (browserPromise) {
    try { await (await browserPromise).close(); } catch { /* Browser may not have launched. */ }
  }
  database.close();
  process.exitCode = 0;
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
