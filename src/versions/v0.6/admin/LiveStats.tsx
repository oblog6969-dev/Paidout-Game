import { useEffect, useState } from 'react';
import Stats from './Stats';
import { adminCall, savedKey } from './adminApi';

type Live = { started: number; finished: number; players: number; data: Record<string, any> };

/** The Stats tab online: all players by default, or this browser's own records. */
export default function LiveStats({ local }: { local: Record<string, any> }) {
  const [source, setSource] = useState('live');
  const [live, setLive] = useState<Live | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    adminCall('/api/analytics', savedKey()).then(r => { if (current) setLive(r); }, e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, []);
  return <>
    <div className="toolbar"><label>Show<select value={source} onChange={e => setSource(e.target.value)}><option value="live">All players (live)</option><option value="local">This browser only</option></select></label></div>
    {source === 'local' ? <Stats data={local} /> : error ? <p className="notice" role="alert">{error}</p> : !live ? <p className="muted">Loading live data…</p> : <>
      <div className="tiles">{[['Players', live.players], ['Runs started', live.started], ['Runs finished', live.finished]].map(([label, n]) => <div className="tile" key={label}><span>{label}</span><strong>{n}</strong></div>)}</div>
      <Stats data={live.data} live />
    </>}
  </>;
}
