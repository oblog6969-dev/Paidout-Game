import { useEffect, useState } from 'react';
import Stats from './Stats';
import Controls from './Controls';
import Data from './Data';
import Simulator from './Simulator';
import Messages from './Messages';
import LiveStats from './LiveStats';
import { readLocal } from './storage';
import './admin.css';

/** onLock is set on the live /admin page, and not in the local dev dashboard. */
export default function Admin({ onLock }: { onLock?: () => void }) {
  const [tab, setTab] = useState('Stats');
  const [snapshot, setSnapshot] = useState(readLocal);
  const [message, setMessage] = useState('');
  const [loads, setLoads] = useState(0);
  const [failed, setFailed] = useState(false);
  const refresh = () => setSnapshot(readLocal());
  useEffect(() => {
    window.addEventListener('storage', refresh);
    return () => window.removeEventListener('storage', refresh);
  }, []);
  const perform = (action: () => void, success = '') => {
    try { action(); refresh(); setFailed(false); setMessage(success); }
    catch (e) { setFailed(true); setMessage(e instanceof Error ? e.message : String(e)); }
  };
  const back = new URL(window.location.href);
  back.searchParams.delete('dev'); back.searchParams.set('v', 'v0.6');
  const backHref = onLock ? '/' : back.pathname + back.search + back.hash;
  return <main className="paid-admin">
    <header><div><p className="eyebrow">{onLock ? 'PAIDOUT / ADMIN' : 'PAIDOUT / DEVELOPER'}</p><h1>Control + Stats</h1></div><a href={backHref}>Back to game ↗</a></header>
    {onLock ? <p className="muted">Stats and Messages read the live database. Controls, Data and Simulator only affect this browser, not other players.</p> : <aside className="notice"><strong>Local dev tool · NO real security.</strong> This dashboard has no login. Only the Messages tab reads the server, and it needs the admin key. Anyone using this browser can inspect or change this local data. It does not show global player analytics.</aside>}
    <nav aria-label="Dashboard tabs">{['Stats', 'Controls', 'Data', 'Simulator', 'Messages'].map(name => <button key={name} aria-pressed={tab === name} onClick={() => { setTab(name); setMessage(''); }}>{name}</button>)}<button className="secondary refresh" onClick={() => { setLoads(loads + 1); perform(refresh, onLock ? 'Data refreshed.' : 'Local data refreshed.'); }}>Refresh</button>{onLock && <button className="secondary" onClick={onLock}>Lock</button>}</nav>
    {message && <p className={failed ? 'notice' : 'message'} role={failed ? 'alert' : 'status'}>{message}</p>}
    {!!snapshot.errors.length && <aside className="notice"><strong>Some local data could not be read. Valid keys remain available.</strong>{snapshot.errors.map(e => <p key={e}>{e}</p>)}<p>Export a backup or clear the affected key in Data.</p></aside>}
    {tab === 'Stats' && (onLock ? <LiveStats key={loads} local={snapshot.data} /> : <Stats data={snapshot.data} />)}
    {tab === 'Controls' && <Controls data={snapshot.data} perform={perform} />}
    {tab === 'Data' && <Data data={snapshot.data} perform={perform} />}
    {tab === 'Simulator' && <Simulator />}
    {tab === 'Messages' && <Messages key={loads} locked={!onLock} />}
    <footer>Browser-local records · v0.6 engine</footer>
  </main>;
}
