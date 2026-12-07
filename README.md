# Alchemist

Alchemist is the portfolio and blog of Prathamesh Shete. It is a React site with a private admin CMS for blog publishing, SEO metadata, site settings, and audits.

## EC2 deployment

The EC2 runtime serves the React build and runs the existing API logic in Node.js. SQLite replaces D1, local persistent storage replaces R2, password sessions replace Cloudflare Access, and Playwright replaces Browser Run. No Cloudflare services are needed to run the EC2 deployment.

### Requirements

- Ubuntu EC2 instance with Node.js 22, Nginx, and SQLite
- A DNS `A` record for `www.prathameshshete.in` pointing to the instance
- Inbound ports 80 and 443 open in the EC2 security group; keep port 8787 private

### Install and configure

```bash
git clone <repository-url> /opt/portfolio-website
cd /opt/portfolio-website
npm ci
npx playwright install --with-deps chromium
npm run build
```

Create persistent storage and a service account:

```bash
sudo useradd --system --home /opt/portfolio-website --shell /usr/sbin/nologin portfolio
sudo mkdir -p /var/lib/portfolio-website
sudo chown -R portfolio:portfolio /opt/portfolio-website /var/lib/portfolio-website
```

Create `/etc/portfolio-website.env` using [.env.example](./.env.example) as a template. Set a unique, long `ADMIN_PASSWORD` and check `PUBLIC_ORIGIN`, `SITE_ORIGIN`, and the persistent database/media paths. Protect the file:

```bash
sudo chown root:root /etc/portfolio-website.env
sudo chmod 600 /etc/portfolio-website.env
```

For a new database, apply the schema and initial content:

```bash
sudo -u portfolio env DATABASE_PATH=/var/lib/portfolio-website/portfolio.sqlite npm run db:migrate:ec2
```

To move an existing Cloudflare D1 database, export it once from an environment with Wrangler access, copy the complete SQL export to EC2, and import it before applying newer migrations:

```bash
npx wrangler d1 export portfolio-seo --remote --output=portfolio-seo.sql
# On EC2, from the project directory:
npm run db:import:ec2 -- ./portfolio-seo.sql
npm run db:migrate:ec2
```

The import command refuses to overwrite a database containing tables. Keep the export and a separate backup until the EC2 site and admin content have been checked.

Install the included service and Nginx configuration:

```bash
sudo cp deploy/portfolio-website.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now portfolio-website
sudo cp deploy/nginx-site.conf /etc/nginx/sites-available/portfolio-website
sudo ln -s /etc/nginx/sites-available/portfolio-website /etc/nginx/sites-enabled/portfolio-website
sudo nginx -t
sudo systemctl reload nginx
```

The service listens only on `127.0.0.1:8787`. Configure HTTPS for the domain with your preferred certificate tool, such as Certbot, and make sure Nginx redirects HTTP to HTTPS.

### Admin features and storage

| Path | What it does |
| --- | --- |
| `/admin` | Edit page SEO metadata |
| `/admin/blog` | Create, edit, publish, and redirect blog posts; upload images |
| `/admin/settings` | Manage Google tags, Search Console verification, `robots.txt`, and `llms.txt` |
| `/admin/audits` | Run SEO audits and review the daily audit at 2:00 AM India time |

Admin data is stored in SQLite at `DATABASE_PATH`; uploaded blog images are stored under `MEDIA_DIRECTORY`. Back up both locations. The process should run as the `portfolio` user, and the admin password should only be sent over HTTPS.

This admin manages blog and SEO/site settings. Homepage content such as projects, skills, and experience is still edited in `src/data/` and requires a new build to change.

## Local development

Frontend-only mode:

```bash
npm install
npm start
```

To run the Node API and admin locally, build the frontend, set `ADMIN_PASSWORD`, configure local `DATABASE_PATH` and `MEDIA_DIRECTORY`, then run:

```bash
npm run db:migrate:ec2
npm run build
npm run start:ec2
```

The SQLite database and uploaded media are kept outside version control.
