/*
  LIFE SURVIVAL — v0.3
  Single-file React component (default export).
  Structure:  1) Data   2) Pure game engine (no React)   3) Storage + analytics   4) UI
  The engine is pure, so it can later run on a server or inside a balance bot.
  Save + analytics are stored in localStorage for now (ready to sync to Supabase).
*/
import { useReducer, useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";

/* ════════════════════════ 1) DATA ════════════════════════ */

const CITIES = {
  new_york: { name: "New York", icon: "🗽", difficulty: 7, winter: 4, blizzard: 0.12, charity: 0.8, labor: 22, mealCheap: 7, mealGood: 18, shelter: 25, coat: 60, blanket: 15, medicine: 12, flavor: "The city that never sleeps doesn't care if you freeze.", sky: ["#0c1929", "#1a2a40", "#2c3e50"] },
  tokyo: { name: "Tokyo", icon: "🗼", difficulty: 6, winter: 3, blizzard: 0.04, charity: 0.6, labor: 18, mealCheap: 5, mealGood: 15, shelter: 20, coat: 50, blanket: 12, medicine: 8, flavor: "Neon silence. Nobody sees you.", sky: ["#1a0a2e", "#2d1b4e", "#1a1a3e"] },
  berlin: { name: "Berlin", icon: "🏛️", difficulty: 5, winter: 4, blizzard: 0.1, charity: 0.85, labor: 14, mealCheap: 4, mealGood: 12, shelter: 15, coat: 40, blanket: 10, medicine: 6, flavor: "Cold concrete, colder wind. Warmth exists if you find it.", sky: ["#1c1c24", "#2a2a38", "#3a3a48"] },
  mumbai: { name: "Mumbai", icon: "🕌", difficulty: 4, winter: 1, blizzard: 0, charity: 0.8, labor: 5, mealCheap: 1.5, mealGood: 5, shelter: 6, coat: 15, blanket: 4, medicine: 2, flavor: "Warm air, but the streets bite back.", sky: ["#2e1a0a", "#4a2a10", "#3a2a1a"] },
  moscow: { name: "Moscow", icon: "⛪", difficulty: 8, winter: 5, blizzard: 0.22, charity: 0.5, labor: 14, mealCheap: 4, mealGood: 14, shelter: 18, coat: 45, blanket: 12, medicine: 7, flavor: "The cold can kill in hours. Don't stop moving.", sky: ["#0a1220", "#152238", "#1a2a44"] },
  lagos: { name: "Lagos", icon: "🌍", difficulty: 3, winter: 0, blizzard: 0, charity: 0.6, labor: 4, mealCheap: 1, mealGood: 4, shelter: 4, coat: 10, blanket: 3, medicine: 2, flavor: "No winter here. Survival takes a different grit.", sky: ["#1a2e0a", "#2a4a1a", "#2a3a1a"] },
};

const WEATHER = [
  { name: "Clear", icon: "☀️", cold: 6, desc: "Cold but clear skies.", fx: "none" },
  { name: "Overcast", icon: "☁️", cold: 8, desc: "A heavy grey lid over the city.", fx: "none" },
  { name: "Rain", icon: "🌧️", cold: 12, desc: "Cold rain soaks through everything.", fx: "rain" },
  { name: "Snow", icon: "🌨️", cold: 16, desc: "Snow drifts through the streets.", fx: "snow" },
  { name: "Heavy snow", icon: "❄️", cold: 20, desc: "Thick snow buries the sidewalks.", fx: "snow-heavy" },
  { name: "Extreme cold", icon: "🥶", cold: 26, desc: "Every breath burns your lungs.", fx: "frost" },
  { name: "Blizzard", icon: "🌪️", cold: 32, desc: "Whiteout. Stay inside if you can.", fx: "blizzard" },
];
// How much the weather's cold matters in each city (index = city.winter)
const COLD_FACTOR = [0.2, 0.45, 0.7, 0.85, 1, 1.15];

const STATS = {
  health: { label: "Health", icon: "❤️", color: "#e5534b", danger: 25 },
  warmth: { label: "Warmth", icon: "🔥", color: "#e8833a", danger: 20 },
  food: { label: "Food", icon: "🍞", color: "#e3b341", danger: 15 },
  energy: { label: "Energy", icon: "⚡", color: "#4c9be8", danger: 15 },
  morale: { label: "Morale", icon: "🙂", color: "#a371f7", danger: 20 },
  reputation: { label: "Rep", icon: "⭐", color: "#4a9e8e", danger: -1 },
};
const STAT_KEYS = Object.keys(STATS);
const START_STATS = { health: 75, warmth: 45, food: 50, energy: 70, morale: 50, reputation: 50 };

/* ── helpers ── */
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));
const val = (x, s, c) => (typeof x === "function" ? x(s, c) : x || {});
const scale = (c) => c.mealCheap / 4; // city price level (1 = Berlin)
const r1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => {
  const neg = n < 0; n = Math.abs(n); let t;
  if (n >= 1e9) t = `$${(n / 1e9).toFixed(1)}B`;
  else if (n >= 1e6) t = `$${(n / 1e6).toFixed(1)}M`;
  else if (n >= 1e4) t = `$${(n / 1e3).toFixed(1)}K`;
  else if (n < 10 && n % 1) t = `$${n.toFixed(1)}`;
  else t = `$${Math.round(n).toLocaleString("en-US")}`;
  return (neg ? "−" : "") + t;
};

/* ── job economy ── */
const grossPay = (d) => Math.pow(2, d - 1);
const taxRate = (d) => (d <= 10 ? 0 : d <= 20 ? 0.3 : 0.5);
const netPay = (d) => grossPay(d) * (1 - taxRate(d));
const stress = (d) => (d < 15 ? { hp: 0, mp: 0, inj: 0 } : d < 20 ? { hp: 2, mp: 3, inj: 0 } : d < 25 ? { hp: 5, mp: 5, inj: 0.1 } : { hp: 8, mp: 8, inj: 0.2 });

/* ── seeded random (same seed = same run; needed later for Daily Challenge) ── */
function makeRng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.state = () => a;
  return f;
}
const hashStr = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ── actions (data-driven: fx = preview, run = real result) ── */
const ACTIONS = [
  {
    id: "work", icon: "💼", label: "Work the job", ap: 2, wide: true,
    check: (s) => (!s.hasJob ? "hide" : s.injury > 0 ? "Injured — no work today" : s.stats.energy < 15 ? "Needs 15 ⚡" : null),
    fx: (s) => { const st = stress(s.day); return { money: netPay(s.day), energy: -15, health: -st.hp, morale: -st.mp }; },
    run: (s, c, r) => {
      const st = stress(s.day);
      const fx = { money: netPay(s.day), energy: -15, health: -st.hp, morale: -st.mp };
      const taxNote = taxRate(s.day) ? ` after ${taxRate(s.day) * 100}% tax` : "";
      if (st.inj && r() < st.inj) { fx.health -= 15; return { fx, set: { injury: 2 }, msg: `Earned ${fmt(fx.money)}${taxNote}. You got hurt on the job — no work tomorrow.`, bad: true }; }
      return { fx, msg: `Earned ${fmt(fx.money)}${taxNote}.` };
    },
  },
  {
    id: "labor", icon: "🧱", label: "Day labor", ap: 2, chance: 0.7,
    check: (s) => (s.stats.energy < 20 ? "Needs 20 ⚡" : null),
    fx: (s, c) => ({ money: c.labor, energy: -20, food: -8 }),
    run: (s, c, r) => (r() < 0.7
      ? { fx: { money: c.labor, energy: -20, food: -8 }, msg: `Hauled boxes all morning. +${fmt(c.labor)} cash.` }
      : { fx: { energy: -10 }, msg: "No work today. You waited for nothing.", bad: true }),
  },
  {
    id: "soup", icon: "🥣", label: "Soup kitchen", ap: 1, chance: (c) => c.charity,
    check: (s) => (s.usedSoup ? "Once a day" : null),
    fx: () => ({ food: 22, warmth: 4 }),
    run: (s, c, r) => (r() < c.charity
      ? { fx: { food: 22, warmth: 4 }, set: { usedSoup: true }, msg: "Hot soup and bread. Free." }
      : { fx: {}, set: { usedSoup: true }, msg: "The food ran out before your turn.", bad: true }),
  },
  { id: "eat_cheap", icon: "🍞", label: "Cheap meal", ap: 1, fx: (s, c) => ({ money: -c.mealCheap, food: 25, health: 1 }), msg: "A cheap, filling meal." },
  { id: "eat_good", icon: "🍲", label: "Good meal", ap: 1, fx: (s, c) => ({ money: -c.mealGood, food: 40, morale: 6, health: 4 }), msg: "A real meal. You feel human again." },
  { id: "warm", icon: "📚", label: "Warm up inside", ap: 1, check: (s) => (s.usedWarm ? "Once a day" : null), fx: () => ({ warmth: 12, morale: 2 }), run: () => ({ fx: { warmth: 12, morale: 2 }, set: { usedWarm: true }, msg: "You thaw out in the public library until closing." }) },
  { id: "rest", icon: "💤", label: "Rest", ap: 1, fx: () => ({ energy: 15 }), msg: "You rest on a bench." },
  {
    id: "search", icon: "🔍", label: "Search streets", ap: 1, chance: 0.4,
    check: (s) => (s.stats.energy < 10 ? "Needs 10 ⚡" : null),
    fx: () => ({ food: 15, energy: -10 }),
    run: (s, c, r) => {
      const x = r();
      if (x < 0.4) return { fx: { food: 15, energy: -10 }, msg: "You found some food." };
      if (x < 0.5) { const m = Math.max(0.5, r1(scale(c) * (2 + r() * 6))); return { fx: { money: m, energy: -10 }, msg: `You found ${fmt(m)} on the ground.` }; }
      if (x < 0.6) return { fx: { health: -8, energy: -10 }, msg: "You cut your hand on broken glass.", bad: true };
      return { fx: { energy: -10 }, msg: "Nothing useful today.", bad: true };
    },
  },
  {
    id: "help", icon: "🤝", label: "Help someone", ap: 1, tag: "compassionate",
    check: (s) => (s.stats.energy < 10 ? "Needs 10 ⚡" : null),
    fx: () => ({ reputation: 5, morale: 4, energy: -10 }),
    run: (s, c, r) => (r() < 0.25
      ? { fx: { reputation: 5, morale: 6, energy: -10, food: 10 }, msg: "You helped someone. They shared their lunch." }
      : { fx: { reputation: 5, morale: 4, energy: -10 }, msg: "You helped someone carry their bags." }),
  },
  {
    id: "beg", icon: "🙏", label: "Ask for change", ap: 1, chance: 0.4,
    fx: (s, c) => ({ money: Math.max(0.5, r1(scale(c) * 3)), reputation: -2, morale: -2 }),
    run: (s, c, r) => {
      if (r() < 0.4) { const m = Math.max(0.5, r1(scale(c) * (1 + r() * 4))); return { fx: { money: m, reputation: -2, morale: -2 }, msg: `People gave you ${fmt(m)}.` }; }
      return { fx: { reputation: -2, morale: -4 }, msg: "Nobody stopped.", bad: true };
    },
  },
  { id: "buy_coat", icon: "🧥", label: "Buy a coat", ap: 1, check: (s) => (s.inv.coat ? "hide" : null), fx: (s, c) => ({ money: -c.coat }), inv: { coat: true }, msg: "A warm coat. The cold hurts 40% less now." },
  { id: "buy_blanket", icon: "🛏️", label: "Buy a blanket", ap: 1, check: (s) => (s.inv.blanket ? "hide" : null), fx: (s, c) => ({ money: -c.blanket }), inv: { blanket: true }, msg: "A thick blanket for street nights." },
  { id: "medicine", icon: "💊", label: "Buy medicine", ap: 1, check: (s) => (s.stats.health >= 100 ? "Health is full" : null), fx: (s, c) => ({ money: -c.medicine, health: 15 }), msg: "Medicine helps. +15 health." },
  { id: "use_med", icon: "💉", label: "Use saved medicine", ap: 1, check: (s) => (s.inv.medicine > 0 ? null : "hide"), fx: () => ({ health: 18 }), inv: (s) => ({ medicine: s.inv.medicine - 1 }), msg: "You take the medicine you saved." },
  {
    id: "crime", icon: "🔓", label: "Steal", ap: 2, chance: 0.5, danger: true, tag: "criminal",
    fx: (s, c) => ({ money: Math.round(scale(c) * 25), reputation: -8, energy: -10 }),
    run: (s, c, r) => {
      if (r() < 0.5) { const m = Math.round(scale(c) * (10 + r() * 30)); return { fx: { money: m, reputation: -8, energy: -10 }, msg: `You got away with ${fmt(m)}.` }; }
      return { fx: { health: -10, reputation: -15, energy: -10 }, msg: "Caught. Beaten and shamed.", bad: true };
    },
  },
];

