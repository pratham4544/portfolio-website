# Alchemist

Alchemist is the portfolio and blog of Prathamesh Shete, live at [prathameshshete.in](https://www.prathameshshete.in). The site is a React single-page app, served by one Cloudflare Worker. The Worker also renders SEO metadata on the server, runs a password-protected admin CMS and schedules SEO audits.

## How it fits together

```
React app (src/)  ──build──▶  build/  ──served by──▶  Cloudflare Worker (worker/)
                                                        ├─ D1 database   (pages, blog posts, settings, audits)
                                                        ├─ Queues        (background SEO audits)
                                                        ├─ Browser Run   (renders pages for audits)
                                                        └─ R2, optional  (blog image uploads)
```

For every page request, the Worker injects the right title, meta tags and structured data, so search engines see full HTML. It also serves `/sitemap.xml`, `robots.txt`, `llms.txt` and the `/api/*` routes.

## Project structure

```
src/
  App.js                  Routes; admin screens are lazy-loaded
  index.css               Global styles and fonts
  components/
    layout/               Navbar, Footer
    sections/             Homepage sections, from Hero to Follow
      projects/           Featured and other project cards
    ui/                   Shared pieces: BlurFade, SectionHeading, LiveDomain, Seo, icons
    admin/                Admin sign-in gate and SEO analysis panel
  pages/                  Public pages: Home, BlogList, BlogPost, Certificates, Social, NotFound
    admin/                Admin pages: SEO, blog, site settings, audits
  data/                   Portfolio content: profile, experience, projects, skills…
worker/
  index.js                Worker entry: request routing, cron trigger, queue consumer
  admin-api.js            /api/admin/* routes
  auth.js                 Password sessions, login rate limit, Cloudflare Access check
  audits.js               SEO audit crawler and scoring
  blog.js                 Blog post parsing and validation
  render.js               Server-side meta tags, sitemap, 404
  settings.js             Page SEO records, site settings, Google tag injection
  http.js                 Response, escaping and URL helpers
  config.js               Site constants and defaults
migrations/               D1 schema, applied in order
public/                   Static files: images, resume, certificates, robots.txt…
```

To edit portfolio content, change the files in `src/data/`. To feature a project in the dark "Featured projects" section, set `featured: true` on it in `src/data/projects.js`. If you add an `image` (a 1280×800 screenshot), the card shows it.

## Run locally

```bash
npm install
```

**Frontend only.** This mode has hot reload, but no admin or blog API:

```bash
npm start            # http://localhost:3000
```

**Full site, including the Worker, admin and API:**

```bash
cp .dev.vars.example .dev.vars    # set ADMIN_PASSWORD to a long private password
npm run db:migrate:local          # once, and after adding migrations
npm run preview                   # http://localhost:8787, admin at /admin
```

`npm run preview` builds the React app and serves it through the Worker. The local preview skips Cloudflare Access, but the admin password still applies.

## Deploy

The site deploys to Cloudflare Workers:

```bash
npm run deploy
```

### First-time Cloudflare setup

1. Log in with `npx wrangler login`.
2. Create the database with `npx wrangler d1 create portfolio-seo`, then put the returned ID in `database_id` in `wrangler.jsonc`.
3. Create the audit queues:
   ```bash
   npx wrangler queues create portfolio-seo-audits
   npx wrangler queues create portfolio-seo-audits-dlq
   ```
4. Apply the database schema with `npm run db:migrate:remote`.
5. Set the admin password with `npx wrangler secret put ADMIN_PASSWORD`.
6. **Optional: blog image uploads.** Enable R2 in the Cloudflare dashboard and run `npx wrangler r2 bucket create portfolio-blog-media`. Then add the `r2_buckets` binding `BLOG_MEDIA` to `wrangler.jsonc`. Without it, the rest of the site works, and only image uploads are disabled.
7. **Admin access.** In Cloudflare Zero Trust, create a self-hosted Access application covering `/admin*` and `/api/admin*`, with an allow policy for your account. Then set `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `wrangler.jsonc`.

Queues and Browser Run need the Workers Paid plan.

Until step 7 is done, admin requests are refused. Public pages still work. Never set `ENVIRONMENT` to `development` in production, because it turns off the Access check and the canonical-domain redirect.

## Admin

| Path | What it does |
| --- | --- |
| `/admin` | Edit the SEO title, description, canonical URL and sitemap inclusion of each page |
| `/admin/blog` | Write, publish and redirect blog posts, with SEO fields and a featured image |
| `/admin/settings` | Google tag or Tag Manager ID, Search Console verification, `robots.txt`, `llms.txt` |
| `/admin/audits` | Run an SEO audit, or review the daily one (2:00 AM India time) |

Audits render up to 30 same-domain pages with Browser Run. They check metadata, headings, image alt text, internal links and not-found pages. They don't measure Core Web Vitals or search rankings.

## Credits

The visual design follows [unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), CC BY 4.0.
