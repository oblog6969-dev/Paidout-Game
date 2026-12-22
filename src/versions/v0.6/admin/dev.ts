export type DevConfig = {
  weather?: number;
  start?: { money?: number; seed?: number; stats?: Record<string, number>; inv?: Record<string, boolean> };
  mult?: { cold?: number; price?: number; pay?: number };
  events?: { disabled?: string[]; pin?: string };
  flags?: { pause?: boolean; hideEffectPreviews?: boolean; hideResultDeltas?: boolean };
};

export const DEV_TOOLS = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEV === '1';

// Set in this browser when the live /admin page is unlocked. It only affects this
// browser's own games: changed runs are marked dev and are never sent to the server.
export const OVERRIDES_KEY = 'paid_admin';
const overridesOn = () => {
  if (DEV_TOOLS) return true;
  try { return localStorage.getItem(OVERRIDES_KEY) === '1'; } catch { return false; }
};

export const statKeys = ['health', 'warmth', 'food', 'energy', 'morale', 'reputation'];
const object = (x: any) => x !== null && typeof x === 'object' && !Array.isArray(x);
const finite = (x: any, lo: number, hi: number) => typeof x === 'number' && Number.isFinite(x) && x >= lo && x <= hi;

// Whitelist the complete override format at every storage boundary.
export function validateDev(value: any): DevConfig {
  if (!object(value)) throw new Error('Dev overrides must be an object.');
  const out: DevConfig = {};
  const number = (v: any, lo: number, hi: number) => {
    if (!finite(v, lo, hi)) throw new Error(`Expected a number between ${lo} and ${hi}.`);
    return v;
  };
  if (value.weather !== undefined) {
    out.weather = number(value.weather, 0, 6);
    if (!Number.isInteger(out.weather)) throw new Error('Weather must be an integer.');
  }
  if (value.start !== undefined) {
    if (!object(value.start)) throw new Error('Start settings must be an object.');
    const start: NonNullable<DevConfig['start']> = {};
    if (value.start.money !== undefined) start.money = number(value.start.money, 0, 1e12);
    if (value.start.seed !== undefined) {
      start.seed = number(value.start.seed, 0, 4294967295);
      if (!Number.isInteger(start.seed)) throw new Error('Seed must be an integer.');
    }
    if (value.start.stats !== undefined) {
      if (!object(value.start.stats)) throw new Error('Stats must be an object.');
      start.stats = {};
      for (const key of statKeys) if (value.start.stats[key] !== undefined) start.stats[key] = number(value.start.stats[key], 0, 100);
      if (!Object.keys(start.stats).length) delete start.stats;
    }
    if (value.start.inv !== undefined) {
      if (!object(value.start.inv)) throw new Error('Gear must be an object.');
      start.inv = {};
      for (const key of ['coat', 'blanket', 'spot']) if (value.start.inv[key] !== undefined) {
        if (typeof value.start.inv[key] !== 'boolean') throw new Error('Gear values must be boolean.');
        start.inv[key] = value.start.inv[key];
      }
      if (!Object.keys(start.inv).length) delete start.inv;
    }
    if (Object.keys(start).length) out.start = start;
  }
  if (value.mult !== undefined) {
    if (!object(value.mult)) throw new Error('Multipliers must be an object.');
    out.mult = {};
    for (const key of ['cold', 'price', 'pay']) if (value.mult[key] !== undefined) {
      const n = number(value.mult[key], 0, 100);
      if (n !== 1) out.mult[key] = n;
    }
    if (!Object.keys(out.mult).length) delete out.mult;
  }
  if (value.events !== undefined) {
    if (!object(value.events)) throw new Error('Events must be an object.');
    out.events = {};
    if (value.events.disabled !== undefined) {
      if (!Array.isArray(value.events.disabled) || value.events.disabled.some((id: any) => typeof id !== 'string')) throw new Error('Disabled events must be a list of IDs.');
      const ids = [...new Set<string>(value.events.disabled.map((id: string) => id.trim()).filter(Boolean))];
      if (ids.length) out.events.disabled = ids;
    }
    if (value.events.pin !== undefined) {
      if (typeof value.events.pin !== 'string') throw new Error('Pinned event must be an ID.');
      if (value.events.pin.trim()) out.events.pin = value.events.pin.trim();
    }
    if (!Object.keys(out.events).length) delete out.events;
  }
  if (value.flags !== undefined) {
    if (!object(value.flags)) throw new Error('Flags must be an object.');
    out.flags = {};
    for (const key of ['pause', 'hideEffectPreviews', 'hideResultDeltas'] as const) {
      if (value.flags[key] !== undefined && typeof value.flags[key] !== 'boolean') throw new Error(`${key} flag must be boolean.`);
      if (key === 'pause' ? value.flags[key] === false : value.flags[key] === true) out.flags[key] = value.flags[key];
    }
    if (!Object.keys(out.flags).length) delete out.flags;
  }
  return out;
}

export const hasOverrides = (config: DevConfig = {}) => Object.keys(config).length > 0;
export function readDev(): DevConfig {
  if (!overridesOn()) return {};
  try { return validateDev(JSON.parse(localStorage.getItem('lsg_dev') || '{}')); } catch { return {}; }
}

export function prepareRun(s: any, config: DevConfig = {}, runId = `legacy-${s.cityId}-${s.seed}`, mode = 'story') {
  const devConfig = overridesOn() ? validateDev(config) : {};
  const seed = devConfig.start?.seed ?? s.seed;
  const money = devConfig.start?.money ?? s.money;
  return { ...s, seed, rng: seed >>> 0, money, peak: money, runId, mode, durationMs: 0,
    stats: { ...s.stats, ...devConfig.start?.stats }, inv: { ...s.inv, ...devConfig.start?.inv },
    devConfig, dev: hasOverrides(devConfig) };
}

export function cityWithOverrides(city: any, s: any) {
  if (!overridesOn() || !s.devConfig?.mult) return city;
  const c = { ...city };
  for (const k of ['mealCheap', 'mealGood', 'shelter', 'coat', 'blanket', 'medicine']) c[k] *= s.devConfig.mult.price ?? 1;
  c.labor *= s.devConfig.mult.pay ?? 1;
  return c;
}

export const runMeta = (s: any) => ({ runId: s.runId || `legacy-${s.cityId}-${s.seed}`, seed: s.seed, city: s.cityId, dev: !!s.dev });

// Debug jumps use startDay to advance RNG, weather, event queues and dayStart together.
export function jumpDay(s: any, day: number, startDay: (s: any) => any) {
  if (!overridesOn() || !s || s.phase === 'ending' || !Number.isInteger(day) || day <= s.day || day > 30) return s;
  let n = { ...s, dev: true };
  while (n.day < day && n.phase !== 'ending') {
    if (n.day > 0 && !n.history.some((row: any) => row.d === n.day)) n = { ...n, history: [...n.history, { d: n.day, h: n.stats.health, m: n.money, w: n.stats.warmth, f: n.stats.food }] };
    n = startDay(n);
  }
  return n;
}
