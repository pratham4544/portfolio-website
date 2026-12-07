import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import Seo from '../components/ui/Seo';
import BlurFade from '../components/ui/BlurFade';
import SectionHeading from '../components/ui/SectionHeading';
import { posts as fallbackPosts } from '../data/blog';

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
        if (active) setPosts(fallbackPosts);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="bg-paper pb-24 pt-32">
      <Seo
        title="AI Engineering Blog | Prathamesh Shete, Pune"
        description="Practical notes from an AI engineer in Pune on LLM apps, RAG pipelines, AI evaluation and building production AI systems."
        path="/blog"
        image="https://www.prathameshshete.in/images/og/blog.png"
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
                  className="group block h-full text-inherit no-underline"
                >
                  <Card padding={0} className="flex h-full flex-col overflow-hidden transition-colors duration-150 group-hover:bg-paper-raised/60">
                    {post.featured_image_url && <img src={post.featured_image_url} alt={post.featured_image_alt || post.title} width="1200" height="675" loading="lazy" decoding="async" className="aspect-video w-full border-b border-ink/10 bg-paper-raised object-cover" />}
                    <div className="flex flex-1 flex-col p-5">
                      <span className="font-mono text-xs tabular-nums text-ink-3">{formatDate(post.date)}</span>
                      <h2 className="mt-3 line-clamp-2 text-lg font-medium leading-snug text-ink">{post.title}</h2>
                      <p className="mt-2 line-clamp-3 flex-1 text-sm leading-[1.6] text-ink-2">{post.excerpt}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {post.tags.map((tag) => <Badge key={tag} label={tag} variant="neutral" />)}
                      </div>
                    </div>
                  </Card>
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
