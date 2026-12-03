import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';

const NotFound = () => (
  <main className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center text-black">
    <Helmet>
      <title>Page not found | Prathamesh Shete</title>
      <meta name="robots" content="noindex" />
    </Helmet>
    <p className="text-sm font-bold uppercase tracking-widest text-black/40">404</p>
    <h1 className="mt-2 text-3xl font-black">Page not found</h1>
    <p className="mt-3 text-black/60">The page you requested doesn’t exist or may have moved.</p>
    <Link to="/" className="mt-6 rounded-full border-2 border-black px-5 py-2 font-semibold hover:bg-black hover:text-white">
      Back to home
    </Link>
  </main>
);

export default NotFound;