/* ── events ── */
const EVENTS = [
  { id: "wallet", cat: "moral", title: "Lost wallet", desc: "A wallet lies in the gutter. Cash inside. Nobody is around.", ch: [
    { t: "Keep the money", i: "💰", fx: (s, c) => ({ money: Math.round(scale(c) * 15), reputation: -6 }), tag: "criminal" },
    { t: "Hand it in at a shop", i: "🏪", fx: { reputation: 10, morale: 8 }, tag: "honest" },
    { t: "Take a little, return the rest", i: "🤏", fx: (s, c) => ({ money: Math.round(scale(c) * 5), reputation: -2 }), tag: "pragmatic" },
  ] },
  { id: "dumpster", cat: "survival", title: "Dumpster find", desc: "Behind a restaurant: thrown-out food. It looks mostly fine.", ch: [
    { t: "Eat it", i: "🍕", fx: { food: 20 }, chance: 0.7, fail: { food: 8, health: -12 }, bad: "It was spoiled. You were sick all afternoon.", tag: "pragmatic" },
    { t: "Leave it", i: "🚶", fx: { morale: -2 }, tag: "cautious" },
    { t: "Share it with someone hungrier", i: "🤝", fx: { food: 10, reputation: 5, morale: 5 }, tag: "compassionate" },
  ] },
  { id: "mugger", cat: "survival", title: "Dark alley", desc: "A figure blocks your path and demands your cash.", when: (s) => s.money >= 2, ch: [
    { t: "Hand it over", i: "🙌", fx: (s, c) => ({ money: -Math.min(Math.ceil(s.money * 0.5), Math.round(scale(c) * 200)), morale: -8 }), tag: "cautious" },
    { t: "Fight back", i: "👊", fx: { energy: -15, morale: 5 }, chance: 0.5, fail: (s, c) => ({ health: -18, energy: -15, money: -Math.min(Math.ceil(s.money * 0.7), Math.round(scale(c) * 250)) }), bad: "You lost the fight — and the cash.", tag: "aggressive" },
    { t: "Run for it", i: "🏃", fx: { energy: -20 }, chance: 0.7, fail: (s, c) => ({ health: -8, money: -Math.min(Math.ceil(s.money * 0.5), Math.round(scale(c) * 200)) }), bad: "They caught you.", tag: "cautious" },
  ] },
  { id: "van", cat: "opportunity", title: "Charity van", desc: "A van hands out hot soup. Kind faces, long line.", ch: [
    { t: "Join the line", i: "🍲", fx: { food: 25, warmth: 5, morale: 5 }, tag: "pragmatic" },
    { t: "Let the elderly go first", i: "🫶", fx: { food: 12, reputation: 6, morale: 8 }, tag: "compassionate" },
    { t: "Too proud — walk on", i: "😤", fx: { morale: -3 }, tag: "cautious" },
  ] },
  { id: "alcove", cat: "survival", title: "Hidden alcove", desc: "A dry corner behind a building, out of the wind.", when: (s) => !s.inv.spot, ch: [
    { t: "Make it your spot", i: "🏕️", fx: { morale: 5 }, inv: { spot: true }, tag: "pragmatic", ok: "Street nights here are 40% less cold." },
    { t: "Share it with others", i: "🤝", fx: { reputation: 5, morale: 3 }, inv: { spot: true }, tag: "compassionate", ok: "Street nights here are 40% less cold." },
    { t: "Leave it", i: "🚶", fx: {}, tag: "cautious" },
  ] },
  { id: "sick", cat: "moral", title: "Someone worse off", desc: "A person lies shivering on the pavement. They look very sick.", ch: [
    { t: "Call for help", i: "📞", fx: { energy: -10, reputation: 5, morale: 5 }, tag: "compassionate" },
    { t: "Give them your blanket", i: "🛏️", need: (s) => (s.inv.blanket ? null : "You have no blanket"), fx: { reputation: 12, morale: 10 }, inv: { blanket: false }, tag: "compassionate" },
    { t: "Walk past", i: "🚶", fx: { morale: -5, reputation: -3 }, tag: "pragmatic" },
  ] },
  { id: "oddjob", cat: "opportunity", title: "Quick work", desc: "A shop owner needs a truck unloaded. Cash in hand.", ch: [
    { t: "Do it", i: "📦", fx: (s, c) => ({ money: r1(c.labor * 0.6), energy: -20, food: -8 }), tag: "pragmatic" },
    { t: "Ask for more money", i: "🤑", fx: (s, c) => ({ money: c.labor, energy: -20, food: -8 }), chance: 0.5, fail: { energy: -5 }, bad: "He found someone cheaper.", tag: "aggressive" },
    { t: "Too tired — pass", i: "✋", fx: {}, tag: "cautious" },
  ] },
  { id: "gamble", cat: "risk", title: "Street game", desc: "A card game on a milk crate. They wave you over.", when: (s, c) => s.money >= scale(c) * 5, ch: [
    { t: "Bet a little", i: "🎰", fx: (s, c) => ({ money: Math.round(scale(c) * 5) }), chance: 0.4, fail: (s, c) => ({ money: -Math.round(scale(c) * 5), morale: -5 }), bad: "You lost.", tag: "aggressive" },
    { t: "Just watch", i: "👀", fx: { morale: 2 }, tag: "cautious" },
    { t: "Walk away", i: "🚶", fx: {}, tag: "cautious" },
  ] },
  { id: "pharmacy", cat: "opportunity", title: "Dropped bag", desc: "Someone left a pharmacy bag on a bench. Medicine inside.", ch: [
    { t: "Keep it for later", i: "💊", fx: {}, inv: (s) => ({ medicine: s.inv.medicine + 1 }), tag: "pragmatic", ok: "Saved medicine: +18 health when used." },
    { t: "Return it to the pharmacy", i: "🏥", fx: { reputation: 8, morale: 5 }, tag: "honest" },
    { t: "Take one dose now", i: "💉", fx: { health: 6, reputation: -2 }, tag: "pragmatic" },
  ] },
  { id: "dog", cat: "survival", title: "Stray dog", desc: "A skinny dog follows you. Hopeful eyes.", when: (s) => !s.flags.dog, ch: [
    { t: "Share your food", i: "🦴", fx: { food: -8, morale: 12, reputation: 2 }, tag: "compassionate" },
    { t: "Let it stay with you", i: "🐕", fx: { morale: 8 }, flag: { dog: true }, tag: "compassionate", ok: "Your dog keeps you a little warmer at night." },
    { t: "Shoo it away", i: "👋", fx: { morale: -3 }, tag: "pragmatic" },
  ] },
  { id: "police", cat: "survival", title: "Move along", desc: "Officers tell you to leave. This area is off-limits now.", ch: [
    { t: "Comply quietly", i: "🚶", fx: { morale: -6, warmth: -5 }, tag: "cautious" },
    { t: "Explain your situation", i: "🗣️", fx: { morale: 3 }, chance: 0.4, fail: { morale: -8, reputation: -3 }, bad: "They didn't listen.", tag: "pragmatic" },
    { t: "Argue", i: "😡", fx: { reputation: -5, morale: -3 }, tag: "aggressive" },
  ] },
  { id: "kind", cat: "opportunity", title: "Kind stranger", desc: "Someone stops and hands you a warm drink and some cash.", ch: [
    { t: "Thank them warmly", i: "🙏", fx: (s, c) => ({ money: Math.round(scale(c) * 5), warmth: 8, morale: 10 }), tag: "compassionate" },
    { t: "Ask if they know of work", i: "💼", fx: (s, c) => ({ money: Math.round(scale(c) * 5), warmth: 5, morale: 6 }), tag: "pragmatic" },
    { t: "Take it silently", i: "😶", fx: (s, c) => ({ money: Math.round(scale(c) * 5), warmth: 5 }), tag: "cautious" },
  ] },
  { id: "register", cat: "risk", title: "Open register", desc: "A corner store. The till is open. The clerk has his back turned.", ch: [
    { t: "Grab cash and run", i: "💸", fx: (s, c) => ({ money: Math.round(scale(c) * 30), reputation: -15 }), chance: 0.5, fail: { health: -10, reputation: -18 }, bad: "He caught you at the door.", tag: "criminal" },
    { t: "Buy something small", i: "🛒", need: (s, c) => (s.money >= c.mealCheap ? null : "Not enough money"), fx: (s, c) => ({ money: -c.mealCheap, food: 20, morale: 3 }), tag: "honest" },
    { t: "Leave quietly", i: "🚪", fx: { morale: 2 }, tag: "honest" },
  ] },
  { id: "storm", cat: "survival", title: "Caught outside", desc: "The wind howls. The temperature drops fast.", when: (s, c) => c.winter >= 2, ch: [
    { t: "Sprint for shelter", i: "🏃", fx: { energy: -15, warmth: 4 }, tag: "cautious" },
    { t: "Huddle and endure", i: "🧊", fx: { warmth: -15, health: -6 }, tag: "aggressive" },
    { t: "Ask a shop to let you in", i: "🏪", fx: { warmth: 10 }, chance: 0.6, fail: { warmth: -10, morale: -5 }, bad: "They turned you away.", tag: "pragmatic" },
  ] },
  { id: "friend", cat: "moral", title: "A face from the past", desc: "An old friend from your former life recognizes you.", ch: [
    { t: "Ask them for help", i: "🤲", fx: (s, c) => ({ money: Math.round(scale(c) * 20), morale: -4 }), chance: 0.5, fail: { morale: -10 }, bad: "They made an excuse and left.", tag: "pragmatic" },
    { t: "Hide your face", i: "🫣", fx: { morale: -6 }, tag: "cautious" },
    { t: "Just talk for a while", i: "💬", fx: { morale: 10 }, tag: "honest" },
  ] },
  { id: "swap", cat: "opportunity", title: "Coat swap", desc: "A man offers his worn but warm coat for your blanket.", when: (s) => s.inv.blanket && !s.inv.coat, ch: [
    { t: "Trade", i: "🧥", fx: {}, inv: { blanket: false, coat: true }, tag: "pragmatic", ok: "The cold hurts 40% less now." },
    { t: "Keep your blanket", i: "🛏️", fx: {}, tag: "cautious" },
  ] },
  { id: "volunteer", cat: "moral", title: "Shelter needs hands", desc: "A shelter is short of volunteers to serve dinner.", ch: [
    { t: "Help serve", i: "🍽️", fx: { energy: -20, reputation: 10, food: 15, morale: 6 }, tag: "compassionate" },
    { t: "Not today", i: "🙅", fx: {}, tag: "cautious" },
  ] },
  { id: "docks", cat: "opportunity", title: "A rumor of work", desc: "Someone says the docks pay cash for loaders today.", when: (s) => s.stats.energy >= 25, ch: [
    { t: "Go to the docks", i: "⚓", fx: (s, c) => ({ money: c.labor * 2, energy: -25, food: -8 }), chance: 0.5, fail: { energy: -25 }, bad: "No job there. Just a long walk.", tag: "aggressive" },
    { t: "Ignore it", i: "🤷", fx: {}, tag: "cautious" },
  ] },
  { id: "child", cat: "moral", title: "Lost child", desc: "A small child is crying alone on a busy corner.", ch: [
    { t: "Stay and help find the parent", i: "🧒", fx: { energy: -10, reputation: 12, morale: 8 }, tag: "compassionate" },
    { t: "Point them to the police", i: "👮", fx: { reputation: 3 }, tag: "pragmatic" },
    { t: "Walk away", i: "🚶", fx: { reputation: -6, morale: -5 }, tag: "cautious" },
  ] },
  { id: "fever", cat: "survival", title: "Fever", desc: "You wake up shaking. Your head is burning.", ch: [
    { t: "Rest most of the day", i: "🛌", fx: { ap: -2, health: 4, energy: 10 }, tag: "cautious" },
    { t: "Push through it", i: "😣", fx: { health: -10 }, tag: "aggressive" },
    { t: "Buy medicine", i: "💊", need: (s, c) => (s.money >= c.medicine ? null : "Not enough money"), fx: (s, c) => ({ money: -c.medicine, health: 6 }), tag: "pragmatic" },
  ] },
  { id: "drunk", cat: "moral", title: "Dropped bills", desc: "A drunk man stumbles past. Bills fall from his pocket.", ch: [
    { t: "Run after him and return it", i: "🏃", fx: { reputation: 6, morale: 4 }, tag: "honest" },
    { t: "Keep it", i: "💵", fx: (s, c) => ({ money: Math.round(scale(c) * 12), reputation: -4 }), tag: "criminal" },
    { t: "Ignore it", i: "🙈", fx: {}, tag: "cautious" },
  ] },
  { id: "turf", cat: "risk", title: "Turf war", desc: "Two men claim your hidden spot is theirs.", when: (s) => s.inv.spot, ch: [
    { t: "Stand your ground", i: "👊", fx: { energy: -15, morale: 5 }, chance: 0.5, fail: { health: -15, morale: -5 }, failInv: { spot: false }, bad: "You lost the fight and the spot.", tag: "aggressive" },
    { t: "Leave the spot", i: "🚶", fx: { morale: -6 }, inv: { spot: false }, tag: "cautious" },
    { t: "Offer to share", i: "🤝", fx: { reputation: 6, morale: 2 }, tag: "compassionate" },
  ] },
  { id: "snowball", cat: "survival", title: "Snowball fight", desc: "Kids pelt you with snowballs and laugh.", when: (s, c) => c.winter >= 3, ch: [
    { t: "Laugh and throw one back", i: "☃️", fx: { morale: 6, warmth: -4 }, tag: "compassionate" },
    { t: "Yell at them", i: "😠", fx: { morale: -3, reputation: -2 }, tag: "aggressive" },
  ] },
  { id: "clinic", cat: "opportunity", title: "Free clinic", desc: "A free clinic opens today. The queue is long.", ch: [
    { t: "Wait in line", i: "🏥", fx: { ap: -2, health: 20 }, tag: "cautious" },
    { t: "Skip it", i: "🙅", fx: {}, tag: "pragmatic" },
  ] },
  { id: "recruiter", cat: "risk", title: "Shady offer", desc: "A man offers fast cash to deliver a 'package'. No questions.", ch: [
    { t: "Take the job", i: "📦", fx: (s, c) => ({ money: Math.round(scale(c) * 60), reputation: -10 }), chance: 0.6, fail: { health: -20, reputation: -20 }, bad: "The deal went wrong. You barely got away.", tag: "criminal" },
    { t: "Refuse", i: "✋", fx: { morale: 3 }, tag: "honest" },
  ] },
  { id: "patrol", cat: "opportunity", title: "Night patrol", desc: "Volunteers hand out blankets from a cart.", when: (s) => !s.inv.blanket, ch: [
    { t: "Take one", i: "🛏️", fx: { morale: 4 }, inv: { blanket: true }, tag: "pragmatic" },
    { t: "Tell them to give it to someone else", i: "🫶", fx: { reputation: 6, morale: 4 }, tag: "compassionate" },
  ] },
  { id: "music", cat: "survival", title: "Street musician", desc: "A man plays guitar under a bridge. People gather.", ch: [
    { t: "Sing along", i: "🎶", fx: { morale: 10 }, tag: "compassionate" },
    { t: "Tip him", i: "🪙", need: (s, c) => (s.money >= Math.max(1, Math.round(scale(c))) ? null : "Not enough money"), fx: (s, c) => ({ money: -Math.max(1, Math.round(scale(c))), morale: 6, reputation: 3 }), tag: "compassionate" },
    { t: "Keep walking", i: "🚶", fx: {}, tag: "cautious" },
  ] },
  { id: "lunch", cat: "opportunity", title: "Coworker's lunch", desc: "A coworker has extra food and offers you some.", when: (s) => s.hasJob, ch: [
    { t: "Accept, thank them", i: "🥪", fx: { food: 20, morale: 4 }, tag: "compassionate" },
    { t: "Decline politely", i: "🙂", fx: { morale: 1 }, tag: "cautious" },
  ] },
];

