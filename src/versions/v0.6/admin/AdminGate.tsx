import { useEffect, useState, type FormEvent } from 'react';
import Admin from './Admin';
import { adminCall, allowOverrides, forgetKey, rememberKey, savedKey } from './adminApi';
import './admin.css';

/** The /admin page: asks for the admin key, has the server check it, then shows the dashboard. */
export default function AdminGate() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const unlock = async (key: string) => {
    setBusy(true); setError('');
    try {
      await adminCall('/api/messages', key);
      rememberKey(key); allowOverrides(true); setOpen(true);
    } catch (e) { forgetKey(); setError(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- check a remembered key once
  useEffect(() => { const key = savedKey(); if (key) void unlock(key); }, []);

  if (open) return <Admin onLock={() => { forgetKey(); allowOverrides(false); setOpen(false); }} />;
  return <main className="paid-admin">
    <header><div><p className="eyebrow">PAIDOUT / ADMIN</p><h1>Dashboard</h1></div><a href="/">Back to game ↗</a></header>
    {error && <p className="notice" role="alert">{error}</p>}
    <section><p>Enter the <code>ADMIN_KEY</code> set in Vercel.</p>
      <form className="toolbar" onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); void unlock(String(new FormData(e.currentTarget).get('key')).trim()); }}>
        <label>Admin key<input name="key" type="password" required autoComplete="current-password" /></label>
        <button disabled={busy}>{busy ? 'Checking…' : 'Open dashboard'}</button>
      </form></section>
  </main>;
}
