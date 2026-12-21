import { useState } from 'react';
import { exportLocal, importLocal, knownKeys, parseImport } from './storage';

export default function Data({ data, perform }: any) {
  const [pending, setPending] = useState<Record<string, string> | null>(null);
  const prefs = { sound: true, tips: true, mode: 'story', ...data.lsg_prefs };
  let extraKeys: string[] = [];
  try { extraKeys = Object.keys(exportLocal().keys); } catch { /* read errors are shown by Admin */ }
  const keys = [...new Set([...knownKeys, ...extraKeys])];
  const raw = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
  const savePrefs = (patch: any) => perform(() => localStorage.setItem('lsg_prefs', JSON.stringify({ ...prefs, ...patch })), 'Preferences saved.');
  return <>
    <h2>Local data</h2><p>Exports include every <code>lsg_*</code> key in this browser. Import validates the entire file before writing, replaces only the listed keys, and requires a complete <code>v: 3</code> game save. Back up first.</p>
    <section><h3>Export / import JSON</h3><div className="toolbar">
      <button onClick={() => perform(() => {
        const blob = new Blob([JSON.stringify(exportLocal(), null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob), a = document.createElement('a');
        a.href = url; a.download = `paid-out-local-${new Date().toISOString().slice(0, 10)}.json`; a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }, 'Export downloaded.')}>Download JSON backup</button>
      <label>Choose JSON export<input type="file" accept="application/json,.json" onChange={async e => {
        const file = e.target.files?.[0];
        setPending(null);
        if (!file) return;
        try {
          const text = await file.text();
          perform(() => setPending(parseImport(text)), 'Import validated. Review the listed keys before applying.');
        } catch (error) { perform(() => { throw error; }); }
        e.target.value = '';
      }} /></label>
    </div>{pending && <div className="notice"><p>Validated keys: {Object.keys(pending).join(', ')}. Their existing values will be replaced.</p><button onClick={() => {
      if (!window.confirm(`Replace these local keys: ${Object.keys(pending).join(', ')}?`)) return;
      perform(() => { const checked = parseImport(JSON.stringify({ format: 'paid-out-local-v1', keys: pending })); importLocal(checked); setPending(null); }, 'Import applied.');
    }}>Apply validated import</button>{' '}<button className="secondary" onClick={() => setPending(null)}>Cancel</button></div>}</section>
    <section><h3>Preferences</h3><div className="toolbar">
      <label className="check"><input type="checkbox" checked={prefs.sound} onChange={e => savePrefs({ sound: e.target.checked })} /> Sound</label>
      <label className="check"><input type="checkbox" checked={prefs.tips} onChange={e => savePrefs({ tips: e.target.checked })} /> Tips</label>
      <label>Mode <select value={prefs.mode} onChange={e => savePrefs({ mode: e.target.value })}><option value="story">Story</option><option value="strategy">Strategy</option></select></label>
    </div></section>
    <section><h3>Storage keys</h3><div className="table-scroll"><table><thead><tr><th>Key</th><th>Stored characters</th><th>Reset</th></tr></thead><tbody>{keys.map(key => <tr key={key}><th><code>{key}</code></th><td>{raw(key)?.length ?? 0}</td><td><button className="danger" disabled={raw(key) === null} onClick={() => {
      if (window.confirm(`Clear only ${key} from this browser? This cannot be undone without a backup.`)) perform(() => localStorage.removeItem(key), `${key} cleared.`);
    }}>Clear key</button></td></tr>)}</tbody></table></div></section>
    <section><h3>Current save</h3>{data.lsg_v5_save ? <><p>{data.lsg_v5_save.cityId} · Day {data.lsg_v5_save.day} · {data.lsg_v5_save.phase} · Seed {data.lsg_v5_save.seed}{data.lsg_v5_save.dev ? ' · DEV' : ''}</p><details><summary>Inspect save JSON</summary><pre>{JSON.stringify(data.lsg_v5_save, null, 2)}</pre></details></> : <p className="empty">No valid unfinished save stored.</p>}</section>
  </>;
}
