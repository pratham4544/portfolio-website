import { useCallback, useEffect, useState } from 'react';
import { FaArrowLeft, FaCheck, FaExclamationTriangle, FaPlay, FaSync } from 'react-icons/fa';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';

const prettyDate = (value) => value ? new Date(`${value.replace(' ', 'T')}Z`).toLocaleString() : '—';
const severityStyle = {
  critical: 'bg-red-100 text-red-800', high: 'bg-orange-100 text-orange-800',
  medium: 'bg-amber-100 text-amber-800', low: 'bg-slate-100 text-slate-700',
};

export default function AdminAudits() {
  const [audits, setAudits] = useState([]);
  const [issues, setIssues] = useState([]);
  const [filter, setFilter] = useState('open');
  const [selectedAudit, setSelectedAudit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const loadAudits = useCallback(async () => {
    const response = await fetch('/api/admin/audits');
    if (response.status === 401 || response.status === 403) throw new Error('Sign in through Cloudflare Access, then reload this page.');
    if (!response.ok) throw new Error('Could not load audit history. Check the D1 migration.');
    setAudits(await response.json());
  }, []);

  const loadIssues = useCallback(async () => {
    const response = await fetch(`/api/admin/issues?status=${filter}`);
    if (!response.ok) throw new Error('Could not load SEO issues.');
    setIssues(await response.json());
  }, [filter]);

  const refresh = useCallback(async () => {
    setError('');
    try { await Promise.all([loadAudits(), loadIssues()]); }
    catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, [loadAudits, loadIssues]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!audits.some((audit) => ['running', 'queued'].includes(audit.status))) return undefined;
    const timer = window.setInterval(refresh, 3000);
    return () => window.clearInterval(timer);
  }, [audits, refresh]);

  const runAudit = async () => {
    setRunning(true); setError('');
    try {
      const response = await fetch('/api/admin/audits', { method: 'POST' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not start audit.');
      await refresh();
    } catch (runError) { setError(runError.message); }
    finally { setRunning(false); }
  };

  const openAudit = async (id) => {
    try {
      const response = await fetch(`/api/admin/audits/${id}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not open this audit.');
      setSelectedAudit(result);
    } catch (loadError) { setError(loadError.message); }
  };

  const updateIssue = async (issue, status) => {
    setError('');
    try {
      const response = await fetch(`/api/admin/issues/${issue.id}`, {
        method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not update this issue.');
      await loadIssues();
    } catch (updateError) { setError(updateError.message); }
  };

  const latest = audits[0];
  return <>
    <Helmet><title>SEO Audits | Prathamesh Shete</title><meta name="robots" content="noindex, nofollow" /></Helmet>
    <main className="min-h-screen bg-[#f5f5f4] pb-16 pt-28 text-black">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link to="/admin" className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-black/55 hover:text-black"><FaArrowLeft size={11} /> SEO Manager</Link>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">SEO audits<span className="text-black/30">.</span></h1>
            <p className="mt-2 max-w-2xl text-sm text-black/55">Track metadata issues and changes across managed pages. Scores are diagnostic guidance, not Google ranking scores.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/admin/blog" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold">Blog</Link>
            <Link to="/admin/settings" className="rounded-full border border-black/20 bg-white px-4 py-2 text-sm font-bold">Settings</Link>
            <button type="button" onClick={runAudit} disabled={running} className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50"><FaPlay size={11} />{running ? 'Starting…' : 'Run audit'}</button>
          </div>
        </div>

        {error && <div role="alert" className="mb-5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {loading ? <div className="rounded-xl border border-black/10 bg-white p-8 text-sm text-black/55">Loading audits…</div> : <>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            <section className="rounded-xl border border-black/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-black/40">Latest score</p><p className="mt-2 text-3xl font-black">{latest?.seo_score == null ? '—' : `${Math.round(latest.seo_score)}/100`}</p><p className="mt-1 text-xs text-black/45">{latest ? prettyDate(latest.created_at) : 'Run your first audit'}</p></section>
            <section className="rounded-xl border border-black/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-black/40">Issues shown</p><p className="mt-2 text-3xl font-black">{['running', 'queued'].includes(audits[0]?.status) ? '…' : issues.length}</p><p className="mt-1 text-xs text-black/45">Current filter: {filter}</p></section>
            <section className="rounded-xl border border-black/10 bg-white p-5"><p className="text-xs font-bold uppercase tracking-wider text-black/40">Pages reviewed</p><p className="mt-2 text-3xl font-black">{latest?.total_pages ?? '—'}</p><p className="mt-1 text-xs text-black/45">{latest?.summary?.pages_rendered ?? 0} JavaScript-rendered</p></section>
          </div>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="rounded-xl border border-black/10 bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 p-5"><div><h2 className="font-black">Current issues</h2><p className="mt-1 text-xs text-black/45">Resolved issues reopen if a later audit still finds them; ignored issues stay ignored until reopened manually.</p></div><select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-lg border border-black/20 bg-white px-3 py-2 text-sm"><option value="open">Open</option><option value="resolved">Resolved</option><option value="ignored">Ignored</option><option value="all">All issues</option></select></div>
              <div className="divide-y divide-black/5">
                {issues.map((issue) => <article key={issue.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-2"><span className={`rounded-full px-2 py-1 text-[10px] font-black uppercase ${severityStyle[issue.severity]}`}>{issue.severity}</span><h3 className="text-sm font-bold">{issue.title}</h3></div><span className="text-xs text-black/40">{issue.status}</span></div>
                  <p className="mt-2 text-xs text-black/60">{issue.description}</p><Link to={issue.page_path} className="mt-2 inline-block text-xs font-bold underline">{issue.page_path}</Link>
                  <p className="mt-2 text-xs leading-relaxed text-black/55">{issue.recommendation}</p>
                  <div className="mt-3 flex gap-2">{issue.status !== 'resolved' && <button type="button" onClick={() => updateIssue(issue, 'resolved')} className="inline-flex items-center gap-1.5 rounded-full border border-black/15 px-3 py-1.5 text-xs font-bold"><FaCheck size={10} />Resolve</button>}{issue.status !== 'ignored' && <button type="button" onClick={() => updateIssue(issue, 'ignored')} className="rounded-full border border-black/15 px-3 py-1.5 text-xs font-bold">Ignore</button>}{issue.status !== 'open' && <button type="button" onClick={() => updateIssue(issue, 'open')} className="rounded-full border border-black/15 px-3 py-1.5 text-xs font-bold">Reopen</button>}</div>
                </article>)}
                {!issues.length && <p className="p-8 text-sm text-black/50">No {filter === 'all' ? '' : `${filter} `}issues in this view. Run an audit to refresh findings.</p>}
              </div>
            </section>

            <aside className="space-y-5">
              {selectedAudit && <section className="rounded-xl border border-black/10 bg-white p-5"><div className="mb-3 flex items-center justify-between"><h2 className="font-black">Selected audit</h2><button type="button" onClick={() => setSelectedAudit(null)} className="text-xs text-black/50">Close</button></div><p className="text-xs text-black/50">{prettyDate(selectedAudit.created_at)} · {selectedAudit.status} · {selectedAudit.summary?.pages_rendered ?? 0} pages rendered · {selectedAudit.summary?.render_failures ?? 0} render failures</p><div className="mt-4 space-y-3">{selectedAudit.pages?.map((page) => <div key={page.page_path} className="rounded-lg bg-[#f5f5f4] p-3"><div className="flex justify-between gap-2"><Link to={page.page_path} className="truncate text-xs font-bold underline">{page.page_path}</Link><span className="text-xs font-black">{Math.round(page.seo_score)}</span></div><p className="mt-1 text-xs text-black/50">{page.issue_count} issues</p>{page.details?.crawl && <p className="mt-1 text-xs leading-relaxed text-black/50">{page.details.crawl.h1_count} H1 · {page.details.crawl.images_missing_alt} images missing alt · {page.details.crawl.internal_links.length} internal links</p>}{page.details?.issues?.map((issue) => <p key={issue.code} className="mt-2 flex gap-2 text-xs text-black/70"><FaExclamationTriangle className="mt-0.5 shrink-0 text-amber-600" />{issue.title}</p>)}</div>)}</div></section>}
              <section className="rounded-xl border border-black/10 bg-white">
                <div className="flex items-center justify-between border-b border-black/10 p-5"><div><h2 className="font-black">Audit history</h2><p className="mt-1 text-xs text-black/45">Daily schedule: 2:00 AM India time</p></div><button type="button" onClick={refresh} aria-label="Refresh audits" className="rounded-full border border-black/15 p-2"><FaSync size={12} /></button></div>
                <div className="divide-y divide-black/5">{audits.map((audit) => <button type="button" key={audit.id} onClick={() => openAudit(audit.id)} className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-black/[0.025]"><span><span className="block text-xs font-bold">{prettyDate(audit.created_at)}</span><span className="mt-1 block text-[11px] text-black/45">{audit.trigger_source} · {audit.status} · {audit.total_pages} pages · {audit.summary?.pages_rendered ?? 0} rendered</span></span><span className="text-lg font-black">{audit.seo_score == null ? '—' : Math.round(audit.seo_score)}</span></button>)}{!audits.length && <p className="p-6 text-sm text-black/50">No audits yet.</p>}</div>
              </section>
              <p className="px-1 text-xs leading-relaxed text-black/45">Cloudflare Browser Run renders up to 30 same-domain pages per audit to inspect headings, image alt attributes, internal links, and not-found screens. Browser rendering uses your Cloudflare Browser Run allowance. Scores are diagnostic guidance; this does not measure Core Web Vitals or Google rankings.</p>
            </aside>
          </div>
        </>}
      </div>
    </main>
  </>;
}