/* ── the job's dark side (only while you still have the job) ── */
const REV = {
  5: { title: "Uneasy feeling", desc: "Your supervisor leans close: \"Don't ask where the shipments go. Better that way.\"", ch: [
    { t: "Ignore it", i: "🙈", fx: { morale: -2 }, tag: "cautious" },
    { t: "Ask questions", i: "❓", fx: { morale: 3 }, tag: "honest" },
    { t: "Remember it", i: "📝", fx: {}, tag: "pragmatic" },
  ] },
  10: { title: "The truth", desc: "You find the books. The company launders money through shell accounts. Your work is part of it.", ch: [
    { t: "Keep working — you need it", i: "💰", fx: { morale: -8, reputation: -4 }, tag: "criminal" },
    { t: "Confront your boss", i: "😤", fx: { reputation: 5, morale: 5 }, chance: 0.5, fail: { morale: -6 }, bad: "He laughs: \"Get back to work.\"", tag: "aggressive" },
    { t: "Quietly gather evidence", i: "🔍", fx: { morale: -2 }, flag: { evidence: true }, tag: "honest", ok: "You now hold evidence." },
  ] },
  15: { title: "A promotion", desc: "The boss likes you. \"Bigger shipments. Bigger bonus. Don't ask questions.\"", ch: [
    { t: "Take the bonus", i: "💵", fx: (s) => ({ money: Math.round(netPay(s.day) * 0.5), morale: -8, reputation: -4 }), tag: "criminal" },
    { t: "Copy the records secretly", i: "📁", fx: { morale: -3 }, chance: 0.75, fail: { morale: -10, health: -5 }, flag: { evidence: true }, bad: "Security nearly caught you.", tag: "honest", ok: "You now hold evidence." },
    { t: "Refuse the bonus", i: "🙅", fx: { morale: 4 }, tag: "cautious" },
  ] },
  20: { title: "Point of no return", desc: "Someone got badly hurt because of the operation. You know too much.", ch: [
    { t: "Quit the job", i: "🚪", fx: { morale: 12, reputation: 8 }, quit: true, tag: "honest" },
    { t: "Keep going", i: "😔", fx: { morale: -15, reputation: -10 }, tag: "criminal" },
    { t: "Quit and tip off the press", i: "📢", fx: { morale: 10, reputation: 15 }, quit: true, flag: { whistle: true }, tag: "honest" },
  ] },
  25: { title: "The investigators", desc: "Federal agents question everyone at work. Your boss watches you closely.", ch: [
    { t: "Testify with your evidence", i: "⚖️", need: (s) => (s.flags.evidence ? null : "You have no evidence"), fx: { reputation: 25, morale: 15 }, quit: true, flag: { testified: true }, tag: "honest" },
    { t: "Stay silent, keep working", i: "🤐", fx: { reputation: -10, morale: -10 }, tag: "criminal" },
    { t: "Quit and disappear", i: "🚪", fx: { morale: -5 }, quit: true, tag: "cautious" },
  ] },
};

const ENDINGS = [
  { id: "fallen", name: "The Fallen", icon: "🕯️", color: "#8b2020", desc: "The city claimed another soul. You deserved better.", test: (s) => s.stats.health <= 0 },
  { id: "whistle", name: "The Whistleblower", icon: "⚖️", color: "#2f81f7", desc: "You walked away from the money and exposed the truth.", test: (s) => s.flags.testified || s.flags.whistle },
  { id: "criminal", name: "The Criminal", icon: "🔒", color: "#6b2fa0", desc: "You survived. But what did it cost your soul?", test: (s) => s.stats.reputation < 25 && s.tags.criminal >= 10 },
  { id: "hero", name: "The Community Hero", icon: "🌟", color: "#1a8a5a", desc: "With almost nothing, you gave everything. The city remembers.", test: (s) => s.stats.reputation >= 75 },
  { id: "billionaire", name: "The Billionaire", icon: "👑", color: "#b8960c", desc: "From zero to the summit. The view is lonely up here.", test: (s) => s.money >= 1e8 },
  { id: "entrepreneur", name: "The Climber", icon: "📈", color: "#2070b0", desc: "You built something real from nothing.", test: (s) => s.money >= 5e4 },
  { id: "survivor", name: "The Survivor", icon: "🔥", color: "#6a6a6a", desc: "You made it. Barely. But you made it.", test: () => true },
];

const TIPS = {
  1: "Each action costs Action Points (●). Hover or focus a card to preview its effect on your rings.",
  2: "The job pays tiny amounts now, but doubles every day. Day labor pays more today. Which do you trust?",
  3: "Keep 🔥 Warmth above 20 and 🍞 Food above 15 — or you lose ❤️ Health every night.",
};

/* ════════════════════════ 2) ENGINE (pure) ════════════════════════ */

function rollWeather(c, r) {
  const x = r();
  if (x < c.blizzard) return 6;
  if (c.winter >= 2 && x < c.blizzard + 0.08) return 5;
  if (c.winter >= 3 && x < 0.5) return r() < 0.5 ? 3 : 4;
  if (x < 0.62) return 2;
  if (x < 0.82) return 1;
  return 0;
}

const coldOf = (s, c, mult) => {
  const W = WEATHER[s.weather];
  return Math.round(W.cold * COLD_FACTOR[c.winter] * mult * (s.inv.coat ? 0.6 : 1));
};
const dayChill = (s, c) => -coldOf(s, c, 0.45);
const NIGHT_FOOD = 18;

function nightOptions(s, c) {
  const half = (v) => (s.stats.morale < 20 ? Math.round(v / 2) : v);
  const street = -Math.round(coldOf(s, c, 1) * (s.inv.spot ? 0.6 : 1)) + (s.inv.blanket ? 6 : 0) + (s.flags.dog ? 3 : 0);
  const helps = [s.inv.coat && "coat", s.inv.blanket && "blanket", s.inv.spot && "hidden spot", s.flags.dog && "dog"].filter(Boolean);
  return [
    { id: "street", icon: s.inv.spot ? "🏕️" : "🌃", label: s.inv.spot ? "Your hidden spot" : "Sleep on the street", fx: { warmth: street, energy: half(35), health: -2, morale: -2 }, note: helps.length ? `Helped by: ${helps.join(", ")}` : "Free, but exposed" },
    { id: "shelter", icon: "🏠", label: "Pay for a shelter bed", fx: { money: -c.shelter, warmth: Math.max(12, 45 - s.stats.warmth), energy: half(55), morale: 4 }, need: c.shelter, note: "Warm, safe, costs money" },
  ];
}

// What happens overnight for a given sleep choice (used for preview AND real result)
function nightOutcome(s, opt) {
  const pre = applyFx(s, opt.fx, false);
  const warmth = pre.stats.warmth;
  const food = clamp(pre.stats.food - NIGHT_FOOD);
  let hp = 0, mo = 0; const notes = [];
  if (warmth < 10) { hp -= 12; notes.push("You nearly froze. −12 ❤️"); }
  else if (warmth < 20) { hp -= 7; notes.push("The cold got into your bones. −7 ❤️"); }
  if (food === 0) { hp -= 10; mo -= 5; notes.push("You are starving. −10 ❤️"); }
  else if (food < 15) { hp -= 5; mo -= 3; notes.push("Hunger kept you awake. −5 ❤️"); }
  if (hp === 0 && food >= 60 && warmth >= 40) { hp += 4; notes.push("Fed and warm — your body recovers. +4 ❤️"); }
  if (s.stats.morale < 20) notes.push("Low morale ruined your sleep (half energy).");
  const total = { ...opt.fx, food: (opt.fx.food || 0) - NIGHT_FOOD, health: (opt.fx.health || 0) + hp, morale: (opt.fx.morale || 0) + mo };
  return { total, extra: { food: -NIGHT_FOOD, health: hp, morale: mo }, notes };
}

function applyFx(s, fx, floats = true) {
  const stats = { ...s.stats }; let money = s.money, ap = s.ap; const items = [];
  for (const [k, raw] of (Object.entries(fx || {}) as [string, any][])) {
    if (!raw) continue;
    if (k === "money") { money = Math.max(0, money + raw); items.push({ t: `${raw > 0 ? "+" : "−"}${fmt(Math.abs(raw))}`, c: raw > 0 ? "#e3b341" : "#e5534b" }); }
    else if (k === "ap") { ap = Math.max(0, ap + raw); items.push({ t: `${raw} AP`, c: "#e5534b" }); }
    else if (k in stats) {
      const v = Math.round(raw); const nv = clamp(stats[k] + v);
      if (nv !== stats[k]) items.push({ t: `${v > 0 ? "+" : "−"}${Math.abs(v)} ${STATS[k].icon}`, c: v > 0 ? STATS[k].color : "#e5534b" });
      stats[k] = nv;
    }
  }
  const out = { ...s, stats, money, ap, peak: Math.max(s.peak || 0, money) };
  if (floats && items.length) out.fx = { n: (s.fx?.n || 0) + 1, items };
  return out;
}

function actionStatus(a, s, c) {
  const chk = a.check ? a.check(s, c) : null;
  if (chk === "hide") return { hidden: true };
  if (chk) return { reason: chk };
  if (s.ap < a.ap) return { reason: `Needs ${a.ap} AP` };
  const fx = a.fx(s, c);
  if (fx.money < 0 && s.money < -fx.money) return { reason: `Need ${fmt(-fx.money)}` };
  return { ok: true };
}
const chanceOf = (x, c) => (typeof x.chance === "function" ? x.chance(c) : x.chance);

const CAT_W = (d) => (d <= 10 ? { survival: 5, opportunity: 3, moral: 2, risk: 1 } : d <= 20 ? { survival: 3, opportunity: 3, moral: 3, risk: 2 } : { survival: 2, opportunity: 3, moral: 3, risk: 3 });

function pickEvent(s, c, r) {
  if (s.hasJob && REV[s.day]) return getEvent("rev" + s.day);
  if (s.day > 1 && r() < 0.15) return null; // some quiet days
  const recent = new Set(s.recent.filter((x) => s.day - x.d < 9).map((x) => x.id));
  const w = CAT_W(s.day);
  const pool = EVENTS.filter((e) => !recent.has(e.id) && (!e.when || e.when(s, c)));
  if (!pool.length) return null;
  let x = r() * pool.reduce((a, e) => a + (w[e.cat] || 1), 0);
  for (const e of pool) { x -= w[e.cat] || 1; if (x <= 0) return e; }
  return pool[pool.length - 1];
}
function getEvent(id) {
  if (!id) return null;
  if (id.startsWith("rev")) { const d = +id.slice(3); return REV[d] ? { ...REV[d], id, cat: "revelation" } : null; }
  return EVENTS.find((e) => e.id === id) || null;
}

function snapshot(s) { return { d: s.day, h: s.stats.health, m: s.money, w: s.stats.warmth, f: s.stats.food }; }

function finish(s, reason) {
  const ending = ENDINGS.find((e) => e.test(s)).id;
  const history = s.history.length && s.history[s.history.length - 1].d === s.day ? s.history : [...s.history, snapshot(s)];
  return { ...s, phase: "ending", ending, endReason: reason, history };
}
const checkDeath = (s) => (s.stats.health <= 0 ? finish(s, "died") : s);

function startDay(s) {
  const c = CITIES[s.cityId]; const r = makeRng(s.rng);
  const day = s.day + 1;
  const weather = s.forecast ?? rollWeather(c, r);
  const forecast = rollWeather(c, r);
  let n = { ...s, day, weather, forecast, ap: 4, usedSoup: false, usedWarm: false, injury: Math.max(0, s.injury - 1), phase: "actions", summary: null, event: null, dayStart: { stats: { ...s.stats }, money: s.money }, log: [] };
  const chill = dayChill(n, c);
  n = applyFx(n, { warmth: chill }, false);
  n.log = [`${WEATHER[weather].icon} ${WEATHER[weather].desc}${chill ? ` Being outside costs ${Math.abs(chill)} 🔥.` : ""}`];
  const ev = pickEvent(n, c, r);
  if (ev) { n.event = ev.id; n.phase = "event"; n.recent = [...n.recent.filter((x) => day - x.d < 12), { id: ev.id, d: day }]; }
  n.rng = r.state();
  if (n.hasJob && [5, 15, 25].includes(day) && n.pauseAnswers?.[day] === undefined) n.phase = "pause";
  return checkDeath(n);
}

function newRun(cityId, seed, tips = true) {
  return {
    v: 3, cityId, seed, rng: seed >>> 0, day: 0, ap: 4, phase: "case-file",
    stats: { ...START_STATS }, money: 0, peak: 0, earnedJob: 0, hasJob: true, quitDay: null, injury: 0, usedSoup: false, usedWarm: false,
    inv: { coat: false, blanket: false, medicine: 0, spot: false }, flags: {}, pauseAnswers: {},
    tags: { compassionate: 0, pragmatic: 0, criminal: 0, cautious: 0, aggressive: 0, honest: 0 },
    weather: 0, forecast: null, event: null, recent: [], log: [], dayStart: null, summary: null, history: [], ending: null, fx: null, tips,
  };
}

