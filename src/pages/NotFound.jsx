import { Helmet } from 'react-helmet-async';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';

const NotFound = () => (
  <main className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
    <Helmet>
      <title>Page not found | Prathamesh Shete</title>
      <meta name="robots" content="noindex" />
    </Helmet>
    <p className="font-mono text-xs text-ink-3">404</p>
    <Heading level={1} className="mt-3 text-3xl font-medium tracking-[-0.02em] text-ink sm:text-4xl">Page not found</Heading>
    <p className="mt-3 text-base text-ink-2">The page you requested doesn’t exist or may have moved.</p>
    <Button label="Back to home" href="/" variant="primary" className="mt-8" />
  </main>
);

export default NotFound;
