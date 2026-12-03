# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

## SEO manager

The SEO editor is available at `/admin`; the blog editor is at `/admin/blog`; site settings are at `/admin/settings`. Admin pages require an app password and, in production, Cloudflare Access as an additional authentication layer. Blog posts support a featured image (shown on blog cards and article pages) plus images uploaded into Cloudflare R2. Site settings manage Google tag or Tag Manager IDs, Search Console verification, `robots.txt`, and `llms.txt`. The sitemap at `/sitemap.xml` is generated from indexable pages and published posts; each page can be included or excluded in the SEO editor. The Worker also adds BlogPosting structured data. Only published posts appear on the public blog.

SEO audits are available at `/admin/audits`. Manual and daily audits review metadata and use the Cloudflare Browser Run binding to render up to 30 same-domain pages, follow internal links, and inspect headings, image alt attributes, and not-found screens. Findings and audit history are saved in D1; Cloudflare Queues process audits in the background, and a Cron Trigger schedules a run at 2:00 AM India time. Browser usage is subject to Cloudflare Browser Run limits and pricing. These audits do not measure Core Web Vitals or Google rankings and do not report search traffic; Search Console OAuth and LLM recommendations are separate integrations.

This repository is deployed as a Cloudflare Worker with D1 and R2. The earlier architecture proposal's Express, PostgreSQL, Redis, and BullMQ stack is not part of this application; Cloudflare Browser Run and Queues provide the rendered crawler and background execution within the existing deployment.

### Local preview

The SEO API runs in the Cloudflare Worker, so use the preview command rather than `npm start` when working on the admin editor:

```bash
npm run db:migrate:local
cp .dev.vars.example .dev.vars # set ADMIN_PASSWORD to a private password first
npm run preview
```

Set a private, long password in `.dev.vars` before starting the preview; Wrangler reads it locally, and the file is git-ignored. Open `http://localhost:8787/admin` and sign in with that password. The local preview bypasses Cloudflare Access, but the app password still protects the admin pages and API. `npm start` remains available for frontend-only work.

Wrangler runs Browser Run Quick Actions with a local Chrome instance during local development. Production uses the Cloudflare Browser Run binding.

### Cloudflare setup

1. Authenticate Wrangler with `npx wrangler login`.
2. Create a D1 database named `portfolio-seo` with `npx wrangler d1 create portfolio-seo`.
3. Replace the all-zero `database_id` in `wrangler.jsonc` with the ID returned by that command.
4. Create the image bucket with `npx wrangler r2 bucket create portfolio-blog-media`.
5. Create the audit queues with `npx wrangler queues create portfolio-seo-audits` and `npx wrangler queues create portfolio-seo-audits-dlq`.
6. Apply the schema and initial page metadata with `npm run db:migrate:remote`.
7. In Cloudflare Zero Trust, create a self-hosted Access application covering `/admin*` and `/api/admin*` on the portfolio hostname. Add an allow policy for your account.
8. Replace `ACCESS_TEAM_DOMAIN` (for example, `https://your-team.cloudflareaccess.com`) and `ACCESS_AUD` in `wrangler.jsonc`. Get the AUD value from the Access application. The Worker validates its signed Access JWT before returning admin data or accepting changes.
9. Set the app password with `npx wrangler secret put ADMIN_PASSWORD` and enter a long, unique password when prompted.
10. Deploy with `npm run deploy`.

The Worker fails closed for admin requests until the Access team domain and audience are configured. Public pages remain accessible. Do not set `ENVIRONMENT` to `development` in production.