function resolveNight(s, where) {
  const c = CITIES[s.cityId];
  const opt = nightOptions(s, c).find((o) => o.id === where);
  if (!opt || (opt.need && s.money < opt.need)) return s;
  const out = nightOutcome(s, opt);
  // Sleep first, then overnight needs (same order as the preview, so numbers match)
  let n = applyFx(applyFx(s, opt.fx, false), out.extra, false);
  n.fx = applyFx(s, out.total).fx;
  n = { ...n, history: [...s.history, snapshot(n)] };
  if (n.stats.health <= 0) return finish(n, "died");
  if (s.day >= 30) return finish(n, "survived");
  return { ...n, phase: "summary", summary: { day: s.day, where, notes: out.notes, before: s.dayStart, log: s.log } };
}

function reducer(s, a) {
  switch (a.type) {
    case "LOAD": return { ...a.run, pauseAnswers: a.run.pauseAnswers ?? {} };
    case "START": return newRun(a.cityId, a.seed, a.tips);
    case "BEGIN": return s && s.phase === "case-file" ? startDay(s) : s;
    case "TIPS": return s ? { ...s, tips: a.on } : s;
    case "PAUSE_ANSWER":
      if (!s || s.phase !== "pause" || !s.hasJob || ![5, 15, 25].includes(s.day) || s.pauseAnswers?.[s.day] !== undefined || typeof a.answer !== "boolean") return s;
      return { ...s, pauseAnswers: { ...s.pauseAnswers, [s.day]: a.answer }, phase: s.event ? "event" : "actions" };
    case "CHOOSE": {
      if (!s || s.phase !== "event") return s;
      const c = CITIES[s.cityId]; const ev = getEvent(s.event); const ch = ev?.ch[a.i];
      if (!ch || (ch.need && ch.need(s, c))) return s;
      const r = makeRng(s.rng);
      const ok = ch.chance == null || r() < ch.chance;
      let n = applyFx(s, ok ? val(ch.fx, s, c) : val(ch.fail, s, c));
      if (ok) {
        if (ch.inv) n = { ...n, inv: { ...n.inv, ...val(ch.inv, s, c) } };
        if (ch.flag) n = { ...n, flags: { ...n.flags, ...ch.flag } };
        if (ch.quit && n.hasJob) n = { ...n, hasJob: false, quitDay: s.day };
      } else if (ch.failInv) n = { ...n, inv: { ...n.inv, ...ch.failInv } };
      if (ch.tag) n = { ...n, tags: { ...n.tags, [ch.tag]: (n.tags[ch.tag] || 0) + 5 } };
      const note = ok ? ch.ok : ch.bad || "It went badly.";
      n = { ...n, rng: r.state(), event: null, phase: "actions", log: [...n.log, `${ev.title} → ${ch.t}${note ? `. ${note}` : ""}`], lastChoice: { id: ev.id, i: a.i, ok } };
      return checkDeath(n);
    }
    case "ACT": {
      if (!s || s.phase !== "actions") return s;
      const c = CITIES[s.cityId]; const act = ACTIONS.find((x) => x.id === a.id);
      if (!act || !actionStatus(act, s, c).ok) return s;
      const r = makeRng(s.rng);
      const res: any = act.run ? act.run(s, c, r) : { fx: act.fx(s, c), msg: act.msg };
      let n = applyFx(s, res.fx);
      n.ap = s.ap - act.ap;
      n.apSpent = { ...(s.apSpent || {}), [act.label]: ((s.apSpent || {})[act.label] || 0) + act.ap };
      const inv = res.inv || act.inv;
      if (inv) n.inv = { ...n.inv, ...val(inv, s, c) };
      if (res.set) n = { ...n, ...res.set };
      const tag = res.tag || act.tag;
      if (tag) n.tags = { ...n.tags, [tag]: (n.tags[tag] || 0) + 5 };
      if (act.id === "work") n.earnedJob = (n.earnedJob || 0) + res.fx.money;
      n = { ...n, rng: r.state(), log: [...n.log, `${act.icon} ${res.msg}`] };
      return checkDeath(n);
    }
    case "QUIT":
      if (!s || !s.hasJob || s.phase === "pause") return s;
      return { ...s, hasJob: false, quitDay: s.day, log: [...s.log, "⚠️ You quit the job. There is no going back."] };
    case "END_DAY": return s && s.phase === "actions" ? { ...s, phase: "night" } : s;
    case "BACK": return s && s.phase === "night" ? { ...s, phase: "actions" } : s;
    case "SLEEP": return s && s.phase === "night" ? resolveNight(s, a.where) : s;
    case "NEXT_DAY": return s && s.phase === "summary" ? startDay(s) : s;
    default: return s;
  }
}

function scoreOf(s) {
  const wealth = Math.min(100, Math.log2(s.money + 1) * 3.6);
  return Math.round((wealth + Math.max(0, s.stats.health) + s.stats.reputation + (s.day / 30) * 100) / 4);
}

/* ════════════════════════ 3) STORAGE + ANALYTICS ════════════════════════ */

const KEYS = { save: "lsg_v4_save", prefs: "lsg_prefs", runs: "lsg_runs", events: "lsg_events", feedback: "lsg_feedback" };
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
// Local analytics queue. Later: send this queue to Supabase or PostHog.
function track(type, data = {}) {
  const q = LS.get(KEYS.events, []);
  q.push({ type, ...data, t: Date.now() });
  LS.set(KEYS.events, q.slice(-500));
}
function loadSave() { const s = LS.get(KEYS.save, null); return s && s.v === 3 && s.phase !== "ending" ? s : null; }

/* ════════════════════════ 4) UI ════════════════════════ */

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bitter:ital,wght@0,400;0,600;0,700;1,400&family=DM+Mono:wght@400;500&display=swap');
.lsg{--bg:#090b10;--sf:#10131a;--sf2:#161a24;--bd:#232838;--tx:#c8ccd4;--txd:#7d8494;--txb:#eef0f4;--ac:#4a9e8e;--dn:#e5534b;--gold:#e3b341;--mn:'DM Mono',ui-monospace,monospace;--sr:'Bitter',Georgia,serif;
  min-height:100vh;background:var(--bg);color:var(--tx);font-family:var(--sr);position:relative;overflow-x:hidden}
