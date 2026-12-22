import { useEffect, useState, type FormEvent } from 'react';
import { adminCall, forgetKey, rememberKey, savedKey } from './adminApi';

type Message = { id: string; name: string; email: string; message: string; created_at: string; read_at: string | null };
type Inbox = { messages: Message[]; total: number; unread: number };

const PATH = '/api/messages';

/** locked: this tab asks for the key itself (local dev). On /admin the page has asked already. */
export default function Messages({ locked }: { locked: boolean }) {
  const [key, setKey] = useState(savedKey);
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true); setError('');
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); }
    setBusy(false);
  };
  const load = (k: string) => run(async () => {
    setInbox(await adminCall(PATH, k));
    rememberKey(k); setKey(k);
  });
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect -- load once with a remembered key
  useEffect(() => { if (key) void load(key); }, []);

  const open = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void load(String(new FormData(e.currentTarget).get('key')).trim());
  };
  const mark = (m: Message) => run(async () => {
    await adminCall(PATH, key, { id: m.id, read: !m.read_at });
    setInbox(await adminCall(PATH, key));
  });
  const forget = () => { forgetKey(); setKey(''); setInbox(null); setError(''); };

  return <>
    <h2>Support messages</h2>
    {error && <p className="notice" role="alert">{error}</p>}
    {!inbox ? <section><p>These come from the live database and hold names and emails. Enter the <code>ADMIN_KEY</code> set in Vercel.</p>
      <form className="toolbar" onSubmit={open}><label>Admin key<input name="key" type="password" required autoComplete="off" /></label><button disabled={busy}>{busy ? 'Loading…' : 'Show messages'}</button></form></section>
      : <>
        <div className="toolbar"><p>{inbox.unread} unread · {inbox.total} total{inbox.total > inbox.messages.length ? ` · showing the newest ${inbox.messages.length}` : ''}</p>
          <button className="secondary" disabled={busy} onClick={() => load(key)}>Reload messages</button>{locked && <button className="secondary" onClick={forget}>Lock</button>}</div>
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
