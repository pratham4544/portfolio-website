-- Launch SEO: hiring-focused page metadata and 1200x630 feature images for pages and posts.
INSERT INTO seo_pages (path,title,description,canonical_url,image_url,robots,keywords,focus_keyphrase,include_in_sitemap,updated_at) VALUES
  ('/', 'Prathamesh Shete | AI Engineer in Pune, Open to Hire', 'Experienced AI Engineer in Pune, open to hire. Prathamesh Shete builds production LLM, RAG and AI agent systems with Python, FastAPI and LangChain.', 'https://www.prathameshshete.in/', 'https://www.prathameshshete.in/images/og/home.png', 'index, follow', 'AI Engineer Pune, hire AI Engineer Pune, AI/ML Engineer Pune, experienced AI engineer, LLM Engineer, RAG engineer, Generative AI Engineer India', 'AI Engineer in Pune', 1, CURRENT_TIMESTAMP),
  ('/blog', 'AI Engineering Blog | Prathamesh Shete, Pune', 'Practical notes from an AI engineer in Pune on LLM apps, RAG pipelines, AI evaluation and building production AI systems.', 'https://www.prathameshshete.in/blog', 'https://www.prathameshshete.in/images/og/blog.png', 'index, follow', 'AI engineering blog, RAG, LLM applications, production AI, AI engineer Pune', 'AI engineering blog', 1, CURRENT_TIMESTAMP),
  ('/certificates', 'Certificates | Prathamesh Shete, AI/ML Engineer', 'Certifications and training completed by Prathamesh Shete, AI/ML engineer in Pune: LangChain, data science, networking and more.', 'https://www.prathameshshete.in/certificates', 'https://www.prathameshshete.in/images/og/certificates.png', 'index, follow', 'Prathamesh Shete certificates, AI engineer certifications, LangChain certificate', 'AI engineer certifications', 1, CURRENT_TIMESTAMP),
  ('/social', 'Social Profiles | Prathamesh Shete, AI Engineer', 'Follow Prathamesh Shete, AI engineer in Pune, on LinkedIn, GitHub, YouTube, X, Instagram, Facebook and Pinterest.', 'https://www.prathameshshete.in/social', 'https://www.prathameshshete.in/images/og/social.png', 'index, follow', 'Prathamesh Shete LinkedIn, Prathamesh Shete GitHub, AI engineer Pune', 'Prathamesh Shete', 1, CURRENT_TIMESTAMP)
ON CONFLICT(path) DO UPDATE SET title=excluded.title, description=excluded.description, canonical_url=excluded.canonical_url, image_url=excluded.image_url, robots=excluded.robots, keywords=excluded.keywords, focus_keyphrase=excluded.focus_keyphrase, include_in_sitemap=1, updated_at=CURRENT_TIMESTAMP;

-- Give every seeded post a PNG feature image (social networks do not render SVG previews).
UPDATE blog_posts SET featured_image_url = 'https://www.prathameshshete.in/images/blog/' || slug || '.png',
  featured_image_alt = CASE WHEN featured_image_alt = '' OR featured_image_url LIKE '%.svg' THEN title || ' — article by Prathamesh Shete' ELSE featured_image_alt END,
  updated_at = CURRENT_TIMESTAMP
WHERE slug IN ('why-clean-code-matters','python-bulk-email-sender','multilingual-seo-nextjs','building-a-multi-phase-ai-interview-platform','measuring-rag-pipeline-quality-with-ragas')
  AND (featured_image_url = '' OR featured_image_url LIKE '%.svg');

UPDATE seo_pages SET image_url = 'https://www.prathameshshete.in/images/blog/' || substr(path, 7) || '.png', updated_at = CURRENT_TIMESTAMP
WHERE path IN ('/blog/why-clean-code-matters','/blog/python-bulk-email-sender','/blog/multilingual-seo-nextjs','/blog/building-a-multi-phase-ai-interview-platform','/blog/measuring-rag-pipeline-quality-with-ragas')
  AND (image_url = '' OR image_url LIKE '%programmer.png' OR image_url LIKE '%.svg');
