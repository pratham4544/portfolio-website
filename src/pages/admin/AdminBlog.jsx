import { useEffect, useMemo, useRef, useState } from 'react';
import { FaArrowLeft, FaCheck, FaImage, FaPlus, FaTrash } from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
import SeoAnalysis from '../../components/admin/SeoAnalysis';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const makeSlug = (value) => value.toLowerCase().trim()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '');

const makeSeoTitle = (value) => `${value.slice(0, 40).trim()} | Prathamesh Shete`;
const DEFAULT_SOCIAL_IMAGE = 'https://www.prathameshshete.in/programmer.png';

const emptyPost = () => ({
  slug: '', title: '', date: today(), excerpt: '', tags: [], content: '', status: 'draft',
  featured_image_url: '', featured_image_alt: '',
  seo_title: '', seo_description: '', seo_image_url: DEFAULT_SOCIAL_IMAGE,
  seo_robots: 'index, follow', seo_keywords: '', focus_keyphrase: '',
});

const AdminBlog = () => {
  const [posts, setPosts] = useState([]);
  const [selectedSlug, setSelectedSlug] = useState('');
  const [form, setForm] = useState(emptyPost);
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const imageInput = useRef(null);

  useEffect(() => {
    fetch('/api/admin/blog')
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Your admin session has expired. Sign in again to continue.');
        }
        if (!response.ok) throw new Error('Could not load blog posts. Check the D1 setup and migration.');
        return response.json();
      })
      .then((records) => {
        setPosts(records);
        if (records.length) setSelectedSlug(records[0].slug);
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedPost = useMemo(
    () => posts.find((post) => post.slug === selectedSlug),
    [posts, selectedSlug]
  );

  useEffect(() => {
    if (isNew) return;
    setForm(selectedPost ? { ...selectedPost, tags: selectedPost.tags || [] } : emptyPost());
    setSaved(false);
    setPreviewing(false);
  }, [selectedPost, isNew]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => {
      const next = { ...current, [name]: value };
      if (name === 'title' && (!current.seo_title || current.seo_title === makeSeoTitle(current.title))) {
        next.seo_title = value ? makeSeoTitle(value) : '';
      }
      if (name === 'excerpt' && (!current.seo_description || current.seo_description === current.excerpt)) {
        next.seo_description = value.slice(0, 320);
      }
      if (name === 'status' && value === 'published' && current.status === 'draft') {
        next.seo_robots = 'index, follow';
      }
      return next;
    });
    setSaved(false);
    setPreviewing(false);
  };

  const startNewPost = () => {
    setIsNew(true);
    setSelectedSlug('');
    setForm(emptyPost());
    setError('');
    setSaved(false);
    setPreviewing(false);
  };

  const selectPost = (slug) => {
    setIsNew(false);
    setSelectedSlug(slug);
    setError('');
    setPreviewing(false);
  };

  const savePost = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    const payload = {
      ...form,
      slug: form.slug || makeSlug(form.title),
      seo_title: form.seo_title || makeSeoTitle(form.title),
      seo_description: form.seo_description || form.excerpt.slice(0, 320),
      seo_image_url: form.seo_image_url || DEFAULT_SOCIAL_IMAGE,
      seo_keywords: form.seo_keywords || (Array.isArray(form.tags) ? form.tags.join(', ') : form.tags),
      tags: Array.isArray(form.tags) ? form.tags : form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
    };
    try {
      const response = await fetch(isNew ? '/api/admin/blog' : `/api/admin/blog/${encodeURIComponent(selectedSlug)}`, {
        method: isNew ? 'POST' : 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save this post.');
      setPosts((current) => isNew
        ? [result, ...current].sort((a, b) => b.date.localeCompare(a.date))
        : current.map((post) => post.slug === selectedSlug ? result : post));
      setSelectedSlug(result.slug);
      setIsNew(false);
      setForm(result);
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const deletePost = async () => {
    if (!selectedPost || !window.confirm(`Delete “${selectedPost.title}”? This cannot be undone.`)) return;
    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/blog/${encodeURIComponent(selectedSlug)}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not delete this post.');
      const remaining = posts.filter((post) => post.slug !== selectedSlug);
      setPosts(remaining);
      setSelectedSlug(remaining[0]?.slug || '');
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setDeleting(false);
    }
  };

  const uploadImage = async (event, destination) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const data = new FormData();
      data.append('file', file);
      const response = await fetch('/api/admin/media', { method: 'POST', body: data });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not upload image.');
      if (destination === 'content') {
        const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        setForm((current) => ({ ...current, content: `${current.content}${current.content ? '\n\n' : ''}![${alt}](${result.url})` }));
      } else if (destination === 'featured') {
        const alt = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        setForm((current) => ({ ...current, featured_image_url: result.url, featured_image_alt: current.featured_image_alt || alt }));
      } else {
        setForm((current) => ({ ...current, seo_image_url: result.url }));
      }
      setSaved(false);
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setUploading(false);
    }
  };

  const slug = form.slug || makeSlug(form.title);

  return (
    <>
      <Helmet>
        <title>Blog Manager | Prathamesh Shete</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="min-h-screen bg-[#f5f5f4] pb-16 pt-28 text-black">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Link to="/admin" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black/55 hover:text-black">
                <FaArrowLeft size={11} /> SEO Manager
              </Link>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Blog Manager<span className="text-black/30">.</span></h1>
              <p className="mt-2 text-sm text-black/55">Write, edit, publish posts, and check on-page SEO as you work.</p>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/admin/settings" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold hover:bg-black/5">Site settings</Link>
              <span className="rounded-full border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-black/55">
                {posts.filter((post) => post.status === 'published').length} published · {posts.filter((post) => post.status === 'draft').length} drafts
              </span>
              <button type="button" onClick={startNewPost} className="flex items-center gap-2 rounded-full bg-black px-4 py-2.5 text-sm font-bold text-white hover:opacity-75">
                <FaPlus size={12} /> New post
              </button>
            </div>
          </div>

          {error && <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}

          {loading ? (
            <div className="rounded-xl border border-black/10 bg-white p-8 text-sm text-black/55">Loading posts…</div>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
              <aside className="rounded-xl border border-black/10 bg-white p-3">
                <h2 className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wider text-black/40">All posts</h2>
                <div className="flex gap-2 overflow-x-auto lg:flex-col">
                  {posts.map((post) => (
                    <button type="button" key={post.slug} onClick={() => selectPost(post.slug)} className={`min-w-fit rounded-lg px-3 py-2.5 text-left ${!isNew && selectedSlug === post.slug ? 'bg-black text-white' : 'hover:bg-black/5'}`}>
                      <span className="block max-w-[210px] truncate text-sm font-bold">{post.title}</span>
                      <span className={`mt-1 block text-xs ${!isNew && selectedSlug === post.slug ? 'text-white/60' : 'text-black/40'}`}>
                        {post.status === 'published' ? 'Published' : 'Draft'} · {post.date}
                      </span>
                    </button>
                  ))}
                  {!posts.length && <p className="px-3 py-4 text-sm text-black/45">No posts yet.</p>}
                </div>
              </aside>

              {(selectedPost || isNew) && (
                <form onSubmit={savePost} className="rounded-xl border border-black/10 bg-white p-5 sm:p-7">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-black/40">{isNew ? 'New article' : 'Editing post'}</p>
                      <h2 className="mt-1 font-black">{isNew ? 'Create a post' : `/blog/${selectedSlug}`}</h2>
                    </div>
                    <div className="flex items-center gap-2">
                      {!isNew && <a href={`/blog/${selectedSlug}`} target="_blank" rel="noreferrer" className="rounded-full border border-black/20 px-4 py-2 text-sm font-semibold hover:bg-black/5">View post</a>}
                      {!isNew && <button type="button" onClick={deletePost} disabled={deleting} aria-label="Delete post" className="flex h-10 w-10 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-50"><FaTrash size={13} /></button>}
                      <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white hover:opacity-75 disabled:opacity-50">
                        {saved && <FaCheck size={13} />}{saving ? 'Saving…' : saved ? 'Saved' : 'Save post'}
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block text-sm font-bold">Post title</span>
                      <input name="title" value={form.title} onChange={updateField} maxLength={160} required className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-base outline-none focus:border-black" placeholder="A clear, useful title" />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block text-sm font-bold">URL slug</span>
                      <input name="slug" value={form.slug || makeSlug(form.title)} onChange={updateField} maxLength={100} required pattern="[a-z0-9]+(-[a-z0-9]+)*" className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="article-url-slug" />
                      <span className="mt-1 block text-xs text-black/45">URL preview: /blog/{slug || 'article-url-slug'}. Changing a saved slug creates a permanent redirect from the old address.</span>
                    </label>

                    <label className="block">
                      <span className="mb-1.5 block text-sm font-bold">Publish date</span>
                      <input type="date" name="date" value={form.date} onChange={updateField} required className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" />
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-bold">Status</span>
                      <select name="status" value={form.status} onChange={updateField} className="w-full rounded-lg border border-black/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-black">
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                      </select>
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 flex justify-between text-sm font-bold"><span>Excerpt</span><span className="font-normal text-black/40">{form.excerpt.length}/400</span></span>
                      <textarea name="excerpt" value={form.excerpt} onChange={updateField} maxLength={400} rows={3} required className="w-full resize-y rounded-lg border border-black/20 px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-black" placeholder="A short summary for the blog list and search results" />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 block text-sm font-bold">Tags</span>
                      <input name="tags" value={Array.isArray(form.tags) ? form.tags.join(', ') : form.tags} onChange={updateField} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="AI, React, Engineering" />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="mb-1.5 flex items-center justify-between text-sm font-bold">
                        <span>Article content</span>
                        <span className="flex rounded-md border border-black/15 p-0.5 text-xs">
                          <button type="button" onClick={() => setPreviewing(false)} className={`rounded px-2 py-1 ${!previewing ? 'bg-black text-white' : 'text-black/55'}`}>Write</button>
                          <button type="button" onClick={() => setPreviewing(true)} className={`rounded px-2 py-1 ${previewing ? 'bg-black text-white' : 'text-black/55'}`}>Preview</button>
                        </span>
                      </span>
                      {previewing ? (
                        <div className="min-h-[34rem] rounded-lg border border-black/20 px-4 py-3">
                          {form.content ? (
                            <ReactMarkdown components={{
                              h2: ({ children, ...props }) => <h2 className="mb-3 mt-7 text-2xl font-black" {...props}>{children}</h2>,
                              p: ({ children, ...props }) => <p className="mb-4 leading-relaxed text-black/75" {...props}>{children}</p>,
                              ul: ({ children, ...props }) => <ul className="mb-4 list-disc pl-6 text-black/75" {...props}>{children}</ul>,
                              li: ({ children, ...props }) => <li className="mb-1" {...props}>{children}</li>,
                              a: ({ children, ...props }) => <a className="font-semibold underline" {...props}>{children}</a>,
                            }}>{form.content}</ReactMarkdown>
                          ) : <p className="text-sm text-black/40">Your formatted post preview will appear here.</p>}
                        </div>
                      ) : (
                        <>
                          <textarea name="content" value={form.content} onChange={updateField} rows={22} required className="w-full resize-y rounded-lg border border-black/20 px-3 py-3 font-mono text-sm leading-relaxed outline-none focus:border-black" placeholder={'## A section heading\n\nWrite your post here. You can use **bold**, lists, links, and other Markdown.'} />
                          <button type="button" onClick={() => { imageInput.current.dataset.destination = 'content'; imageInput.current.click(); }} disabled={uploading} className="mt-2 inline-flex items-center gap-2 rounded-full border border-black/20 px-3 py-2 text-xs font-bold hover:bg-black/5 disabled:opacity-50"><FaImage /> {uploading ? 'Uploading…' : 'Upload image into article'}</button>
                        </>
                      )}
                      <span className="mt-1 block text-xs text-black/45">Use Markdown headings (##), paragraphs, lists, links, and emphasis.</span>
                    </label>

                    <div className="sm:col-span-2">
                      <div className="mb-3 border-t border-black/10 pt-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-black/40">Blog image</p>
                        <h3 className="mt-1 text-lg font-black">Featured image</h3>
                        <p className="mt-1 text-xs text-black/50">Shown on the blog card and article page. Upload an image or paste a URL from this site.</p>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-bold">Image URL</span>
                          <input type="url" name="featured_image_url" value={form.featured_image_url || ''} onChange={updateField} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="https://www.prathameshshete.in/media/blog/..." />
                          <button type="button" onClick={() => { imageInput.current.dataset.destination = 'featured'; imageInput.current.click(); }} disabled={uploading} className="mt-2 inline-flex items-center gap-2 rounded-full border border-black/20 px-3 py-2 text-xs font-bold hover:bg-black/5 disabled:opacity-50"><FaImage /> {uploading ? 'Uploading…' : 'Upload featured image'}</button>
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-bold">Image alt text</span>
                          <input name="featured_image_alt" value={form.featured_image_alt || ''} onChange={updateField} maxLength={250} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="Describe the image for accessibility" />
                        </label>
                      </div>
                      {form.featured_image_url && <img src={form.featured_image_url} alt={form.featured_image_alt || form.title || 'Featured image preview'} width="1200" height="675" className="mt-4 aspect-video w-full rounded-xl border border-black/10 bg-black/5 object-cover" />}
                    </div>

                    <div className="sm:col-span-2">
                      <div className="mb-4 border-t border-black/10 pt-5">
                        <p className="text-xs font-bold uppercase tracking-wider text-black/40">Search appearance</p>
                        <h3 className="mt-1 text-lg font-black">SEO settings</h3>
                        <p className="mt-1 text-xs text-black/50">Search engines choose their own snippets; these fields provide helpful signals and previews.</p>
                      </div>
                      <div className="grid gap-5">
                        <label className="block">
                          <span className="mb-1.5 flex justify-between text-sm font-bold"><span>SEO title</span><span className="font-normal text-black/40">{(form.seo_title || makeSeoTitle(form.title)).length}/70</span></span>
                          <input name="seo_title" value={form.seo_title || (form.title ? makeSeoTitle(form.title) : '')} onChange={updateField} maxLength={70} required className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="Title shown in search results" />
                        </label>
                        <label className="block">
                          <span className="mb-1.5 flex justify-between text-sm font-bold"><span>Meta description</span><span className="font-normal text-black/40">{form.seo_description.length}/320</span></span>
                          <textarea name="seo_description" value={form.seo_description} onChange={updateField} maxLength={320} rows={3} className="w-full resize-y rounded-lg border border-black/20 px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-black" placeholder="Summarize the article in a sentence or two" />
                        </label>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1.5 block text-sm font-bold">Focus keyphrase</span>
                            <input name="focus_keyphrase" value={form.focus_keyphrase} onChange={updateField} maxLength={120} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="Main search phrase" />
                          </label>
                          <label className="block">
                            <span className="mb-1.5 block text-sm font-bold">Search indexing</span>
                            <select name="seo_robots" value={form.status === 'draft' ? 'noindex, nofollow' : form.seo_robots} onChange={updateField} className="w-full rounded-lg border border-black/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-black" disabled={form.status === 'draft'}>
                              <option>index, follow</option>
                              <option>noindex, follow</option>
                              <option>noindex, nofollow</option>
                            </select>
                            {form.status === 'draft' && <span className="mt-1 block text-xs text-black/45">Drafts are always kept out of search results.</span>}
                          </label>
                        </div>
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-bold">Social share image URL</span>
                          <input type="url" name="seo_image_url" value={form.seo_image_url || DEFAULT_SOCIAL_IMAGE} onChange={updateField} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" />
                          <button type="button" onClick={() => { imageInput.current.dataset.destination = 'social'; imageInput.current.click(); }} disabled={uploading} className="mt-2 inline-flex items-center gap-2 rounded-full border border-black/20 px-3 py-2 text-xs font-bold hover:bg-black/5 disabled:opacity-50"><FaImage /> Upload social image</button>
                        </label>
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-bold">Meta keywords</span>
                          <input name="seo_keywords" value={form.seo_keywords || (Array.isArray(form.tags) ? form.tags.join(', ') : form.tags)} onChange={updateField} maxLength={500} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="Comma-separated topics" />
                          <span className="mt-1 block text-xs text-black/45">This legacy tag is retained for compatibility; search engines generally don’t use it for rankings.</span>
                        </label>

                        <div className="rounded-xl border border-black/10 bg-[#f5f5f4] p-4">
                          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-black/40">Google search preview</p>
                          <p className="truncate text-xs text-[#188038]">www.prathameshshete.in/blog/{slug || 'article-url-slug'}</p>
                          <p className="mt-1 line-clamp-2 text-lg leading-snug text-[#1a0dab]">{form.seo_title || makeSeoTitle(form.title) || 'SEO title preview'}</p>
                          <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[#4d5156]">{form.seo_description || form.excerpt || 'Your meta description preview will appear here.'}</p>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-black/10 bg-[#f5f5f4]">
                          <div className="border-b border-black/10 p-4">
                            <p className="text-xs font-bold uppercase tracking-wider text-black/40">Social sharing preview</p>
                          </div>
                          {form.seo_image_url && <img src={form.seo_image_url} alt="Social share preview" className="aspect-[1.91/1] w-full bg-black/5 object-cover" />}
                          <div className="p-4">
                            <p className="truncate text-[11px] uppercase text-black/45">www.prathameshshete.in</p>
                            <p className="mt-1 line-clamp-2 text-sm font-bold">{form.seo_title || makeSeoTitle(form.title) || 'Post title'}</p>
                            <p className="mt-1 line-clamp-2 text-xs text-black/55">{form.seo_description || form.excerpt || 'Post description'}</p>
                          </div>
                        </div>
                        <SeoAnalysis
                          title={form.seo_title || makeSeoTitle(form.title)}
                          description={form.seo_description || form.excerpt}
                          slug={slug}
                          focusKeyphrase={form.focus_keyphrase}
                          content={form.content}
                        />
                      </div>
                    </div>
                  </div>
                  <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="hidden" onChange={(event) => uploadImage(event, event.target.dataset.destination || 'content')} />
                </form>
              )}
            </div>
          )}
        </div>
      </main>
    </>
  );
};

export default AdminBlog;
