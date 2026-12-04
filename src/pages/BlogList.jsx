import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/ui/Seo';
import BlurFade from '../components/ui/BlurFade';
import SectionHeading from '../components/ui/SectionHeading';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const BlogList = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/blog')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('Blog API unavailable'))))
      .then((records) => { if (active) setPosts(records); })
      .catch(() => {
        if (active) import('../data/blog').then(({ posts: fallbackPosts }) => setPosts(fallbackPosts));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="bg-paper pb-24 pt-32">
      <Seo
        title="Blog | Prathamesh Shete"
        description="Notes on AI engineering, RAG pipelines, and building production AI systems."
        path="/blog"
      />

      <div className="mx-auto max-w-6xl px-6">
        <SectionHeading as="h1" title="Blog" intro="Notes on AI engineering, RAG pipelines and building production AI systems" />

        {loading ? (
          <p className="text-sm text-ink-3">Loading posts…</p>
        ) : posts.length ? (
        <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
          {posts.map((post, i) => (
            <BlurFade key={post.slug} delay={(i % 6) * 0.04} className="h-full">
                <Link
                  to={`/blog/${post.slug}`}
                  className="flex h-full flex-col overflow-hidden rounded-xl border border-ink/10 bg-paper-card transition-colors duration-150 hover:border-ink/20 hover:bg-paper-raised/60"
                >
                  {post.featured_image_url && <img src={post.featured_image_url} alt={post.featured_image_alt || post.title} width="1200" height="675" loading="lazy" decoding="async" className="aspect-video w-full border-b border-ink/10 bg-paper-raised object-cover" />}
                  <div className="flex flex-1 flex-col p-5">
                    <span className="font-mono text-xs tabular-nums text-ink-3">{formatDate(post.date)}</span>
                    <h2 className="mt-3 line-clamp-2 text-lg font-medium leading-snug text-ink">{post.title}</h2>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-[1.6] text-ink-2">{post.excerpt}</p>
                    <p className="mt-4 font-mono text-xs text-ink-3">{post.tags.join(' · ')}</p>
                  </div>
                </Link>
            </BlurFade>
          ))}
        </div>
        ) : (
          <p className="rounded-xl border border-ink/10 bg-paper-card p-6 text-ink-2">No published posts yet</p>
        )}
      </div>
    </main>
  );
};

export default BlogList;
