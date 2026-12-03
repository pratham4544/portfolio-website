import { useEffect, useState } from 'react';
import { FaArrowLeft, FaCheck } from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const INITIAL = { google_tag_id: '', google_tag_manager_id: '', google_site_verification: '', robots_txt: '', llms_txt: '' };

export default function AdminSiteSettings() {
  const [form, setForm] = useState(INITIAL);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/admin/site-settings').then(async (response) => {
      if (!response.ok) throw new Error(response.status === 401 ? 'Sign in through Cloudflare Access, then reload this page.' : 'Could not load site settings. Check the D1 migration.');
      return response.json();
    }).then(setForm).catch((loadError) => setError(loadError.message)).finally(() => setLoading(false));
  }, []);

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSaved(false);
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true); setSaved(false); setError('');
    try {
      const response = await fetch('/api/admin/site-settings', {
        method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not save site settings.');
      setForm(result); setSaved(true);
    } catch (saveError) { setError(saveError.message); }
    finally { setSaving(false); }
  };

  const fieldClass = 'w-full rounded-lg border border-black/20 px-3 py-2.5 text-sm outline-none focus:border-black';
  return <>
    <Helmet><title>Site Settings | Prathamesh Shete</title><meta name="robots" content="noindex, nofollow" /></Helmet>
    <main className="min-h-screen bg-[#f5f5f4] pb-16 pt-28 text-black">
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div className="mb-8">
          <Link to="/admin" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black/55 hover:text-black"><FaArrowLeft size={11} /> SEO Manager</Link>
          <h1 className="text-3xl font-black tracking-tight sm:text-4xl">Site settings<span className="text-black/30">.</span></h1>
          <p className="mt-2 text-sm text-black/55">Google measurement, crawler access, and sitemap behavior.</p>
          <div className="mt-4 flex flex-wrap gap-2"><Link to="/admin/blog" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold">Manage blog</Link><a href="/sitemap.xml" target="_blank" rel="noreferrer" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold">View sitemap.xml</a></div>
        </div>
        {error && <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {loading ? <div className="rounded-xl border border-black/10 bg-white p-8 text-sm text-black/55">Loading site settings…</div> : <form onSubmit={save} className="space-y-5">
          <section className="rounded-xl border border-black/10 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-black">Google tags</h2>
            <p className="mb-5 mt-1 text-sm text-black/55">Use one Google tag ID or one Google Tag Manager container. Don’t add both, or analytics can be counted twice.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block"><span className="mb-1.5 block text-sm font-bold">Google tag ID</span><input name="google_tag_id" value={form.google_tag_id} onChange={update} className={fieldClass} placeholder="G-XXXXXXXXXX" /><span className="mt-1 block text-xs text-black/45">GA4 IDs start with G-. Google Ads IDs start with AW-.</span></label>
              <label className="block"><span className="mb-1.5 block text-sm font-bold">Tag Manager container ID</span><input name="google_tag_manager_id" value={form.google_tag_manager_id} onChange={update} className={fieldClass} placeholder="GTM-XXXXXXX" /><span className="mt-1 block text-xs text-black/45">Choose this when managing multiple tags in Google Tag Manager.</span></label>
              <label className="block sm:col-span-2"><span className="mb-1.5 block text-sm font-bold">Search Console verification token</span><input name="google_site_verification" value={form.google_site_verification} onChange={update} className={fieldClass} placeholder="Paste the content value from the HTML tag method" /><span className="mt-1 block text-xs text-black/45">Paste only the token value, without the surrounding HTML.</span></label>
            </div>
          </section>
          <section className="rounded-xl border border-black/10 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-black">robots.txt</h2><p className="mb-4 mt-1 text-sm text-black/55">Served at <code>/robots.txt</code>. The sitemap URL is added automatically if it is missing.</p>
            <textarea name="robots_txt" value={form.robots_txt} onChange={update} rows={10} className={`${fieldClass} resize-y font-mono text-xs leading-relaxed`} />
          </section>
          <section className="rounded-xl border border-black/10 bg-white p-5 sm:p-7">
            <h2 className="text-lg font-black">llms.txt</h2><p className="mb-4 mt-1 text-sm text-black/55">Edit the site summary served at <code>/llms.txt</code> (also available at <code>/llm.txt</code>).</p>
            <textarea name="llms_txt" value={form.llms_txt} onChange={update} rows={14} className={`${fieldClass} resize-y font-mono text-xs leading-relaxed`} />
          </section>
          <section className="rounded-xl border border-black/10 bg-white p-5 sm:p-7"><h2 className="text-lg font-black">Sitemap</h2><p className="mt-1 text-sm leading-relaxed text-black/55">Generated automatically from published, indexable pages. Use SEO Manager to include or exclude individual pages. Draft and noindex pages stay out.</p></section>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{saved && <FaCheck size={13} />}{saving ? 'Saving…' : saved ? 'Saved' : 'Save settings'}</button>
        </form>}
      </div>
    </main>
  </>;
}
