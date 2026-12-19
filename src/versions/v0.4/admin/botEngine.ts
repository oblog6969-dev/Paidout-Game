import { ACTIONS, CITIES, ENDINGS, actionStatus, cityOf, getEvent, makeRng, newRun, nightOptions, reducer, scoreOf } from '../Game';
import { prepareRun } from './dev';

export const policies = ['random-legal', 'keep-job', 'early-quit'] as const;
export type Policy = typeof policies[number];

export function simulate(city: string, seed: number, policy: Policy) {
  let s: any = prepareRun(newRun(city, seed, false), {}, `bot-${city}-${seed}-${policy}`);
  s = { ...s, dev: true };
  const rng = makeRng(seed ^ 0x12345678);
  const pick = <T,>(items: T[]) => items[Math.floor(rng() * items.length)];
  for (let steps = 0; steps < 1000 && s.phase !== 'ending'; steps++) {
    const c = cityOf(s);
    let a: any;
    switch (s.phase) {
      case 'case-file': a = { type: 'BEGIN' }; break;
      case 'pause': a = { type: 'PAUSE_ANSWER', answer: policy === 'random-legal' ? rng() > .5 : false }; break;
      case 'summary': a = { type: 'NEXT_DAY' }; break;
      case 'event': {
        const ev = getEvent(s.event);
        const choices = ev?.ch.map((ch, i) => ({ ch, i })).filter(({ ch }) => !ch.need || !ch.need(s, c)) || [];
        if (!choices.length) throw new Error(`No legal choice: ${s.event}`);
        let choice: any = pick(choices);
        if (policy !== 'random-legal') {
          // Keeping a job is a policy preference, never an exception to choice rules.
          const safe = choices.filter(({ ch }) => !ch.quit && ch.chance == null);
          if (safe.length) choice = safe[0];
        }
        a = { type: 'CHOOSE', i: choice.i }; break;
      }
      case 'actions': {
        if (policy === 'early-quit' && s.hasJob && s.day >= 10) { a = { type: 'QUIT' }; break; }
        const legal = ACTIONS.filter(action => actionStatus(action, s, c).ok);
        if (!legal.length) { a = { type: 'END_DAY' }; break; }
        if (policy === 'random-legal') {
          a = rng() < .12 ? { type: 'END_DAY' } : { type: 'ACT', id: pick(legal).id };
          break;
        }
        const priorities = [
          s.stats.health < 50 && 'use_med', s.stats.health < 50 && 'medicine',
          s.stats.food < 55 && 'eat_good', s.stats.food < 50 && 'soup', s.stats.food < 45 && 'eat_cheap',
          !s.inv.coat && c.winter > 0 && 'buy_coat', !s.inv.blanket && 'buy_blanket',
          s.stats.warmth < 40 && 'warm', s.stats.energy < 30 && 'rest',
          s.hasJob && 'work', !s.hasJob && s.stats.energy >= 30 && 'labor',
          s.stats.health < 85 && 'medicine', s.stats.food < 80 && 'eat_good', s.stats.energy < 85 && 'rest',
        ].filter(Boolean);
        const action = priorities.map(id => legal.find(x => x.id === id)).find(Boolean);
        a = action ? { type: 'ACT', id: action.id } : { type: 'END_DAY' };
        break;
      }
      case 'night': {
        const legal = nightOptions(s, c).filter(o => !o.need || s.money >= o.need);
        const opt = policy === 'random-legal' ? pick(legal) : legal.find(o => o.id === 'shelter') || legal[0];
        a = { type: 'SLEEP', where: opt.id }; break;
      }
      default: throw new Error(`Unexpected bot phase: ${s.phase}`);
    }
    const next = reducer(s, a);
    if (next === s) throw new Error(`Bot picked an illegal action: ${a.type}`);
    if (!Number.isFinite(next.money) || Object.values(next.stats).some(v => !Number.isFinite(v))) throw new Error('Non-finite bot state.');
    s = next;
  }
  if (s.phase !== 'ending') throw new Error('Bot exceeded 1000 steps.');
  return { city, policy, seed, day: s.day, ending: s.ending, score: scoreOf(s), history: s.history };
}

export type SweepRun = ReturnType<typeof simulate>;
export function sweepSummary(runs: SweepRun[]) {
  return Object.keys(CITIES).flatMap(city => policies.map(policy => {
    const rows = runs.filter(r => r.city === city && r.policy === policy);
    return { city, policy, runs: rows.length, survived: rows.filter(r => r.ending !== 'fallen').length,
      avgDay: rows.length ? rows.reduce((a, r) => a + r.day, 0) / rows.length : 0 };
  }));
}
export const endingCounts = (runs: SweepRun[]) => ENDINGS.map(e => ({ ...e, count: runs.filter(r => r.ending === e.id).length }));
