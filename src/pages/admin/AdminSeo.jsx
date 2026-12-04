import { useEffect, useMemo, useState } from 'react';
import { FaArrowLeft, FaCheck, FaSearch, FaShareAlt } from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import SeoAnalysis from '../../components/admin/SeoAnalysis';

const EMPTY_FORM = {
  title: '',
  description: '',
  canonical_url: '',
  image_url: '',
  robots: 'index, follow',
  keywords: '',
  focus_keyphrase: '',
  include_in_sitemap: 'true',
};

const SITE_ORIGIN = 'https://www.prathameshshete.in';

const AdminSeo = () => {
  const [pages, setPages] = useState([]);
  const [selectedPath, setSelectedPath] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch('/api/admin/seo')
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Sign in through Cloudflare Access, then reload this page.');
        }
        if (!response.ok) throw new Error('Could not load SEO records. Check the D1 setup and migration.');
        return response.json();
      })
      .then((records) => {
        setPages(records);
        if (records.length) setSelectedPath(records[0].path);
      })
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false));
  }, []);

  const selectedPage = useMemo(
    () => pages.find((page) => page.path === selectedPath),
    [pages, selectedPath]
  );

  useEffect(() => {
    setForm(selectedPage ? Object.fromEntries(
      Object.keys(EMPTY_FORM).map((key) => [key, key === 'include_in_sitemap' ? (selectedPage[key] === 0 ? 'false' : 'true') : (selectedPage[key] || '')])
    ) : EMPTY_FORM);
    setSaved(false);
  }, [selectedPage]);

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSaved(false);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const response = await fetch(`/api/admin/seo?path=${encodeURIComponent(selectedPath)}`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save these settings.');
      setPages((current) => current.map((page) => page.path === selectedPath ? result : page));
      setSaved(true);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = form.canonical_url || `${SITE_ORIGIN}${selectedPath}`;

  return (
    <>
    <Helmet>
      <title>SEO Manager | Prathamesh Shete</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
    <main className="min-h-screen bg-[#f5f5f4] pb-16 pt-28 text-black">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to="/" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black/55 hover:text-black">
              <FaArrowLeft size={11} /> View portfolio
            </Link>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">SEO Manager<span className="text-black/30">.</span></h1>
            <p className="mt-2 text-sm text-black/55">Edit search and social metadata for published pages.</p>
          </div>
          <span className="rounded-full border border-black/15 bg-white px-3 py-1.5 text-xs font-semibold text-black/55">
            {pages.length} managed {pages.length === 1 ? 'page' : 'pages'}
          </span>
          <Link to="/admin/blog" className="rounded-full border-2 border-black px-4 py-2 text-sm font-bold hover:bg-black hover:text-white">Manage blog</Link>
          <Link to="/admin/settings" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold hover:bg-black/5">Site settings</Link>
          <Link to="/admin/audits" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold hover:bg-black/5">Audits</Link>
        </div>

        {error && (
          <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-black/10 bg-white p-8 text-sm text-black/55">Loading SEO settings…</div>
        ) : pages.length > 0 ? (
          <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
            <aside className="rounded-xl border border-black/10 bg-white p-3">
              <h2 className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wider text-black/40">Pages</h2>
              <div className="flex gap-2 overflow-x-auto lg:flex-col">
                {pages.map((page) => (
                  <button
                    type="button"
                    key={page.path}
                    onClick={() => { setSelectedPath(page.path); setError(''); }}
                    className={`min-w-fit rounded-lg px-3 py-2.5 text-left transition-colors ${selectedPath === page.path ? 'bg-black text-white' : 'hover:bg-black/5'}`}
                  >
                    <span className="block text-sm font-bold">{page.path === '/' ? 'Home' : page.path.split('/').filter(Boolean).slice(-1)[0]}</span>
                    <span className={`mt-0.5 block text-xs ${selectedPath === page.path ? 'text-white/60' : 'text-black/40'}`}>{page.path}</span>
                  </button>
                ))}
              </div>
            </aside>

            {selectedPage && (
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                <form onSubmit={save} className="rounded-xl border border-black/10 bg-white p-5 sm:p-7">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-black/40">Editing</p>
                      <h2 className="mt-1 font-black">{selectedPath}</h2>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-75 disabled:cursor-wait disabled:opacity-50"
                    >
                      {saved ? <FaCheck size={13} /> : null}{saving ? 'Saving…' : saved ? 'Saved' : 'Save changes'}
                    </button>
                  </div>

                  <div className="flex flex-col gap-5">
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-bold">Focus keyphrase</span>
                      <input name="focus_keyphrase" value={form.focus_keyphrase} onChange={updateField} maxLength={120} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="The main search phrase for this page" />
                      <span className="mt-1 block text-xs text-black/45">Use one phrase that accurately describes what visitors are searching for.</span>
                    </label>

                    <label className="block">
                      <span className="mb-1.5 flex justify-between text-sm font-bold"><span>SEO title</span><span className="font-normal text-black/40">{form.title.length}/70</span></span>
                      <input name="title" value={form.title} onChange={updateField} maxLength={70} required className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" />
                      <span className="mt-1 block text-xs text-black/45">Aim for a clear title around 50–60 characters.</span>
                    </label>

                    <label className="block">
                      <span className="mb-1.5 flex justify-between text-sm font-bold"><span>Meta description</span><span className="font-normal text-black/40">{form.description.length}/320</span></span>
                      <textarea name="description" value={form.description} onChange={updateField} maxLength={320} rows={4} className="w-full resize-y rounded-lg border border-black/20 px-3 py-2.5 text-sm leading-relaxed outline-none focus:border-black" />
                      <span className="mt-1 block text-xs text-black/45">Write a useful summary. Google may choose a different snippet.</span>
                    </label>

                    <label className="block">
                      <span className="mb-1.5 block text-sm font-bold">Canonical URL</span>
                      <input type="url" name="canonical_url" value={form.canonical_url} onChange={updateField} required className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" />
                    </label>

                    <label className="block">
                      <span className="mb-1.5 block text-sm font-bold">Social share image URL</span>
                      <input type="url" name="image_url" value={form.image_url} onChange={updateField} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="https://www.prathameshshete.in/programmer.png" />
                    </label>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-bold">Search indexing</span>
                        <select name="robots" value={form.robots} onChange={updateField} className="w-full rounded-lg border border-black/20 bg-white px-3 py-2.5 text-sm outline-none focus:border-black">
                          <option>index, follow</option>
                          <option>noindex, follow</option>
                          <option>noindex, nofollow</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="mb-1.5 block text-sm font-bold">Keywords</span>
                        <input name="keywords" value={form.keywords} onChange={updateField} maxLength={500} className="w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black" placeholder="Comma-separated topics" />
                      </label>
                    </div>
                    <label className="flex items-start gap-3 rounded-lg border border-black/10 bg-[#f5f5f4] p-4 text-sm">
                      <input type="checkbox" name="include_in_sitemap" checked={form.include_in_sitemap === 'true'} onChange={(event) => { setForm((current) => ({ ...current, include_in_sitemap: event.target.checked ? 'true' : 'false' })); setSaved(false); }} className="mt-0.5 h-4 w-4 accent-black" />
                      <span><strong className="block">Include in sitemap</strong><span className="mt-1 block text-xs text-black/50">Published, indexable pages appear in sitemap.xml automatically.</span></span>
                    </label>
                    <SeoAnalysis
                      title={form.title}
                      description={form.description}
                      slug={selectedPath}
                      focusKeyphrase={form.focus_keyphrase}
                      includeContent={false}
                    />
                  </div>
                </form>

                <aside className="flex flex-col gap-5">
                  <section className="rounded-xl border border-black/10 bg-white p-5">
                    <h2 className="mb-4 flex items-center gap-2 text-sm font-black"><FaSearch size={13} /> Google preview</h2>
                    <p className="truncate text-xs text-[#188038]">{previewUrl}</p>
                    <h3 className="mt-1 line-clamp-2 text-lg leading-snug text-[#1a0dab]">{form.title || 'Page title'}</h3>
                    <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-[#4d5156]">{form.description || 'Your page description will appear here.'}</p>
                  </section>

                  <section className="overflow-hidden rounded-xl border border-black/10 bg-white">
                    <div className="border-b border-black/10 p-5">
                      <h2 className="flex items-center gap-2 text-sm font-black"><FaShareAlt size={13} /> Social preview</h2>
                      <p className="mt-1 text-xs text-black/45">Open Graph and X card metadata</p>
                    </div>
                    {form.image_url && <img src={form.image_url} alt="Social sharing preview" className="aspect-[1.91/1] w-full bg-black/5 object-cover" />}
                    <div className="p-4">
                      <p className="truncate text-[11px] uppercase text-black/45">www.prathameshshete.in</p>
                      <h3 className="mt-1 line-clamp-2 text-sm font-bold">{form.title || 'Page title'}</h3>
                      <p className="mt-1 line-clamp-2 text-xs text-black/55">{form.description || 'Your page description will appear here.'}</p>
                    </div>
                  </section>
                </aside>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-black/10 bg-white p-8 text-sm text-black/55">No pages have been added to the SEO manager yet.</div>
        )}
      </div>
    </main>
    </>
  );
};

export default AdminSeo;
