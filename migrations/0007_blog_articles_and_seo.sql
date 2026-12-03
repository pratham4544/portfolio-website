UPDATE seo_pages SET description='AI/ML Engineer in Pune building production AI, LLM, and retrieval-augmented generation systems with FastAPI and full-stack product experience.', updated_at=CURRENT_TIMESTAMP WHERE path='/';

INSERT INTO blog_posts (slug,title,date,excerpt,tags,content,status) VALUES ('python-bulk-email-sender','Building a Python Bulk Email Sender for Job Outreach','2026-12-01','How a Python bulk email sender can turn contact CSVs into reviewed, personalized Gmail messages with secure profiles, send history, scheduling, and follow-ups.','["Python","Streamlit","Email Automation","MongoDB"]','A **Python bulk email sender** is useful when a person needs to contact many relevant people without losing the personal details in each message. I built this project as a Streamlit app for job outreach. It accepts a contact CSV, prepares a message for each row, and lets the user review the result before sending.

## Start with clean contact data

The app accepts a CSV with an email address and optional fields such as contact name, company, and role. A user can download a template, edit the contact table, and preview each message. Placeholders like the first name, company, and role make one message reusable while keeping useful context for each recipient.

Real spreadsheets are inconsistent. Names may be blank, cells may contain extra spaces, and a company field may repeat the contact name. The app applies sensible fallbacks and lets the sender skip their current company. These checks happen before delivery, where they are easier to review.

## Put review before delivery

For email delivery, the project uses Gmail SMTP with an App Password. It supports attachments, a test message to the sender, a delay between messages, and a report of sent or failed addresses. A scheduled send can run later, but the local app process must remain available until it starts.

That workflow is deliberately cautious. The sender can inspect recipients and message previews before sending. This makes it easier to catch an incorrect address or awkward template. It is still the user''s responsibility to contact people appropriately and follow the rules that apply to their mail provider and recipients.

## Save useful state securely

Optional profiles store settings, search progress, resumes, and send history in MongoDB. Profile secrets are encrypted with a key derived from the user''s password. The database stores a password hash for login, while remembered sessions use random tokens whose hashes are stored server side.

Send history helps prevent accidental repeats. Contacts emailed recently are skipped by default, and a follow-up view can show messages that have not received a reply. Search progress is saved in steps so a refresh does not discard results already collected.

## Add research and writing assistance

An optional LinkedIn search flow uses Apify to collect public posts. The app extracts contact details from those posts and uses a selected language model to draft a message. Resume tailoring is optional and uses the uploaded resume as its source, rather than asking the model to invent experience.

The useful lesson from this project is to make automation inspectable. CSV validation, previews, send history, and explicit review give the user a chance to correct mistakes before they reach another person''s inbox. See the other [AI engineering articles](/blog) for related project notes.','published') ON CONFLICT(slug) DO UPDATE SET title=excluded.title,date=excluded.date,excerpt=excluded.excerpt,tags=excluded.tags,content=excluded.content,status=excluded.status,updated_at=CURRENT_TIMESTAMP;

INSERT INTO seo_pages (path,title,description,canonical_url,image_url,robots,keywords,focus_keyphrase,include_in_sitemap,updated_at) VALUES ('/blog/python-bulk-email-sender','Python Bulk Email Sender | Prathamesh Shete','How a Python bulk email sender turns contact CSVs into reviewed, personalized Gmail messages with secure profiles, send history, scheduling, and follow-ups.','https://www.prathameshshete.in/blog/python-bulk-email-sender','https://www.prathameshshete.in/programmer.png','index, follow','Python bulk email sender, Streamlit, Gmail SMTP, email automation','Python bulk email sender',1,CURRENT_TIMESTAMP) ON CONFLICT(path) DO UPDATE SET title=excluded.title,description=excluded.description,canonical_url=excluded.canonical_url,image_url=excluded.image_url,robots=excluded.robots,keywords=excluded.keywords,focus_keyphrase=excluded.focus_keyphrase,include_in_sitemap=1,updated_at=CURRENT_TIMESTAMP;

INSERT INTO blog_posts (slug,title,date,excerpt,tags,content,status) VALUES ('multilingual-seo-nextjs','Designing Multilingual SEO Pages with Next.js','2026-12-01','A practical look at multilingual SEO in Next.js using locale routes, per-language metadata, canonical and hreflang alternates, static parameters, and a generated sitemap.','["Next.js","Technical SEO","Internationalization","TypeScript"]','**Multilingual SEO** needs more than translating visible text. Each language version needs a stable URL, matching page content, and metadata that tells search engines which alternatives belong together. I reviewed these choices in a Next.js App Router project with English, Marathi, and Hindi routes.

## Give each language a clear URL

The application uses a locale segment such as /en, /mr, or /hi. A shared locale helper validates the supported languages and loads the matching dictionary on the server. This keeps language selection explicit and avoids relying on a browser cookie to decide which public page a crawler should receive.

The pages are server components, so their translated headings and body copy are part of the initial HTML response. Dynamic solution and city pages define static parameters from a known list. Unknown locale or page combinations return a not-found response instead of creating an accidental duplicate URL.

## Connect equivalent pages with metadata

Each route generates a page-specific title and description from its language dictionary. A shared alternates helper provides the canonical URL for the current language and hreflang links to the equivalent English, Marathi, and Hindi pages.

This pattern is useful only when the alternate URLs really show equivalent content. A translation should keep the same page purpose and offer a complete experience. If a page has no translated counterpart, it should not claim a false alternate.

## Keep crawl paths in sync

The sitemap generator combines the supported locales with the public route list. It includes home, pricing, report, product, solution, and city pages. The robots route allows public pages, blocks the private app area and thank-you pages, and points crawlers to the sitemap.

The project also uses JSON-LD for organization details and frequently asked questions on relevant public pages. Structured data should describe content that visitors can see. It cannot replace clear page headings, useful copy, or links between related pages.

## Make the setup maintainable

Centralizing dictionaries, locale validation, and alternate URL construction reduces the chance that one translated route gets different metadata rules. New pages can reuse the same helpers instead of copying canonical and language tags by hand.

The main takeaway is simple: treat every translation as a real page with its own content and URL, then connect only genuine counterparts. See more [project and AI engineering notes](/blog).','published') ON CONFLICT(slug) DO UPDATE SET title=excluded.title,date=excluded.date,excerpt=excluded.excerpt,tags=excluded.tags,content=excluded.content,status=excluded.status,updated_at=CURRENT_TIMESTAMP;

INSERT INTO seo_pages (path,title,description,canonical_url,image_url,robots,keywords,focus_keyphrase,include_in_sitemap,updated_at) VALUES ('/blog/multilingual-seo-nextjs','Multilingual SEO in Next.js | Prathamesh Shete','A practical guide to multilingual SEO in Next.js with locale routes, localized metadata, canonical and hreflang alternates, static pages, and a sitemap.','https://www.prathameshshete.in/blog/multilingual-seo-nextjs','https://www.prathameshshete.in/programmer.png','index, follow','multilingual SEO, Next.js App Router, hreflang, localized metadata','multilingual SEO',1,CURRENT_TIMESTAMP) ON CONFLICT(path) DO UPDATE SET title=excluded.title,description=excluded.description,canonical_url=excluded.canonical_url,image_url=excluded.image_url,robots=excluded.robots,keywords=excluded.keywords,focus_keyphrase=excluded.focus_keyphrase,include_in_sitemap=1,updated_at=CURRENT_TIMESTAMP;

INSERT INTO blog_posts (slug,title,date,excerpt,tags,content,status) VALUES ('building-a-multi-phase-ai-interview-platform','Building a Multi-Phase AI Interview Platform','2026-06-15','How I structured an AI interview platform with separate voice, system design, and coding rounds, clear evaluation boundaries, and isolated deployments.','["AI","FastAPI","React","System Design"]','An **AI interview platform** needs more than a chat window. Different interview rounds ask candidates to demonstrate different skills. I designed the experience as three distinct stages: voice questions, system design discussion, and live coding. This works better than one generic conversation.

## Separate the interview stages

The voice round focuses on clear spoken answers. A system design round needs room for a longer explanation and follow-up questions. A coding round needs an editor and a way to assess the submitted solution. Keeping these stages distinct makes it easier to explain what each round is asking and what evidence the reviewer should consider.

The order also matters. A candidate should understand the current task, the expected format, and when the stage is complete. Clear transitions reduce confusion and make the overall process feel like one interview instead of several unrelated screens.

## Keep the application boundaries clear

The project separates the candidate-facing experience from the administrative interface. Both use a React frontend, while a FastAPI backend handles application requests. Docker keeps the services deployable as separate parts, which provides a clearer boundary for changes to interviewer tools and candidate flows.

This separation does not mean every service needs its own database or deployment pipeline from day one. It means each part should have a defined responsibility and a stable interface. Teams can then change one experience without coupling every screen to the same release.

## Design evaluation around evidence

Each round should produce evidence related to its task. A voice response may be reviewed for relevance and communication. A design conversation can be assessed for trade-offs and system boundaries. A coding submission can be checked against the stated problem and expected behavior.

An AI-generated score should not be treated as a complete hiring decision. It is safer to show the evidence and criteria that led to an assessment, then leave the final decision to a human reviewer. That makes the workflow easier to inspect and correct.

## What I would plan early

I would define the data passed between rounds before polishing the interface. That contract should include the candidate, stage, prompt, response, and review status. It helps prevent useful interview context from disappearing when a candidate moves to the next step.

The project reinforced a practical point: a multi-stage interview is a workflow product. Its quality depends on clear stage boundaries, useful reviewer context, and predictable transitions. See the [other engineering articles](/blog) for related implementation notes.','published') ON CONFLICT(slug) DO UPDATE SET title=excluded.title,date=excluded.date,excerpt=excluded.excerpt,tags=excluded.tags,content=excluded.content,status=excluded.status,updated_at=CURRENT_TIMESTAMP;

INSERT INTO seo_pages (path,title,description,canonical_url,image_url,robots,keywords,focus_keyphrase,include_in_sitemap,updated_at) VALUES ('/blog/building-a-multi-phase-ai-interview-platform','AI Interview Platform: Multi-Phase Design','How I structured an AI interview platform with separate voice, system design, and coding rounds, clear evaluation boundaries, and isolated deployments.','https://www.prathameshshete.in/blog/building-a-multi-phase-ai-interview-platform','https://www.prathameshshete.in/programmer.png','index, follow','AI interview platform, FastAPI, React, system design, interview workflow','AI interview platform',1,CURRENT_TIMESTAMP) ON CONFLICT(path) DO UPDATE SET title=excluded.title,description=excluded.description,canonical_url=excluded.canonical_url,image_url=excluded.image_url,robots=excluded.robots,keywords=excluded.keywords,focus_keyphrase=excluded.focus_keyphrase,include_in_sitemap=1,updated_at=CURRENT_TIMESTAMP;

INSERT INTO blog_posts (slug,title,date,excerpt,tags,content,status) VALUES ('measuring-rag-pipeline-quality-with-ragas','Measuring RAG Pipeline Quality with RAGAS','2026-05-02','A practical look at RAG pipeline quality using RAGAS to examine faithfulness, answer relevance, retrieved context, and grounded output.','["RAG","LangChain","Evaluation"]','**RAG pipeline quality** is difficult to judge from a few answers that look convincing. A retrieval-augmented system can return fluent text while missing the right source or making claims that the supplied context does not support. I built a RAG Evaluator to make those gaps easier to inspect.

## Evaluate more than whether a request succeeds

A pipeline can run without an exception and still give a poor answer. Evaluation should ask whether retrieval found useful context, whether the answer responds to the question, and whether its claims are grounded in the retrieved material.

RAGAS provides metrics that help examine these dimensions. Faithfulness focuses on support from the context. Answer relevance checks whether the response addresses the question. These measurements do not replace human review, but they create a more repeatable starting point than reading a handful of outputs by intuition.

## Keep test data representative

An evaluation set should reflect the questions people are likely to ask. It should include straightforward lookups, questions that combine several facts, and prompts where the source material does not contain an answer. That last group matters because a system should be able to say that evidence is missing.

For each example, keep the question, reference answer where available, retrieved context, and generated answer together. This makes a low score easier to diagnose. The failure may come from chunking, retrieval, prompt instructions, or answer generation, and each needs a different fix.

## Make results easy to inspect

The evaluator project uses LangChain for the pipeline side, RAGAS for metric calculations, and Streamlit for a small interface. A visual report makes it easier to compare runs and find examples that need attention. It also helps a developer explain what changed after adjusting a retriever or prompt.

Metrics are signals, not proof that a system is safe or correct in every case. The reference set can be incomplete, and automatic judges can miss domain-specific requirements. Review representative examples before using a score to make a product decision.

## Put evaluation in the development loop

Run the same questions after meaningful changes to retrieval, chunk size, model, or prompt. Compare individual cases as well as an aggregate. A single average can hide a serious regression in one important category.

This approach turns RAG quality into something a team can discuss with evidence. It makes iteration more focused and keeps quality checks close to the pipeline. Read the [other AI engineering articles](/blog) for related project notes.','published') ON CONFLICT(slug) DO UPDATE SET title=excluded.title,date=excluded.date,excerpt=excluded.excerpt,tags=excluded.tags,content=excluded.content,status=excluded.status,updated_at=CURRENT_TIMESTAMP;

INSERT INTO seo_pages (path,title,description,canonical_url,image_url,robots,keywords,focus_keyphrase,include_in_sitemap,updated_at) VALUES ('/blog/measuring-rag-pipeline-quality-with-ragas','RAG Pipeline Quality with RAGAS | Prathamesh Shete','A practical look at RAG pipeline quality using RAGAS to examine faithfulness, answer relevance, retrieved context, and grounded output.','https://www.prathameshshete.in/blog/measuring-rag-pipeline-quality-with-ragas','https://www.prathameshshete.in/programmer.png','index, follow','RAG pipeline quality, RAGAS, retrieval augmented generation, LangChain evaluation','RAG pipeline quality',1,CURRENT_TIMESTAMP) ON CONFLICT(path) DO UPDATE SET title=excluded.title,description=excluded.description,canonical_url=excluded.canonical_url,image_url=excluded.image_url,robots=excluded.robots,keywords=excluded.keywords,focus_keyphrase=excluded.focus_keyphrase,include_in_sitemap=1,updated_at=CURRENT_TIMESTAMP;
