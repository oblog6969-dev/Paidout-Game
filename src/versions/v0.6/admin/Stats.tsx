import { useState } from 'react';
import { CITIES, ENDINGS } from '../Game';

const mean = (rows: any[], k: string) => rows.length ? rows.reduce((a, r) => a + (Number(r[k]) || 0), 0) / rows.length : 0;
const pct = (n: number, d: number) => d ? `${(n / d * 100).toFixed(1)}%` : '—';
const median = (values: number[]) => {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b), i = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[i] : (sorted[i - 1] + sorted[i]) / 2;
};
const survived = (r: any) => r.ending !== 'fallen';

export function Curve({ points, label, percent = false }: { points: { day: number; value: number }[]; label: string; percent?: boolean }) {
  if (!points.length) return <p className="muted">No history available yet.</p>;
  const max = percent ? 100 : Math.max(1, ...points.map(p => p.value));
  const x = (day: number) => 36 + (day - 1) / 29 * 530;
  const y = (value: number) => 152 - value / max * 130;
  return <figure className="curve"><svg role="img" aria-label={label} viewBox="0 0 600 185">
    <title>{label}</title>
    {[0, .5, 1].map(v => <g key={v}><line x1="36" x2="566" y1={y(max * v)} y2={y(max * v)} stroke="#344052" /><text x="1" y={y(max * v) + 4}>{Math.round(max * v).toLocaleString()}{percent ? '%' : ''}</text></g>)}
    <polyline fill="none" stroke="#6cdbc5" strokeWidth="3" points={points.map(p => `${x(p.day)},${y(p.value)}`).join(' ')} />
    {points.map(p => <circle key={p.day} cx={x(p.day)} cy={y(p.value)} r="3" fill="#6cdbc5"><title>{`Day ${p.day}: ${p.value.toFixed(1)}${percent ? '%' : ''}`}</title></circle>)}
    {[1, 5, 10, 15, 20, 25, 30].map(d => <text key={d} x={x(d)} y="177" textAnchor="middle">{d}</text>)}
  </svg><figcaption>{label} · Days 1–30</figcaption></figure>;
}

