import { EVENTS, REV, START_STATS, WEATHER } from '../Game';
import { hasOverrides, statKeys, validateDev } from './dev';

export default function Controls({ data, perform }: any) {
  const config = data.lsg_dev || {};
  const eventIds = [...EVENTS.map(e => e.id), ...Object.keys(REV).map(d => `rev${d}`)];
  return <>
    <h2>Dev overrides</h2>
    <p>These controls write only <code>lsg_dev</code>. They apply to new v0.5 runs after returning to the game, and are saved with each run. Existing runs keep their original settings. Every affected run/event is stamped <code>dev: true</code>.</p>
    <p className={hasOverrides(config) ? 'notice' : 'muted'}>{hasOverrides(config) ? 'DEV OVERRIDES ACTIVE' : 'No overrides active.'}</p>
    <form key={JSON.stringify(config)} onSubmit={e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      perform(() => {
        const number = (key: string) => String(f.get(key) ?? '').trim() === '' ? undefined : Number(f.get(key));
        const candidate = {
          weather: number('weather'),
          start: { money: number('money'), seed: number('seed'), stats: Object.fromEntries(statKeys.map(k => [k, number(k)])), inv: Object.fromEntries(['coat', 'blanket', 'spot'].filter(k => f.get(k) !== '').map(k => [k, f.get(k) === 'true'])) },
          mult: Object.fromEntries(['cold', 'price', 'pay'].map(k => [k, number(k)])),
          events: { disabled: String(f.get('disabled')).split(/[\s,]+/).filter(Boolean), pin: String(f.get('pin')) },
          flags: { pause: f.get('pause') !== 'off', hideEffectPreviews: f.get('hideEffectPreviews') === 'on', hideResultDeltas: f.get('hideResultDeltas') === 'on' },
        };
        for (const id of [...candidate.events.disabled, candidate.events.pin].filter(Boolean)) if (!eventIds.includes(id)) throw new Error(`Unknown event ID: ${id}`);
        const next = validateDev(candidate);
        localStorage.setItem('lsg_dev', JSON.stringify(next));
      }, 'Overrides saved. Start a new run to apply them.');
    }}>
      <section><h3>Weather and start preset</h3><div className="fields">
        <label>Force weather<select name="weather" defaultValue={config.weather ?? ''}><option value="">Off (normal weather)</option>{WEATHER.map((w, i) => <option key={i} value={i}>{i} · {w.name}</option>)}</select></label>
        <label>Start money ($)<input name="money" type="number" min="0" max="1000000000000" step="any" placeholder="Default: 0" defaultValue={config.start?.money ?? ''} /></label>
        <label>Fixed seed<input name="seed" type="number" min="0" max="4294967295" step="1" placeholder="Off (random)" defaultValue={config.start?.seed ?? ''} /></label>
        {statKeys.map(k => <label key={k}>Start {k}<input name={k} type="number" min="0" max="100" step="1" placeholder={`Default: ${START_STATS[k]}`} defaultValue={config.start?.stats?.[k] ?? ''} /></label>)}
        {['coat', 'blanket', 'spot'].map(k => <label key={k}>Start {k}<select name={k} defaultValue={config.start?.inv?.[k] === undefined ? '' : String(config.start.inv[k])}><option value="">Default</option><option value="true">Yes</option><option value="false">No</option></select></label>)}
      </div><p className="muted">Blank numeric fields use game defaults. Seed 0 and money 0 are valid overrides.</p></section>
      <section><h3>Difficulty</h3><div className="fields">{['cold', 'price', 'pay'].map(k => <label key={k}>{k} multiplier<input name={k} type="number" min="0" max="100" step="any" placeholder="Default: 1" defaultValue={config.mult?.[k] ?? ''} /></label>)}</div></section>
      <section><h3>Effect visibility</h3><div className="fields">
        <label><input name="hideEffectPreviews" type="checkbox" defaultChecked={!!config.flags?.hideEffectPreviews} /> Hide effect previews</label>
        <label><input name="hideResultDeltas" type="checkbox" defaultChecked={!!config.flags?.hideResultDeltas} /> Hide result deltas</label>
      </div><p className="muted">Both are off by default. Hide previews to choose by instinct and common sense; hide result deltas to keep only the story of what happened. Current stat rings and money stay visible.</p></section>
      <section><h3>Events and feature flags</h3><div className="fields">
        <label>Disabled event IDs<textarea name="disabled" placeholder="wallet, dumpster, rev5" defaultValue={(config.events?.disabled || []).join(', ')} /></label>
        <label>Pinned event<select name="pin" defaultValue={config.events?.pin || ''}><option value="">Off</option>{eventIds.map(id => <option key={id}>{id}</option>)}</select></label>
        <label>Pause modals (days 5/15/25)<select name="pause" defaultValue={config.flags?.pause === false ? 'off' : 'on'}><option value="on">On (default)</option><option value="off">Off</option></select></label>
      </div><p className="muted">A pinned event takes priority when its conditions are legal. Disabled IDs take priority over the pin. IDs: {eventIds.join(', ')}.</p></section>
      <div className="toolbar"><button type="submit">Save overrides</button><button type="button" className="secondary" onClick={() => perform(() => localStorage.setItem('lsg_dev', '{}'), 'All overrides disabled for new runs.')}>Disable all overrides</button></div>
    </form>
  </>;
}
