import { CITIES, ENDINGS, STATS, getEvent } from '../Game';
import { validateDev } from './dev';

export const knownKeys = ['lsg_runs', 'lsg_events', 'lsg_feedback', 'lsg_prefs', 'lsg_v5_save', 'lsg_dev'];
const obj = (v: any) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v: any, min = -Infinity, max = Infinity) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const ending = (v: any) => ENDINGS.some(e => e.id === v);
const city = (v: any) => typeof v === 'string' && Object.hasOwn(CITIES, v);
const history = (v: any) => Array.isArray(v) && v.length <= 30 && v.every(r => obj(r) && Number.isInteger(r.d) && num(r.d, 1, 30) && ['h', 'w', 'f'].every(k => num(r[k], 0, 100)) && num(r.m, 0));
const stats = (v: any) => obj(v) && Object.keys(STATS).every(k => num(v[k], 0, 100));
const dayStart = (v: any) => obj(v) && stats(v.stats) && num(v.money, 0);

export function validateKey(key: string, value: any) {
  let valid = true;
  switch (key) {
    case 'lsg_runs': valid = Array.isArray(value) && value.every(r => obj(r) && city(r.city) && ending(r.ending) && num(r.day, 0, 30) && num(r.score) && num(r.seed, 0, 4294967295) && (r.history === undefined || history(r.history))); break;
    case 'lsg_events': valid = Array.isArray(value) && value.every(e => obj(e) && typeof e.type === 'string' && num(e.t)); break;
    case 'lsg_feedback': valid = Array.isArray(value) && value.every(f => obj(f) && num(f.t) && city(f.city) && ending(f.ending) && num(f.day, 0, 30) && (f.vote === 'up' || f.vote === 'down' || f.vote === null) && typeof f.text === 'string'); break;
    case 'lsg_prefs': valid = obj(value) && ['sound', 'tips'].every(k => value[k] === undefined || typeof value[k] === 'boolean') && (value.mode === undefined || ['story', 'strategy'].includes(value.mode)); break;
    case 'lsg_dev': validateDev(value); break;
    case 'lsg_v5_save':
      // T15: saves are now {schemaVersion, build, savedAt, state}; legacy raw v3 still accepted.
      if (obj(value) && 'schemaVersion' in value) value = value.state;
      valid = obj(value) && value.v === 3 && city(value.cityId) && Number.isInteger(value.day) && num(value.day, 0, 30) &&
        ['case-file', 'pause', 'event', 'actions', 'night', 'summary', 'ending'].includes(value.phase) &&
        stats(value.stats) &&
        num(value.money, 0) && num(value.seed, 0, 4294967295) && num(value.rng, 0, 4294967295) && num(value.ap, 0, 4) &&
        Number.isInteger(value.weather) && num(value.weather, 0, 6) && (value.forecast == null || (Number.isInteger(value.forecast) && num(value.forecast, 0, 6))) &&
        obj(value.inv) && ['coat', 'blanket', 'spot'].every(k => typeof value.inv[k] === 'boolean') && num(value.inv.medicine, 0) &&
        obj(value.flags) && obj(value.tags) && typeof value.hasJob === 'boolean' && num(value.injury, 0) &&
        Array.isArray(value.recent) && value.recent.every(r => obj(r) && typeof r.id === 'string' && num(r.d, 1, 30)) &&
        Array.isArray(value.log) && value.log.every(l => typeof l === 'string') && (value.history === undefined || history(value.history));
      if (valid && value.devConfig !== undefined) validateDev(value.devConfig);
      if (valid && value.phase !== 'case-file') valid = value.day >= 1 && Number.isInteger(value.forecast) && num(value.forecast, 0, 6) && dayStart(value.dayStart);
      if (valid && value.event != null) valid = typeof value.event === 'string' && !!getEvent(value.event);
      if (valid && value.phase === 'event') valid = !!getEvent(value.event);
      if (valid && value.phase === 'summary') valid = obj(value.summary) && dayStart(value.summary.before) && Array.isArray(value.summary.notes) && value.summary.notes.every(n => typeof n === 'string');
      break;
  }
  if (!valid) throw new Error(`Invalid ${key} data${key === 'lsg_v5_save' ? ' (requires a complete v: 3 save)' : ''}.`);
}

export function readLocal() {
  const data: Record<string, any> = {}, errors: string[] = [];
  for (const key of knownKeys) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) continue;
      const value = JSON.parse(raw);
      validateKey(key, value);
      data[key] = value;
    } catch (e) { errors.push(`${key}: ${e instanceof Error ? e.message : String(e)}`); }
  }
  return { data, errors };
}

export function exportLocal() {
  const keys: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key?.startsWith('lsg_')) keys[key] = localStorage.getItem(key)!;
  }
  return { format: 'paid-out-local-v1', keys };
}

export function parseImport(text: string): Record<string, string> {
  const file = JSON.parse(text);
  if (!obj(file) || file.format !== 'paid-out-local-v1' || !obj(file.keys)) throw new Error('Expected a Paid Out JSON export (paid-out-local-v1).');
  const entries = Object.entries(file.keys);
  if (!entries.length) throw new Error('The export contains no keys.');
  for (const [key, raw] of entries) {
    if (!/^lsg_[a-zA-Z0-9_]+$/.test(key) || typeof raw !== 'string') throw new Error('Only lsg_* keys with string values are allowed.');
    if (knownKeys.includes(key)) validateKey(key, JSON.parse(raw));
  }
  return Object.fromEntries(entries) as Record<string, string>;
}

export function importLocal(keys: Record<string, string>) {
  const previous = Object.fromEntries(Object.keys(keys).map(k => [k, localStorage.getItem(k)]));
  try {
    for (const [key, raw] of Object.entries(keys)) localStorage.setItem(key, raw);
  } catch (e) {
    for (const [key, raw] of Object.entries(previous)) {
      if (raw === null) localStorage.removeItem(key); else localStorage.setItem(key, raw);
    }
    throw e;
  }
}
