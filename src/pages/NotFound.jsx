import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

const NotFound = () => (
  <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
    <Helmet>
      <title>Page not found | Prathamesh Shete</title>
      <meta name="robots" content="noindex" />
    </Helmet>
    <p className="font-mono text-xs text-ink-3">404</p>
    <h1 className="mt-3 text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">Page not found</h1>
    <p className="mt-3 text-base text-ink-2">The page you requested doesn’t exist or may have moved.</p>
    <Link
      to="/"
      className="mt-8 flex h-11 items-center rounded-lg bg-ink px-5 text-sm font-medium text-paper transition-colors duration-150 hover:bg-ink/90"
    >
      Back to home
    </Link>
  </main>
);

export default NotFound;
