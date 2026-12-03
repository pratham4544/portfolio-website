export const posts = [
  {
    slug: "python-bulk-email-sender",
    title: "Building a Python Bulk Email Sender for Job Outreach",
    date: "2026-12-01",
    excerpt: "How a Python bulk email sender can turn contact CSVs into reviewed, personalized Gmail messages with secure profiles, send history, scheduling, and follow-ups.",
    tags: ["Python", "Streamlit", "Email Automation", "MongoDB"],
    seo_title: "Python Bulk Email Sender | Prathamesh Shete",
    seo_description: "How a Python bulk email sender turns contact CSVs into reviewed, personalized Gmail messages with secure profiles, send history, scheduling, and follow-ups.",
    seo_image_url: "https://www.prathameshshete.in/programmer.png",
    seo_robots: "index, follow",
    seo_keywords: "Python bulk email sender, Streamlit, Gmail SMTP, email automation",
    focus_keyphrase: "Python bulk email sender",
    status: "published",
    content: `
A **Python bulk email sender** is useful when a person needs to contact many relevant people without losing the personal details in each message. I built this project as a Streamlit app for job outreach. It accepts a contact CSV, prepares a message for each row, and lets the user review the result before sending.

## Start with clean contact data

The app accepts a CSV with an email address and optional fields such as contact name, company, and role. A user can download a template, edit the contact table, and preview each message. Placeholders like the first name, company, and role make one message reusable while keeping useful context for each recipient.

Real spreadsheets are inconsistent. Names may be blank, cells may contain extra spaces, and a company field may repeat the contact name. The app applies sensible fallbacks and lets the sender skip their current company. These checks happen before delivery, where they are easier to review.

## Put review before delivery

For email delivery, the project uses Gmail SMTP with an App Password. It supports attachments, a test message to the sender, a delay between messages, and a report of sent or failed addresses. A scheduled send can run later, but the local app process must remain available until it starts.

That workflow is deliberately cautious. The sender can inspect recipients and message previews before sending. This makes it easier to catch an incorrect address or awkward template. It is still the user's responsibility to contact people appropriately and follow the rules that apply to their mail provider and recipients.

## Save useful state securely

Optional profiles store settings, search progress, resumes, and send history in MongoDB. Profile secrets are encrypted with a key derived from the user's password. The database stores a password hash for login, while remembered sessions use random tokens whose hashes are stored server side.

Send history helps prevent accidental repeats. Contacts emailed recently are skipped by default, and a follow-up view can show messages that have not received a reply. Search progress is saved in steps so a refresh does not discard results already collected.

## Add research and writing assistance

An optional LinkedIn search flow uses Apify to collect public posts. The app extracts contact details from those posts and uses a selected language model to draft a message. Resume tailoring is optional and uses the uploaded resume as its source, rather than asking the model to invent experience.

The useful lesson from this project is to make automation inspectable. CSV validation, previews, send history, and explicit review give the user a chance to correct mistakes before they reach another person's inbox. See the other [AI engineering articles](/blog) for related project notes.
    `.trim()
  },
  {
    slug: "multilingual-seo-nextjs",
    title: "Designing Multilingual SEO Pages with Next.js",
    date: "2026-12-01",
    excerpt: "A practical look at multilingual SEO in Next.js using locale routes, per-language metadata, canonical and hreflang alternates, static parameters, and a generated sitemap.",
    tags: ["Next.js", "Technical SEO", "Internationalization", "TypeScript"],
    seo_title: "Multilingual SEO in Next.js | Prathamesh Shete",
    seo_description: "A practical guide to multilingual SEO in Next.js with locale routes, localized metadata, canonical and hreflang alternates, static pages, and a sitemap.",
    seo_image_url: "https://www.prathameshshete.in/programmer.png",
    seo_robots: "index, follow",
    seo_keywords: "multilingual SEO, Next.js App Router, hreflang, localized metadata",
    focus_keyphrase: "multilingual SEO",
    status: "published",
    content: `
**Multilingual SEO** needs more than translating visible text. Each language version needs a stable URL, matching page content, and metadata that tells search engines which alternatives belong together. I reviewed these choices in a Next.js App Router project with English, Marathi, and Hindi routes.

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

The main takeaway is simple: treat every translation as a real page with its own content and URL, then connect only genuine counterparts. See more [project and AI engineering notes](/blog).
    `.trim()
  },
  {
    slug: "building-a-multi-phase-ai-interview-platform",
    title: "Building a Multi-Phase AI Interview Platform",
    date: "2026-06-15",
    excerpt: "How I structured an AI interview platform with separate voice, system design, and coding rounds, clear evaluation boundaries, and isolated deployments.",
    tags: ["AI", "FastAPI", "React", "System Design"],
    seo_title: "AI Interview Platform: Multi-Phase Design",
    seo_description: "How I structured an AI interview platform with separate voice, system design, and coding rounds, clear evaluation boundaries, and isolated deployments.",
    seo_image_url: "https://www.prathameshshete.in/programmer.png",
    seo_robots: "index, follow",
    seo_keywords: "AI interview platform, FastAPI, React, system design, interview workflow",
    focus_keyphrase: "AI interview platform",
    status: "published",
    content: `
An **AI interview platform** needs more than a chat window. Different interview rounds ask candidates to demonstrate different skills. I designed the experience as three distinct stages: voice questions, system design discussion, and live coding. This works better than one generic conversation.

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

The project reinforced a practical point: a multi-stage interview is a workflow product. Its quality depends on clear stage boundaries, useful reviewer context, and predictable transitions. See the [other engineering articles](/blog) for related implementation notes.
    `.trim()
  },
  {
    slug: "measuring-rag-pipeline-quality-with-ragas",
    title: "Measuring RAG Pipeline Quality with RAGAS",
    date: "2026-05-02",
    excerpt: "A practical look at RAG pipeline quality using RAGAS to examine faithfulness, answer relevance, retrieved context, and grounded output.",
    tags: ["RAG", "LangChain", "Evaluation"],
    seo_title: "RAG Pipeline Quality with RAGAS | Prathamesh Shete",
    seo_description: "A practical look at RAG pipeline quality using RAGAS to examine faithfulness, answer relevance, retrieved context, and grounded output.",
    seo_image_url: "https://www.prathameshshete.in/programmer.png",
    seo_robots: "index, follow",
    seo_keywords: "RAG pipeline quality, RAGAS, retrieval augmented generation, LangChain evaluation",
    focus_keyphrase: "RAG pipeline quality",
    status: "published",
    content: `
**RAG pipeline quality** is difficult to judge from a few answers that look convincing. A retrieval-augmented system can return fluent text while missing the right source or making claims that the supplied context does not support. I built a RAG Evaluator to make those gaps easier to inspect.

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

This approach turns RAG quality into something a team can discuss with evidence. It makes iteration more focused and keeps quality checks close to the pipeline. Read the [other AI engineering articles](/blog) for related project notes.
    `.trim()
  }
];