.lsg *{box-sizing:border-box;margin:0;padding:0}
.lsg button{font:inherit;color:inherit;background:none;border:none}
.lsg .wrap{position:relative;z-index:20;max-width:540px;margin:0 auto;padding:12px 14px 28px}
.lsg .mono{font-family:var(--mn)}
.lsg .eyebrow{font-family:var(--mn);font-size:10px;letter-spacing:3px;text-transform:uppercase;color:var(--txd)}
@keyframes lsgSnow{0%{transform:translate(0,-10px);opacity:0}10%{opacity:.9}100%{transform:translate(40px,100vh);opacity:0}}
@keyframes lsgRain{0%{transform:translateY(-10px);opacity:0}10%{opacity:.6}100%{transform:translateY(100vh);opacity:0}}
@keyframes lsgBliz{0%{transform:translate(0,-10px);opacity:0}10%{opacity:1}100%{transform:translate(140px,85vh);opacity:0}}
@keyframes lsgFrost{0%,100%{opacity:.1}50%{opacity:.25}}
@keyframes lsgUp{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes lsgIn{from{opacity:0}to{opacity:1}}
@keyframes lsgFloat{0%{opacity:0;transform:translateY(6px)}15%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-34px)}}
@keyframes lsgPulse{0%,100%{opacity:1}50%{opacity:.45}}
@keyframes lsgShiver{0%,100%{transform:translateX(-50%)}25%{transform:translateX(calc(-50% - 2px))}75%{transform:translateX(calc(-50% + 2px))}}
@keyframes lsgGlow{0%,100%{box-shadow:0 0 0 0 rgba(74,158,142,0)}50%{box-shadow:0 0 22px 3px rgba(74,158,142,.14)}}
@keyframes lsgShimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
.lsg .ptcl{position:fixed;top:0;pointer-events:none;z-index:10}
.lsg .p-snow{background:#fff;border-radius:50%;animation:lsgSnow linear infinite;opacity:0}
.lsg .p-rain{background:linear-gradient(transparent,rgba(150,180,220,.55));animation:lsgRain linear infinite}
.lsg .p-bliz{background:#fff;border-radius:50%;filter:blur(1px);animation:lsgBliz linear infinite}
.lsg .frost{position:fixed;inset:0;pointer-events:none;z-index:5;background:radial-gradient(ellipse at top,rgba(180,220,255,.09),transparent 60%),radial-gradient(ellipse at bottom left,rgba(180,220,255,.06),transparent 45%);animation:lsgFrost 4s ease infinite}
@media (prefers-reduced-motion: reduce){.lsg .ptcl{display:none}.lsg *{animation-duration:.01ms!important}}
.lsg .scene{position:relative;height:150px;border-radius:16px;overflow:hidden;margin-bottom:12px}
.lsg .panel{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:18px;animation:lsgUp .35s ease}
.lsg .panel h3{font-size:21px;color:var(--txb);margin:6px 0 6px;line-height:1.2}
.lsg .panel p{font-size:14px;color:var(--txd);font-style:italic;line-height:1.6}
.lsg .grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.lsg .act{position:relative;text-align:left;padding:10px 10px 9px;background:var(--sf2);border:1px solid var(--bd);border-radius:11px;cursor:pointer;transition:transform .2s,border-color .2s,box-shadow .2s;min-height:92px;display:flex;flex-direction:column;gap:3px}
.lsg .act:hover:not(:disabled),.lsg .act:focus-visible{border-color:var(--ac);transform:translateY(-2px);box-shadow:0 8px 22px rgba(0,0,0,.35);outline:none}
.lsg .act:disabled{opacity:.42;cursor:not-allowed}
.lsg .act.wide{grid-column:span 3;min-height:auto;flex-direction:row;align-items:center;gap:12px;border-color:rgba(227,179,65,.3)}
.lsg .act.danger{border-color:rgba(229,83,75,.28)}
.lsg .act-ic{font-size:21px;line-height:1}
.lsg .act-l{font-family:var(--mn);font-size:11.5px;color:var(--txb);font-weight:500}
.lsg .act-why{font-family:var(--mn);font-size:9.5px;color:var(--dn)}
.lsg .pips{position:absolute;top:8px;right:9px;font-size:8px;letter-spacing:2px;color:var(--ac)}
.lsg .chips{display:flex;flex-wrap:wrap;gap:3px;margin-top:2px}
.lsg .chip{font-family:var(--mn);font-size:9.5px;padding:1px 5px;border-radius:5px;background:rgba(255,255,255,.04);border:1px solid var(--bd);white-space:nowrap}
.lsg .chip.pos{color:#7ee2b8}.lsg .chip.neg{color:#ff8a80}.lsg .chip.money{color:var(--gold)}.lsg .chip.odds{color:#e8a33a;border-color:rgba(232,163,58,.35)}
.lsg .choice{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:11px 14px;background:var(--sf2);border:1px solid var(--bd);border-radius:11px;cursor:pointer;transition:all .2s;font-family:var(--sr);font-size:14px;color:var(--tx)}
.lsg .choice:hover:not(:disabled),.lsg .choice:focus-visible{border-color:var(--ac);background:rgba(74,158,142,.08);transform:translateX(3px);outline:none}
.lsg .choice:disabled{opacity:.42;cursor:not-allowed}
.lsg .primary{width:100%;padding:14px;border-radius:12px;cursor:pointer;font-family:var(--mn);font-size:13px;letter-spacing:1px;color:var(--ac);background:linear-gradient(135deg,rgba(74,158,142,.14),rgba(74,158,142,.05));border:1px solid rgba(74,158,142,.35);transition:all .25s;animation:lsgGlow 3s infinite}
.lsg .primary:hover{background:linear-gradient(135deg,rgba(74,158,142,.24),rgba(74,158,142,.1));transform:translateY(-1px)}
.lsg .ghost{padding:9px 14px;border-radius:10px;cursor:pointer;font-family:var(--mn);font-size:11px;letter-spacing:1px;color:var(--txd);border:1px solid var(--bd);transition:all .2s}
.lsg .ghost:hover{color:var(--ac);border-color:var(--ac)}
.lsg .iconbtn{width:34px;height:34px;border-radius:9px;border:1px solid var(--bd);cursor:pointer;font-size:15px;display:flex;align-items:center;justify-content:center;background:var(--sf)}
.lsg .iconbtn:hover{border-color:var(--ac)}
.lsg .bar{display:flex;justify-content:space-between;align-items:center;background:var(--sf);border-radius:10px;padding:8px 12px;margin-bottom:10px;gap:8px;flex-wrap:wrap}
.lsg .log{background:var(--sf);border-left:2px solid var(--bd);border-radius:10px;padding:8px 12px;margin-bottom:12px;max-height:82px;overflow-y:auto;font-size:13px;color:var(--txd);font-style:italic;line-height:1.6}
.lsg .tip{display:flex;gap:10px;align-items:flex-start;background:rgba(74,158,142,.08);border:1px solid rgba(74,158,142,.3);border-radius:11px;padding:10px 12px;margin-bottom:12px;font-size:13px;line-height:1.5;animation:lsgUp .4s ease}
.lsg .modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:300;display:flex;align-items:center;justify-content:center;padding:20px;animation:lsgIn .2s ease}
.lsg .modal{max-width:380px;width:100%;background:var(--sf);border:1px solid rgba(229,83,75,.4);border-radius:16px;padding:22px}
.lsg .city{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:14px;cursor:pointer;text-align:left;transition:all .25s;width:100%}
.lsg .city:hover,.lsg .city:focus-visible{border-color:var(--ac);transform:translateY(-3px);box-shadow:0 12px 34px rgba(0,0,0,.4);outline:none}
.lsg .delta-row{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:8px;font-family:var(--mn);font-size:12px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.04)}
.lsg textarea{width:100%;background:var(--sf2);border:1px solid var(--bd);border-radius:10px;color:var(--tx);font-family:var(--sr);font-size:13px;padding:10px;resize:vertical;min-height:64px}
.lsg textarea:focus{outline:none;border-color:var(--ac)}
`;

// Help is presentation-only: nothing here is stored in a run or save.
const HELP = {
  health: "Your condition. At zero, the run ends. Use food, medicine and safe sleep to recover.",
  warmth: "Protection from cold. Below 20 at night costs health. Warm up, buy a coat or sleep in shelter.",
  food: "How well fed you are. You lose food overnight; below 15 costs health. Choose meals or find food.",
  energy: "Needed for work and other actions. Rest or sleep to restore it.",
  morale: "Your spirits. Below 20 halves energy recovered from sleep. Choose actions that lift morale.",
  reputation: "How others see you. Your choices change it and it helps determine your ending.",
  sound: "Toggles ambient sound. Tap to turn it on or off.",
  tips: "Toggles daily survival tips. Tap to change the setting.",
  menu: "Returns to the city menu. Your current game is saved. Tap Continue there to resume.",
  quit: "Opens a confirmation before permanently leaving the job. Tap to review the decision.",
  endDay: "Ends your actions and opens sleeping options. Tap when ready; unused AP will be lost when you sleep.",
  back: "Returns to today's actions. Tap to spend your remaining AP before sleeping.",
  nextDay: "Advances after the night summary. Tap to begin the next day.",
  continue: "Resumes your saved run. Tap to return to where you left off.",
  begin: "Starts this city's run. Tap to begin day one.",
  story: "Shows effects as arrows and stats as condition rings. Tap to select Story mode.",
  strategy: "Shows exact effect amounts and stat values. Tap to select Strategy mode.",
  how: "Shows or hides the rules. Tap to learn about AP, survival and the job.",
  share: "Shares your run's record, or copies it to the clipboard. Tap to share.",
  again: "Returns to city selection. Tap to choose a city for a new run.",
  feedback: "Saves your rating and comment on this device. Tap Send feedback when ready.",
};
const tipProps = (title: string, text: string) => ({ "data-help-title": title, "data-help": text });
const helpEffects = (fx) => Object.entries(fx).filter(([, n]) => typeof n === "number" && n !== 0)
  .map(([k, n]: [string, number]) => `${k === "money" ? "Money" : STATS[k]?.label || k}: ${n > 0 ? "+" : ""}${k === "money" ? fmt(n) : n}`)
  .join("; ") || "No immediate stat changes";
const helpChance = (chance) => chance != null && chance < 1 ? ` Success chance: ${Math.round(chance * 100)}%.` : "";

const HELP_CSS = `
.lsg [data-help]{-webkit-touch-callout:none;user-select:none}
.lsg .help-box{position:fixed;z-index:500;width:280px;max-width:calc(100vw - 16px);max-height:calc(100dvh - 16px);overflow:auto;padding:14px;background:var(--sf2);color:var(--tx);border:1px solid var(--ac);border-radius:12px;box-shadow:0 8px 32px #0009;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.lsg .help-box strong{display:block;color:var(--txb);margin-bottom:6px}
.lsg .help-box small{display:block;color:var(--txd);margin-top:8px}
`;

function useLongPressHelp() {
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [help, setHelp] = useState<{ title: string; text: string; x: number; y: number } | null>(null);
  const [position, setPosition] = useState({ left: 8, top: 8 });

  useLayoutEffect(() => {
    if (!help || !box.current) return;
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft || 0, top = viewport?.offsetTop || 0;
    const width = viewport?.width || window.innerWidth, height = viewport?.height || window.innerHeight;
    box.current.style.maxWidth = `${Math.max(0, width - 16)}px`;
    box.current.style.maxHeight = `${Math.max(0, height - 16)}px`;
    const rect = box.current.getBoundingClientRect();
    setPosition({
      left: Math.max(left + 8, Math.min(help.x + 12, left + width - rect.width - 8)),
      top: Math.max(top + 8, Math.min(help.y + 12, top + height - rect.height - 8)),
    });
  }, [help]);

  useEffect(() => {
    let press: { target: HTMLElement; id: number; x: number; y: number; scrollX: number; scrollY: number } | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let open = false;
    let blockedClick: Element | null = null;
    const cancel = () => { clearTimeout(timer); press = null; };
    const close = () => { open = false; setHelp(null); };
    const down = (e: PointerEvent) => {
      cancel();
      blockedClick = null;
      if (!(e.target instanceof Element)) return;
      if (box.current?.contains(e.target)) return;
      if (open) { close(); blockedClick = e.target; return; }
      if (!e.isPrimary || e.button !== 0) return;
      const target = e.target.closest<HTMLElement>("[data-help]");
      if (!target || !root.current?.contains(target) || target.closest("[inert]")) return;
      press = { target, id: e.pointerId, x: e.clientX, y: e.clientY, scrollX: window.scrollX, scrollY: window.scrollY };
      timer = setTimeout(() => {
        if (!press || !target.isConnected) return;
        blockedClick = target;
        open = true;
        setHelp({ title: target.dataset.helpTitle || "Help", text: target.dataset.help || "", x: press.x, y: press.y });
        try { navigator.vibrate?.(30); } catch { /* Unsupported or blocked by the browser. */ }
      }, 500);
    };
    const move = (e: PointerEvent) => {
      if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 10) {
        cancel(); close();
      }
    };
    const up = (e: PointerEvent) => { if (e.pointerId === press?.id) cancel(); };
    const leave = (e: PointerEvent) => {
      if (press && e.pointerId === press.id && !(e.relatedTarget instanceof Node && press.target.contains(e.relatedTarget))) cancel();
    };
    const click = (e: MouseEvent) => {
      if (e.target instanceof Node && blockedClick?.contains(e.target)) {
        blockedClick = null;
        e.preventDefault(); e.stopImmediatePropagation();
        return;
      }
      if (open && e.target instanceof Node && !box.current?.contains(e.target)) close();
    };
    const contextMenu = (e: MouseEvent) => {
      if (e.target instanceof Element && root.current?.contains(e.target) && e.target.closest("[data-help]")) e.preventDefault();
    };
    const scroll = () => {
      if (press && Math.hypot(window.scrollX - press.scrollX, window.scrollY - press.scrollY) > 10) cancel();
      // Nested scrolling may not move the window, but must cancel a pending hold too.
      cancel(); close();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { cancel(); close(); }
    };
    const blur = () => { cancel(); close(); };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointermove", move, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("pointercancel", up, true);
    document.addEventListener("pointerout", leave, true);
    document.addEventListener("click", click, true);
    document.addEventListener("contextmenu", contextMenu, true);
    document.addEventListener("scroll", scroll, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("blur", blur);
    window.addEventListener("resize", blur);
    window.visualViewport?.addEventListener("resize", blur);
    window.visualViewport?.addEventListener("scroll", blur);
    return () => {
      cancel();
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointermove", move, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("pointercancel", up, true);
      document.removeEventListener("pointerout", leave, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("contextmenu", contextMenu, true);
      document.removeEventListener("scroll", scroll, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", blur);
      window.removeEventListener("resize", blur);
      window.visualViewport?.removeEventListener("resize", blur);
      window.visualViewport?.removeEventListener("scroll", blur);
    };
  }, []);

  return { root, popup: help && (
    <div ref={box} className="help-box" role="status" aria-live="polite" style={position}>
      <strong>{help.title}</strong><p>{help.text}</p><small>Tap outside or press Escape to close.</small>
    </div>
  ) };
}

function Particles({ type }) {
  const pts = useMemo(() => {
    const n = { rain: 55, snow: 28, "snow-heavy": 48, blizzard: 70 }[type] || 0;
    const r = makeRng(hashStr(type));
    return Array.from({ length: n }, (_, i) => ({ i, left: r() * 100, delay: r() * 5, dur: type === "rain" ? 0.5 + r() * 0.4 : type === "blizzard" ? 2 + r() * 2 : 4 + r() * 6, sz: 2 + r() * 3 }));
  }, [type]);
  if (type === "none") return null;
  const cls = type === "rain" ? "p-rain" : type === "blizzard" ? "p-bliz" : "p-snow";
  return (
    <>
      {(type === "frost" || type === "blizzard") && <div className="frost" />}
      {pts.map((p) => (
        <div key={p.i} className={`ptcl ${cls}`} style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, width: type === "rain" ? 1 : p.sz, height: type === "rain" ? 9 + p.sz * 3 : p.sz }} />
      ))}
    </>
  );
}

/* Ambient sound — made with the Web Audio API (no sound files needed) */
function useAmbient(on, weatherIdx) {
  const ref = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    let ctx;
    try {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return undefined;
      ctx = new AC();
      const mk = (brown) => {
        const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w * 0.5; }
        const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true; return src;
      };
      const wind = mk(true), rain = mk(false);
      const wf = ctx.createBiquadFilter(); wf.type = "lowpass"; wf.frequency.value = 400;
      const wg = ctx.createGain(); wg.gain.value = 0;
      const rf = ctx.createBiquadFilter(); rf.type = "highpass"; rf.frequency.value = 2500;
      const rg = ctx.createGain(); rg.gain.value = 0;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13; const lg = ctx.createGain(); lg.gain.value = 0.025;
      lfo.connect(lg).connect(wg.gain);
      wind.connect(wf).connect(wg).connect(ctx.destination);
      rain.connect(rf).connect(rg).connect(ctx.destination);
      wind.start(); rain.start(); lfo.start();
      ctx.resume?.();
      ref.current = { ctx, wg, wf, rg };
    } catch { ref.current = null; }
    return () => { try { ctx?.close(); } catch { /* ignore */ } ref.current = null; };
  }, [on]);
  useEffect(() => {
    const a = ref.current; if (!a) return;
    const t = a.ctx.currentTime;
    a.wg.gain.setTargetAtTime([0.03, 0.035, 0.04, 0.055, 0.07, 0.085, 0.13][weatherIdx] ?? 0.04, t, 1.5);
    a.wf.frequency.setTargetAtTime(280 + weatherIdx * 140, t, 1.5);
    a.rg.gain.setTargetAtTime(weatherIdx === 2 ? 0.05 : weatherIdx === 6 ? 0.015 : 0, t, 1.5);
  }, [weatherIdx, on]);
}

function Scene({ s, c }) {
  const W = WEATHER[s.weather];
  const lights = useMemo(() => { const r = makeRng(hashStr(s.cityId)); return Array.from({ length: 16 }, (_, i) => ({ x: 6 + i * 5.7 + r() * 2, b: 10 + r() * 28, o: 0.25 + r() * 0.5 })); }, [s.cityId]);
  const stars = useMemo(() => { const r = makeRng(hashStr(s.cityId + "*")); return Array.from({ length: 18 }, () => ({ x: r() * 100, y: r() * 42, o: 0.25 + r() * 0.4 })); }, [s.cityId]);
  const night = s.phase === "night" || s.phase === "summary";
  const dusk = night ? 0.55 : (4 - s.ap) * 0.09;
  const time = night ? "Night" : ["Dusk", "Evening", "Afternoon", "Late morning", "Morning"][s.ap] || "Morning";
  const who = night ? "😴" : s.stats.health < 25 ? "🤕" : s.stats.warmth < 25 ? "🥶" : "🧍";
  return (
    <div className="scene" style={{ background: `linear-gradient(180deg,${c.sky[0]} 0%,${c.sky[1]} 45%,${c.sky[2]} 75%,#0b0b14 100%)` }} aria-hidden="true">
      {stars.map((p, i) => <div key={i} style={{ position: "absolute", width: 2, height: 2, borderRadius: "50%", background: "#fff", left: `${p.x}%`, top: `${p.y}%`, opacity: W.cold >= 16 ? 0.08 : p.o }} />)}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 64 }}>
        <svg width="100%" height="64" viewBox="0 0 400 64" preserveAspectRatio="none">
          <path d="M0,64 L0,38 L20,38 L20,28 L30,28 L30,18 L35,18 L35,28 L50,28 L50,33 L65,33 L65,21 L70,21 L70,12 L78,12 L78,21 L85,21 L85,33 L100,33 L100,25 L115,25 L115,38 L130,38 L130,23 L140,23 L140,10 L148,6 L156,10 L156,23 L170,23 L170,38 L190,38 L190,31 L200,31 L200,18 L210,18 L210,31 L225,31 L225,38 L245,38 L245,28 L255,28 L255,14 L260,14 L260,28 L275,28 L275,33 L290,33 L290,23 L300,23 L300,38 L320,38 L320,25 L330,25 L330,33 L350,33 L350,21 L360,21 L360,33 L375,33 L375,38 L400,38 L400,64 Z" fill="rgba(0,0,0,.58)" />
        </svg>
        {lights.map((l, i) => <div key={i} style={{ position: "absolute", bottom: l.b, left: `${l.x}%`, width: 3, height: 4, borderRadius: 1, background: `rgba(255,220,120,${night ? Math.min(1, l.o + 0.3) : l.o})` }} />)}
      </div>
      <div style={{ position: "absolute", inset: 0, background: "#03040a", opacity: dusk, transition: "opacity .8s" }} />
      <div style={{ position: "absolute", bottom: 4, left: "50%", transform: "translateX(-50%)", fontSize: 30, filter: "drop-shadow(0 0 8px rgba(0,0,0,.7))", animation: who === "🥶" ? "lsgShiver .3s infinite" : "none" }}>{who}</div>
      <div className="eyebrow" style={{ position: "absolute", top: 12, left: 14, color: "rgba(255,255,255,.35)" }}>{c.name} · {time}</div>
      <div style={{ position: "absolute", top: 8, right: 14, fontSize: 30, opacity: 0.85 }}>{night ? "🌙" : W.icon}</div>
      <div style={{ position: "absolute", bottom: 8, right: 12, fontSize: 11, fontStyle: "italic", color: "rgba(255,255,255,.4)", maxWidth: 190, textAlign: "right" }}>{W.name} — {W.desc}</div>
    </div>
  );
}