export default function Stats({ data, live = false }: { data: Record<string, any>; live?: boolean }) {
  const [includeDev, setIncludeDev] = useState(false);
  const [city, setCity] = useState('');
  const [ending, setEnding] = useState('');
  const [day, setDay] = useState('');
  const [seed, setSeed] = useState('');
  const [metric, setMetric] = useState('h');
  const allRuns = data.lsg_runs || [];
  const devIds = new Set(allRuns.filter(r => r.dev).map(r => r.runId).filter(Boolean));
  if (data.lsg_v6_save?.dev && data.lsg_v6_save?.runId) devIds.add(data.lsg_v6_save.runId);
  const devSeeds = new Set(allRuns.filter(r => r.dev).map(r => `${r.city}-${r.seed}`));
  const included = (r: any) => includeDev || (!r.dev && !devIds.has(r.runId) && !(r.runId == null && devSeeds.has(`${r.city}-${r.seed}`)));
  const runs = allRuns.filter(included);
  const events = (data.lsg_events || []).filter(included);
  const feedback = (data.lsg_feedback || []).filter(included);
  const ups = feedback.filter(f => f.vote === 'up').length, downs = feedback.filter(f => f.vote === 'down').length;
  const comments = feedback.filter(f => (!city || f.city === city) && (!ending || f.ending === ending) && (!day || f.day === Number(day)) && (!seed || String(f.seed) === seed));
  const picked = events.filter(e => ['ACT', 'CHOOSE', 'SLEEP', 'QUIT', 'PAUSE_ANSWER'].includes(e.type));
  const groups: Record<string, any[]> = {};
  for (const e of picked) {
    const name = `${e.type} · ${e.ev ? `${e.ev} / ` : ''}${e.type === 'PAUSE_ANSWER' ? String(e.answer ?? 'legacy') : e.id ?? '—'}`;
    (groups[name] ||= []).push(e);
  }
  const durations = runs.filter(r => typeof r.durationMs === 'number' && r.durationMs > 0).map(r => r.durationMs);
  const med = median(durations);
  const survival = Array.from({ length: 30 }, (_, i) => ({ day: i + 1, value: runs.length ? runs.filter(r => survived(r) || r.day > i + 1).length / runs.length * 100 : 0 }));
  const history = Array.from({ length: 30 }, (_, i) => {
    const rows = runs.flatMap(r => (r.history || []).filter(row => row.d === i + 1));
    return rows.length ? { day: i + 1, value: mean(rows, metric) } : null;
  }).filter(Boolean) as { day: number; value: number }[];
  const unique = (type: string, minDay = 0) => new Set(events.filter(e => e.type === type && (e.day ?? 0) >= minDay && e.runId).map(e => e.runId)).size;
  const funnel = [['Start', unique('run_start')], ['Day 1', unique('BEGIN')], ...[5, 10, 15, 20, 25].map(d => [`Day ${d}`, unique('NEXT_DAY', d)]), ['Finish', unique('run_end')], ['Share', unique('share')], ['Feedback', unique('feedback')]];

  return <>
    <div className="toolbar"><h2>{live ? 'All players' : 'Local playtest stats'}</h2>{!live && <label className="check"><input type="checkbox" checked={includeDev} onChange={e => setIncludeDev(e.target.checked)} /> Include dev runs</label>}</div>
    <p className="muted">{live ? 'Live database. Uses the latest 1,000 finished runs, 5,000 events and 200 feedback entries. Runs with dev overrides are never sent.' : 'This browser only. Runs retain the latest 100 records; event rates and funnel use the latest 500 events.'} Survival means a completed 30-day run; all surviving endings count as wins. Unfinished saves are excluded.</p>
    <div className="tiles">{[['Runs', runs.length], ['Survival / win rate', pct(runs.filter(survived).length, runs.length)], ['Average day', runs.length ? mean(runs, 'day').toFixed(1) : '—'], ['Average score', runs.length ? mean(runs, 'score').toFixed(1) : '—'], ['Median active duration', med == null ? '—' : `${(med / 60000).toFixed(1)} min`]].map(([label, v]) => <div className="tile" key={label}><span>{label}</span><strong>{v}</strong></div>)}</div>
    {!runs.length && <p className="empty">No completed runs in this selection. {live ? 'No player has finished a run yet.' : 'Finish a game or import local data.'}</p>}
    <section><h3>Per city</h3><div className="table-scroll"><table><thead><tr>{['City', 'Runs', 'Survival / win', 'Avg day', 'Avg score'].map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{Object.entries(CITIES).map(([id, c]) => {
      const rows = runs.filter(r => r.city === id);
      return <tr key={id}><th>{c.name}</th><td>{rows.length}</td><td>{pct(rows.filter(survived).length, rows.length)}</td><td>{rows.length ? mean(rows, 'day').toFixed(1) : '—'}</td><td>{rows.length ? mean(rows, 'score').toFixed(1) : '—'}</td></tr>;
    })}</tbody></table></div></section>
    <div className="columns"><section><h3>Ending breakdown</h3>{ENDINGS.map(e => {
      const count = runs.filter(r => r.ending === e.id).length;
      return <div className="bar-row" key={e.id}><span>{e.name}</span><meter min={0} max={Math.max(1, runs.length)} value={count} /><span>{count} · {pct(count, runs.length)}</span></div>;
    })}</section><section><h3>Survival after each day</h3>{runs.length ? <Curve points={survival} label="Alive after day (% of completed runs)" percent /> : <p className="muted">No completed runs yet.</p>}<p className="muted">A death on day N is counted as lost on that day.</p></section></div>
    {!live && <section><h3>Money and stat history</h3><label>Average metric <select value={metric} onChange={e => setMetric(e.target.value)}>{[['h', 'Health'], ['m', 'Money ($)'], ['w', 'Warmth'], ['f', 'Food']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label><Curve points={history} label={`Mean ${({ h: 'health', m: 'money ($)', w: 'warmth', f: 'food' })[metric]} (runs with history)`} /><p className="muted">Older summaries without history are excluded from this curve.</p></section>}
    <section><h3>Run funnel (recent events)</h3><div className="tiles">{funnel.map(([label, n]) => <div className="tile" key={label}><span>{label}</span><strong>{n}</strong></div>)}</div><p className="muted">Unique run IDs per step; older events without a run ID are excluded. Truncation may leave later steps with larger counts.</p></section>
    <section><h3>Death causes</h3><div className="chips">{['cold', 'hunger', 'work_injury', 'event', 'crime', 'unknown'].map(cause => <span key={cause}>{cause}: {runs.filter(r => r.ending === 'fallen' && (r.deathCause || 'unknown') === cause).length}</span>)}</div></section>
    <section><h3>Action and event picks</h3>{!picked.length ? <p className="empty">No action events recorded yet.</p> : <div className="table-scroll"><table><thead><tr><th>Pick</th><th>Count</th><th>Share of type</th><th>Success (known outcomes)</th></tr></thead><tbody>{Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([name, rows]) => {
      const known = rows.filter(r => typeof r.ok === 'boolean');
      return <tr key={name}><th>{name}</th><td>{rows.length}</td><td>{pct(rows.length, picked.filter(e => e.type === rows[0].type).length)}</td><td>{pct(known.filter(r => r.ok).length, known.length)} ({known.length})</td></tr>;
    })}</tbody></table></div>}</section>
    <section><h3>Feedback · {ups} up / {downs} down · {pct(ups, ups + downs)} positive</h3><div className="toolbar">
      <label>City <select value={city} onChange={e => setCity(e.target.value)}><option value="">All</option>{Object.entries(CITIES).map(([id, c]) => <option key={id} value={id}>{c.name}</option>)}</select></label>
      <label>Ending <select value={ending} onChange={e => setEnding(e.target.value)}><option value="">All</option>{ENDINGS.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
      <label>Day <input type="number" min="1" max="30" value={day} onChange={e => setDay(e.target.value)} /></label>{!live && <label>Seed <input value={seed} onChange={e => setSeed(e.target.value)} /></label>}
    </div>{!comments.length ? <p className="empty">No feedback in this selection.</p> : comments.slice().reverse().map((f, i) => <article className="comment" key={`${f.t}-${i}`}><strong>{f.vote || 'Comment'} · {CITIES[f.city]?.name ?? 'No run'} · {f.ending ?? 'not finished'} · Day {f.day ?? '—'}</strong><p>{f.text || 'No comment.'}</p><small>{new Date(f.t).toLocaleString()} {!live && `· Seed ${f.seed} `}· Run {f.runId || 'legacy'}</small></article>)}</section>
  </>;
}
