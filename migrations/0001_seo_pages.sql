CREATE TABLE IF NOT EXISTS seo_pages (
  path TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  canonical_url TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  robots TEXT NOT NULL DEFAULT 'index, follow',
  keywords TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO seo_pages (path, title, description, canonical_url, image_url, robots, keywords)
VALUES
  ('/', 'Prathamesh Shete | AI Engineer in Pune', 'Prathamesh Shete — AI/ML Engineer & Full-Stack Developer. AI Engineer with a background in Electrical Engineering, building intelligent systems that solve real problems.', 'https://www.prathameshshete.in/', 'https://www.prathameshshete.in/programmer.png', 'index, follow', 'AI Engineer Pune, AI/ML Engineer, Generative AI Engineer, LLM Engineer'),
  ('/blog', 'Blog | Prathamesh Shete', 'Notes on AI engineering, RAG pipelines, and building production AI systems.', 'https://www.prathameshshete.in/blog', 'https://www.prathameshshete.in/programmer.png', 'index, follow', 'AI engineering, RAG, production AI'),
  ('/blog/building-a-multi-phase-ai-interview-platform', 'Building a Multi-Phase AI Interview Platform | Prathamesh Shete', 'Notes on designing an AI interview platform that runs candidates through voice Q&A, system design, and live coding rounds.', 'https://www.prathameshshete.in/blog/building-a-multi-phase-ai-interview-platform', 'https://www.prathameshshete.in/programmer.png', 'index, follow', 'AI interview platform, FastAPI, React, system design'),
  ('/blog/measuring-rag-pipeline-quality-with-ragas', 'Measuring RAG Pipeline Quality with RAGAS | Prathamesh Shete', 'How I built a RAG Evaluator to score retrieval-augmented generation pipelines against standard metrics instead of eyeballing outputs.', 'https://www.prathameshshete.in/blog/measuring-rag-pipeline-quality-with-ragas', 'https://www.prathameshshete.in/programmer.png', 'index, follow', 'RAG evaluation, RAGAS, LangChain'),
  ('/certificates', 'Certificates | Prathamesh Shete', 'Certifications and training completed by Prathamesh Shete, AI/ML Engineer — LangChain, data science, and more.', 'https://www.prathameshshete.in/certificates', 'https://www.prathameshshete.in/programmer.png', 'index, follow', 'AI certifications, LangChain, machine learning'),
  ('/social', 'Social | Prathamesh Shete', 'Follow Prathamesh Shete on LinkedIn, GitHub, YouTube, X, Instagram, Facebook, and Pinterest.', 'https://www.prathameshshete.in/social', 'https://www.prathameshshete.in/programmer.png', 'index, follow', 'Prathamesh Shete social profiles');