// Presentation only: small, medium, and large effects use one to three arrows.
const effectArrows = (n) => n === 0 ? "—" : (n > 0 ? "↑" : "↓").repeat(Math.abs(n) <= 5 ? 1 : Math.abs(n) <= 15 ? 2 : 3);
// Ring status is relative to the midpoint; the ring fill still shows overall condition.
const statArrows = (n) => n === 50 ? "—" : (n > 50 ? "↑" : "↓").repeat(Math.abs(n - 50) <= 15 ? 1 : Math.abs(n - 50) <= 35 ? 2 : 3);

function StatRing({ k, value, delta, mode }) {
  const story = mode === "story";
  const m = STATS[k]; const R = 22, C = 2 * Math.PI * R;
  const next = clamp(value + (delta || 0)); const d = next - value;
  const lo = Math.min(value, next), hi = Math.max(value, next);
  const danger = value <= m.danger;
  return (
    <div {...tipProps(m.label, `${HELP[k]} Hold an action or choice to read its effects; hover or focus it to preview this ring.`)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, minWidth: 52 }} title={`${m.label}: ${story ? statArrows(value) : `${value}/100`}`}>
      <div style={{ position: "relative", width: 54, height: 54, animation: danger ? "lsgPulse 1s infinite" : "none" }}>
        <svg width="54" height="54" viewBox="0 0 56 56" style={{ transform: "rotate(-90deg)" }}>
          <circle cx="28" cy="28" r={R} fill="none" stroke="var(--bd)" strokeWidth="4" />
          <circle cx="28" cy="28" r={R} fill="none" stroke={danger ? "#e5534b" : m.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(lo / 100) * C} ${C}`} style={{ transition: "stroke-dasharray .6s ease" }} />
          {d !== 0 && <circle cx="28" cy="28" r={R} fill="none" stroke={d > 0 ? m.color : "#ff5a4a"} strokeOpacity={d > 0 ? 0.45 : 0.85} strokeWidth="4" strokeDasharray={`${((hi - lo) / 100) * C} ${C}`} strokeDashoffset={-(lo / 100) * C} style={{ animation: "lsgPulse 1.1s infinite" }} />}
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17 }}>{m.icon}</div>
        {d !== 0 && <div className="mono" style={{ position: "absolute", top: -9, right: -6, fontSize: 10, fontWeight: 500, color: d > 0 ? "#7ee2b8" : "#ff8a80", background: "var(--bg)", borderRadius: 5, padding: "0 3px" }}>{story ? effectArrows(d) : `${d > 0 ? "+" : ""}${d}`}</div>}
      </div>
      <div className="mono" style={{ fontSize: 11, color: danger ? "#e5534b" : "var(--tx)", fontWeight: 500 }}>{story ? statArrows(value) : value}</div>
      <div className="mono" style={{ fontSize: 8, letterSpacing: 1, textTransform: "uppercase", color: "var(--txd)" }}>{m.label}</div>
    </div>
  );
}

function Chips({ fx, chance, extra, mode }: { fx: any; chance?: any; extra?: any; mode: string }) {
  const story = mode === "story";
  const list = [];
  if (fx.money) list.push(<span key="m" className="chip money">{story ? `${effectArrows(fx.money)} 💰` : `${fx.money > 0 ? "+" : "−"}${fmt(Math.abs(fx.money))}`}</span>);
  for (const k of STAT_KEYS) if (fx[k]) list.push(<span key={k} className={`chip ${fx[k] > 0 ? "pos" : "neg"}`}>{story ? effectArrows(fx[k]) : `${fx[k] > 0 ? "+" : "−"}${Math.abs(Math.round(fx[k]))}`}{STATS[k].icon}</span>);
  if (fx.ap) list.push(<span key="ap" className="chip neg">{story ? effectArrows(fx.ap) : fx.ap} AP</span>);
  if (chance != null && chance < 1) list.push(<span key="c" className="chip odds">{Math.round(chance * 100)}%</span>);
  if (extra) list.push(<span key="x" className="chip">{extra}</span>);
  return <div className="chips">{list.length ? list : <span className="chip">no effect</span>}</div>;
}

function ActionCard({ a, s, c, onAct, onPv, mode }) {
  const st = actionStatus(a, s, c);
  if (st.hidden) return null;
  const fx = a.fx(s, c);
  const help = tipProps(a.label, `${helpEffects(fx)}.${helpChance(chanceOf(a, c))} Costs ${a.ap} AP. ${st.ok ? "Tap to perform this action." : `Unavailable: ${st.reason}.`}`);
  const pv = { onMouseEnter: () => onPv(fx), onMouseLeave: () => onPv(null), onFocus: () => onPv(fx), onBlur: () => onPv(null) };
  if (a.wide) {
    return (
      <button {...help} className="act wide" disabled={!st.ok} onClick={() => onAct(a.id)} {...pv}>
        <span style={{ fontSize: 28 }}>{a.icon}</span>
        <div style={{ flex: 1 }}>
          <div className="act-l" style={{ fontSize: 13.5 }}>{a.label} <span style={{ color: "var(--ac)", fontSize: 9, letterSpacing: 2 }}>{"●".repeat(a.ap)}</span></div>
          {st.ok ? <Chips fx={fx} mode={mode} /> : <div className="act-why">{st.reason}</div>}
        </div>
        <div className="mono" style={{ textAlign: "right", fontSize: 10, color: "var(--txd)", lineHeight: 1.5 }}>
          <div>Tomorrow <span style={{ color: "var(--gold)" }}>{fmt(netPay(Math.min(30, s.day + 1)))}</span></div>
          <div>Day 30 <span style={{ color: "var(--gold)" }}>{fmt(netPay(30))}</span></div>
        </div>
      </button>
    );
  }
  return (
    <button {...help} className={`act${a.danger ? " danger" : ""}`} disabled={!st.ok} onClick={() => onAct(a.id)} aria-label={`${a.label}${st.ok ? "" : ` — ${st.reason}`}`} {...pv}>
      <span className="pips">{"●".repeat(a.ap)}</span>
      <span className="act-ic">{a.icon}</span>
      <span className="act-l">{a.label}</span>
      {st.ok ? <Chips fx={fx} chance={chanceOf(a, c)} mode={mode} /> : <span className="act-why">{st.reason}</span>}
    </button>
  );
}

function Floats({ fx }) {
  const [list, setList] = useState([]);
  const seen = useRef(fx?.n ?? 0);
  useEffect(() => {
    if (!fx || fx.n === seen.current) return;
    seen.current = fx.n;
    const batch = fx.items.map((it, i) => ({ ...it, id: `${fx.n}-${i}`, delay: i * 0.12 }));
    setList((l) => [...l, ...batch]);
    const t = setTimeout(() => setList((l) => l.filter((x) => !batch.includes(x))), 1900);
    return () => clearTimeout(t);
  }, [fx]);
  return (
    <div style={{ position: "fixed", top: 90, right: 18, zIndex: 100, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3, pointerEvents: "none" }} aria-hidden="true">
      {list.map((f) => <div key={f.id} className="mono" style={{ fontSize: 14, fontWeight: 500, color: f.c, textShadow: "0 2px 8px rgba(0,0,0,.6)", animation: `lsgFloat 1.7s ease ${f.delay}s both` }}>{f.t}</div>)}
    </div>
  );
}

function EventCard({ s, c, onChoose, onPv, mode }) {
  const ev = getEvent(s.event); if (!ev) return null;
  const rev = ev.cat === "revelation";
  return (
    <div className="panel" style={{ borderColor: rev ? "rgba(229,83,75,.4)" : "var(--bd)", position: "relative", overflow: "hidden", marginBottom: 12 }}>
      {rev && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "linear-gradient(90deg,#8b2020,#e5534b,#8b2020)", backgroundSize: "200% 100%", animation: "lsgShimmer 2s linear infinite" }} />}
      <div className="eyebrow" style={{ color: rev ? "#e5534b" : "var(--ac)" }}>{rev ? "⚠ The job" : ev.cat}</div>
      <h3>{ev.title}</h3>
      <p style={{ marginBottom: 14 }}>{ev.desc}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {ev.ch.map((ch, i) => {
          const why = ch.need ? ch.need(s, c) : null;
          const fx = val(ch.fx, s, c);
          return (
            <button {...tipProps(ch.t, `${ev.title}: ${ev.desc} ${helpEffects(fx)}.${helpChance(ch.chance)}${ch.fail ? ` On failure: ${helpEffects(val(ch.fail, s, c))}.` : ""}${ch.ok ? ` ${ch.ok}` : ""}${ch.quit ? " Permanently ends the job." : ""} ${why ? `Unavailable: ${why}.` : `Tap or press ${i + 1} to choose.`}`)} key={i} className="choice" disabled={!!why} onClick={() => onChoose(i)} onMouseEnter={() => onPv(fx)} onMouseLeave={() => onPv(null)} onFocus={() => onPv(fx)} onBlur={() => onPv(null)} style={{ animation: `lsgUp .3s ease ${0.06 + i * 0.07}s both` }}>
              <span className="mono" aria-hidden="true" style={{ fontSize: 10, color: "var(--txd)", border: "1px solid var(--bd)", borderRadius: 4, padding: "2px 5px" }}>{i + 1}</span>
              <span style={{ fontSize: 22 }}>{ch.i}</span>
              <div style={{ flex: 1 }}>
                <div>{ch.t}</div>
                {why ? <div className="act-why">{why}</div> : <Chips fx={fx} chance={ch.chance} extra={ch.quit ? "ends job" : ch.inv?.spot ? "new spot" : null} mode={mode} />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NightPanel({ s, c, onSleep, onBack, onPv, mode }) {
  const W = WEATHER[s.weather]; const F = WEATHER[s.forecast];
  const opts = nightOptions(s, c);
  return (
    <div className="panel" style={{ marginBottom: 12 }}>
      <div className="eyebrow">Night falls · Day {s.day}</div>
      <h3>Where will you sleep?</h3>
      <p style={{ marginBottom: 12 }}>Tonight: {W.icon} {W.name}. Tomorrow: {F.icon} {F.name}. You will lose {NIGHT_FOOD} 🍞 overnight.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {opts.map((o) => {
          const out = nightOutcome(s, o);
          const cant = o.need && s.money < o.need;
          return (
            <button {...tipProps(o.label, `${o.note}. ${helpEffects(out.total)}. ${out.notes.join(" ")} ${cant ? `Need ${fmt(o.need)}.` : "Tap to sleep here and finish the day."}`)} key={o.id} className="choice" disabled={!!cant} onClick={() => onSleep(o.id)} onMouseEnter={() => onPv(out.total)} onMouseLeave={() => onPv(null)} onFocus={() => onPv(out.total)} onBlur={() => onPv(null)}>
              <span style={{ fontSize: 24 }}>{o.icon}</span>
              <div style={{ flex: 1 }}>
                <div>{o.label}</div>
                {cant ? <div className="act-why">Need {fmt(o.need)}</div> : <Chips fx={out.total} mode={mode} />}
                <div className="mono" style={{ fontSize: 9.5, color: "var(--txd)", marginTop: 3 }}>{o.note}</div>
                {!cant && out.notes.filter((n) => n.includes("−")).map((n, i) => <div key={i} className="act-why" style={{ marginTop: 2 }}>⚠ {n}</div>)}
              </div>
            </button>
          );
        })}
      </div>
      {s.ap > 0 && <button {...tipProps("Back", HELP.back)} className="ghost" style={{ marginTop: 12 }} onClick={onBack}>← Back ({s.ap} AP left)</button>}
    </div>
  );
}

function SummaryCard({ s, onNext }) {
  const sm = s.summary; const F = WEATHER[s.forecast];
  const harsh = F.cold >= 20;
  return (
    <div className="panel" style={{ marginBottom: 12 }}>
      <div className="eyebrow">Day {sm.day} is over</div>
      <h3>{sm.where === "shelter" ? "A night under a roof." : "A night outside."}</h3>
      <div style={{ margin: "10px 0 12px" }}>
        {STAT_KEYS.map((k) => {
          const b = sm.before.stats[k], a = s.stats[k], d = a - b;
          return (
            <div key={k} className="delta-row">
              <span>{STATS[k].icon}</span><span style={{ color: "var(--txd)" }}>{STATS[k].label} <span style={{ color: "var(--tx)" }}>{b} → {a}</span></span>
              <span style={{ color: d > 0 ? "#7ee2b8" : d < 0 ? "#ff8a80" : "var(--txd)" }}>{d > 0 ? "+" : ""}{d}</span>
            </div>
          );
        })}
        <div className="delta-row"><span>💰</span><span style={{ color: "var(--txd)" }}>Money <span style={{ color: "var(--tx)" }}>{fmt(sm.before.money)} → {fmt(s.money)}</span></span>
          <span style={{ color: s.money >= sm.before.money ? "var(--gold)" : "#ff8a80" }}>{s.money - sm.before.money >= 0 ? "+" : "−"}{fmt(Math.abs(s.money - sm.before.money))}</span></div>
      </div>
      {sm.notes.length > 0 && <div style={{ marginBottom: 10 }}>{sm.notes.map((n, i) => <div key={i} style={{ fontSize: 13, color: n.includes("−") ? "#ff8a80" : "#7ee2b8", marginBottom: 2 }}>{n}</div>)}</div>}
      <div className="mono" style={{ fontSize: 11, color: harsh ? "#e8a33a" : "var(--txd)", marginBottom: 14 }}>
        Tomorrow: {F.icon} {F.name}{harsh ? " — dangerous. Save money for a shelter bed." : "."}
      </div>
      <button {...tipProps(`Start day ${sm.day + 1}`, HELP.nextDay)} className="primary" onClick={onNext} autoFocus>START DAY {sm.day + 1} →</button>
    </div>
  );
}

function QuitModal({ s, onYes, onNo }) {
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" onClick={onNo}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="eyebrow" style={{ color: "#e5534b" }}>Permanent decision</div>
        <h3 style={{ fontSize: 22, color: "var(--txb)", margin: "6px 0 10px" }}>Quit the job for good?</h3>
        <div className="mono" style={{ fontSize: 12, lineHeight: 1.9, marginBottom: 16 }}>
          <div>Today's pay: <span style={{ color: "var(--gold)" }}>{fmt(netPay(s.day))}</span></div>
          <div>Tomorrow's pay: <span style={{ color: "var(--gold)" }}>{fmt(netPay(Math.min(30, s.day + 1)))}</span></div>
          <div>Day 30 pay: <span style={{ color: "var(--gold)" }}>{fmt(netPay(30))}</span></div>
          <div style={{ color: "var(--txd)" }}>You can never get it back.</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button {...tipProps("Keep the job", "Closes this confirmation and keeps your job. Tap to return to today's actions.")} className="ghost" style={{ flex: 1 }} onClick={onNo} autoFocus>Keep the job</button>
          <button {...tipProps("Quit", "Permanently leaves the job, ending future job pay. Tap to confirm; you cannot get it back.")} className="ghost" style={{ flex: 1, color: "#e5534b", borderColor: "rgba(229,83,75,.5)" }} onClick={onYes}>Quit</button>
        </div>
      </div>
    </div>
  );
}

function PauseModal({ day, onAnswer }) {
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" aria-labelledby="pause-title"
      onKeyDown={(e) => {
        if (e.key !== "Tab") return;
        const buttons = e.currentTarget.querySelectorAll("button");
        const first = buttons[0], last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }}>
      <div className="modal">
        <div className="eyebrow">Day {day}</div>
        <h3 id="pause-title" style={{ fontSize: 22, color: "var(--txb)", margin: "6px 0 10px" }}>Would you have quit by now?</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <button {...tipProps("Yes", "Records that you would have quit by this day and continues play. Tap to answer; this does not quit the job.")} className="ghost" style={{ flex: 1 }} onClick={() => onAnswer(true)} autoFocus>Yes</button>
          <button {...tipProps("No", "Records that you would not have quit by this day and continues play. Tap to answer.")} className="ghost" style={{ flex: 1 }} onClick={() => onAnswer(false)}>No</button>
        </div>
      </div>
    </div>
  );
}

function RunView({ s, act, onMenu, sound, setSound, mode }) {
  const c = CITIES[s.cityId];
  const [pv, setPv] = useState(null);
  const [quitAsk, setQuitAsk] = useState(false);
  const logRef = useRef(null);
  useEffect(() => {
    if (s.phase !== "event") return;
    const onKeyDown = (event) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (quitAsk || event.ctrlKey || event.metaKey || event.altKey) return;
      if (!/^[1-4]$/.test(event.key)) return;
      const index = Number(event.key) - 1;
      const ev = getEvent(s.event);
      const choice = ev?.ch[index];
      if (!choice || (choice.need && choice.need(s, c))) return;
      act({ type: "CHOOSE", i: index });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [s.phase, s.event, s, c, act, quitAsk]);
  useEffect(() => { setPv(null); }, [s.phase, s.day, s.ap]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [s.log.length]);
  const tip = s.tips && TIPS[s.day] && (s.phase === "actions" || s.phase === "event");
  const moneyD = pv?.money ? pv.money : 0;

  return (
    <>
      <Particles type={WEATHER[s.weather].fx} />
      <Floats fx={s.fx} />
      <div className="wrap" inert={s.phase === "pause"}>
        <Scene s={s} c={c} />

        {/* header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 10, gap: 8 }}>
          <div>
            <div className="eyebrow">Day</div>
            <div className="mono" style={{ display: "flex", alignItems: "baseline", gap: 3 }}><span style={{ fontSize: 30, fontWeight: 500, color: "var(--txb)" }}>{s.day}</span><span style={{ fontSize: 12, color: "var(--txd)" }}>/30</span></div>
          </div>
          <div style={{ display: "flex", gap: 2, alignItems: "center", paddingBottom: 9, flexWrap: "wrap", maxWidth: 170 }} aria-label={`Day ${s.day} of 30`}>
            {Array.from({ length: 30 }, (_, i) => <div key={i} style={{ width: i === s.day - 1 ? 8 : 4, height: i === s.day - 1 ? 8 : 4, borderRadius: "50%", background: i < s.day ? ([4, 9, 14, 19, 24].includes(i) && s.hasJob ? "#e5534b" : "var(--ac)") : "var(--bd)" }} />)}
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="eyebrow">Wealth</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 500, color: "var(--gold)" }}>{fmt(s.money)}
              {moneyD !== 0 && <span style={{ fontSize: 12, marginLeft: 6, color: moneyD > 0 ? "#7ee2b8" : "#ff8a80" }}>{moneyD > 0 ? "+" : "−"}{fmt(Math.abs(moneyD))}</span>}
            </div>
          </div>
        </div>

        {/* rings */}
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          {STAT_KEYS.map((k) => <StatRing key={k} k={k} value={s.stats[k]} delta={pv?.[k]} mode={mode} />)}
        </div>

        {/* status bar */}
        <div className="bar">
          <div {...tipProps("Action Points", `${s.ap} AP left. Action cards spend AP shown by dots. Choose actions, then end the day and sleep to refresh them.`)} style={{ display: "flex", gap: 5, alignItems: "center" }} aria-label={`${s.ap} action points left`}>
            <span className="eyebrow" style={{ letterSpacing: 2 }}>AP</span>
            {[0, 1, 2, 3].map((i) => <div key={i} style={{ width: 12, height: 12, borderRadius: "50%", border: `2px solid ${i < s.ap ? "var(--ac)" : "var(--bd)"}`, background: i < s.ap ? "rgba(74,158,142,.3)" : "transparent", transition: "all .3s" }} />)}
          </div>
          <div className="mono" style={{ fontSize: 10, color: "var(--txd)", display: "flex", gap: 6, flexWrap: "wrap" }}>
            {s.inv.coat && <span {...tipProps("Coat", "Reduces cold by 40%. Works automatically while owned.")} title="Coat: cold −40%">🧥</span>}{s.inv.blanket && <span {...tipProps("Blanket", "Adds 6 warmth on street nights. Choose street sleep to use it automatically.")} title="Blanket: +6 warmth on street nights">🛏️</span>}
            {s.inv.medicine > 0 && <span {...tipProps("Saved medicine", `${s.inv.medicine} doses saved. Choose Use saved medicine for +18 health at a cost of 1 AP.`)} title="Saved medicine">💊×{s.inv.medicine}</span>}{s.inv.spot && <span {...tipProps("Hidden spot", "Reduces street sleeping cold by 40%. Choose your hidden spot at night to use it.")} title="Hidden spot: street cold −40%">🏕️</span>}
            {s.flags.dog && <span {...tipProps("Your dog", "Adds 3 warmth on street nights. Helps automatically when sleeping outside.")} title="Your dog: +3 warmth at night">🐕</span>}{s.flags.evidence && <span {...tipProps("Evidence", "You hold evidence about the job. Keep playing to see how your choices affect the ending.")} title="You hold evidence">📁</span>}
            {!s.inv.coat && !s.inv.blanket && !s.inv.spot && !s.inv.medicine && !s.flags.dog && <span {...tipProps("Inventory", "You have no survival supplies. Buy items through action cards or find them in events.")}>🎒 nothing</span>}
          </div>
          <div className="mono" style={{ fontSize: 10, color: s.hasJob ? (s.injury > 0 ? "#e8a33a" : "var(--gold)") : "#e5534b" }}>
            {s.hasJob ? (s.injury > 0 ? "💼 injured" : `💼 ${fmt(netPay(s.day))} today`) : `💼 quit day ${s.quitDay}`}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button {...tipProps("Sound", HELP.sound)} className="iconbtn" onClick={() => setSound(!sound)} aria-label={sound ? "Mute sound" : "Turn on sound"}>{sound ? "🔊" : "🔈"}</button>
            <button {...tipProps("Menu", HELP.menu)} className="iconbtn" onClick={onMenu} aria-label="Menu (your game is saved)">☰</button>
          </div>
        </div>

        {tip && (
          <div className="tip">
            <span style={{ fontSize: 18 }}>💡</span>
            <div style={{ flex: 1 }}>{TIPS[s.day]}</div>
            <button {...tipProps("Hide tips", "Hides daily tips and turns them off in your preferences. Tap Tips on in the menu to restore them.")} className="ghost" style={{ padding: "4px 8px", fontSize: 10 }} onClick={() => act({ type: "TIPS", on: false })}>Hide tips</button>
          </div>
        )}

        <div ref={logRef} className="log" aria-live="polite">
          {s.log.map((m, i) => <div key={i} style={{ animation: "lsgUp .3s ease" }}>{m}</div>)}
        </div>

        {s.phase === "event" && <EventCard s={s} c={c} onChoose={(i) => act({ type: "CHOOSE", i })} onPv={setPv} mode={mode} />}

        {s.phase === "actions" && (
          <>
            <div className="eyebrow" style={{ marginBottom: 8 }}>Actions · {s.ap} AP left</div>
            <div className="grid3">
              {ACTIONS.map((a) => <ActionCard key={a.id} a={a} s={s} c={c} onAct={(id) => act({ type: "ACT", id })} onPv={setPv} mode={mode} />)}
              {s.hasJob && (
                <button {...tipProps("Quit the job", HELP.quit)} className="act danger" onClick={() => setQuitAsk(true)}>
                  <span className="act-ic">⚠️</span><span className="act-l" style={{ color: "#e5534b" }}>Quit the job</span>
                  <span className="act-why" style={{ color: "var(--txd)" }}>Permanent · asks first</span>
                </button>
              )}
            </div>
            <button {...tipProps("End day", HELP.endDay)} className="primary" style={{ marginTop: 14 }} onClick={() => act({ type: "END_DAY" })}>
              {s.ap > 0 ? `END DAY (${s.ap} AP unused) →` : "END DAY → CHOOSE WHERE TO SLEEP"}
            </button>
          </>
        )}

        {s.phase === "night" && <NightPanel s={s} c={c} onSleep={(where) => act({ type: "SLEEP", where })} onBack={() => act({ type: "BACK" })} onPv={setPv} mode={mode} />}
        {s.phase === "summary" && <SummaryCard s={s} onNext={() => act({ type: "NEXT_DAY" })} />}
      </div>
      {quitAsk && <QuitModal s={s} onNo={() => setQuitAsk(false)} onYes={() => { setQuitAsk(false); act({ type: "QUIT" }); }} />}
      {s.phase === "pause" && <PauseModal day={s.day} onAnswer={(answer) => act({ type: "PAUSE_ANSWER", answer })} />}
    </>
  );
}

function Spark({ data, k, color, log, label }: { data: any; k: any; color: any; log?: any; label: any }) {
  if (data.length < 2) return null;
  const W = 300, H = 54;
  const vs = data.map((d) => (log ? Math.log10(d[k] + 1) : d[k]));
  const max = Math.max(...vs, log ? 1 : 100);
  const pts = vs.map((v, i) => `${(i / (vs.length - 1)) * W},${H - (v / max) * (H - 6) - 3}`).join(" ");
  return (
    <div style={{ marginBottom: 8 }}>
      <div className="eyebrow" style={{ marginBottom: 3 }}>{label}</div>
      <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ background: "var(--sf)", borderRadius: 8 }}>
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

function EndingView({ s, onAgain }) {
  const e = ENDINGS.find((x) => x.id === s.ending);
  const c = CITIES[s.cityId];
  const [vote, setVote] = useState(null); const [text, setText] = useState(""); const [sent, setSent] = useState(false);
  const runs = LS.get(KEYS.runs, []);
  const best = runs.filter((r) => r.city === s.cityId).reduce((m, r) => Math.max(m, r.score), 0);
  const tagRows = [["compassionate", "Compassion"], ["honest", "Honesty"], ["pragmatic", "Pragmatism"], ["cautious", "Caution"], ["aggressive", "Aggression"], ["criminal", "Crime"]];
  const maxTag = Math.max(10, ...tagRows.map(([k]) => s.tags[k] || 0));
  const [copied, setCopied] = useState(false);
  const hist = s.history || [];
  const worst = hist.length ? hist.reduce((a, b) => (b.h < a.h ? b : a)) : null;
  const apRows = Object.entries(s.apSpent || {}).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4);
  const story = [
    `You spent ${s.day} day${s.day === 1 ? "" : "s"} in ${c.name}${s.endReason === "died" ? " and did not make it out." : " and made it out."}`,
    s.quitDay ? `You quit the job on day ${s.quitDay}.` : "You never quit the job.",
    `You finished with ${fmt(s.money)}${s.peak && s.peak > s.money ? `, down from a peak of ${fmt(s.peak)}` : ""}.`,
    worst ? `Your hardest night was day ${worst.d}, when your health fell to ${Math.max(0, Math.round(worst.h))}.` : "",
  ].filter(Boolean).join(" ");
  const shareText = `PAID OUT · Record of 30 Days\n${c.name}: ${e.name}\n${s.endReason === "died" ? `Died on day ${s.day}` : "Survived 30 days"} · Score ${scoreOf(s)}\nWealth ${fmt(s.money)} · Peak ${fmt(s.peak || s.money)} · Rep ${s.stats.reputation}\nJob: ${s.quitDay ? `quit on day ${s.quitDay}` : "never quit"}\n${worst ? `Hardest night: day ${worst.d}\n` : ""}Everyone gets paid. Few make it out.`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: shareText });
      else { await navigator.clipboard.writeText(shareText); setCopied(true); }
      track("share", { ending: s.ending });
    } catch { /* cancelled or blocked */ }
  };
  const send = () => {
    const q = LS.get(KEYS.feedback, []);
    q.push({ t: Date.now(), seed: s.seed, city: s.cityId, ending: s.ending, day: s.day, vote, text: text.slice(0, 1000) });
    LS.set(KEYS.feedback, q.slice(-200)); track("feedback", { vote, len: text.length }); setSent(true);
  };
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <div style={{ textAlign: "center", animation: "lsgUp .7s ease" }}>
        <div className="eyebrow">{c.icon} {c.name} · {s.endReason === "died" ? `Died on day ${s.day}` : "Survived 30 days"}</div>
        <div style={{ width: 70, height: 3, background: e.color, margin: "16px auto", borderRadius: 2 }} />
        <div style={{ fontSize: 54 }}>{e.icon}</div>
        <h1 style={{ fontSize: 34, color: "var(--txb)", margin: "6px 0" }}>{e.name}</h1>
        <p style={{ fontStyle: "italic", color: "var(--txd)", maxWidth: 360, margin: "0 auto 24px", lineHeight: 1.6 }}>{e.desc}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 16 }}>
        {[["Wealth", fmt(s.money), "var(--gold)"], ["Peak", fmt(s.peak || s.money), "var(--gold)"], ["Rep", s.stats.reputation, "var(--ac)"], ["Score", scoreOf(s), "var(--txb)"]].map(([l, v, col]) => (
          <div key={l} style={{ background: "var(--sf)", borderRadius: 10, padding: "12px 6px", textAlign: "center" }}>
            <div className="eyebrow" style={{ fontSize: 8, marginBottom: 4 }}>{l}</div>
            <div className="mono" style={{ fontSize: 17, color: col, fontWeight: 500 }}>{v}</div>
          </div>
        ))}
      </div>
      <div className="mono" style={{ fontSize: 11, color: "var(--txd)", textAlign: "center", marginBottom: 16 }}>
        Job: {s.quitDay ? `quit on day ${s.quitDay}` : "never quit"} · Earned from job: {fmt(s.earnedJob || 0)}{best ? ` · Best ${c.name} score: ${Math.max(best, scoreOf(s))}` : ""}
      </div>
      <div className="panel" style={{ margin: "12px 0" }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Record of 30 Days</div>
        <p style={{ lineHeight: 1.6, margin: 0 }}>{story}</p>
        {apRows.length > 0 && <p className="mono" style={{ fontSize: 11, color: "var(--txd)", margin: "8px 0 0" }}>Where your AP went: {apRows.map(([l, v]) => `${l} ${v}`).join(" · ")}</p>}
      </div>
      <Spark data={s.history} k="h" color="#e5534b" label="Health by day" />
      <Spark data={s.history} k="m" color="#e3b341" log label="Money by day (log scale)" />
      <div className="panel" style={{ margin: "12px 0" }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Who you became</div>
        {tagRows.map(([k, l]) => (
          <div key={k} style={{ display: "grid", gridTemplateColumns: "90px 1fr 26px", alignItems: "center", gap: 8, marginBottom: 5 }}>
            <span className="mono" style={{ fontSize: 10, color: "var(--txd)" }}>{l}</span>
            <div style={{ height: 6, background: "var(--bd)", borderRadius: 3 }}><div style={{ height: "100%", width: `${((s.tags[k] || 0) / maxTag) * 100}%`, background: "var(--ac)", borderRadius: 3 }} /></div>
            <span className="mono" style={{ fontSize: 10, textAlign: "right" }}>{s.tags[k] || 0}</span>
          </div>
        ))}
      </div>
      <div className="panel" style={{ marginBottom: 16 }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Quick feedback</div>
        {sent ? <p>Saved. Thank you — this shapes the next version.</p> : (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              {[["up", "👍 Fun"], ["down", "👎 Not fun"]].map(([v, l]) => <button {...tipProps(l, "Selects your rating of this run. Tap a rating, then Send feedback to save it.")} key={v} className="ghost" style={{ flex: 1, borderColor: vote === v ? "var(--ac)" : "var(--bd)", color: vote === v ? "var(--ac)" : "var(--txd)" }} onClick={() => setVote(v)}>{l}</button>)}
            </div>
            <textarea {...tipProps("Feedback comment", "Collects your thoughts about the run. Tap and type up to 1,000 characters, then tap Send feedback.")} placeholder="What felt unfair, boring, or great?" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
            <button {...tipProps("Send feedback", HELP.feedback)} className="ghost" style={{ marginTop: 8, width: "100%" }} disabled={!vote && !text.trim()} onClick={send}>Send feedback</button>
          </>
        )}
      </div>
      <button {...tipProps("Share your record", HELP.share)} className="ghost" style={{ width: "100%", marginBottom: 8 }} onClick={share}>{copied ? "COPIED" : "SHARE YOUR RECORD"}</button>
      <button {...tipProps("Play again", HELP.again)} className="primary" onClick={onAgain}>PLAY AGAIN</button>
    </div>
  );
}

function TitleView({ saved, onStart, onContinue, prefs, setPrefs }) {
  const [how, setHow] = useState(false);
  const runs = LS.get(KEYS.runs, []);
  return (
    <>
      <Particles type="snow" />
      <div className="wrap" style={{ paddingTop: 44 }}>
        <div style={{ textAlign: "center", animation: "lsgUp .8s ease" }}>
          <div className="eyebrow" style={{ letterSpacing: 8 }}>Day zero · v0.3</div>
          <h1 style={{ fontSize: 46, color: "var(--txb)", margin: "14px 0 0", lineHeight: 1.1 }}>Life Survival</h1>
          <div style={{ width: 56, height: 2, background: "var(--ac)", margin: "18px auto" }} />
          <p style={{ fontStyle: "italic", color: "var(--txd)", fontSize: 16, lineHeight: 1.7, maxWidth: 380, margin: "0 auto 26px" }}>
            No money. No shelter. No one.<br />30 days. One strange job that doubles its pay every day.
          </p>
        </div>

        {saved && (
          <button {...tipProps("Continue", HELP.continue)} className="city" onClick={onContinue} style={{ marginBottom: 16, borderColor: "rgba(74,158,142,.45)", display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 26 }}>▶️</span>
            <div style={{ flex: 1 }}>
              <div style={{ color: "var(--txb)", fontWeight: 600 }}>Continue</div>
              <div className="mono" style={{ fontSize: 11, color: "var(--txd)" }}>{CITIES[saved.cityId]?.name} · Day {saved.day} · {fmt(saved.money)} · ❤️ {saved.stats.health}</div>
            </div>
          </button>
        )}

        <div className="eyebrow" style={{ textAlign: "center", marginBottom: 12 }}>{saved ? "Or start a new run (replaces the save)" : "Choose your city"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
          {Object.entries(CITIES).map(([id, c], i) => (
            <button {...tipProps(c.name, `${c.flavor} Difficulty ${c.difficulty}/10. Tap to start a new run here${saved ? ", replacing your existing save" : ""}.`)} key={id} className="city" onClick={() => onStart(id)} style={{ animation: `lsgUp .5s ease ${0.2 + i * 0.07}s both` }}>
              <div style={{ background: `linear-gradient(180deg,${c.sky[0]},${c.sky[2]})`, borderRadius: 9, height: 46, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 9 }}>{c.icon}</div>
              <div style={{ color: "var(--txb)", fontWeight: 600, marginBottom: 4 }}>{c.name}</div>
              <div style={{ display: "flex", gap: 3, marginBottom: 6 }} aria-label={`Difficulty ${c.difficulty} of 10`}>
                {[0, 1, 2, 3, 4].map((j) => <div key={j} style={{ width: 16, height: 4, borderRadius: 2, background: j < Math.ceil(c.difficulty / 2) ? "var(--ac)" : "var(--bd)" }} />)}
              </div>
              <div style={{ fontSize: 12, fontStyle: "italic", color: "var(--txd)", lineHeight: 1.45 }}>{c.flavor}</div>
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 18, flexWrap: "wrap" }}>
          <div role="group" aria-label="Play mode" style={{ display: "flex", gap: 4 }}>
            {["story", "strategy"].map((mode) => <button {...tipProps(mode === "story" ? "Story mode" : "Strategy mode", HELP[mode])} key={mode} className="ghost" aria-pressed={prefs.mode === mode} style={{ color: prefs.mode === mode ? "var(--ac)" : "var(--txd)", borderColor: prefs.mode === mode ? "var(--ac)" : "var(--bd)" }} onClick={() => setPrefs({ ...prefs, mode })}>{mode === "story" ? "Story" : "Strategy"}</button>)}
          </div>
          <button {...tipProps("Sound", HELP.sound)} className="ghost" onClick={() => setPrefs({ ...prefs, sound: !prefs.sound })}>{prefs.sound ? "🔊 Sound on" : "🔈 Sound off"}</button>
          <button {...tipProps("Tips", HELP.tips)} className="ghost" onClick={() => setPrefs({ ...prefs, tips: !prefs.tips })}>{prefs.tips ? "💡 Tips on" : "💡 Tips off"}</button>
          <button {...tipProps("How to play", HELP.how)} className="ghost" onClick={() => setHow(!how)}>❓ How to play</button>
        </div>
        <p style={{ textAlign: "center", fontSize: 12, color: "var(--txd)", marginTop: 8 }}>{prefs.mode === "story" ? "Story: more arrows mean stronger effects. Rings show condition above or below the midpoint; — is neutral." : "Strategy: exact effect amounts and stat values."}</p>
        {how && (
          <div className="panel" style={{ marginTop: 12, fontSize: 13.5, lineHeight: 1.7 }}>
            <div>• Each day you get <b>4 Action Points</b>. Cards show cost (●) and effect.</div>
            <div>• At night, choose where to sleep. Cold and hunger hit while you sleep.</div>
            <div>• Keep 🔥 above 20 and 🍞 above 15, or you lose ❤️.</div>
            <div>• The job pays $1 on day 1 and doubles daily — but it gets darker and harder.</div>
            <div>• Quitting is permanent. <b>When</b> you quit is the big decision.</div>
          </div>
        )}
        {runs.length > 0 && <div className="mono" style={{ textAlign: "center", fontSize: 10, color: "var(--txd)", marginTop: 16 }}>Runs played: {runs.length} · Best score: {Math.max(...runs.map((r) => r.score))}</div>}
      </div>
    </>
  );
}

function CaseFileView({ s, onBegin }) {
  const c = CITIES[s.cityId];
  const caseNumber = String((s.seed >>> 0) % 1000000).padStart(6, "0");
  return (
    <div className="wrap" style={{ paddingTop: 44 }}>
      <div className="panel" style={{ maxWidth: 440, margin: "0 auto", textAlign: "center", padding: 24 }}>
        <div className="eyebrow" style={{ letterSpacing: 5, marginBottom: 12 }}>CASE FILE</div>
        <div className="mono" style={{ color: "var(--txd)", marginBottom: 18 }}>No. {caseNumber}</div>
        <div style={{ fontSize: 42, marginBottom: 8 }} aria-hidden="true">{c.icon}</div>
        <h1 style={{ color: "var(--txb)", margin: "0 0 8px" }}>{c.name}</h1>
        <p style={{ fontStyle: "italic", color: "var(--txd)", lineHeight: 1.6, margin: "0 0 20px" }}>{c.flavor}</p>
        <div className="eyebrow" style={{ marginBottom: 22 }}>DIFFICULTY · {c.difficulty}/10</div>
        <button {...tipProps("Begin", HELP.begin)} className="primary" style={{ width: "100%" }} onClick={onBegin}>BEGIN</button>
      </div>
    </div>
  );
}

export default function LifeSurvival() {
  const { root, popup } = useLongPressHelp();
  const [run, dispatch] = useReducer(reducer, null);
  const [view, setView] = useState("title");
  const [saved, setSaved] = useState(() => loadSave());
  const [prefs, setPrefsState] = useState(() => ({ sound: false, tips: true, mode: "story", ...LS.get(KEYS.prefs, {}) }));
  const recorded = useRef(null);
  const setPrefs = (p) => { setPrefsState(p); LS.set(KEYS.prefs, p); };

  useAmbient(prefs.sound, view === "run" && run ? run.weather : 3);

  // autosave + record finished runs
  useEffect(() => {
    if (!run || view !== "run") return;
    if (run.phase === "ending") {
      LS.del(KEYS.save); setSaved(null);
      const key = `${run.seed}-${run.day}`;
      if (recorded.current !== key) {
        recorded.current = key;
        const summary = { t: Date.now(), seed: run.seed, city: run.cityId, ending: run.ending, day: run.day, money: run.money, quitDay: run.quitDay, pauseAnswers: run.pauseAnswers ?? {}, score: scoreOf(run), tags: run.tags };
        LS.set(KEYS.runs, [...LS.get(KEYS.runs, []), summary].slice(-100));
        track("run_end", summary);
      }
    } else LS.set(KEYS.save, run);
  }, [run, view]);

  const act = (a) => {
    dispatch(a);
    if (run && a.type !== "TIPS") track(a.type, { day: run.day, city: run.cityId, id: a.id ?? a.i ?? a.where ?? null, ev: a.type === "CHOOSE" ? run.event : undefined });
  };
  const start = (cityId) => {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    dispatch({ type: "START", cityId, seed, tips: prefs.tips });
    track("run_start", { city: cityId, seed });
    setView("run");
  };
  const toggleTips = (a) => { act(a); setPrefs({ ...prefs, tips: a.on }); };

  return (
    <div ref={root} className="lsg">
      <style>{CSS}</style>
      <style>{HELP_CSS}</style>
      {view === "title" || !run ? (
        <TitleView saved={saved} prefs={prefs} setPrefs={setPrefs} onStart={start}
          onContinue={() => { dispatch({ type: "LOAD", run: saved }); setView("run"); }} />
      ) : run.phase === "ending" ? (
        <EndingView s={run} onAgain={() => setView("title")} />
      ) : run.phase === "case-file" ? (
        <CaseFileView s={run} onBegin={() => act({ type: "BEGIN" })} />
      ) : (
        <RunView s={run} act={(a) => (a.type === "TIPS" ? toggleTips(a) : act(a))} sound={prefs.sound} mode={prefs.mode}
          setSound={(v) => setPrefs({ ...prefs, sound: v })}
          onMenu={() => { setSaved(loadSave()); setView("title"); }} />
      )}
      {popup}
    </div>
  );
}
