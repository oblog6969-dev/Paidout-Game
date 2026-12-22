import { useState } from 'react';
import { DEV_TOOLS } from './dev';

export default function DevBanner({ active, run, act }: any) {
  const [day, setDay] = useState(5);
  if (!active) return null;
  return <aside style={{ position: 'relative', zIndex: 20, margin: '38px 12px 12px', padding: 12, border: '1px solid #f5c754', borderRadius: 8, background: '#29200c', color: '#ffe09a', font: '13px system-ui' }}>
    <strong>DEV OVERRIDES ACTIVE</strong> · Configured for new runs. Modified runs are excluded from dashboard stats by default. <a style={{ color: '#fff' }} href={DEV_TOOLS ? '?dev=1' : '/admin'}>Dashboard</a>
    {run && run.phase !== 'ending' && <details style={{ marginTop: 8 }}><summary>Live debug controls</summary>
      <p>Jumping skips sleep and applies each new day’s weather/events. Live edits mark this run as dev.</p>
      <label>Jump to day <input aria-label="Jump day" type="number" min={run.day + 1} max={30} value={day} onChange={e => setDay(Number(e.target.value))} style={{ width: 55 }} /></label>{' '}
      <button disabled={day <= run.day || day > 30} onClick={() => act({ type: 'DEV_JUMP_DAY', day })}>Jump</button>{' '}
      <button onClick={() => act({ type: 'DEV_PATCH', health: 100 })}>Restore health</button>
    </details>}
  </aside>;
}
