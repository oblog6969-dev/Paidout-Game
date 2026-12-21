// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { CITIES, ENDINGS, START_STATS, ACTIONS, actionStatus, cityOf, makeRng, newRun, nightOptions, reducer, scoreOf, startDay } from './Game';

const cityIds = Object.keys(CITIES);
const okState = (s: any) => {
  expect(Number.isFinite(s.money)).toBe(true);
  for (const v of Object.values(s.stats) as number[]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
};

describe('makeRng', () => {
  it('is deterministic per seed and in [0,1)', () => {
    const a = makeRng(42), b = makeRng(42), c = makeRng(43);
    const xs = Array.from({ length: 50 }, () => a()), ys = Array.from({ length: 50 }, () => b());
    expect(xs).toEqual(ys);
    expect(xs.every(x => x >= 0 && x < 1)).toBe(true);
    expect(Array.from({ length: 5 }, () => c())).not.toEqual(xs.slice(0, 5));
  });
});

describe('newRun + startDay', () => {
  it.each(cityIds)('%s produces valid state', city => {
    const s = newRun(city, 7, false);
    expect(s.phase).toBe('case-file');
    expect(s.day).toBe(0);
    okState(s);
    expect(s.stats).toEqual(START_STATS);
    const d = startDay(s);
    expect(d.day).toBe(1);
    expect(d.ap).toBe(4);
    expect(['actions', 'event', 'pause', 'ending']).toContain(d.phase);
    okState(d);
  });
});

describe('reducer', () => {
  const begin = (city = 'tokyo', seed = 3) => reducer(newRun(city, seed, false), { type: 'BEGIN' });
  const toActions = (s: any) => s.phase === 'event' ? reducer(s, { type: 'CHOOSE', i: 0 }) : s;

  it('BEGIN advances day; ignored outside case-file', () => {
    const s = begin();
    expect(s.day).toBe(1);
    expect(reducer(s, { type: 'BEGIN' })).toBe(s);
  });
  it('unknown action returns same state', () => {
    const s = newRun('tokyo', 1);
    expect(reducer(s, { type: 'NOPE' })).toBe(s);
  });
  it('ACT work spends AP and is bounded', () => {
    for (const city of cityIds) {
      const s: any = toActions(begin(city, 11));
      if (s.phase !== 'actions') continue;
      const c = cityOf(s);
      const legal = ACTIONS.filter(a => actionStatus(a, s, c).ok);
      expect(legal.length).toBeGreaterThan(0);
      const act = legal[0];
      const n = reducer(s, { type: 'ACT', id: act.id });
      expect(n.ap).toBe(s.ap - act.ap);
      okState(n);
    }
  });
  it('illegal ACT is a no-op', () => {
    const s: any = toActions(begin());
    expect(reducer(s, { type: 'ACT', id: 'does_not_exist' })).toBe(s);
  });
  it('END_DAY -> night -> BACK round trips; SLEEP reaches summary or ending', () => {
    const s: any = toActions(begin());
    if (s.phase !== 'actions') return;
    const night = reducer(s, { type: 'END_DAY' });
    expect(night.phase).toBe('night');
    expect(reducer(night, { type: 'BACK' }).phase).toBe('actions');
    const opts = nightOptions(night, cityOf(night));
    const sleep = reducer(night, { type: 'SLEEP', where: opts.find(o => !o.need)!.id });
    expect(['summary', 'ending']).toContain(sleep.phase);
    okState(sleep);
    expect(sleep.history.length).toBe(1);
  });
  it('QUIT permanently drops the job', () => {
    const s: any = toActions(begin());
    const q = reducer(s, { type: 'QUIT' });
    expect(q.hasJob).toBe(false);
    expect(q.quitDay).toBe(s.day);
    expect(q.phase).toBe('ending');
    expect(q.endReason).toBe('quit');
    expect(q.ending).toBe('walked');
  });
  it('is pure: same input gives same output', () => {
    const s: any = toActions(begin('new_york', 5));
    expect(reducer(s, { type: 'END_DAY' })).toEqual(reducer(s, { type: 'END_DAY' }));
  });
});

describe('scoreOf', () => {
  it('is finite and rises with money', () => {
    const s: any = newRun('tokyo', 1);
    const rich = { ...s, money: 5000 };
    expect(Number.isFinite(scoreOf(s))).toBe(true);
    expect(scoreOf(rich)).toBeGreaterThan(scoreOf(s));
  });
});

describe('data', () => {
  it('ENDINGS have unique ids', () => {
    const ids = ENDINGS.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('fallen');
  });
});
