// Site-wide constants and defaults.

// Site
export const SITE_ORIGIN = 'https://www.prathameshshete.in';
export const BLOG_IMAGE = `${SITE_ORIGIN}/programmer.png`;

// Admin sessions and login rate limiting
export const ADMIN_SESSION_SECONDS = 12 * 60 * 60;
export const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;
export const ADMIN_LOGIN_MAX_ATTEMPTS = 5;

// SEO records
export const editableFields = ['title', 'description', 'canonical_url', 'image_url', 'robots', 'keywords', 'focus_keyphrase', 'include_in_sitemap'];
export const defaultSeoTitle = (title) => `${title.slice(0, 40).trim()} | Prathamesh Shete`;

// SEO audits
export const issueSeverityWeight = { critical: 30, high: 20, medium: 10, low: 4 };
export const MAX_CRAWL_PAGES = 30;

// Defaults served until the admin saves custom robots.txt and llms.txt
export const DEFAULT_ROBOTS = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin/\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
export const DEFAULT_LLMS = `# Prathamesh Shete — AI/ML Engineer\n\n> AI/ML Engineer and Full-Stack Developer based in Pune, India. Open to full-time AI/ML Engineering opportunities.\n\nPrathamesh Shete builds practical AI products and production software. His work focuses on large language models, retrieval-augmented generation (RAG), AI evaluation, interview automation, and full-stack applications. He has a background in Electrical Engineering and works across Python, FastAPI, LangChain, React, Docker, and cloud infrastructure.\n\n## Hiring and contact\n- Availability: Open to full-time AI/ML Engineering roles.\n- Email: prathameshshete609@gmail.com\n- LinkedIn: https://linkedin.com/in/prathameshshete\n- GitHub: https://github.com/pratham4544\n- Location: Pune, Maharashtra, India\n- Resume: ${SITE_ORIGIN}/resume.pdf\n\n## Selected projects\n- AIETA AI Interviewer: https://github.com/pratham4544/AI_Interviewer_App\n- RAG Evaluator: https://github.com/pratham4544/RAG-Evaluator — ${SITE_ORIGIN.replace('www.', '')}/blog/measuring-rag-pipeline-quality-with-ragas\n- Vaishali AI Hiring Platform: https://screener.prathameshshete.in\n- Interview Platform: https://interview.prathameshshete.in\n- Chat with Bhagavad Gita: https://github.com/pratham4544/chat-with-gita\n\n## Portfolio pages\n- Portfolio, experience, skills, projects, and contact: ${SITE_ORIGIN}/\n- Projects: ${SITE_ORIGIN}/#featured-projects\n- Skills: ${SITE_ORIGIN}/#skills\n- Blog: ${SITE_ORIGIN}/blog\n- Certificates: ${SITE_ORIGIN}/certificates\n- Social profiles: ${SITE_ORIGIN}/social\n- Sitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
