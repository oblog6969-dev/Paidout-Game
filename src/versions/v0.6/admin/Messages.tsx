import { useEffect, useState, type FormEvent } from 'react';

type Message = { id: string; name: string; email: string; message: string; created_at: string; read_at: string | null };
type Inbox = { messages: Message[]; total: number; unread: number };

// Kept for this browser tab only, so it is not in localStorage or in JSON exports.
const KEY = 'paid_admin_key';

async function call(key: string, body?: unknown) {
  const res = await fetch('/api/messages', {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${key}`, ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const reply = await res.json().catch(() => null);
  if (!res.ok || !reply) throw new Error(reply?.error ? `Server says: ${reply.error}.` : `The messages API did not answer (${res.status}).`);
  return reply;
}

export default function Messages() {
  const [key, setKey] = useState(() => sessionStorage.getItem(KEY) ?? '');
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const load = (k: string) => run(async () => {
    setInbox(await call(k));
    sessionStorage.setItem(KEY, k); setKey(k);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- load once with a remembered key
  useEffect(() => { if (key) void load(key); }, []);

  const open = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void load(String(new FormData(e.currentTarget).get('key')).trim());
  };
  const mark = (m: Message) => run(async () => {
    await call(key, { id: m.id, read: !m.read_at });
    setInbox(await call(key));
  });
  const forget = () => { sessionStorage.removeItem(KEY); setKey(''); setInbox(null); setError(''); };

  return <>
    <h2>Support messages</h2>
    {error && <p className="notice" role="alert">{error}</p>}
    {!inbox ? <section><p>These come from the live database and hold names and emails. Enter the <code>ADMIN_KEY</code> set in Vercel.</p>
      <form className="toolbar" onSubmit={open}><label>Admin key<input name="key" type="password" required autoComplete="off" /></label><button disabled={busy}>{busy ? 'Loading…' : 'Show messages'}</button></form></section>
      : <>
        <div className="toolbar"><p>{inbox.unread} unread · {inbox.total} total{inbox.total > inbox.messages.length ? ` · showing the newest ${inbox.messages.length}` : ''}</p>
          <button className="secondary" disabled={busy} onClick={() => load(key)}>Reload messages</button><button className="secondary" onClick={forget}>Lock</button></div>
        {!inbox.messages.length && <p className="empty">No messages yet.</p>}
        {inbox.messages.map(m => <section key={m.id} className={m.read_at ? '' : 'unreached'}>
          <h3>{!m.read_at && 'New · '}{m.name}</h3>
          <p className="muted"><a href={`mailto:${encodeURIComponent(m.email)}`}>{m.email}</a> · {new Date(m.created_at).toLocaleString()}</p>
          <p style={{ whiteSpace: 'pre-wrap' }}>{m.message}</p>
          <button className="secondary" disabled={busy} onClick={() => mark(m)}>{m.read_at ? 'Mark as unread' : 'Mark as read'}</button>
        </section>)}
      </>}
  </>;
}
