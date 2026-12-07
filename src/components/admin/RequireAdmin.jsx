import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';

export default function RequireAdmin() {
  const [state, setState] = useState({ loading: true, configured: false, authenticated: false });
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const response = await fetch('/api/admin/session', { credentials: 'same-origin' });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Could not check admin login.');
    setState({ loading: false, ...result });
  };

  useEffect(() => {
    let active = true;
    fetch('/api/admin/session', { credentials: 'same-origin' })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || 'Could not check admin login.');
        if (active) setState({ loading: false, ...result });
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
          setState((current) => ({ ...current, loading: false }));
        }
      });
    return () => { active = false; };
  }, []);

  const login = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not sign in.');
      setPassword('');
      await refresh();
    } catch (loginError) { setError(loginError.message); }
    finally { setBusy(false); }
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST', credentials: 'same-origin' });
    setState((current) => ({ ...current, authenticated: false }));
  };

  if (state.loading) return <main className="mx-auto min-h-[60vh] max-w-xl px-6 pt-36 text-sm text-black/50">Checking admin access…</main>;
  if (state.authenticated) return <><div className="mx-auto flex max-w-7xl justify-end px-6 pt-24"><Button type="button" label="Log out" variant="secondary" size="sm" onClick={logout} /></div><Outlet /></>;

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 py-32 text-black">
      <Card padding={7} className="w-full max-w-md">
      <form onSubmit={login} className="flex flex-col">
        <p className="text-xs font-bold uppercase tracking-widest text-black/45">Private area</p>
        <Heading level={1} className="mb-2 mt-2 text-3xl font-black">Admin sign in</Heading>
        <p className="mb-6 text-sm leading-relaxed text-black/60">Enter the admin password to manage your site and blog.</p>
        {!state.configured ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Admin password is not configured. Add <code>ADMIN_PASSWORD</code> to <code>.dev.vars</code> for local preview, or set it as a Cloudflare Worker secret.</p>
        ) : <>
          <label className="mb-4 block text-sm font-bold" htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="-mt-2 mb-4 w-full rounded-lg border border-black/20 px-3 py-3 text-sm outline-none focus:border-black" />
          <Button type="submit" label={busy ? 'Signing in…' : 'Sign in'} variant="primary" size="lg" isDisabled={busy} isLoading={busy} width="100%" />
        </>}
        {error && <p role="alert" className="mt-4 text-sm font-semibold text-red-700">{error}</p>}
      </form>
      </Card>
    </main>
  );
}
