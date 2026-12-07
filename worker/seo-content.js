// Crawlable HTML for public routes. It is placed inside #root so crawlers that do not run
// JavaScript still read the page; browsers with JavaScript hide it (see index.html) and React
// replaces it on mount. Content mirrors what the React pages render.

import { certifications } from '../src/data/certifications.js';
import { contact } from '../src/data/contact.js';
import { education } from '../src/data/education.js';
import { experience } from '../src/data/experience.js';
import { profile } from '../src/data/profile.js';
import { projects } from '../src/data/projects.js';
import { skillCategories } from '../src/data/skills.js';
import { social } from '../src/data/social.js';
import { escapeHtml as e } from './http.js';

const nav = `<nav aria-label="Main"><a href="/">Home</a> · <a href="/blog">Blog</a> · <a href="/certificates">Certificates</a> · <a href="/social">Social</a> · <a href="/resume.pdf">Resume</a></nav>`;
const link = (href, text) => `<a href="${e(href)}"${/^https?:/.test(href) ? ' rel="noopener"' : ''}>${e(text)}</a>`;

function home() {
  return `
<header>${nav}
  <p>${e(profile.name)} · Pune, India</p>
  <h1>AI Engineer in Pune building LLM and RAG products</h1>
  <p>${e(profile.name)} is an experienced AI/ML engineer based in Pune, Maharashtra, India. He builds production AI systems: LLM applications, retrieval-augmented generation (RAG) pipelines, AI voice calling agents and AI interview and hiring platforms, using Python, FastAPI, LangChain, React and Docker.</p>
  <p><strong>${e(profile.status)}.</strong> Hiring an AI engineer in Pune? ${link('#contact', 'Get in touch')} or ${link('/resume.pdf', 'download the resume')}.</p>
</header>
<section id="about"><h2>About</h2>${profile.bio.map((line) => `<p>${e(line)}</p>`).join('')}</section>
<section id="experience"><h2>AI engineering experience</h2><ul>${experience.map((job) => `
  <li><h3>${e(job.title)} — ${e(job.company)}</h3><p>${e(job.start)} – ${e(job.end)} · ${e(job.location)}</p><p>${e(job.description)}</p></li>`).join('')}</ul></section>
<section id="featured-projects"><h2>Projects</h2><ul>${projects.map((project) => `
  <li><h3>${e(project.title)}</h3><p>${e(project.description)}</p><p>${e((project.techStack || []).join(', '))}</p>${[
    project.live && link(project.live, 'Live demo'),
    project.github && link(project.github, 'Source code'),
  ].filter(Boolean).join(' · ')}</li>`).join('')}</ul></section>
<section id="skills"><h2>Skills</h2>${skillCategories.map((group) => `<h3>${e(group.category)}</h3><p>${e(group.skills.join(', '))}</p>`).join('')}</section>
<section id="education"><h2>Education</h2><ul>${education.map((item) => `<li>${e(item.degree)}, ${e(item.school)} (${e(item.start)}–${e(item.end)})</li>`).join('')}</ul></section>
<section id="contact"><h2>Hire an AI engineer in Pune</h2><ul>${contact.map((item) => `<li>${e(item.label)}: ${item.link ? link(item.link, item.value) : e(item.value)}</li>`).join('')}</ul></section>`;
}

function blogList(posts) {
  return `<header>${nav}<h1>Blog</h1><p>Notes on AI engineering, RAG pipelines and building production AI systems by ${e(profile.name)}, AI engineer in Pune.</p></header>
<ul>${posts.map((post) => `<li><h2>${link(`/blog/${post.slug}`, post.title)}</h2><p>${e(post.date)}</p><p>${e(post.excerpt)}</p></li>`).join('')}</ul>`;
}

// Minimal Markdown for crawlers: headings, paragraphs, lists, bold and inline code.
function markdown(source = '') {
  const inline = (text) => e(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+|\/[^)\s]*)\)/g, '<a href="$2">$1</a>');
  return source.replace(/```[\s\S]*?```/g, '').split(/\n{2,}/).map((block) => block.trim()).filter(Boolean).map((block) => {
    const heading = block.match(/^(#{2,4})\s+(.+)$/);
    if (heading) return `<h${heading[1].length}>${inline(heading[2])}</h${heading[1].length}>`;
    if (/^[-*]\s/.test(block)) return `<ul>${block.split('\n').map((line) => `<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
    return `<p>${inline(block.replace(/\n/g, ' '))}</p>`;
  }).join('\n');
}

function blogPost(post) {
  return `<header>${nav}</header><article><h1>${e(post.title)}</h1><p>${e(post.date)} · ${e(profile.name)}</p>
${post.featured_image_url ? `<img src="${e(post.featured_image_url)}" alt="${e(post.featured_image_alt || post.title)}" width="1200" height="630" />` : ''}
${markdown(post.content)}</article><p>${link('/blog', 'More posts')}</p>`;
}

function certificatesPage() {
  return `<header>${nav}<h1>Certificates</h1><p>Certifications and training completed by ${e(profile.name)}, AI/ML engineer in Pune.</p></header>
<ul>${certifications.map((cert) => `<li>${cert.fileUrl ? link(cert.fileUrl, cert.title) : e(cert.title)}${cert.issuer ? ` — ${e(cert.issuer)}` : ''}</li>`).join('')}</ul>`;
}

function socialPage() {
  return `<header>${nav}<h1>Social</h1><p>Follow ${e(profile.name)}, AI engineer in Pune.</p></header>
<ul>${social.map((item) => `<li>${link(item.link, item.label)}</li>`).join('')}</ul>`;
}

export async function crawlableContent(env, pathname) {
  let body = '';
  if (pathname === '/') body = home();
  else if (pathname === '/certificates') body = certificatesPage();
  else if (pathname === '/social') body = socialPage();
  else if (pathname === '/blog') {
    const { results } = await env.SEO_DB.prepare(
      "SELECT slug, title, date, excerpt FROM blog_posts WHERE status = 'published' ORDER BY date DESC, created_at DESC"
    ).all();
    body = blogList(results);
  } else {
    const slug = pathname.match(/^\/blog\/([a-z0-9-]+)$/)?.[1];
    if (!slug) return '';
    const post = await env.SEO_DB.prepare(
      "SELECT slug, title, date, content, featured_image_url, featured_image_alt FROM blog_posts WHERE slug = ? AND status = 'published'"
    ).bind(slug).first();
    if (!post) return '';
    body = blogPost(post);
  }
  return `<div class="seo-fallback">${body}</div>`;
}
