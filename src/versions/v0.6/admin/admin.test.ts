// @ts-nocheck
import { describe, expect, it } from 'vitest';
import { CITIES, ENDINGS } from '../Game';
import { policies, simulate, sweepSummary, endingCounts } from './botEngine';
import { validateDev } from './dev';
import { validateKey } from './storage';

const cityIds = Object.keys(CITIES);
const endingIds = ENDINGS.map(e => e.id);

describe('simulate', () => {
  it('is deterministic', () => {
    for (const p of policies) expect(simulate('tokyo', 9, p)).toEqual(simulate('tokyo', 9, p));
  });
  it('all cities x 20 seeds x policies end validly within 30 days', () => {
    const runs = [];
    for (const city of cityIds) for (const p of policies) for (let seed = 1; seed <= 20; seed++) {
      const r = simulate(city, seed, p);
      runs.push(r);
      expect(endingIds).toContain(r.ending);
      expect(r.day).toBeGreaterThanOrEqual(1);
      expect(r.day).toBeLessThanOrEqual(30);
      expect(Number.isFinite(r.score)).toBe(true);
      for (const h of r.history) for (const v of [h.h, h.m, h.w, h.f]) expect(Number.isFinite(v)).toBe(true);
    }
    const sum = sweepSummary(runs);
    expect(sum.length).toBe(cityIds.length * policies.length);
    expect(sum.every(r => r.runs === 20 && r.survived <= 20)).toBe(true);
    expect(endingCounts(runs).reduce((a, e) => a + e.count, 0)).toBe(runs.length);
  });
});

describe('validateDev', () => {
  it('accepts empty and valid configs', () => {
    expect(validateDev({})).toEqual({});
    expect(validateDev({ weather: 3, start: { money: 50, stats: { health: 10 } }, mult: { cold: 2 } })).toEqual({ weather: 3, start: { money: 50, stats: { health: 10 } }, mult: { cold: 2 } });
  });
  it('drops default values', () => {
    expect(validateDev({ mult: { price: 1 }, flags: { pause: true, hideResultDeltas: false } })).toEqual({});
  });
  it.each([
    null, [], 'x', 5,
    { weather: 7 }, { weather: 1.5 }, { weather: NaN },
    { start: [] }, { start: { money: -1 } }, { start: { money: Infinity } }, { start: { seed: 1.5 } },
    { start: { stats: { health: 101 } } }, { start: { inv: { coat: 'yes' } } },
    { mult: { cold: -1 } }, { events: { disabled: [1] } }, { events: { pin: 5 } }, { flags: { pause: 'no' } },
  ])('rejects %j', bad => { expect(() => validateDev(bad)).toThrow(); });
});

describe('validateKey', () => {
  it('accepts good data', () => {
    expect(() => validateKey('lsg_prefs', { sound: true, mode: 'story' })).not.toThrow();
    expect(() => validateKey('lsg_events', [{ type: 'x', t: 1 }])).not.toThrow();
    expect(() => validateKey('lsg_runs', [{ city: cityIds[0], ending: endingIds[0], day: 5, score: 10, seed: 3 }])).not.toThrow();
    expect(() => validateKey('lsg_dev', { weather: 2 })).not.toThrow();
  });
  it('rejects bad data', () => {
    expect(() => validateKey('lsg_prefs', { sound: 'yes' })).toThrow();
    expect(() => validateKey('lsg_prefs', { mode: 'hard' })).toThrow();
    expect(() => validateKey('lsg_events', [{ type: 1, t: 1 }])).toThrow();
    expect(() => validateKey('lsg_runs', [{ city: 'atlantis', ending: endingIds[0], day: 5, score: 1, seed: 1 }])).toThrow();
    expect(() => validateKey('lsg_runs', [{ city: cityIds[0], ending: 'bogus', day: 5, score: 1, seed: 1 }])).toThrow();
    expect(() => validateKey('lsg_runs', 'nope')).toThrow();
    expect(() => validateKey('lsg_dev', { weather: 99 })).toThrow();
    expect(() => validateKey('lsg_v6_save', { v: 2 })).toThrow();
    expect(() => validateKey('lsg_v6_save', null)).toThrow();
  });
});
