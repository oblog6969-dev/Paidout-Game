import { useEffect, useMemo, useRef, useState } from 'react';
import { CITIES } from '../Game';
import { endingCounts, policies, simulate, sweepSummary } from './botEngine';
import type { SweepRun } from './botEngine';

export default function Simulator() {
  const [n, setN] = useState(10), [seed, setSeed] = useState(1);
  const [rows, setRows] = useState<SweepRun[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [total, setTotal] = useState(0);
  const cancel = useRef(false), timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const matrix = useMemo(() => sweepSummary(rows), [rows]);
  useEffect(() => () => { cancel.current = true; clearTimeout(timer.current); }, []);
  const run = () => {
    if (!Number.isInteger(n) || n < 1 || n > 1000 || !Number.isInteger(seed) || seed < 0 || seed > 4294967295) { setError('Use 1–1000 runs per city/policy and an integer seed from 0 to 4294967295.'); return; }
    cancel.current = false; setBusy(true); setRows([]); setError('');
    const jobs = Object.keys(CITIES).flatMap(city => policies.flatMap(policy => Array.from({ length: n }, (_, i) => ({ city, policy, seed: (seed + i) >>> 0 }))));
    const result: SweepRun[] = []; let index = 0;
    setTotal(jobs.length);
    const chunk = () => {
      if (cancel.current) { setBusy(false); return; }
      try {
        const until = performance.now() + 12;
        do {
          const job = jobs[index++];
          result.push(simulate(job.city, job.seed, job.policy));
        } while (index < jobs.length && performance.now() < until);
        setRows([...result]);
        if (index < jobs.length) timer.current = setTimeout(chunk, 0); else setBusy(false);
      } catch (e) { setError(`${jobs[index - 1]?.city} / ${jobs[index - 1]?.policy} / seed ${jobs[index - 1]?.seed}: ${e instanceof Error ? e.message : e}`); setBusy(false); }
    };
    timer.current = setTimeout(chunk, 0);
  };
  const endings = endingCounts(rows);
  return <>
    <h2>Seeded bot simulator</h2><p>Runs the exported game engine in short chunks. Policies use legal action checks, event requirements and affordable sleep choices. Sweeps stay in memory and never write player analytics or saves. Current overrides are ignored for reproducible baseline comparisons.</p>
    <section><div className="toolbar"><label>Runs per city / policy<input type="number" min="1" max="1000" value={n} disabled={busy} onChange={e => setN(Number(e.target.value))} /></label><label>First seed<input type="number" min="0" max="4294967295" value={seed} disabled={busy} onChange={e => setSeed(Number(e.target.value))} /></label><button disabled={busy} onClick={run}>Run sweep</button><button className="secondary" disabled={!busy} onClick={() => { cancel.current = true; clearTimeout(timer.current); setBusy(false); }}>Stop</button></div><p role="status">{rows.length} / {total} runs{busy ? ' · Running…' : total && rows.length < total ? ' · Partial results' : ''}</p>{total > 0 && <progress value={rows.length} max={total} />}{error && <p role="alert" className="notice">{error}</p>}</section>
    <p className="muted">Keep-job prioritizes work and survival purchases. Early-quit leaves on day 10, then uses day labor and survival actions. Random-legal picks among legal actions and choices. No policy is an optimal solver.</p>
    {!rows.length ? <p className="empty">Run a sweep to see the survival matrix and ending coverage.</p> : <>
      <section><h3>City × policy survival matrix</h3><div className="table-scroll"><table><thead><tr><th>City</th>{policies.map(p => <th key={p}>{p}<br /><small>Survival · avg day · runs</small></th>)}</tr></thead><tbody>{Object.entries(CITIES).map(([id, city]) => <tr key={id}><th>{city.name}</th>{matrix.filter(r => r.city === id).map(r => <td key={r.policy}>{r.runs ? `${(r.survived / r.runs * 100).toFixed(1)}% · ${r.avgDay.toFixed(1)} · ${r.runs}` : '—'}</td>)}</tr>)}</tbody></table></div></section>
      <section><h3>Ending reachability in this sample</h3><div className="tiles">{endings.map(e => <div key={e.id} className={`tile ${!e.count ? 'unreached' : ''}`}><span>{e.name}</span><strong>{e.count}</strong>{!e.count && <small>Never reached in this sample</small>}</div>)}</div><p className="muted">A zero count flags limited sample coverage; it does not prove an ending is unreachable.</p></section>
      <section><h3>Inspect seeded results</h3><p className="muted">Latest 50 runs. Seed and policy reproduce the result within this engine version.</p><div className="table-scroll"><table><thead><tr><th>City / policy</th><th>Seed</th><th>Day</th><th>Ending</th><th>Score</th></tr></thead><tbody>{rows.slice(-50).map(r => <tr key={`${r.city}-${r.policy}-${r.seed}`}><th>{CITIES[r.city].name} / {r.policy}</th><td>{r.seed}</td><td>{r.day}</td><td>{r.ending}</td><td>{r.score}</td></tr>)}</tbody></table></div></section>
    </>}
  </>;
}
