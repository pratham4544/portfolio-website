import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ReactMarkdown from 'react-markdown';
import { FiArrowLeft } from 'react-icons/fi';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import Seo from '../components/ui/Seo';
import BlurFade from '../components/ui/BlurFade';
import { posts as fallbackPosts } from '../data/blog';

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const markdownComponents = {
  h2: ({ children, ...props }) => <h2 className="mb-3 mt-10 text-2xl font-medium tracking-[-0.02em] text-ink" {...props}>{children}</h2>,
  p: ({ children, ...props }) => <p className="mb-4 text-lg leading-[1.7] text-ink-2" {...props}>{children}</p>,
  em: ({ children, ...props }) => <em className="not-italic text-ink-3" {...props}>{children}</em>,
  strong: ({ children, ...props }) => <strong className="font-medium text-ink" {...props}>{children}</strong>,
  ul: ({ children, ...props }) => <ul className="mb-4 list-disc pl-5 text-lg leading-[1.7] text-ink-2" {...props}>{children}</ul>,
  li: ({ children, ...props }) => <li className="mb-1" {...props}>{children}</li>,
  a: ({ children, ...props }) => (
    <a className="text-ink underline decoration-ink/30 underline-offset-4 transition-colors duration-150 hover:decoration-ink" target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
  ),
};

const BlogPost = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(() => (
    window.__SEO_WORKER__ ? null : fallbackPosts.find((item) => item.slug === slug) || null
  ));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/blog/${encodeURIComponent(slug)}`)
      .then(async (response) => {
        if (response.status === 404 && window.__SEO_WORKER__) return null;
        if (!response.ok) throw new Error('Blog API unavailable');
        return response.json();
      })
      .then((record) => {
        if (record && record.slug !== slug) {
          navigate(`/blog/${record.slug}`, { replace: true });
          return;
        }
        if (active && record) setPost(record);
        if (active && record === null) setPost(null);
      })
      .catch(() => {
        if (active) setPost(window.__SEO_WORKER__ ? null : fallbackPosts.find((item) => item.slug === slug) || null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, navigate]);

  if (loading && !post) {
    return <main className="min-h-screen bg-paper px-6 pt-32 text-center text-sm text-ink-3">Loading post…</main>;
  }

  if (!post) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-paper px-6 text-center">
        <Helmet>
          <title>Post not found | Prathamesh Shete</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <Heading level={1} className="text-3xl font-medium tracking-[-0.02em] text-ink">Post not found</Heading>
        <p className="text-ink-2">This blog post doesn't exist or may have been moved.</p>
        <Link to="/blog" className="mt-2 flex items-center gap-2 text-sm text-ink-2 transition-colors duration-150 hover:text-ink">
          <FiArrowLeft size={16} strokeWidth={1.5} /> Back to blog
        </Link>
      </main>
    );
  }

  return (
    <main className="bg-paper pb-24 pt-32">
      <Seo
        title={`${post.title} | Prathamesh Shete`}
        description={post.excerpt}
        path={`/blog/${post.slug}`}
        image={post.featured_image_url || undefined}
      />

      <div className="mx-auto max-w-2xl px-6">
        <BlurFade>
          <Link to="/blog" className="mb-8 flex w-fit items-center gap-2 text-sm text-ink-2 transition-colors duration-150 hover:text-ink">
            <FiArrowLeft size={16} strokeWidth={1.5} /> Back to blog
          </Link>
        </BlurFade>

        {post.featured_image_url && <img src={post.featured_image_url} alt={post.featured_image_alt || post.title} width="1200" height="675" loading="eager" fetchPriority="high" decoding="async" className="mb-8 aspect-video w-full rounded-xl border border-ink/10 bg-paper-raised object-cover" />}

        <BlurFade delay={0.05}>
          <span className="font-mono text-xs tabular-nums text-ink-3">{formatDate(post.date)}</span>
          <Heading level={1} className="mb-4 mt-3 text-3xl font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-4xl">{post.title}</Heading>
          <div className="mb-10 flex flex-wrap gap-2">
            {post.tags.map((tag) => <Badge key={tag} label={tag} variant="neutral" />)}
          </div>
        </BlurFade>

        <BlurFade delay={0.1}>
          <ReactMarkdown components={markdownComponents}>{post.content}</ReactMarkdown>
        </BlurFade>
      </div>
    </main>
  );
};

export default BlogPost;
