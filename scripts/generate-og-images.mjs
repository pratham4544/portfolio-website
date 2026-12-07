// Renders 1200x630 social/featured images for the main pages and every blog post.
// Run after adding or renaming a post: node scripts/generate-og-images.mjs
import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { posts } from '../src/data/blog.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = (...parts) => path.join(root, 'public', 'images', ...parts);
const heroData = `data:image/webp;base64,${(await readFile(out('hero.webp'))).toString('base64')}`;

const escape = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const page = ({ eyebrow, title, subtitle, tags = [], art = false, dark = false }) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; font-family: Inter, 'Helvetica Neue', Arial, sans-serif;
    background: ${dark ? '#151412' : '#f7f5f0'}; color: ${dark ? '#efe9de' : '#1a1815'};
    display: flex; padding: 72px 80px; position: relative; overflow: hidden; }
  .grid { position: absolute; inset: 0; background-image:
    linear-gradient(${dark ? 'rgba(239,233,222,.05)' : 'rgba(26,24,21,.05)'} 1px, transparent 1px),
    linear-gradient(90deg, ${dark ? 'rgba(239,233,222,.05)' : 'rgba(26,24,21,.05)'} 1px, transparent 1px);
    background-size: 40px 40px; }
  .text { position: relative; display: flex; flex-direction: column; justify-content: space-between; flex: 1; }
  .eyebrow { font-family: 'JetBrains Mono', 'DejaVu Sans Mono', monospace; font-size: 22px; color: ${dark ? '#aaa398' : '#5e5850'}; letter-spacing: .02em; }
  h1 { font-size: ${art ? 64 : 58}px; line-height: 1.06; font-weight: 600; letter-spacing: -0.03em; margin-top: 28px; max-width: ${art ? 640 : 1000}px; }
  p { font-size: 26px; line-height: 1.45; color: ${dark ? '#aaa398' : '#5e5850'}; margin-top: 24px; max-width: ${art ? 620 : 960}px; }
  .tags { display: flex; gap: 12px; flex-wrap: wrap; }
  .tag { font-family: 'JetBrains Mono', 'DejaVu Sans Mono', monospace; font-size: 18px; padding: 8px 14px; border-radius: 8px;
    border: 1px solid ${dark ? 'rgba(239,233,222,.2)' : 'rgba(26,24,21,.18)'}; background: ${dark ? '#1c1a18' : '#fdfcfa'}; }
  .foot { display: flex; align-items: center; gap: 14px; font-size: 22px; font-weight: 500; }
  .dot { width: 12px; height: 12px; border-radius: 50%; background: ${dark ? '#4cc38a' : '#15803d'}; }
  .art { position: relative; width: 380px; display: flex; align-items: center; justify-content: center; }
  .art img { width: 380px; }
</style></head><body><div class="grid"></div>
  <div class="text">
    <div>
      <div class="eyebrow">${escape(eyebrow)}</div>
      <h1>${escape(title)}</h1>
      ${subtitle ? `<p>${escape(subtitle)}</p>` : ''}
    </div>
    <div>
      ${tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag">${escape(t)}</span>`).join('')}</div>` : ''}
      <div class="foot" style="margin-top:${tags.length ? 28 : 0}px"><span class="dot"></span>Prathamesh Shete · prathameshshete.in</div>
    </div>
  </div>
  ${art ? `<div class="art"><img src="${heroData}" alt=""></div>` : ''}
</body></html>`;

const images = [
  {
    file: out('og', 'home.png'),
    html: page({
      eyebrow: 'AI Engineer · Pune, India',
      title: 'AI Engineer in Pune building LLM & RAG products',
      subtitle: 'Production AI agents, RAG pipelines and AI hiring tools with Python, FastAPI and LangChain.',
      tags: ['Open to hire', 'LLMs', 'RAG', 'AI Agents'],
      art: true,
    }),
  },
  {
    file: out('og', 'blog.png'),
    html: page({
      eyebrow: 'Blog · prathameshshete.in/blog',
      title: 'Notes on AI engineering, RAG and production AI',
      subtitle: 'Practical write-ups from an AI engineer in Pune on LLM apps, evaluation and software craft.',
      tags: ['AI Engineering', 'RAG', 'LLMs', 'Python'],
      dark: true,
    }),
  },
  {
    file: out('og', 'certificates.png'),
    html: page({
      eyebrow: 'Certificates',
      title: 'AI, data science and engineering certifications',
      subtitle: 'Training and certifications completed by Prathamesh Shete, AI/ML engineer in Pune.',
      tags: ['LangChain', 'Data Science', 'Networking'],
    }),
  },
  {
    file: out('og', 'social.png'),
    html: page({
      eyebrow: 'Social',
      title: 'Follow Prathamesh Shete',
      subtitle: 'AI engineering updates on LinkedIn, GitHub, YouTube and X.',
      tags: ['LinkedIn', 'GitHub', 'YouTube', 'X'],
    }),
  },
  ...posts.map((post) => ({
    file: out('blog', `${post.slug}.png`),
    html: page({
      eyebrow: `Blog · ${post.date}`,
      title: post.title,
      subtitle: post.excerpt.length > 150 ? `${post.excerpt.slice(0, 150).replace(/\s+\S*$/, '').replace(/[,.;:]$/, '')}…` : post.excerpt,
      tags: post.tags.slice(0, 4),
      dark: true,
    }),
  })),
];

await mkdir(out('og'), { recursive: true });
await mkdir(out('blog'), { recursive: true });
const browser = await chromium.launch();
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const { file, html } of images) {
  await tab.setContent(html, { waitUntil: 'load' });
  await tab.screenshot({ path: file, type: 'png' });
  console.log(`Wrote ${path.relative(root, file)}`);
}
await browser.close();
