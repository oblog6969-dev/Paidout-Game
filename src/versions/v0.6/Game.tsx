/*
  PAIDOUT — v0.6
  Single-file React component (default export).
  Structure:  1) Data   2) Pure game engine (no React)   3) Storage + analytics   4) UI
  The engine is pure, so it can later run on a server or inside a balance bot.
  Save + analytics are stored in localStorage for now (ready to sync to Supabase).
*/
import { useReducer, useEffect, useLayoutEffect, useRef, useState, useMemo } from "react";
import { shareCard, saveFile } from "./shareCard";
import { cityWithOverrides, hasOverrides, jumpDay, prepareRun, readDev, runMeta } from "./admin/dev";
import DevBanner from "./admin/DevBanner";
import { useRunClock } from "./admin/useRunClock";
import Tour from "./Tour";
import Wiki from "./Wiki";
import Character, { describeMood } from "./Character";
import { BUILD } from "../../buildInfo";
import { sync } from "../../sync/outbox";
import { clearSave, exportSave, importSave, readSave, writeSave } from "./save";

const VERSION = "v0.6";

/* ════════════════════════ 1) DATA ════════════════════════ */

// Prices: Berlin's base price × World Bank ICP 2021 price level (country vs Germany). Berlin's base
// prices are estimates. labor is a balance value: it buys the same share of a cheap meal + bed as before.
// Data and formula: src/data/cities.js, docs/city-sources.md. Checked by cityPrices.test.ts.
const CITIES = {
  new_york: { name: "New York", icon: "🗽", difficulty: 7, winter: 4, blizzard: 0.12, charity: 0.8, labor: 12, mealCheap: 3.8, mealGood: 11, shelter: 14, coat: 38, blanket: 9.3, medicine: 11, flavor: "High prices and freezing winter nights.", sky: ["#0c1929", "#1a2a40", "#2c3e50"] },
  tokyo: { name: "Tokyo", icon: "🗼", difficulty: 6, winter: 3, blizzard: 0.04, charity: 0.6, labor: 14, mealCheap: 4, mealGood: 12, shelter: 15, coat: 41, blanket: 11, medicine: 5, flavor: "Bright streets, quiet crowds. Nobody notices you.", sky: ["#1a0a2e", "#2d1b4e", "#1a1a3e"] },
  berlin: { name: "Berlin", icon: "🏛️", difficulty: 5, winter: 4, blizzard: 0.1, charity: 0.85, labor: 14, mealCheap: 4, mealGood: 12, shelter: 15, coat: 40, blanket: 10, medicine: 6, flavor: "Cold wind, fair prices, and strong local charity.", sky: ["#1c1c24", "#2a2a38", "#3a3a48"] },
  mumbai: { name: "Mumbai", icon: "🕌", difficulty: 4, winter: 1, blizzard: 0, charity: 0.8, labor: 3.3, mealCheap: 1, mealGood: 3.1, shelter: 3.9, coat: 11, blanket: 3.9, medicine: 1.2, flavor: "Mild nights, low pay, and tough streets.", sky: ["#2e1a0a", "#4a2a10", "#3a2a1a"] },
  moscow: { name: "Moscow", icon: "⛪", difficulty: 8, winter: 5, blizzard: 0.22, charity: 0.5, labor: 4.3, mealCheap: 1.4, mealGood: 4.3, shelter: 5.4, coat: 26, blanket: 5.1, medicine: 1.6, flavor: "Deadly cold. Find warmth or shelter fast.", sky: ["#0a1220", "#152238", "#1a2a44"] },
  lagos: { name: "Lagos", icon: "🌍", difficulty: 3, winter: 0, blizzard: 0, charity: 0.6, labor: 5, mealCheap: 1.3, mealGood: 4, shelter: 5, coat: 13, blanket: 3.5, medicine: 1.7, flavor: "No winter cold, but cash is tight.", sky: ["#1a2e0a", "#2a4a1a", "#2a3a1a"] },
};

const WEATHER = [
  { name: "Clear", icon: "☀️", cold: 6, desc: "Clear skies, light chill.", fx: "none" },
  { name: "Overcast", icon: "☁️", cold: 8, desc: "Grey clouds and cool air.", fx: "none" },
  { name: "Rain", icon: "🌧️", cold: 12, desc: "Cold rain soaks your clothes.", fx: "rain" },
  { name: "Snow", icon: "🌨️", cold: 16, desc: "Falling snow chills the streets.", fx: "snow" },
  { name: "Heavy snow", icon: "❄️", cold: 20, desc: "Heavy snow drains your warmth.", fx: "snow-heavy" },
  { name: "Extreme cold", icon: "🥶", cold: 26, desc: "Bitter cold. Stay warm or lose health.", fx: "frost" },
  { name: "Blizzard", icon: "🌪️", cold: 32, desc: "Blizzard. Sleep inside if you can.", fx: "blizzard" },
];
// How much the weather's cold matters in each city (index = city.winter)
const COLD_FACTOR = [0.2, 0.45, 0.7, 0.85, 1, 1.15];
// Game severity, not a temperature or the player's coat-adjusted warmth loss.
const coldLevel = (weather, c) => Math.round(WEATHER[weather].cold * COLD_FACTOR[c.winter]);
const coldWord = (level) => level <= 3 ? "Mild" : level <= 8 ? "Chilly" : level <= 13 ? "Cold" : level <= 20 ? "Freezing" : "Severe";
const WINTER_WORDS = ["No winter cold", "Mild", "Moderate", "Harsh", "Very harsh", "Extreme"];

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
const netPay = (d, mult = 1) => grossPay(d) * (1 - taxRate(d)) * mult;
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
    id: "work", explain: "Work a shift at your regular job to earn money today. The work can be tiring and dangerous.", icon: "💼", label: "Work your job", ap: 2, wide: true,
    check: (s) => (!s.hasJob ? "hide" : s.injury > 0 ? "Injured — no work today" : s.stats.energy < 15 ? "Need 15 ⚡" : null),
    fx: (s) => { const st = stress(s.day); return { money: netPay(s.day, s.devConfig?.mult?.pay ?? 1), energy: -15, health: -st.hp, morale: -st.mp }; },
    run: (s, c, r) => {
      const st = stress(s.day);
      const fx = { money: netPay(s.day, s.devConfig?.mult?.pay ?? 1), energy: -15, health: -st.hp, morale: -st.mp };
      const taxNote = taxRate(s.day) ? ` after ${taxRate(s.day) * 100}% tax` : "";
      if (st.inj && r() < st.inj) { fx.health -= 15; return { fx, set: { injury: 2 }, msg: `Earned ${fmt(fx.money)}${taxNote}. Hurt at work (−15 ❤️, no work tomorrow).`, bad: true }; }
      return { fx, msg: `Worked your shift. Earned ${fmt(fx.money)}${taxNote}.` };
    },
  },
  {
    id: "labor", explain: "Do odd jobs paid in cash today. Work is not always available, so you may end up tired with no pay.", icon: "🧱", label: "Day labor", ap: 2, chance: 0.7,
    check: (s) => (s.stats.energy < 20 ? "Need 20 ⚡" : null),
    fx: (s, c) => ({ money: c.labor, energy: -20, food: -8 }),
    run: (s, c, r) => (r() < 0.7
      ? { fx: { money: c.labor, energy: -20, food: -8 }, msg: `Worked day labor. Earned +${fmt(c.labor)}.` }
      : { fx: { energy: -10 }, msg: "No work available today. Lost 10 ⚡.", bad: true }),
  },
  {
    id: "soup", explain: "Join a line for a free hot meal from a charity. It can help when you have no money, but food may run out.", icon: "🥣", label: "Soup kitchen", ap: 1, chance: (c) => c.charity,
    check: (s) => (s.usedSoup ? "Used today" : null),
    fx: () => ({ food: 22, warmth: 4 }),
    run: (s, c, r) => (r() < c.charity
      ? { fx: { food: 22, warmth: 4 }, set: { usedSoup: true }, msg: "Got free hot soup and bread." }
      : { fx: {}, set: { usedSoup: true }, msg: "Food ran out before your turn.", bad: true }),
  },
  { id: "eat_cheap", explain: "Buy a simple meal to fill your stomach while spending less money.", icon: "🍞", label: "Cheap meal", ap: 1, fx: (s, c) => ({ money: -c.mealCheap, food: 25, health: 1 }), msg: "Ate a cheap, filling meal." },
  { id: "eat_good", explain: "Buy a larger hot meal. It costs more, but can help you feel fed and cared for.", icon: "🍲", label: "Good meal", ap: 1, fx: (s, c) => ({ money: -c.mealGood, food: 40, morale: 6, health: 4 }), msg: "Ate a hot, hearty meal." },
  { id: "warm", explain: "Spend time inside the public library to escape the cold. You can use this warm place once each day.", icon: "📚", label: "Warm up", ap: 1, check: (s) => (s.usedWarm ? "Used today" : null), fx: () => ({ warmth: 12, morale: 2 }), run: () => ({ fx: { warmth: 12, morale: 2 }, set: { usedWarm: true }, msg: "Warmed up inside the public library." }) },
  { id: "rest", explain: "Take a break on a bench. Rest can help you find the energy for your next task.", icon: "💤", label: "Rest", ap: 1, fx: () => ({ energy: 15 }), msg: "Rested on a bench to recover energy." },
  {
    id: "search", explain: "Look through the streets for food or dropped money. You may find nothing or get hurt while searching.", icon: "🔍", label: "Search streets", ap: 1, chance: 0.4,
    check: (s) => (s.stats.energy < 10 ? "Need 10 ⚡" : null),
    fx: () => ({ food: 15, energy: -10 }),
    run: (s, c, r) => {
      const x = r();
      if (x < 0.4) return { fx: { food: 15, energy: -10 }, msg: "Found leftover food." };
      if (x < 0.5) { const m = Math.max(0.5, r1(scale(c) * (2 + r() * 6))); return { fx: { money: m, energy: -10 }, msg: `Found ${fmt(m)} on the street.` }; }
      if (x < 0.6) return { fx: { health: -8, energy: -10 }, msg: "Cut your hand on broken glass.", bad: true };
      return { fx: { energy: -10 }, msg: "Found nothing useful.", bad: true };
    },
  },
  {
    id: "help", explain: "Help someone with a small task, such as carrying bags. Being kind can lift your spirits and earn trust.", icon: "🤝", label: "Help someone", ap: 1, tag: "compassionate",
    check: (s) => (s.stats.energy < 10 ? "Need 10 ⚡" : null),
    fx: () => ({ reputation: 5, morale: 4, energy: -10 }),
    run: (s, c, r) => (r() < 0.25
      ? { fx: { reputation: 5, morale: 6, energy: -10, food: 10 }, msg: "Helped someone. They shared their lunch." }
      : { fx: { reputation: 5, morale: 4, energy: -10 }, msg: "Helped someone carry their bags." }),
  },
  {
    id: "beg", explain: "Ask passing strangers for spare money. Someone may help, but being turned away can be upsetting.", icon: "🙏", label: "Ask for money", ap: 1, chance: 0.4,
    fx: (s, c) => ({ money: Math.max(0.5, r1(scale(c) * 3)), reputation: -2, morale: -2 }),
    run: (s, c, r) => {
      if (r() < 0.4) { const m = Math.max(0.5, r1(scale(c) * (1 + r() * 4))); return { fx: { money: m, reputation: -2, morale: -2 }, msg: `Strangers gave you ${fmt(m)}.` }; }
      return { fx: { reputation: -2, morale: -4 }, msg: "Nobody gave you anything.", bad: true };
    },
  },
  { id: "buy_coat", explain: "Buy a coat to wear in the cold. It protects you during the day and when you sleep outside.", icon: "🧥", label: "Buy coat (−40% cold)", ap: 1, check: (s) => (s.inv.coat ? "hide" : null), fx: (s, c) => ({ money: -c.coat }), inv: { coat: true }, msg: "Bought a warm coat. Cold now hurts 40% less." },
  { id: "buy_blanket", explain: "Buy a blanket to wrap around yourself at night. It helps you stay warm when sleeping outside.", icon: "🛏️", label: "Buy blanket (+6🔥 night)", ap: 1, check: (s) => (s.inv.blanket ? "hide" : null), fx: (s, c) => ({ money: -c.blanket }), inv: { blanket: true }, msg: "Bought a thick blanket for street nights." },
  { id: "medicine", explain: "Buy and take medicine to recover some health. This dose is used right away.", icon: "💊", label: "Buy medicine", ap: 1, check: (s) => (s.stats.health >= 100 ? "Health is full" : null), fx: (s, c) => ({ money: -c.medicine, health: 15 }), msg: "Bought and took medicine (+15 ❤️)." },
  { id: "use_med", explain: "Take a dose of medicine you saved earlier. It can help you recover without buying another dose.", icon: "💉", label: "Use saved medicine", ap: 1, check: (s) => (s.inv.medicine > 0 ? null : "hide"), fx: () => ({ health: 18 }), inv: (s) => ({ medicine: s.inv.medicine - 1 }), msg: "Used saved medicine (+18 ❤️)." },
  {
    id: "crime", explain: "Try to take money that belongs to someone else. It may bring quick cash, but getting caught can leave you hurt and distrusted.", icon: "🔓", label: "Steal", ap: 2, chance: 0.5, danger: true, tag: "criminal",
    fx: (s, c) => ({ money: Math.round(scale(c) * 25), reputation: -8, energy: -10 }),
    run: (s, c, r) => {
      if (r() < 0.5) { const m = Math.round(scale(c) * (10 + r() * 30)); return { fx: { money: m, reputation: -8, energy: -10 }, msg: `Stole ${fmt(m)} and escaped.` }; }
      return { fx: { health: -10, reputation: -15, energy: -10 }, msg: "Caught stealing. Beat up and shamed.", bad: true };
    },
  },
];

/* ── events ── */
const EVENTS = [
  { id: "wallet", cat: "moral", title: "Lost wallet", desc: "You spot a wallet full of cash in the gutter. Nobody is watching.", ch: [
    { explain: "Take the money from a lost wallet for your own needs. Its owner will be left without it.", t: "Keep the cash", i: "💰", fx: (s, c) => ({ money: Math.round(scale(c) * 15), reputation: -6 }), tag: "criminal" },
    { explain: "Give the wallet to a shop so its owner has a chance to get it back.", t: "Turn it in at a shop", i: "🏪", fx: { reputation: 10, morale: 8 }, tag: "honest" },
    { explain: "Keep a small part for your own needs and hand in what remains. You are still taking money from the owner.", t: "Take a little, turn in the rest", i: "🤏", fx: (s, c) => ({ money: Math.round(scale(c) * 5), reputation: -2 }), tag: "pragmatic" },
  ] },
  { id: "dumpster", cat: "survival", title: "Thrown-out food", desc: "A restaurant threw out food behind the alley. It might be fine, or spoiled.", ch: [
    { explain: "Eat discarded food to ease your hunger without spending money. It could be spoiled.", t: "Eat it", i: "🍕", fx: { food: 20 }, chance: 0.7, fail: { food: 8, health: -12 }, bad: "It was spoiled. You got sick (−12 ❤️).", tag: "pragmatic" },
    { explain: "Avoid the discarded food because you cannot tell if it is safe.", t: "Leave it", i: "🚶", fx: { morale: -2 }, tag: "cautious" },
    { explain: "Split the discarded food with another hungry person. You get less to eat, but help someone else.", t: "Share it with someone hungry", i: "🤝", fx: { food: 10, reputation: 5, morale: 5 }, tag: "compassionate" },
  ] },
  { id: "mugger", cat: "survival", title: "Mugged", desc: "Someone blocks the alley and demands your cash.", when: (s) => s.money >= 2, ch: [
    { explain: "Give the attacker money to avoid a fight. You lose cash but may avoid getting hurt.", t: "Hand over the cash", i: "🙌", fx: (s, c) => ({ money: -Math.min(Math.ceil(s.money * 0.5), Math.round(scale(c) * 200)), morale: -8 }), tag: "cautious" },
    { explain: "Try to defend yourself and keep your money. You could get hurt and lose the cash anyway.", t: "Fight back", i: "👊", fx: { energy: -15, morale: 5 }, chance: 0.5, fail: (s, c) => ({ health: -18, energy: -15, money: -Math.min(Math.ceil(s.money * 0.7), Math.round(scale(c) * 250)) }), bad: "You lost the fight and your cash.", tag: "aggressive" },
    { explain: "Try to escape rather than fight. Running is tiring, and the attacker might catch you.", t: "Run away", i: "🏃", fx: { energy: -20 }, chance: 0.7, fail: (s, c) => ({ health: -8, money: -Math.min(Math.ceil(s.money * 0.5), Math.round(scale(c) * 200)) }), bad: "They caught you and took your cash.", tag: "cautious" },
  ] },
  { id: "van", cat: "opportunity", title: "Free food van", desc: "A charity van is handing out hot soup. The line is long.", ch: [
    { explain: "Wait for a free hot meal from the charity van. Food can help you keep going.", t: "Wait in line", i: "🍲", fx: { food: 25, warmth: 5, morale: 5 }, tag: "pragmatic" },
    { explain: "Give older people your place in line. You may get less food, but help people who need it.", t: "Let older people go first", i: "🫶", fx: { food: 12, reputation: 6, morale: 8 }, tag: "compassionate" },
    { explain: "Leave the line to look after your other needs. You will miss this meal.", t: "Walk away", i: "😤", fx: { morale: -3 }, tag: "cautious" },
  ] },
  { id: "alcove", cat: "survival", title: "Sheltered corner", desc: "You find a dry corner behind a building, out of the wind.", when: (s) => !s.inv.spot, ch: [
    { explain: "Keep this dry corner as a place to sleep. Being out of the wind makes street nights easier.", t: "Claim it as your spot (−40% night cold)", i: "🏕️", fx: { morale: 5 }, inv: { spot: true }, tag: "pragmatic", ok: "Street nights here cause 40% less cold." },
    { explain: "Use the dry corner together with other people. You keep a sheltered sleeping place while helping others.", t: "Share the spot with others (−40% night cold)", i: "🤝", fx: { reputation: 5, morale: 3 }, inv: { spot: true }, tag: "compassionate", ok: "Street nights here cause 40% less cold." },
    { explain: "Leave the corner unused and keep looking. You will not have this sleeping spot.", t: "Leave it", i: "🚶", fx: {}, tag: "cautious" },
  ] },
  { id: "sick", cat: "moral", title: "Sick stranger", desc: "Someone is shivering on the sidewalk. They look very sick.", ch: [
    { explain: "Call someone who can help the sick stranger. Helping takes effort but may make a difference.", t: "Call for help", i: "📞", fx: { energy: -10, reputation: 5, morale: 5 }, tag: "compassionate" },
    { explain: "Give away your blanket to help the stranger stay warm. You will no longer have it for your own nights.", t: "Give them your blanket", i: "🛏️", need: (s) => (s.inv.blanket ? null : "No blanket"), fx: { reputation: 12, morale: 10 }, inv: { blanket: false }, tag: "compassionate" },
    { explain: "Keep walking to save your effort and supplies. Leaving someone in need may weigh on you.", t: "Walk past", i: "🚶", fx: { morale: -5, reputation: -3 }, tag: "pragmatic" },
  ] },
  { id: "oddjob", cat: "opportunity", title: "Quick cash job", desc: "A shop owner needs a truck unloaded right now. Pays cash.", ch: [
    { explain: "Unload boxes for a shop owner in exchange for cash today. The lifting is tiring work.", t: "Unload the truck", i: "📦", fx: (s, c) => ({ money: r1(c.labor * 0.6), energy: -20, food: -8 }), tag: "pragmatic" },
    { explain: "Ask for more money before doing the lifting. The owner may hire someone else instead.", t: "Ask for higher pay", i: "🤑", fx: (s, c) => ({ money: c.labor, energy: -20, food: -8 }), chance: 0.5, fail: { energy: -5 }, bad: "He hired someone cheaper.", tag: "aggressive" },
    { explain: "Turn down the lifting job to save your strength. You will not earn money from it.", t: "Pass (too tired)", i: "✋", fx: {}, tag: "cautious" },
  ] },
  { id: "gamble", cat: "risk", title: "Street card game", desc: "People are playing cards for cash on a crate. They invite you in.", when: (s, c) => s.money >= scale(c) * 5, ch: [
    { explain: "Risk some money in a card game to try to win more. You can lose the money you put in.", t: "Place a small bet", i: "🎰", fx: (s, c) => ({ money: Math.round(scale(c) * 5) }), chance: 0.4, fail: (s, c) => ({ money: -Math.round(scale(c) * 5), morale: -5 }), bad: "You lost the bet.", tag: "aggressive" },
    { explain: "Watch the card game for a break without risking your money.", t: "Just watch", i: "👀", fx: { morale: 2 }, tag: "cautious" },
    { explain: "Leave the game and keep your money safe.", t: "Walk away", i: "🚶", fx: {}, tag: "cautious" },
  ] },
  { id: "pharmacy", cat: "opportunity", title: "Dropped medicine", desc: "Someone left a pharmacy bag with medicine on a bench.", ch: [
    { explain: "Keep the medicine for a day when you need it. You must choose to use it later.", t: "Save it for later (+18 ❤️)", i: "💊", fx: {}, inv: (s) => ({ medicine: s.inv.medicine + 1 }), tag: "pragmatic", ok: "Saved 1 medicine (+18 ❤️ when used)." },
    { explain: "Hand the bag back to the pharmacy so it can reach its owner.", t: "Return it to the pharmacy", i: "🏥", fx: { reputation: 8, morale: 5 }, tag: "honest" },
    { explain: "Use some medicine now to recover health. It belongs to someone else.", t: "Take one dose now", i: "💉", fx: { health: 6, reputation: -2 }, tag: "pragmatic" },
  ] },
  { id: "dog", cat: "survival", title: "Stray dog", desc: "A hungry stray dog follows you down the street.", when: (s) => !s.flags.dog, ch: [
    { explain: "Give some of your food to the hungry dog. You have less for yourself, but sharing can cheer you up.", t: "Share your food", i: "🦴", fx: { food: -8, morale: 12, reputation: 2 }, tag: "compassionate" },
    { explain: "Let the dog become your companion. Its company can comfort you and help on cold street nights.", t: "Let it stay with you (+3 🔥/night)", i: "🐕", fx: { morale: 8 }, flag: { dog: true }, tag: "compassionate", ok: "Your dog adds +3 🔥 on street nights." },
    { explain: "Send the dog away to focus on your own survival. It may feel lonely afterward.", t: "Send it away", i: "👋", fx: { morale: -3 }, tag: "pragmatic" },
  ] },
  { id: "police", cat: "survival", title: "Police sweep", desc: "Police tell you to leave this street right now.", ch: [
    { explain: "Move on without arguing. You avoid a confrontation but lose a place to stay warm.", t: "Leave quietly", i: "🚶", fx: { morale: -6, warmth: -5 }, tag: "cautious" },
    { explain: "Tell the police why you are here and ask for understanding. They may still make you leave.", t: "Explain your situation", i: "🗣️", fx: { morale: 3 }, chance: 0.4, fail: { morale: -8, reputation: -3 }, bad: "They made you leave anyway.", tag: "pragmatic" },
    { explain: "Challenge the order to leave. Arguing can make people think less of you.", t: "Argue back", i: "😡", fx: { reputation: -5, morale: -3 }, tag: "aggressive" },
  ] },
  { id: "kind", cat: "opportunity", title: "Kind stranger", desc: "A stranger stops and hands you a hot drink and some cash.", ch: [
    { explain: "Accept the drink and money and show your thanks. A kind exchange can lift your spirits.", t: "Thank them warmly", i: "🙏", fx: (s, c) => ({ money: Math.round(scale(c) * 5), warmth: 8, morale: 10 }), tag: "compassionate" },
    { explain: "Accept the help and ask about work. Talking may offer some encouragement.", t: "Ask if they know of any work", i: "💼", fx: (s, c) => ({ money: Math.round(scale(c) * 5), warmth: 5, morale: 6 }), tag: "pragmatic" },
    { explain: "Accept the help without talking. You still receive the drink and cash.", t: "Take it silently", i: "😶", fx: (s, c) => ({ money: Math.round(scale(c) * 5), warmth: 5 }), tag: "cautious" },
  ] },
  { id: "register", cat: "risk", title: "Open cash register", desc: "In a corner store, the cash drawer is open and the clerk is turned away.", ch: [
    { explain: "Try to steal from the open drawer. It could bring quick money, but the clerk may catch and hurt you.", t: "Grab cash and run", i: "💸", fx: (s, c) => ({ money: Math.round(scale(c) * 30), reputation: -15 }), chance: 0.5, fail: { health: -10, reputation: -18 }, bad: "The clerk caught you at the door.", tag: "criminal" },
    { explain: "Pay for food instead of stealing. You spend your own money and get something to eat.", t: "Buy cheap food instead", i: "🛒", need: (s, c) => (s.money >= c.mealCheap ? null : "Not enough money"), fx: (s, c) => ({ money: -c.mealCheap, food: 20, morale: 3 }), tag: "honest" },
    { explain: "Leave the shop without taking anything. This keeps you out of trouble.", t: "Leave quietly", i: "🚪", fx: { morale: 2 }, tag: "honest" },
  ] },
  { id: "storm", cat: "survival", title: "Sudden freeze", desc: "The wind picks up and the temperature drops fast.", when: (s, c) => c.winter >= 2, ch: [
    { explain: "Hurry to a place out of the wind. It takes effort but helps you escape the cold.", t: "Run for cover", i: "🏃", fx: { energy: -15, warmth: 4 }, tag: "cautious" },
    { explain: "Stay outside until the weather passes. You save the effort of moving, but the cold can hurt you.", t: "Wait it out in the cold", i: "🧊", fx: { warmth: -15, health: -6 }, tag: "aggressive" },
    { explain: "Ask to wait inside a shop. You can warm up if they agree, but they may turn you away.", t: "Ask a shop to let you warm up", i: "🏪", fx: { warmth: 10 }, chance: 0.6, fail: { warmth: -10, morale: -5 }, bad: "They told you to leave.", tag: "pragmatic" },
  ] },
  { id: "friend", cat: "moral", title: "Old friend", desc: "Someone you used to know spots you on the street.", ch: [
    { explain: "Ask someone you know for financial help. They may give you money or turn you away.", t: "Ask them for money", i: "🤲", fx: (s, c) => ({ money: Math.round(scale(c) * 20), morale: -4 }), chance: 0.5, fail: { morale: -10 }, bad: "They made an excuse and walked away.", tag: "pragmatic" },
    { explain: "Avoid being recognized because you feel embarrassed. Missing a chance to talk may leave you feeling worse.", t: "Hide your face", i: "🫣", fx: { morale: -6 }, tag: "cautious" },
    { explain: "Spend a moment talking with someone familiar. Company can help you feel less alone.", t: "Stop and talk", i: "💬", fx: { morale: 10 }, tag: "honest" },
  ] },
  { id: "swap", cat: "opportunity", title: "Coat trade", desc: "A man offers his warm coat in exchange for your blanket.", when: (s) => s.inv.blanket && !s.inv.coat, ch: [
    { explain: "Exchange your blanket for a coat. The coat helps in daytime cold too, but you give up your blanket.", t: "Trade blanket for coat (−40% cold)", i: "🧥", fx: {}, inv: { blanket: false, coat: true }, tag: "pragmatic", ok: "Got a coat. Cold now hurts 40% less." },
    { explain: "Keep the blanket you rely on for street nights. You will not get the coat.", t: "Keep your blanket", i: "🛏️", fx: {}, tag: "cautious" },
  ] },
  { id: "volunteer", cat: "moral", title: "Shelter needs help", desc: "A local shelter needs extra hands to serve dinner tonight.", ch: [
    { explain: "Help a shelter serve food to people in need. It is tiring, but you can eat and build trust while helping.", t: "Help serve dinner", i: "🍽️", fx: { energy: -20, reputation: 10, food: 15, morale: 6 }, tag: "compassionate" },
    { explain: "Turn down the volunteer work to save your strength for other needs.", t: "Say no", i: "🙅", fx: {}, tag: "cautious" },
  ] },
  { id: "docks", cat: "opportunity", title: "Work at the docks", desc: "You hear the docks might pay double for loaders today, or have no openings.", when: (s) => s.stats.energy >= 25, ch: [
    { explain: "Walk to the docks to look for loading work. It can pay well today, but the trip is tiring even if there are no jobs.", t: "Walk to the docks", i: "⚓", fx: (s, c) => ({ money: c.labor * 2, energy: -25, food: -8 }), chance: 0.5, fail: { energy: -25 }, bad: "No work left. You wasted the walk.", tag: "aggressive" },
    { explain: "Avoid the uncertain trip and save your strength for other tasks.", t: "Skip it", i: "🤷", fx: {}, tag: "cautious" },
  ] },
  { id: "child", cat: "moral", title: "Lost child", desc: "A small child is crying alone at a busy corner.", ch: [
    { explain: "Stay with the lost child and help find their parent. It takes effort but protects someone vulnerable.", t: "Stay until you find their parent", i: "🧒", fx: { energy: -10, reputation: 12, morale: 8 }, tag: "compassionate" },
    { explain: "Direct the child to an officer who can help find their family.", t: "Point them to a police officer", i: "👮", fx: { reputation: 3 }, tag: "pragmatic" },
    { explain: "Leave the child and continue your day. Others may judge you for not helping.", t: "Walk away", i: "🚶", fx: { reputation: -6, morale: -5 }, tag: "cautious" },
  ] },
  { id: "fever", cat: "survival", title: "Fever", desc: "You wake up shaking with a high fever.", ch: [
    { explain: "Spend much of today resting so your body can recover. You will have less time for other actions.", t: "Rest most of the day", i: "🛌", fx: { ap: -2, health: 4, energy: 10 }, tag: "cautious" },
    { explain: "Carry on while sick to keep your day free. Ignoring the fever can make your health worse.", t: "Push through it", i: "😣", fx: { health: -10 }, tag: "aggressive" },
    { explain: "Pay for medicine and take it now to help recover from the fever.", t: "Buy medicine", i: "💊", need: (s, c) => (s.money >= c.medicine ? null : "Not enough money"), fx: (s, c) => ({ money: -c.medicine, health: 6 }), tag: "pragmatic" },
  ] },
  { id: "drunk", cat: "moral", title: "Dropped cash", desc: "A drunk man walks past and drops bills from his pocket.", ch: [
    { explain: "Catch up with the man and give his money back. Returning it is an honest way to help.", t: "Run after him and return it", i: "🏃", fx: { reputation: 6, morale: 4 }, tag: "honest" },
    { explain: "Take the dropped money for your own needs. It still belongs to the man who lost it.", t: "Keep the money", i: "💵", fx: (s, c) => ({ money: Math.round(scale(c) * 12), reputation: -4 }), tag: "criminal" },
    { explain: "Leave the money where it fell and avoid getting involved.", t: "Leave it", i: "🙈", fx: {}, tag: "cautious" },
  ] },
  { id: "turf", cat: "risk", title: "Claimed spot", desc: "Two men say your hidden sleeping spot belongs to them.", when: (s) => s.inv.spot, ch: [
    { explain: "Try to defend your sleeping spot. A fight can hurt you, and you might lose the spot anyway.", t: "Fight to keep it", i: "👊", fx: { energy: -15, morale: 5 }, chance: 0.5, fail: { health: -15, morale: -5 }, failInv: { spot: false }, bad: "You lost the fight and lost your spot.", tag: "aggressive" },
    { explain: "Leave the spot to avoid fighting. You will have to sleep elsewhere.", t: "Give up the spot", i: "🚶", fx: { morale: -6 }, inv: { spot: false }, tag: "cautious" },
    { explain: "Suggest using the space together. Sharing can keep a sheltered place available without a fight.", t: "Offer to share it", i: "🤝", fx: { reputation: 6, morale: 2 }, tag: "compassionate" },
  ] },
  { id: "snowball", cat: "survival", title: "Snowball fight", desc: "Kids throw snowballs at you and laugh.", when: (s, c) => c.winter >= 3, ch: [
    { explain: "Join the playful snowball fight for a little fun. Staying outside in the snow can leave you colder.", t: "Laugh and throw one back", i: "☃️", fx: { morale: 6, warmth: -4 }, tag: "compassionate" },
    { explain: "Tell the children off. Anger may leave you and the people around you feeling worse.", t: "Yell at them", i: "😠", fx: { morale: -3, reputation: -2 }, tag: "aggressive" },
  ] },
  { id: "clinic", cat: "opportunity", title: "Free clinic", desc: "A free health clinic is open today, with a long wait.", ch: [
    { explain: "Wait for free medical care. It can help your health, but takes a large part of your day.", t: "Wait in line for treatment", i: "🏥", fx: { ap: -2, health: 20 }, tag: "cautious" },
    { explain: "Skip the long wait to make time for other needs. You will miss this treatment.", t: "Skip it", i: "🙅", fx: {}, tag: "pragmatic" },
  ] },
  { id: "recruiter", cat: "risk", title: "Shady delivery", desc: "A stranger offers fast cash to deliver a package. No questions allowed.", ch: [
    { explain: "Carry a package for a stranger without knowing what is inside. The cash may be tempting, but the deal could be dangerous.", t: "Take the delivery", i: "📦", fx: (s, c) => ({ money: Math.round(scale(c) * 60), reputation: -10 }), chance: 0.6, fail: { health: -20, reputation: -20 }, bad: "The deal went bad. You barely escaped.", tag: "criminal" },
    { explain: "Turn down the suspicious delivery to avoid being involved.", t: "Refuse", i: "✋", fx: { morale: 3 }, tag: "honest" },
  ] },
  { id: "patrol", cat: "opportunity", title: "Free blankets", desc: "Volunteers are handing out free blankets from a cart.", when: (s) => !s.inv.blanket, ch: [
    { explain: "Accept a free blanket to use on cold street nights.", t: "Take a blanket (+6 🔥/night)", i: "🛏️", fx: { morale: 4 }, inv: { blanket: true }, tag: "pragmatic" },
    { explain: "Leave the blanket for another person who needs it. Helping someone else may lift your spirits.", t: "Let someone else have it", i: "🫶", fx: { reputation: 6, morale: 4 }, tag: "compassionate" },
  ] },
  { id: "music", cat: "survival", title: "Street musician", desc: "Someone plays guitar under a bridge while a small crowd listens.", ch: [
    { explain: "Take a break to sing with the musician. A shared song can lift your spirits.", t: "Stop and sing along", i: "🎶", fx: { morale: 10 }, tag: "compassionate" },
    { explain: "Give the musician a little money to show appreciation. You spend cash but support someone else.", t: "Give a small tip", i: "🪙", need: (s, c) => (s.money >= Math.max(1, Math.round(scale(c))) ? null : "Not enough money"), fx: (s, c) => ({ money: -Math.max(1, Math.round(scale(c))), morale: 6, reputation: 3 }), tag: "compassionate" },
    { explain: "Pass by without stopping or spending money.", t: "Keep walking", i: "🚶", fx: {}, tag: "cautious" },
  ] },
  { id: "lunch", cat: "opportunity", title: "Extra lunch", desc: "A coworker brought extra food and offers you some.", when: (s) => s.hasJob, ch: [
    { explain: "Accept your coworker's extra food. A shared meal can ease hunger and make the day friendlier.", t: "Accept and say thanks", i: "🥪", fx: { food: 20, morale: 4 }, tag: "compassionate" },
    { explain: "Politely turn down the food if you prefer not to accept it.", t: "Say no thanks", i: "🙂", fx: { morale: 1 }, tag: "cautious" },
  ] },
];

/* ── the job's dark side (only while you still have the job) ── */
const REV = {
  5: { title: "Strange warning", desc: "Your boss pulls you aside: \"Don't ask where these shipments go. It's safer that way.\"", ch: [
    { explain: "Avoid questioning the warning to stay out of trouble. Keeping quiet may still bother you.", t: "Say nothing", i: "🙈", fx: { morale: -2 }, tag: "cautious" },
    { explain: "Ask what your boss means so you can understand the warning.", t: "Ask questions", i: "❓", fx: { morale: 3 }, tag: "honest" },
    { explain: "Keep the warning in mind without challenging your boss.", t: "Stay quiet and remember it", i: "📝", fx: {}, tag: "pragmatic" },
  ] },
  10: { title: "Dirty money", desc: "You see the account books. Your company washes illegal money through fake accounts.", ch: [
    { explain: "Continue taking shifts despite knowing about the illegal money. Keeping the job can weigh on your conscience.", t: "Keep working for the pay", i: "💰", fx: { morale: -8, reputation: -4 }, tag: "criminal" },
    { explain: "Challenge your boss about the illegal activity. Speaking up might feel right, but the boss may dismiss what you say.", t: "Confront your boss", i: "😤", fx: { reputation: 5, morale: 5 }, chance: 0.5, fail: { morale: -6 }, bad: "He laughs and tells you to get back to work.", tag: "aggressive" },
    { explain: "Keep evidence of what you saw without telling your boss. Proof could help you expose the company later.", t: "Save proof secretly", i: "🔍", fx: { morale: -2 }, flag: { evidence: true }, tag: "honest", ok: "You now have proof against the company." },
  ] },
  15: { title: "Bigger cut", desc: "Your boss likes your work. \"Bigger shipments, bigger bonus. Just don't ask questions.\"", ch: [
    { explain: "Accept extra money from the suspicious operation. The cash comes with a cost to your conscience.", t: "Take the bonus", i: "💵", fx: (s) => ({ money: Math.round(netPay(s.day, s.devConfig?.mult?.pay ?? 1) * 0.5), morale: -8, reputation: -4 }), tag: "criminal" },
    { explain: "Make a secret copy of company records as evidence. Security might catch you trying.", t: "Copy the files secretly", i: "📁", fx: { morale: -3 }, chance: 0.75, fail: { morale: -10, health: -5 }, flag: { evidence: true }, bad: "Security almost caught you.", tag: "honest", ok: "You now have proof against the company." },
    { explain: "Refuse the extra money because you do not want to benefit from the operation.", t: "Turn down the bonus", i: "🙅", fx: { morale: 4 }, tag: "cautious" },
  ] },
  20: { title: "Someone got hurt", desc: "Someone was badly hurt by this operation. You know too much now.", ch: [
    { explain: "Leave the job permanently after learning someone was hurt. You give up the work to stop taking part.", t: "Quit your job", i: "🚪", fx: { morale: 12, reputation: 8 }, quit: true, tag: "honest" },
    { explain: "Stay in the job despite the harm it has caused. Living with that choice may be difficult.", t: "Keep working", i: "😔", fx: { morale: -15, reputation: -10 }, tag: "criminal" },
    { explain: "Leave the job and tell journalists what happened. Speaking publicly can expose the harm.", t: "Quit and tell reporters", i: "📢", fx: { morale: 10, reputation: 15 }, quit: true, flag: { whistle: true }, tag: "honest" },
  ] },
  25: { title: "Federal agents", desc: "Federal agents come to question workers. Your boss watches you closely.", ch: [
    { explain: "Give investigators the evidence you collected and leave the job. Your proof can help expose the company.", t: "Hand over your proof", i: "⚖️", need: (s) => (s.flags.evidence ? null : "You have no proof"), fx: { reputation: 25, morale: 15 }, quit: true, flag: { testified: true }, tag: "honest" },
    { explain: "Do not help the investigators and stay in the job. Keeping the secret may weigh on you.", t: "Stay quiet and keep working", i: "🤐", fx: { reputation: -10, morale: -10 }, tag: "criminal" },
    { explain: "Leave the job permanently without helping the investigation. You can step away from the operation.", t: "Quit and walk away", i: "🚪", fx: { morale: -5 }, quit: true, tag: "cautious" },
  ] },
};

const ENDINGS = [
  { id: "fallen", name: "The Fallen", icon: "🕯️", color: "#8b2020", desc: "You did not survive the 30 days.", test: (s) => s.stats.health <= 0 },
  { id: "whistle", name: "The Whistleblower", icon: "⚖️", color: "#2f81f7", desc: "You gave up the dirty money and exposed the truth.", test: (s) => s.flags.testified || s.flags.whistle },
  { id: "criminal", name: "The Criminal", icon: "🔒", color: "#6b2fa0", desc: "You survived, but broke the law to do it.", test: (s) => s.stats.reputation < 25 && s.tags.criminal >= 10 },
  { id: "hero", name: "The Community Hero", icon: "🌟", color: "#1a8a5a", desc: "You had almost nothing, yet still helped others.", test: (s) => s.stats.reputation >= 75 },
  { id: "billionaire", name: "The Billionaire", icon: "👑", color: "#b8960c", desc: "You went from zero to huge wealth, whatever the cost.", test: (s) => s.money >= 1e8 },
  { id: "entrepreneur", name: "The Climber", icon: "📈", color: "#2070b0", desc: "You started with nothing and built real money.", test: (s) => s.money >= 5e4 },
  { id: "walked", name: "The One Who Walked", icon: "🚪", color: "#4a9e8e", desc: "You left the job and ended your run on your own terms.", test: (s) => s.quitDay != null },
  { id: "survivor", name: "The Survivor", icon: "🔥", color: "#6a6a6a", desc: "It was close, but you made it through all 30 days.", test: () => true },
];

const TIPS = {
  1: "Every action costs Action Points (●). Hold a card to learn what it does.",
  2: "Day labor pays cash today, but work is not always available. Think about food, rest and safety as well as money.",
  3: "Keep 🔥 Warmth above 20 and 🍞 Food above 15 before sleeping, or you lose ❤️ Health overnight.",
};

/* ════════════════════════ 2) ENGINE (pure) ════════════════════════ */

const cityOf = (s) => cityWithOverrides(CITIES[s.cityId], s);

function rollWeather(c, r, config = null) {
  if (config?.weather != null) return config.weather;
  const x = r();
  if (x < c.blizzard) return 6;
  if (c.winter >= 2 && x < c.blizzard + 0.08) return 5;
  if (c.winter >= 3 && x < 0.5) return r() < 0.5 ? 3 : 4;
  if (x < 0.62) return 2;
  if (x < 0.82) return 1;
  return 0;
}

function withArrivalWeather(s) {
  // Legacy arrival saves have no forecast. Active saves keep their weather and RNG.
  if (s.phase !== "case-file" || s.day !== 0 || s.forecast != null) return s;
  const r = makeRng(s.rng);
  const weather = rollWeather(CITIES[s.cityId], r);
  return { ...s, weather, forecast: weather, rng: r.state() };
}

const coldOf = (s, c, mult) => {
  const W = WEATHER[s.weather];
  return Math.round(W.cold * COLD_FACTOR[c.winter] * mult * (s.inv.coat ? 0.6 : 1) * (s.devConfig?.mult?.cold ?? 1));
};
const dayChill = (s, c) => -coldOf(s, c, 0.45);
const NIGHT_FOOD = 18;

function nightOptions(s, c) {
  const half = (v) => (s.stats.morale < 20 ? Math.round(v / 2) : v);
  const street = -Math.round(coldOf(s, c, 1) * (s.inv.spot ? 0.6 : 1)) + (s.inv.blanket ? 6 : 0) + (s.flags.dog ? 3 : 0);
  const helps = [s.inv.coat && "coat", s.inv.blanket && "blanket", s.inv.spot && "hidden spot", s.flags.dog && "dog"].filter(Boolean);
  return [
    { id: "street", icon: s.inv.spot ? "🏕️" : "🌃", label: s.inv.spot ? "Sleep in your spot" : "Sleep on the street", explain: s.inv.spot ? "Sleep in the dry corner you found, away from some of the wind. It costs nothing, but you are still outside." : "Sleep outdoors without paying for a bed. It saves money, but leaves you exposed to cold and danger.", fx: { warmth: street, energy: half(35), health: -2, morale: -2 }, note: helps.length ? `Protected by: ${helps.join(", ")}` : "Free, but cold and exposed" },
    { id: "shelter", icon: "🏠", label: "Pay for a shelter bed", explain: "Pay for a warm indoor place to sleep for one night. A bed can help you rest safely away from the cold.", fx: { money: -c.shelter, warmth: Math.max(12, 45 - s.stats.warmth), energy: half(55), morale: 4 }, need: c.shelter, note: "Warm and safe" },
  ];
}

// What happens overnight for a given sleep choice (used for preview AND real result)
function nightOutcome(s, opt) {
  const pre = applyFx(s, opt.fx, false);
  const warmth = pre.stats.warmth;
  const food = clamp(pre.stats.food - NIGHT_FOOD);
  let hp = 0, mo = 0; const notes = [];
  if (warmth < 10) { hp -= 12; notes.push("Freezing cold overnight. −12 ❤️"); }
  else if (warmth < 20) { hp -= 7; notes.push("Too cold overnight. −7 ❤️"); }
  if (food === 0) { hp -= 10; mo -= 5; notes.push("Starving overnight. −10 ❤️, −5 🙂"); }
  else if (food < 15) { hp -= 5; mo -= 3; notes.push("Hungry overnight. −5 ❤️, −3 🙂"); }
  if (hp === 0 && food >= 60 && warmth >= 40) { hp += 4; notes.push("Warm and full — you recover. +4 ❤️"); }
  if (s.stats.morale < 20) notes.push("Low morale hurt your sleep (half energy).");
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
  if (s.ap < a.ap) return { reason: `Need ${a.ap} AP` };
  const fx = a.fx(s, c);
  if (fx.money < 0 && s.money < -fx.money) return { reason: `Need ${fmt(-fx.money)}` };
  return { ok: true };
}
const chanceOf = (x, c) => (typeof x.chance === "function" ? x.chance(c) : x.chance);

const CAT_W = (d) => (d <= 10 ? { survival: 5, opportunity: 3, moral: 2, risk: 1 } : d <= 20 ? { survival: 3, opportunity: 3, moral: 3, risk: 2 } : { survival: 2, opportunity: 3, moral: 3, risk: 3 });

function pickEvent(s, c, r) {
  const disabled = s.devConfig?.events?.disabled || [];
  const pinned = getEvent(s.devConfig?.events?.pin);
  if (pinned && !disabled.includes(pinned.id) && (!pinned.when || pinned.when(s, c))) return pinned;
  if (s.hasJob && REV[s.day] && !disabled.includes("rev" + s.day)) return getEvent("rev" + s.day);
  if (s.day > 1 && r() < 0.15) return null; // some quiet days
  const recent = new Set(s.recent.filter((x) => s.day - x.d < 9).map((x) => x.id));
  const w = CAT_W(s.day);
  const pool = EVENTS.filter((e) => !disabled.includes(e.id) && !recent.has(e.id) && (!e.when || e.when(s, c)));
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
  const history = [...s.history.filter((row) => row.d !== s.day), snapshot(s)];
  return { ...s, phase: "ending", ending, endReason: reason, history };
}
const checkDeath = (s) => (s.stats.health <= 0 ? finish(s, "died") : s);

function startDay(s) {
  const c = cityOf(s); const r = makeRng(s.rng);
  const day = s.day + 1;
  const weather = s.devConfig?.weather ?? s.forecast ?? rollWeather(c, r);
  const forecast = rollWeather(c, r, s.devConfig);
  let n = { ...s, day, weather, forecast, ap: 4, usedSoup: false, usedWarm: false, injury: Math.max(0, s.injury - 1), phase: "actions", summary: null, event: null, dayStart: { stats: { ...s.stats }, money: s.money }, log: [] };
  const chill = dayChill(n, c);
  n = applyFx(n, { warmth: chill }, false);
  n.log = [`${WEATHER[weather].icon} ${WEATHER[weather].desc}${chill ? ` Cold air costs −${Math.abs(chill)} 🔥.` : ""}`];
  const ev = pickEvent(n, c, r);
  if (ev) { n.event = ev.id; n.phase = "event"; n.recent = [...n.recent.filter((x) => day - x.d < 12), { id: ev.id, d: day }]; }
  n.rng = r.state();
  if (n.devConfig?.flags?.pause !== false && n.hasJob && [5, 15, 25].includes(day) && n.pauseAnswers?.[day] === undefined) n.phase = "pause";
  return checkDeath(n);
}

function newRun(cityId, seed, tips = true) {
  return withArrivalWeather({
    v: 3, cityId, seed, rng: seed >>> 0, day: 0, ap: 4, phase: "case-file",
    stats: { ...START_STATS }, money: 0, peak: 0, earnedJob: 0, hasJob: true, quitDay: null, injury: 0, usedSoup: false, usedWarm: false,
    inv: { coat: false, blanket: false, medicine: 0, spot: false }, flags: {}, pauseAnswers: {},
    tags: { compassionate: 0, pragmatic: 0, criminal: 0, cautious: 0, aggressive: 0, honest: 0 },
    weather: 0, forecast: null, event: null, recent: [], log: [], dayStart: null, summary: null, history: [], ending: null, fx: null, tips,
  });
}

function resolveNight(s, where) {
  const c = cityOf(s);
  const opt = nightOptions(s, c).find((o) => o.id === where);
  if (!opt || (opt.need && s.money < opt.need)) return s;
  const out = nightOutcome(s, opt);
  // Sleep first, then overnight needs (same order as the preview, so numbers match)
  let n = applyFx(applyFx(s, opt.fx, false), out.extra, false);
  n.fx = applyFx(s, out.total).fx;
  n = { ...n, history: [...s.history, snapshot(n)] };
  if (n.stats.health <= 0) return finish({ ...n, deathCause: applyFx(s, opt.fx, false).stats.health <= 0 || n.stats.warmth < 20 ? "cold" : "hunger" }, "died");
  if (s.day >= 30) return finish(n, "survived");
  return { ...n, phase: "summary", summary: { day: s.day, where, notes: out.notes, before: s.dayStart, log: s.log } };
}

function reducer(s, a) {
  if (s && a.elapsedMs) s = { ...s, durationMs: (s.durationMs || 0) + a.elapsedMs };
  switch (a.type) {
    case "LOAD": return withArrivalWeather({ ...a.run, ...runMeta(a.run), pauseAnswers: a.run.pauseAnswers ?? {}, history: a.run.history ?? [], durationMs: a.run.durationMs ?? 0 });
    case "START": { const n = prepareRun(newRun(a.cityId, a.seed, a.tips), a.devConfig, a.runId, a.mode); const w = n.devConfig?.weather; return w == null ? n : { ...n, weather: w, forecast: w }; }
    case "DEV_JUMP_DAY": return jumpDay(s, a.day, startDay);
    case "DEV_PATCH": return s && s.phase !== "ending" && Number.isFinite(a.health) ? { ...s, stats: { ...s.stats, health: clamp(a.health) }, dev: true } : s;
    case "BEGIN": return s && s.phase === "case-file" ? startDay(s) : s;
    case "TIPS": return s ? { ...s, tips: a.on } : s;
    case "PAUSE_ANSWER":
      if (!s || s.phase !== "pause" || !s.hasJob || ![5, 15, 25].includes(s.day) || s.pauseAnswers?.[s.day] !== undefined || typeof a.answer !== "boolean") return s;
      return { ...s, pauseAnswers: { ...s.pauseAnswers, [s.day]: a.answer }, phase: s.event ? "event" : "actions" };
    case "CHOOSE": {
      if (!s || s.phase !== "event") return s;
      const c = cityOf(s); const ev = getEvent(s.event); const ch = ev?.ch[a.i];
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
      const note = ok ? ch.ok : ch.bad || "It failed.";
      n = { ...n, rng: r.state(), event: null, phase: "actions", log: [...n.log, `${ev.title} → ${ch.t}${note ? `. ${note}` : ""}`], lastChoice: { id: ev.id, i: a.i, ok } };
      if (n.stats.health > 0 && s.hasJob && !n.hasJob) return finish(n, "quit");
      return checkDeath({ ...n, deathCause: n.stats.health <= 0 ? (["mugger", "register"].includes(ev.id) ? "crime" : "event") : null });
    }
    case "ACT": {
      if (!s || s.phase !== "actions") return s;
      const c = cityOf(s); const act = ACTIONS.find((x) => x.id === a.id);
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
      n = { ...n, rng: r.state(), log: [...n.log, `${act.icon} ${res.msg}`], lastAction: { id: act.id, ok: !res.bad } };
      return checkDeath({ ...n, deathCause: n.stats.health <= 0 ? (act.id === "work" ? "work_injury" : act.id === "crime" ? "crime" : "event") : null });
    }
    case "QUIT":
      if (!s || !s.hasJob || s.phase === "pause") return s;
      return finish({ ...s, hasJob: false, quitDay: s.day, log: [...s.log, "⚠️ You quit your job. Your run is over."] }, "quit");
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

const KEYS = { prefs: "lsg_prefs", runs: "lsg_runs", events: "lsg_events", feedback: "lsg_feedback" };
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};
// Local analytics queue. Later: send this queue to Supabase or PostHog.
function track(type, data: any = {}) {
  const q = LS.get(KEYS.events, []);
  q.push({ type, ...data, t: Date.now(), build: BUILD });
  LS.set(KEYS.events, q.slice(-500));
  // Copy to the server in the background. Dev runs stay local; run_end goes as the run row.
  if (data.runId && !data.dev && type !== "run_end") {
    const rest = { ...data, build: BUILD };
    for (const k of ["runId", "seed", "city", "dev", "day", "id"]) delete rest[k];
    sync.event(data.runId, { day: data.day, type, choice: data.id, data: rest });
  }
}
function loadSave() { const s = readSave(() => track("save_corrupt")); return s && s.phase !== "ending" ? s : null; }

/* ════════════════════════ 4) UI ════════════════════════ */

const CSS = `
.lsg{--bg:#090b10;--sf:#111520;--sf2:#181e2c;--bd:#323b52;--tx:#e5e9f2;--txd:#b4bdd0;--txb:#ffffff;--ac:#5ec7b3;--dn:#ff7a72;--ok:#86efac;--warn:#fcd34d;--gold:#f5c754;--mn:'DM Mono',ui-monospace,monospace;--sr:'Bitter',Georgia,serif;
  min-height:100vh;background:var(--bg);color:var(--tx);font-family:var(--sr);font-size:16px;line-height:1.55;position:relative;overflow-x:hidden;overflow-x:clip}
.lsg *{box-sizing:border-box;margin:0;padding:0}
.lsg button{font:inherit;color:inherit;background:none;border:none}
.lsg .wrap{position:relative;z-index:20;max-width:560px;margin:0 auto;padding:14px 16px 32px}
.lsg .mono{font-family:var(--mn)}
.lsg .eyebrow{font-family:var(--mn);font-size:12px!important;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--txd)}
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
.lsg .scene{position:relative;height:220px;border-radius:16px;overflow:hidden;margin-bottom:14px}
.lsg .scene .eyebrow{color:#f7f9fc!important;background:rgba(9,11,16,.74);padding:3px 9px;border-radius:6px;letter-spacing:1.5px}
.lsg .scene > div:last-child{font-size:13px!important;font-style:normal!important;color:#f7f9fc!important;background:rgba(9,11,16,.78);padding:4px 9px;border-radius:7px;max-width:260px!important;line-height:1.35}
.lsg .panel{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:20px;font-size:15.5px;line-height:1.6;animation:lsgUp .35s ease}
.lsg .panel h3{font-size:23px;font-weight:700;color:var(--txb);margin:6px 0 8px;line-height:1.25}
.lsg .panel p{font-size:16px;color:var(--tx);font-style:normal;line-height:1.6}
.lsg .grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.lsg .act{position:relative;min-width:0;scroll-margin-top:64px;text-align:left;padding:12px;background:var(--sf2);border:1px solid var(--bd);border-radius:12px;cursor:pointer;transition:transform .2s,border-color .2s,box-shadow .2s;min-height:106px;display:flex;flex-direction:column;gap:5px}
.lsg .act:hover:not(:disabled),.lsg .act:focus-visible{border-color:var(--ac);transform:translateY(-2px);box-shadow:0 8px 22px rgba(0,0,0,.35);outline:2px solid var(--ac);outline-offset:1px}
.lsg .act:disabled{opacity:.74;background:#121620;border-color:#262d40;cursor:not-allowed}
.lsg .act.wide{grid-column:1/-1;min-height:72px;flex-direction:row;align-items:center;gap:12px;padding:14px;border-color:rgba(245,199,84,.55);background:linear-gradient(135deg,rgba(245,199,84,.09),var(--sf2))}
@media (max-width:440px){.lsg .grid3{grid-template-columns:repeat(2,minmax(0,1fr))}}
.lsg .ap-bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:10px;margin:0 -16px 8px;padding:calc(10px + env(safe-area-inset-top,0px)) 16px 10px;background:var(--bg);border-bottom:1px solid var(--bd);font-family:var(--mn);font-size:14px;font-weight:600;color:var(--txb)}
.lsg .ap-dot{width:12px;height:12px;border-radius:50%;border:2px solid var(--bd);transition:all .3s}
.lsg .ap-dot.on{border-color:var(--ac);background:var(--ac)}
.lsg .act.wide .act-l{font-size:15.5px!important}
.lsg .act.wide > .mono{font-size:12.5px!important;line-height:1.6!important;color:var(--tx)!important}
.lsg .act.wide > .mono span{font-weight:700}
.lsg .act.danger{border-color:rgba(255,122,114,.55);background:rgba(229,83,75,.08)}
.lsg .act-ic{font-size:22px;line-height:1}
.lsg .act-l{font-family:var(--mn);font-size:13.5px;color:var(--txb);font-weight:600;line-height:1.25}
.lsg .act-why{font-family:var(--mn);font-size:12px;font-weight:600;color:var(--dn);background:rgba(229,83,75,.16);border:1px solid rgba(255,122,114,.42);border-radius:6px;padding:3px 7px;line-height:1.35;display:inline-block}
.lsg .pips{position:absolute;top:9px;right:10px;font-size:11px;letter-spacing:2px;color:var(--ac)}
.lsg .chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:3px}
.lsg .chip{font-family:var(--mn);font-size:12px;font-weight:500;padding:2px 7px;border-radius:6px;background:rgba(255,255,255,.07);border:1px solid var(--bd);color:var(--txb);white-space:nowrap}
.lsg .chip.pos{color:var(--ok);background:rgba(34,197,94,.14);border-color:rgba(134,239,172,.42)}
.lsg .chip.neg{color:#ff9e96;background:rgba(239,68,68,.16);border-color:rgba(255,158,150,.45)}
.lsg .chip.money{color:#fde047;background:rgba(234,179,8,.15);border-color:rgba(253,224,71,.45);font-weight:600}
.lsg .chip.odds{color:var(--warn);background:rgba(245,158,11,.16);border-color:rgba(252,211,77,.48)}
.lsg .choice{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:14px 16px;min-height:54px;background:var(--sf2);border:1px solid var(--bd);border-radius:12px;cursor:pointer;transition:all .2s;font-family:var(--sr);font-size:16px;font-weight:600;color:var(--txb);line-height:1.4}
.lsg .choice:hover:not(:disabled),.lsg .choice:focus-visible{border-color:var(--ac);background:rgba(94,199,179,.13);transform:translateX(3px);outline:2px solid var(--ac);outline-offset:1px}
.lsg .choice:disabled{opacity:.74;background:#121620;cursor:not-allowed}
.lsg .choice > .mono:first-child{font-size:12.5px!important;font-weight:600;color:var(--txb)!important;padding:3px 7px!important}
.lsg .choice .mono:not(:first-child){font-size:12.5px!important;font-weight:400;color:var(--txd)!important;margin-top:5px!important;line-height:1.4}
.lsg .primary{width:100%;padding:16px;min-height:54px;border-radius:12px;cursor:pointer;font-family:var(--mn);font-size:15px;font-weight:600;letter-spacing:1px;color:#f0fdfa;background:linear-gradient(135deg,rgba(74,158,142,.44),rgba(74,158,142,.24));border:1.5px solid var(--ac);transition:all .25s;animation:lsgGlow 3s infinite}
.lsg .primary:hover,.lsg .primary:focus-visible{background:linear-gradient(135deg,rgba(74,158,142,.6),rgba(74,158,142,.36));transform:translateY(-1px);outline:2px solid var(--txb);outline-offset:1px}
.lsg .ghost{padding:11px 16px;min-height:44px;border-radius:10px;cursor:pointer;font-family:var(--mn);font-size:13px;font-weight:500;letter-spacing:.5px;color:var(--txb);background:var(--sf2);border:1px solid var(--bd);transition:all .2s}
.lsg .ghost:hover,.lsg .ghost:focus-visible{color:var(--ac);border-color:var(--ac);outline:none}
.lsg .ghost:disabled{opacity:.55;cursor:not-allowed}
.lsg .iconbtn{width:44px;height:44px;border-radius:10px;border:1px solid var(--bd);cursor:pointer;font-size:18px;display:flex;align-items:center;justify-content:center;background:var(--sf2)}
.lsg .iconbtn:hover,.lsg .iconbtn:focus-visible{border-color:var(--ac);outline:none}
.lsg .bar{display:flex;justify-content:space-between;align-items:center;background:var(--sf);border:1px solid var(--bd);border-radius:11px;padding:10px 14px;margin-bottom:12px;gap:8px;flex-wrap:wrap}
.lsg .bar > .mono{font-size:13px!important;font-weight:600}
.lsg .bar > .mono:nth-child(2){color:var(--tx)!important}
.lsg .bar > .mono:nth-child(3){font-size:13.5px!important;font-weight:700;padding:3px 8px;border-radius:6px;background:rgba(255,255,255,.07)}
.lsg .log{background:var(--sf);border:1px solid var(--bd);border-left:3px solid var(--ac);border-radius:10px;padding:10px 14px;margin-bottom:14px;max-height:110px;overflow-y:auto;font-size:14.5px;color:var(--tx);font-style:normal;line-height:1.6}
.lsg .tip{display:flex;gap:10px;align-items:flex-start;background:rgba(74,158,142,.08);border:1px solid rgba(74,158,142,.3);border-radius:11px;padding:10px 12px;margin-bottom:12px;font-size:13px;line-height:1.5;animation:lsgUp .4s ease}
.lsg .modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.78);z-index:300;display:flex;align-items:center;justify-content:center;padding:20px;animation:lsgIn .2s ease}
.lsg .modal{max-width:400px;width:100%;background:var(--sf);border:1.5px solid rgba(255,122,114,.6);border-radius:16px;padding:24px}
.lsg .modal h3{font-size:23px!important;font-weight:700}
.lsg .modal .mono{font-size:14.5px!important;line-height:1.85!important;color:var(--tx)}
.lsg .modal .mono span{font-weight:700}
.lsg .city{background:var(--sf);border:1px solid var(--bd);border-radius:14px;padding:16px;min-height:52px;cursor:pointer;text-align:left;transition:all .25s;width:100%;min-width:0}
.lsg .city-card{display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start}
.lsg .city:hover,.lsg .city:focus-visible{border-color:var(--ac);transform:translateY(-3px);box-shadow:0 12px 34px rgba(0,0,0,.4);outline:2px solid var(--ac);outline-offset:1px}
.lsg .city .mono{font-size:13px!important;color:var(--txd)!important;margin-top:3px}
.lsg .city > div:nth-child(4){font-size:13.5px!important;font-style:normal!important;color:var(--tx)!important;line-height:1.5!important}
.lsg .delta-row{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:8px;font-family:var(--mn);font-size:14px;font-weight:500;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.08)}
.lsg textarea{width:100%;background:var(--sf2);border:1px solid var(--bd);border-radius:10px;color:var(--txb);font-family:var(--sr);font-size:15px;padding:12px;resize:vertical;min-height:76px}
.lsg textarea:focus{outline:none;border-color:var(--ac)}
.lsg .scene + div > div:first-child .mono > span:first-child{font-size:36px!important;font-weight:700!important;line-height:1}
.lsg .scene + div > div:first-child .mono > span:last-child{font-size:15px!important;font-weight:600;color:var(--txd)!important}
.lsg .scene + div > div:last-child .mono{font-size:28px!important;font-weight:700!important;line-height:1.1}
.lsg .scene + div > div:last-child .mono > span{font-size:15px!important;font-weight:700!important}
.lsg div[title] > div:first-child > .mono{font-size:13px!important;font-weight:700!important;padding:1px 5px!important;border:1px solid var(--bd)}
.lsg div[title] > .mono:nth-child(2){font-size:15px!important;font-weight:700!important;line-height:1.2}
.lsg div[title] > .mono:nth-child(3){font-size:11px!important;font-weight:600!important;color:var(--txd)!important;letter-spacing:.5px!important}
.lsg .panel .mono{font-size:13px!important}
.lsg .panel > .mono{font-size:13.5px!important;line-height:1.6!important;font-weight:600}
.lsg .wrap > .mono{font-size:13.5px!important;line-height:1.6;color:var(--txd)!important}
.lsg .wrap > p{font-size:14px!important;color:var(--tx)!important;line-height:1.55}
.lsg .wrap > div[style*="repeat(4"] .mono{font-size:21px!important;font-weight:700!important}
.lsg > div[aria-hidden="true"] .mono{font-size:16px!important;font-weight:700!important;text-shadow:0 2px 10px rgba(0,0,0,.9)!important}
.lsg [style*="color: rgb(229, 83, 75)"]{color:var(--dn)!important}
.lsg .panel [style*="rgb(255, 138, 128)"]{color:#ff9e96!important;font-size:15px!important;font-weight:600}
.lsg .panel [style*="rgb(126, 226, 184)"]{color:var(--ok)!important;font-size:15px!important;font-weight:600}
.lsg .panel [style*="rgb(232, 163, 58)"]{color:var(--warn)!important;font-weight:600}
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
  quit: "Opens a confirmation before you quit, which ends the run. Tap to review the decision.",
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
  feedback: "Saves your rating and comment on this device and sends a copy to us, linked to a random player ID, not your name. Tap Send feedback when ready.",
};
const tipProps = (title: string, text: string) => ({ "data-help-title": title, "data-help": text });
const helpEffects = (fx) => Object.entries(fx).filter(([, n]) => typeof n === "number" && n !== 0)
  .map(([k, n]: [string, number]) => `${k === "money" ? "Money" : STATS[k]?.label || k}: ${n > 0 ? "+" : ""}${k === "money" ? fmt(n) : n}`)
  .join("; ") || "No immediate stat changes";
const helpChance = (chance) => chance != null && chance < 1 ? ` Success chance: ${Math.round(chance * 100)}%.` : "";
const hidePreviews = (s) => !!s.devConfig?.flags?.hideEffectPreviews;
const hideResults = (s) => !!s.devConfig?.flags?.hideResultDeltas;
const effectLabel = (text) => text.replace(/\s*\([^)]*\d[^)]*\)/g, "");
// Keep saved messages intact; remove numeric effect disclosures only when displayed.
const plainResult = (text) => text
  .replace(/\(−15 ❤️, no work tomorrow\)/g, "(no work tomorrow)")
  .replace(/\s*\([^)]*(?:[+−]\d|half energy)[^)]*\)/g, "")
  .replace(/Cold air costs −\d+ 🔥\./g, "The cold air chills you.")
  .replace(/Lost \d+ ⚡\./g, "Looking for work left you tired.")
  .replace(/Street nights here cause 40% less cold\./g, "This spot offers protection from the cold.")
  .replace(/Cold now hurts 40% less\./g, "Your coat offers protection from the cold.")
  .replace(/Your dog adds \+3 🔥 on street nights\./g, "Your dog helps keep you warm on street nights.")
  .replace(/[+−]?\$[\d,.]+[KMB]?/g, "money")
  .replace(/[+−]\d+\s*(?:❤️|🔥|🍞|⚡|🙂|⭐)(?:,\s*)?/gu, "")
  .trim();
const resultText = (s, text) => hideResults(s) ? effectLabel(plainResult(text)) : text;

const HELP_CSS = `
/* A background badge also works on textareas, without changing item geometry. */
.lsg [data-help]{-webkit-touch-callout:none;user-select:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 14 14'%3E%3Ccircle cx='7' cy='7' r='6' fill='%23111520' stroke='%235ec7b3'/%3E%3Cpath d='M7 6v4M7 3.7v.3' stroke='%235ec7b3' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 1px bottom 1px!important;background-size:12px 12px;animation:lsgHelpBadge 1.2s ease-out 2}
@keyframes lsgHelpBadge{0%,100%{background-size:12px 12px}50%{background-size:14px 14px}}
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
    let ctx; let cleanup = () => {};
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
      // Browsers block audio until the first tap/key: resume then (sound is ON by default)
      const unlock = () => { ctx.resume?.(); };
      window.addEventListener("pointerdown", unlock); window.addEventListener("keydown", unlock);
      cleanup = () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
    } catch { ref.current = null; }
    return () => { cleanup(); try { ctx?.close(); } catch { /* ignore */ } ref.current = null; };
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
  const cold = coldLevel(s.weather, c);
  const lights = useMemo(() => { const r = makeRng(hashStr(s.cityId)); return Array.from({ length: 16 }, (_, i) => ({ x: 6 + i * 5.7 + r() * 2, b: 10 + r() * 28, o: 0.25 + r() * 0.5 })); }, [s.cityId]);
  const stars = useMemo(() => { const r = makeRng(hashStr(s.cityId + "*")); return Array.from({ length: 18 }, () => ({ x: r() * 100, y: r() * 42, o: 0.25 + r() * 0.4 })); }, [s.cityId]);
  const night = s.phase === "night" || s.phase === "summary";
  const dusk = night ? 0.55 : (4 - s.ap) * 0.09;
  const time = night ? "Night" : ["Dusk", "Evening", "Afternoon", "Late morning", "Morning"][s.ap] || "Morning";
  // Brief reaction when the last action helped or hurt (derived from the floating result items)
  const [expiredFxN, setExpiredFxN] = useState<number | null>(null);
  const fxN = s.fx?.n;
  const items = s.fx?.items || [];
  const bad = items.filter((i) => i.c === "#e5534b").length, good = items.length - bad;
  const reaction = fxN && expiredFxN !== fxN ? bad > good ? "bad" : good > 0 ? "good" : null : null;
  useEffect(() => {
    if (!fxN) return undefined;
    const t = setTimeout(() => setExpiredFxN(fxN), 1800);
    return () => clearTimeout(t);
  }, [fxN]);
  const mood = describeMood(s.stats, night, s.injury > 0);
  return (
    <div className="scene" style={{ background: `linear-gradient(180deg,${c.sky[0]} 0%,${c.sky[1]} 45%,${c.sky[2]} 75%,#0b0b14 100%)` }}>
      {stars.map((p, i) => <div key={i} style={{ position: "absolute", width: 2, height: 2, borderRadius: "50%", background: "#fff", left: `${p.x}%`, top: `${p.y}%`, opacity: W.cold >= 16 ? 0.08 : p.o }} />)}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 64 }}>
        <svg width="100%" height="64" viewBox="0 0 400 64" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,64 L0,38 L20,38 L20,28 L30,28 L30,18 L35,18 L35,28 L50,28 L50,33 L65,33 L65,21 L70,21 L70,12 L78,12 L78,21 L85,21 L85,33 L100,33 L100,25 L115,25 L115,38 L130,38 L130,23 L140,23 L140,10 L148,6 L156,10 L156,23 L170,23 L170,38 L190,38 L190,31 L200,31 L200,18 L210,18 L210,31 L225,31 L225,38 L245,38 L245,28 L255,28 L255,14 L260,14 L260,28 L275,28 L275,33 L290,33 L290,23 L300,23 L300,38 L320,38 L320,25 L330,25 L330,33 L350,33 L350,21 L360,21 L360,33 L375,33 L375,38 L400,38 L400,64 Z" fill="rgba(0,0,0,.58)" />
        </svg>
        {lights.map((l, i) => <div key={i} style={{ position: "absolute", bottom: l.b, left: `${l.x}%`, width: 3, height: 4, borderRadius: 1, background: `rgba(255,220,120,${night ? Math.min(1, l.o + 0.3) : l.o})` }} />)}
      </div>
      <div style={{ position: "absolute", inset: 0, background: "#03040a", opacity: dusk, transition: "opacity .8s" }} />
      <div className="eyebrow" style={{ position: "absolute", top: 12, left: 14, color: "rgba(255,255,255,.35)" }}>{c.name} · {time}</div>
      <section aria-label="Character and weather" style={{ position: "absolute", inset: "34px 12px 6px", display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", alignItems: "center", gap: 10, color: "#f7f9fc" }}>
        <div style={{ textAlign: "center", minWidth: 0 }}>
          <Character stats={s.stats} night={night} coat={!!s.inv.coat} blanket={!!s.inv.blanket} dog={!!s.flags?.dog} weatherFx={W.fx as any} injured={s.injury > 0} reaction={reaction} size={170} />
          <div style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.3, marginTop: 2 }}>{mood}</div>
          <div style={{ fontSize: 11, opacity: 0.8 }}>T-shirt &amp; pants{s.inv.coat ? " + coat" : ""}</div>
        </div>
        <div style={{ padding: "8px 10px", border: "1px solid rgba(180,220,255,.3)", borderRadius: 10, background: "rgba(9,11,16,.82)", minWidth: 0, lineHeight: 1.4 }}>
          <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 14, fontWeight: 600 }}><span aria-hidden="true" style={{ fontSize: 24 }}>{W.icon}</span><span>{W.name}</span></div>
          <div className="mono" style={{ fontSize: 12, marginTop: 4 }}>Cold {cold} · {coldWord(cold)}</div>
        </div>
      </section>
    </div>
  );
}

// Presentation only: small, medium, and large effects use one to three arrows.
const effectArrows = (n) => n === 0 ? "—" : (n > 0 ? "↑" : "↓").repeat(Math.abs(n) <= 5 ? 1 : Math.abs(n) <= 15 ? 2 : 3);
// Ring status is relative to the midpoint; the ring fill still shows overall condition.
const statArrows = (n) => n === 50 ? "—" : (n > 50 ? "↑" : "↓").repeat(Math.abs(n - 50) <= 15 ? 1 : Math.abs(n - 50) <= 35 ? 2 : 3);

function StatRing({ k, value, delta, mode, hidePreview }) {
  const story = mode === "story";
  const m = STATS[k]; const R = 22, C = 2 * Math.PI * R;
  const next = clamp(value + (delta || 0)); const d = next - value;
  const lo = Math.min(value, next), hi = Math.max(value, next);
  const danger = value <= m.danger;
  return (
    <div {...tipProps(m.label, `${HELP[k]} ${hidePreview ? "Hold an action or choice to learn what it is." : "Hold an action or choice to read its effects; hover or focus it to preview this ring."}`)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1, flex: "1 1 0", minWidth: 0 }} title={`${m.label}: ${story ? statArrows(value) : `${value}/100`}`}>
      <div style={{ position: "relative", width: "100%", maxWidth: 54, aspectRatio: "1", animation: danger ? "lsgPulse 1s infinite" : "none" }}>
        <svg width="100%" height="100%" viewBox="0 0 56 56" style={{ display: "block", transform: "rotate(-90deg)" }}>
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
  return <div className="chips">{list.length ? list : <span className="chip">No change</span>}</div>;
}

function ActionCard({ a, s, c, onAct, onPv, mode }) {
  const st = actionStatus(a, s, c);
  if (st.hidden) return null;
  const fx = a.fx(s, c);
  const hidden = hidePreviews(s);
  const label = hidden ? effectLabel(a.label) : a.label;
  const help = tipProps(label, `${a.explain} ${hidden ? "" : `${helpEffects(fx)}.${helpChance(chanceOf(a, c))} `}Costs ${a.ap} AP (Action Points: your actions for today). ${st.ok ? "Tap to perform this action." : `Unavailable: ${st.reason}.`}`);
  const pv = { onMouseEnter: () => onPv(fx), onMouseLeave: () => onPv(null), onFocus: () => onPv(fx), onBlur: () => onPv(null) };
  if (a.wide) {
    return (
      <button {...help} className="act wide" disabled={!st.ok} onClick={() => onAct(a.id)} {...pv}>
        <span style={{ fontSize: 28 }}>{a.icon}</span>
        <div style={{ flex: 1 }}>
          <div className="act-l" style={{ fontSize: 13.5 }}>{a.label} <span style={{ color: "var(--ac)", fontSize: 9, letterSpacing: 2 }}>{"●".repeat(a.ap)}</span></div>
          {st.ok ? !hidden && <Chips fx={fx} mode={mode} /> : <div className="act-why">{st.reason}</div>}
        </div>
      </button>
    );
  }
  return (
    <button {...help} className={`act${a.danger ? " danger" : ""}`} disabled={!st.ok} onClick={() => onAct(a.id)} aria-label={`${label}${st.ok ? "" : ` — ${st.reason}`}`} {...pv}>
      <span className="pips">{"●".repeat(a.ap)}</span>
      <span className="act-ic">{a.icon}</span>
      <span className="act-l">{label}</span>
      {st.ok ? !hidden && <Chips fx={fx} chance={chanceOf(a, c)} mode={mode} /> : <span className="act-why">{st.reason}</span>}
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
  const hidden = hidePreviews(s);
  return (
    <div className="panel" style={{ borderColor: rev ? "rgba(229,83,75,.4)" : "var(--bd)", position: "relative", overflow: "hidden", marginBottom: 12 }}>
      {rev && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "linear-gradient(90deg,#8b2020,#e5534b,#8b2020)", backgroundSize: "200% 100%", animation: "lsgShimmer 2s linear infinite" }} />}
      <div className="eyebrow" style={{ color: rev ? "#e5534b" : "var(--ac)" }}>{rev ? "⚠ Job story" : ev.cat}</div>
      <h3>{ev.title}</h3>
      <p style={{ marginBottom: 14 }}>{ev.desc}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {ev.ch.map((ch, i) => {
          const why = ch.need ? ch.need(s, c) : null;
          const fx = val(ch.fx, s, c);
          return (
            <button {...tipProps(hidden ? effectLabel(ch.t) : ch.t, `${ch.explain} ${ev.title}: ${ev.desc}${hidden ? "" : ` ${helpEffects(fx)}.${helpChance(ch.chance)}${ch.fail ? ` On failure: ${helpEffects(val(ch.fail, s, c))}.` : ""}${ch.ok ? ` ${ch.ok}` : ""}`}${ch.quit ? " Permanently ends the job." : ""} ${why ? `Unavailable: ${why}.` : `Tap or press ${i + 1} to choose.`}`)} key={i} className="choice" disabled={!!why} onClick={() => onChoose(i)} onMouseEnter={() => onPv(fx)} onMouseLeave={() => onPv(null)} onFocus={() => onPv(fx)} onBlur={() => onPv(null)} style={{ animation: `lsgUp .3s ease ${0.06 + i * 0.07}s both` }}>
              <span className="mono" aria-hidden="true" style={{ fontSize: 10, color: "var(--txd)", border: "1px solid var(--bd)", borderRadius: 4, padding: "2px 5px" }}>{i + 1}</span>
              <span style={{ fontSize: 22 }}>{ch.i}</span>
              <div style={{ flex: 1 }}>
                <div>{hidden ? effectLabel(ch.t) : ch.t}</div>
                {why ? <div className="act-why">{why}</div> : !hidden && <Chips fx={fx} chance={ch.chance} extra={ch.quit ? "Ends run" : ch.inv?.spot ? "Saves spot" : null} mode={mode} />}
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
  const hidden = hidePreviews(s);
  return (
    <div className="panel" style={{ marginBottom: 12 }}>
      <div className="eyebrow">Night · Day {s.day}</div>
      <h3>Where will you sleep?</h3>
      <p style={{ marginBottom: 12 }}>Tonight: {W.icon} {W.name}. Tomorrow: {F.icon} {F.name}. {hidden ? "You still need food overnight." : `Sleeping always uses ${NIGHT_FOOD} 🍞.`}</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {opts.map((o) => {
          const out = nightOutcome(s, o);
          const cant = o.need && s.money < o.need;
          return (
            <button {...tipProps(o.label, `${o.explain} ${o.note}.${hidden ? "" : ` ${helpEffects(out.total)}. ${out.notes.join(" ")}`} ${cant ? `Need ${fmt(o.need)}.` : "Tap to sleep here and finish the day."}`)} key={o.id} className="choice" disabled={!!cant} onClick={() => onSleep(o.id)} onMouseEnter={() => onPv(out.total)} onMouseLeave={() => onPv(null)} onFocus={() => onPv(out.total)} onBlur={() => onPv(null)}>
              <span style={{ fontSize: 24 }}>{o.icon}</span>
              <div style={{ flex: 1 }}>
                <div>{o.label}</div>
                {cant ? <div className="act-why">Need {fmt(o.need)}</div> : !hidden && <Chips fx={out.total} mode={mode} />}
                <div className="mono" style={{ fontSize: 9.5, color: "var(--txd)", marginTop: 3 }}>{o.note}</div>
                {!cant && !hidden && out.notes.filter((n) => n.includes("−")).map((n, i) => <div key={i} className="act-why" style={{ marginTop: 2 }}>⚠ {n}</div>)}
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
      <div className="eyebrow">End of Day {sm.day}</div>
      <h3>{sm.where === "shelter" ? "You slept in a shelter." : "You slept outside."}</h3>
      {!hideResults(s) && <div style={{ margin: "10px 0 12px" }}>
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
      </div>}
      {sm.notes.length > 0 && <div style={{ marginBottom: 10 }}>{sm.notes.map((n, i) => <div key={i} style={{ fontSize: 13, color: n.includes("−") ? "#ff8a80" : "#7ee2b8", marginBottom: 2 }}>{resultText(s, n)}</div>)}</div>}
      <div className="mono" style={{ fontSize: 11, color: harsh ? "#e8a33a" : "var(--txd)", marginBottom: 14 }}>
        Tomorrow: {F.icon} {F.name}{harsh ? " — freezing! Save money for a shelter bed." : "."}
      </div>
      <button {...tipProps(`Start day ${sm.day + 1}`, HELP.nextDay)} className="primary" onClick={onNext} autoFocus>START DAY {sm.day + 1} →</button>
    </div>
  );
}

function QuitModal({ s, onYes, onNo }) {
  return (
    <div className="modal-bg" role="dialog" aria-modal="true" onClick={onNo}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="eyebrow" style={{ color: "#e5534b" }}>Cannot be undone</div>
        <h3 style={{ fontSize: 22, color: "var(--txb)", margin: "6px 0 10px" }}>Quit your job forever?</h3>
        <div className="mono" style={{ fontSize: 12, lineHeight: 1.9, marginBottom: 16 }}>
          {!hidePreviews(s) && <div>Today's pay: <span style={{ color: "var(--gold)" }}>{fmt(netPay(s.day, s.devConfig?.mult?.pay ?? 1))}</span></div>}
          <div style={{ color: "var(--txd)" }}>Quitting ends your run today.</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button {...tipProps("Keep the job", "Closes this confirmation and keeps your job. Tap to return to today's actions.")} className="ghost" style={{ flex: 1 }} onClick={onNo} autoFocus>Keep job</button>
          <button {...tipProps("Quit", "Leaves the job and ends your run. Tap to confirm; you cannot undo it.")} className="ghost" style={{ flex: 1, color: "#e5534b", borderColor: "rgba(229,83,75,.5)" }} onClick={onYes}>Quit forever</button>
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

function RunView({ s, act, onMenu, onImport, sound, setSound, mode, onWiki, onReplay }) {
  const c = cityOf(s);
  const [pv, setPv] = useState({ phase: s.phase, day: s.day, ap: s.ap, fx: null });
  const previewExpired = pv.phase !== s.phase || pv.day !== s.day || pv.ap !== s.ap;
  if (previewExpired) setPv({ phase: s.phase, day: s.day, ap: s.ap, fx: null });
  const hidden = hidePreviews(s);
  const preview = hidden || previewExpired ? null : pv.fx;
  const onPreview = (fx) => setPv({ phase: s.phase, day: s.day, ap: s.ap, fx: hidden ? null : fx });
  const [quitAsk, setQuitAsk] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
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
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [s.log.length]);
  const tip = s.tips && TIPS[s.day] && (s.phase === "actions" || s.phase === "event");
  const moneyD = preview?.money ? preview.money : 0;

  return (
    <>
      <Particles type={WEATHER[s.weather].fx} />
      {!hideResults(s) && <Floats fx={s.fx} />}
      <div className="wrap" inert={s.phase === "pause"}>
        <div data-tour="scene"><Scene s={s} c={c} /></div>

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
            <div className="eyebrow">Money</div>
            <div className="mono" style={{ fontSize: 22, fontWeight: 500, color: "var(--gold)" }}>{fmt(s.money)}
              {moneyD !== 0 && <span style={{ fontSize: 12, marginLeft: 6, color: moneyD > 0 ? "#7ee2b8" : "#ff8a80" }}>{moneyD > 0 ? "+" : "−"}{fmt(Math.abs(moneyD))}</span>}
            </div>
          </div>
        </div>

        {/* rings */}
        <p style={{ fontSize: 12, color: "var(--txd)", margin: "0 0 10px" }}>Hold any item with ⓘ for help</p>
        <div data-tour="stats" style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}>
          {STAT_KEYS.map((k) => <StatRing key={k} k={k} value={s.stats[k]} delta={preview?.[k]} mode={mode} hidePreview={hidden} />)}
        </div>

        {/* status bar */}
        <div className="bar">
          <div data-tour="ap" {...tipProps("Action Points", `Action Points: your actions for today. ${s.ap} AP left. Action cards spend AP shown by dots. Choose actions, then end the day and sleep to refresh them.`)} style={{ display: "flex", gap: 5, alignItems: "center" }} aria-label={`${s.ap} action points left`}>
            <span className="eyebrow" style={{ letterSpacing: 2 }}>AP</span>
            {[0, 1, 2, 3].map((i) => <div key={i} style={{ width: 12, height: 12, borderRadius: "50%", border: `2px solid ${i < s.ap ? "var(--ac)" : "var(--bd)"}`, background: i < s.ap ? "rgba(74,158,142,.3)" : "transparent", transition: "all .3s" }} />)}
          </div>
          <div className="mono" style={{ fontSize: 10, color: "var(--txd)", display: "flex", gap: 6, flexWrap: "wrap" }}>
            {s.inv.coat && <span {...tipProps("Coat", hidden ? "A coat protects you from cold. Works automatically while owned." : "Reduces cold by 40%. Works automatically while owned.")} title={hidden ? "Coat" : "Coat: cold −40%"}>🧥</span>}{s.inv.blanket && <span {...tipProps("Blanket", hidden ? "A blanket helps keep you warm when sleeping outside." : "Adds 6 warmth on street nights. Choose street sleep to use it automatically.")} title={hidden ? "Blanket" : "Blanket: +6 warmth on street nights"}>🛏️</span>}
            {s.inv.medicine > 0 && <span {...tipProps("Saved medicine", `${s.inv.medicine} doses saved. ${hidden ? "Choose Use saved medicine to take a dose for 1 AP." : "Choose Use saved medicine for +18 health at a cost of 1 AP."}`)} title="Saved medicine">💊×{s.inv.medicine}</span>}{s.inv.spot && <span {...tipProps("Hidden spot", hidden ? "A dry corner out of the wind. Choose it at night for a more sheltered street sleep." : "Reduces street sleeping cold by 40%. Choose your hidden spot at night to use it.")} title={hidden ? "Hidden spot" : "Hidden spot: street cold −40%"}>🏕️</span>}
            {s.flags.dog && <span {...tipProps("Your dog", hidden ? "Your companion helps keep you warm when sleeping outside." : "Adds 3 warmth on street nights. Helps automatically when sleeping outside.")} title={hidden ? "Your dog" : "Your dog: +3 warmth at night"}>🐕</span>}{s.flags.evidence && <span {...tipProps("Evidence", "You hold evidence about the job. Keep playing to see how your choices affect the ending.")} title="You hold evidence">📁</span>}
            {!s.inv.coat && !s.inv.blanket && !s.inv.spot && !s.inv.medicine && !s.flags.dog && <span {...tipProps("Inventory", "You have no survival supplies. Buy items through action cards or find them in events.")}>🎒 No gear</span>}
          </div>
          <div data-tour="job" className="mono" style={{ fontSize: 10, color: s.hasJob ? (s.injury > 0 ? "#e8a33a" : "var(--gold)") : "#e5534b" }}>
            {s.hasJob ? (s.injury > 0 ? "💼 Injured" : hidden ? "💼 Employed" : `💼 Pay: ${fmt(netPay(s.day, s.devConfig?.mult?.pay ?? 1))}`) : `💼 Quit day ${s.quitDay}`}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="ghost" onClick={onWiki}>📖 Wiki</button>
            <button {...tipProps("Sound", HELP.sound)} className="iconbtn" onClick={() => setSound(!sound)} aria-label={sound ? "Mute sound" : "Turn on sound"}>{sound ? "🔊" : "🔈"}</button>
            <button className="iconbtn" onClick={() => setMenuOpen(!menuOpen)} aria-label="Run menu" aria-expanded={menuOpen}>☰</button>
          </div>
        </div>

        {menuOpen && <div className="panel" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
          <button className="ghost" onClick={() => { setMenuOpen(false); onReplay(); }}>Replay tour</button>
          <button {...tipProps("City menu", HELP.menu)} className="ghost" onClick={onMenu}>City menu</button>
          <span className="mono" style={{ fontSize: 11 }}>Save file: <button className="ghost" onClick={() => { if (!exportSave()) window.alert("No save file to export."); }}>Export</button> | <button className="ghost" onClick={() => importRef.current?.click()}>Import</button><input ref={importRef} type="file" accept=".json,application/json" style={{ display: "none" }} onChange={async (e) => { const file = e.target.files?.[0]; if (!file) return; try { onImport(await importSave(file)); setMenuOpen(false); } catch (error) { window.alert(error instanceof Error ? error.message : "Could not import save."); } e.target.value = ""; }} /></span>
        </div>}

        {tip && (
          <div className="tip">
            <span style={{ fontSize: 18 }}>💡</span>
            <div style={{ flex: 1 }}>{TIPS[s.day]}</div>
            <button {...tipProps("Hide tips", "Hides daily tips and turns them off in your preferences. Tap Tips on in the menu to restore them.")} className="ghost" style={{ padding: "4px 8px", fontSize: 10 }} onClick={() => act({ type: "TIPS", on: false })}>Hide tips</button>
          </div>
        )}

        <div ref={logRef} className="log" aria-live="polite">
          {s.log.map((m, i) => <div key={i} style={{ animation: "lsgUp .3s ease" }}>{resultText(s, m)}</div>)}
        </div>

        {s.phase === "event" && <EventCard s={s} c={c} onChoose={(i) => act({ type: "CHOOSE", i })} onPv={onPreview} mode={mode} />}

        {s.phase === "actions" && (
          <>
            <div className="ap-bar">
              <span style={{ display: "flex", gap: 5 }} aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={`ap-dot${i < s.ap ? " on" : ""}`} />)}</span>
              <span>{s.ap} AP left</span>
              <span style={{ marginLeft: "auto", color: "var(--gold)" }}>{fmt(s.money)}</span>
            </div>
            <div className="grid3" data-tour="actions">
              {ACTIONS.map((a) => <ActionCard key={a.id} a={a} s={s} c={c} onAct={(id) => act({ type: "ACT", id })} onPv={onPreview} mode={mode} />)}
              {s.hasJob && (
                <button {...tipProps("Quit the job", HELP.quit)} className="act danger" onClick={() => setQuitAsk(true)}>
                  <span className="act-ic">⚠️</span><span className="act-l" style={{ color: "#e5534b" }}>Quit job</span>
                  <span className="act-why" style={{ color: "var(--txd)" }}>Permanent · asks first</span>
                </button>
              )}
            </div>
            <button data-tour="end-day" {...tipProps("End day", HELP.endDay)} className="primary" style={{ marginTop: 14 }} onClick={() => act({ type: "END_DAY" })}>
              {s.ap > 0 ? `END DAY (${s.ap} AP left) →` : "END DAY → CHOOSE SLEEP"}
            </button>
          </>
        )}

        {s.phase === "night" && <NightPanel s={s} c={c} onSleep={(where) => act({ type: "SLEEP", where })} onBack={() => act({ type: "BACK" })} onPv={onPreview} mode={mode} />}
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

const outcomeOf = (s) => (s.endReason === "died" ? `Died on day ${s.day}` : s.endReason === "quit" ? `Quit on day ${s.day}` : "Survived 30 days");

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
  const drops = hist.map((row, i) => ({ d: row.d, h: row.h, drop: (i ? hist[i - 1].h : START_STATS.health) - row.h }));
  const worst = drops.reduce((a, b) => (b.drop > (a?.drop ?? 0) ? b : a), null);
  const past = runs.filter((r) => r.runId !== s.runId && Number.isFinite(r.score));
  const beat = past.length ? Math.round((past.filter((r) => r.score < scoreOf(s)).length / past.length) * 100) : null;
  const apRows = Object.entries(s.apSpent || {}).sort((a: any, b: any) => b[1] - a[1]).slice(0, 4);
  const story = [
    `You spent ${s.day} day${s.day === 1 ? "" : "s"} in ${c.name}${s.endReason === "died" ? " and did not make it out." : " and made it out."}`,
    s.quitDay ? `You quit the job on day ${s.quitDay}.` : "You never quit the job.",
    `You finished with ${fmt(s.money)}${s.peak && s.peak > s.money ? `, down from a peak of ${fmt(s.peak)}` : ""}.`,
    worst ? `Your hardest day was day ${worst.d}, when your health fell by ${Math.round(worst.drop)} to ${Math.max(0, Math.round(worst.h))}.` : "",
  ].filter(Boolean).join(" ");
  const shareText = `PAIDOUT · Record of 30 Days\n${c.name}: ${e.name}\n${outcomeOf(s)} · Score ${scoreOf(s)}\nWealth ${fmt(s.money)} · Peak ${fmt(s.peak || s.money)} · Rep ${s.stats.reputation}\nJob: ${s.quitDay ? `quit on day ${s.quitDay}` : "never quit"}\n${worst ? `Hardest night: day ${worst.d}\n` : ""}Everyone gets paid. Few make it out.`;
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text: shareText });
      else { await navigator.clipboard.writeText(shareText); setCopied(true); }
      track("share", { ...runMeta(s), ending: s.ending });
    } catch { /* cancelled or blocked */ }
  };
  const card = () => shareCard({ city: c.name, ending: e.name, color: e.color, outcome: outcomeOf(s), money: fmt(s.money), score: scoreOf(s), story });
  const shareImage = async (download) => {
    try {
      const file = await card();
      if (!download && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
      else saveFile(file);
      track("share", { ...runMeta(s), ending: s.ending, card: true });
    } catch { /* cancelled or blocked */ }
  };
  const send = () => {
    const q = LS.get(KEYS.feedback, []);
    q.push({ t: Date.now(), ...runMeta(s), ending: s.ending, day: s.day, vote, text: text.slice(0, 1000) });
    LS.set(KEYS.feedback, q.slice(-200)); track("feedback", { ...runMeta(s), vote, len: text.length }); setSent(true);
    if (!s.dev) sync.feedback({ runId: runMeta(s).runId, rating: vote === "up" ? 5 : vote === "down" ? 1 : null, message: text.trim().slice(0, 1000) || null });
  };
  return (
    <div className="wrap" style={{ paddingTop: 40 }}>
      <div style={{ textAlign: "center", animation: "lsgUp .7s ease" }}>
        <div className="eyebrow">{c.icon} {c.name} · {outcomeOf(s)}</div>
        <div style={{ width: 70, height: 3, background: e.color, margin: "16px auto", borderRadius: 2 }} />
        <div style={{ fontSize: 54 }}>{e.icon}</div>
        <h1 style={{ fontSize: 34, color: "var(--txb)", margin: "6px 0" }}>{e.name}</h1>
        <p style={{ fontStyle: "italic", color: "var(--txd)", maxWidth: 360, margin: "0 auto 24px", lineHeight: 1.6 }}>{e.desc}</p>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 16 }}>
        {[["Money", fmt(s.money), "var(--gold)"], ["Peak", fmt(s.peak || s.money), "var(--gold)"], ["Rep", s.stats.reputation, "var(--ac)"], ["Score", scoreOf(s), "var(--txb)"]].map(([l, v, col]) => (
          <div key={l} style={{ background: "var(--sf)", borderRadius: 10, padding: "12px 6px", textAlign: "center" }}>
            <div className="eyebrow" style={{ fontSize: 8, marginBottom: 4 }}>{l}</div>
            <div className="mono" style={{ fontSize: 17, color: col, fontWeight: 500 }}>{v}</div>
          </div>
        ))}
      </div>
      <div className="mono" style={{ fontSize: 11, color: "var(--txd)", textAlign: "center", marginBottom: 16 }}>
        Job: {s.quitDay ? `quit on day ${s.quitDay}` : "kept to the end"} · Job pay earned: {fmt(s.earnedJob || 0)}{best ? ` · Best ${c.name} score: ${Math.max(best, scoreOf(s))}` : ""}
      </div>
      <div className="panel" style={{ margin: "12px 0" }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>Your 30-day summary</div>
        <p style={{ lineHeight: 1.6, margin: 0 }}>{story}</p>
        <p className="mono" style={{ fontSize: 11, color: "var(--txd)", margin: "8px 0 0" }}>{beat === null ? "Your first recorded run on this device." : `Your score beats ${beat}% of your ${past.length} earlier run${past.length === 1 ? "" : "s"} on this device.`}</p>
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
        {sent ? <p>Saved on this device and sent to us. Thank you.</p> : (
          <>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
              {[["up", "👍 Fun"], ["down", "👎 Not fun"]].map(([v, l]) => <button {...tipProps(l, "Selects your rating of this run. Tap a rating, then Send feedback to save and send it.")} key={v} className="ghost" style={{ flex: 1, borderColor: vote === v ? "var(--ac)" : "var(--bd)", color: vote === v ? "var(--ac)" : "var(--txd)" }} onClick={() => setVote(v)}>{l}</button>)}
            </div>
            <textarea {...tipProps("Feedback comment", "Collects your thoughts about the run. Tap and type up to 1,000 characters, then tap Send feedback. It is saved on this device and sent to us. Do not type personal details.")} placeholder="What felt confusing, unfair, or fun?" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} />
            <button {...tipProps("Send feedback", HELP.feedback)} className="ghost" style={{ marginTop: 8, width: "100%" }} disabled={!vote && !text.trim()} onClick={send}>Send feedback</button>
          </>
        )}
      </div>
      <button {...tipProps("Share your record", HELP.share)} className="ghost" style={{ width: "100%", marginBottom: 8 }} onClick={share}>{copied ? "COPIED!" : "SHARE SUMMARY"}</button>
      <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
        <button {...tipProps("Share card", "Shares a picture of your record, or downloads it. Tap to share.")} className="ghost" style={{ flex: 1 }} onClick={() => shareImage(false)}>SHARE CARD</button>
        <button {...tipProps("Download card", "Saves a picture of your record to this device. Tap to download.")} className="ghost" style={{ flex: 1 }} onClick={() => shareImage(true)}>DOWNLOAD</button>
      </div>
      <button {...tipProps("Play again", HELP.again)} className="primary" onClick={onAgain}>PLAY AGAIN</button>
    </div>
  );
}

function TitleView({ saved, onStart, onContinue, prefs, setPrefs, onWiki, onReplay }) {
  const [how, setHow] = useState(false);
  const runs = LS.get(KEYS.runs, []);
  return (
    <>
      <Particles type="snow" />
      <div className="wrap" style={{ paddingTop: 44 }}>
        <div style={{ textAlign: "center", animation: "lsgUp .8s ease" }}>
          <div className="eyebrow" style={{ letterSpacing: 8 }}>30-day survival</div>
          <h1 style={{ fontSize: 46, color: "var(--txb)", margin: "14px 0 0", lineHeight: 1.1 }}>Paidout</h1>
          <p style={{ color: "var(--tx)", fontSize: 18, lineHeight: 1.4, margin: "10px 0 0" }}>Everyone gets paid. Few make it out.</p>
          <div style={{ width: 56, height: 2, background: "var(--ac)", margin: "18px auto" }} />
          <p style={{ fontStyle: "italic", color: "var(--txd)", fontSize: 16, lineHeight: 1.7, maxWidth: 380, margin: "0 auto 26px" }}>
            No money. No home. No safety net.<br />Survive 30 days with a shady job and hard choices.
          </p>
          <div className="mono" style={{ fontSize: 13, color: "var(--txd)", marginTop: -14, marginBottom: 22 }}>{VERSION}</div>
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

        <div className="eyebrow" style={{ textAlign: "center", marginBottom: 12 }}>{saved ? "Or start a new game (replaces your save)" : "Pick a city"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 10 }}>
          {Object.entries(CITIES).map(([id, c], i) => (
            <button {...tipProps(c.name, `${c.flavor} Difficulty ${c.difficulty}/10. Tap to start a new run here${saved ? ", replacing your existing save" : ""}.`)} key={id} className="city city-card" onClick={() => onStart(id)} style={{ animation: `lsgUp .5s ease ${0.2 + i * 0.07}s both` }}>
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
          <button className="ghost" onClick={onWiki}>📖 Wiki</button>
          <button className="ghost" onClick={onReplay}>Replay tour</button>
        </div>
        <p style={{ textAlign: "center", fontSize: 12, color: "var(--txd)", marginTop: 8 }}>{prefs.mode === "story" ? "Story mode: arrows show how strong an effect is (↑ to ↑↑↑). — means average." : "Strategy mode: shows exact numbers for every stat and choice."}</p>
        {how && (
          <div className="panel" style={{ marginTop: 12, fontSize: 13.5, lineHeight: 1.7 }}>
            <div>• You get <b>4 Action Points (●)</b> each day. Every card shows its cost and effect.</div>
            <div>• At night, pick where to sleep. Cold and hunger hit overnight.</div>
            <div>• Keep 🔥 Warmth above 20 and 🍞 Food above 15, or you lose ❤️ Health.</div>
            <div>• Your job pays for work today, but gets darker and harder.</div>
            <div>• Quitting ends your run. <b>When</b> you quit is the hardest choice.</div>
          </div>
        )}
        {runs.length > 0 && <div className="mono" style={{ textAlign: "center", fontSize: 10, color: "var(--txd)", marginTop: 16 }}>Runs played: {runs.length} · Best score: {Math.max(...runs.map((r) => r.score))}</div>}
      </div>
    </>
  );
}

function IntroCard({ c, onContinue }) {
  return (
    <div className="wrap" style={{ paddingTop: 44 }}>
      <div className="panel" style={{ maxWidth: 440, margin: "0 auto", textAlign: "center", padding: 24 }}>
        <div className="eyebrow" style={{ letterSpacing: 5, marginBottom: 12 }}>YOUR NEW SITUATION</div>
        <div style={{ fontSize: 42, marginBottom: 8 }} aria-hidden="true">{c.icon}</div>
        <h1 style={{ color: "var(--txb)", margin: "0 0 12px" }}>Welcome to {c.name}</h1>
        <div style={{ textAlign: "left", lineHeight: 1.6 }}>
          <p style={{ margin: "0 0 12px" }}>Your old life is gone. You have no money, no home and no one to call. Nobody is coming to save you.</p>
          <p style={{ margin: "0 0 12px" }}>Each day you have a few actions. Every choice costs time, money or health, and the city does not wait.</p>
          <p style={{ margin: "0 0 12px" }}>Use your common sense. Read the weather, check prices, and think about tonight before you spend today.</p>
          <p style={{ margin: "0 0 20px" }}>Analyse every offer. A cheap shortcut can cost you more later. Survive long enough and you may find a way out.</p>
        </div>
        <button className="primary" style={{ width: "100%" }} onClick={onContinue}>I UNDERSTAND</button>
      </div>
    </div>
  );
}

function CaseFileView({ s, onBegin }) {
  const [introDone, setIntroDone] = useState(false);
  const c = CITIES[s.cityId];
  if (!introDone) return <IntroCard c={c} onContinue={() => setIntroDone(true)} />;
  const W = WEATHER[s.weather];
  const cold = coldLevel(s.weather, c);
  const caseNumber = String((s.seed >>> 0) % 1000000).padStart(6, "0");
  return (
    <div className="wrap" style={{ paddingTop: 44 }}>
      <div className="panel" style={{ maxWidth: 440, margin: "0 auto", textAlign: "center", padding: 24 }}>
        <div className="eyebrow" style={{ letterSpacing: 5, marginBottom: 12 }}>CASE FILE</div>
        <div className="mono" style={{ color: "var(--txd)", marginBottom: 18 }}>No. {caseNumber}</div>
        <div style={{ fontSize: 42, marginBottom: 8 }} aria-hidden="true">{c.icon}</div>
        <h1 style={{ color: "var(--txb)", margin: "0 0 8px" }}>{c.name}</h1>
        <p style={{ margin: "12px 0", textAlign: "left" }}>You just arrived in {c.name}. You are a stranger here. You know no one. You own nothing except the T-shirt and pants you are wearing. You have $0.</p>
        <p style={{ fontStyle: "italic", color: "var(--txd)", lineHeight: 1.6, margin: "0 0 20px" }}>{c.flavor}</p>
        <div style={{ textAlign: "left", background: "var(--sf2)", border: "1px solid var(--bd)", borderRadius: 10, padding: 14, marginBottom: 18 }}>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Today · Day 1</div>
          <div style={{ fontWeight: 600 }}><span aria-hidden="true">{W.icon}</span> {W.name}</div>
          <div className="mono" style={{ fontSize: 13, marginBottom: 10 }}>Cold {cold} · {coldWord(cold)}</div>
          <dl style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px 12px", fontSize: 14 }}>
            <dt>Winter</dt><dd>{WINTER_WORDS[c.winter]}</dd>
            <dt>Cheap meal</dt><dd>{fmt(c.mealCheap)}</dd>
            <dt>Shelter bed</dt><dd>{fmt(c.shelter)}</dd>
            <dt>Charity level</dt><dd>{Math.round(c.charity * 100)}%</dd>
          </dl>
        </div>
        <div className="eyebrow" style={{ marginBottom: 22 }}>DIFFICULTY · {c.difficulty}/10</div>
        <button {...tipProps("Begin", HELP.begin)} className="primary" style={{ width: "100%" }} onClick={onBegin}>START DAY 1</button>
      </div>
    </div>
  );
}

export default function LifeSurvival() {
  const { root, popup } = useLongPressHelp();
  const [run, dispatch] = useReducer(reducer, null);
  const [view, setView] = useState("title");
  const [wikiOpen, setWikiOpen] = useState(false);
  const [tourRequested, setTourRequested] = useState(false);
  const [saved, setSaved] = useState(() => loadSave());
  if (saved && view === "run" && run?.phase === "ending") setSaved(null);
  const [prefs, setPrefsState] = useState(() => ({ sound: true, tips: true, mode: "story", ...LS.get(KEYS.prefs, {}) }));
  const recorded = useRef(null);
  const elapsed = useRunClock(run, view, dispatch);
  const activeDev = readDev();
  const setPrefs = (p) => { setPrefsState(p); LS.set(KEYS.prefs, p); };

  useAmbient(prefs.sound, view === "run" && run ? run.weather : 3);

  // autosave + record finished runs
  useEffect(() => {
    if (!run || view !== "run") return;
    if (run.phase === "ending") {
      clearSave();
      const key = runMeta(run).runId;
      if (recorded.current !== key) {
        recorded.current = key;
        const summary = { t: Date.now(), ...runMeta(run), mode: run.mode ?? prefs.mode, deathCause: run.deathCause ?? null, durationMs: run.durationMs ?? 0, history: (run.history || []).slice(-30), seed: run.seed, city: run.cityId, ending: run.ending, day: run.day, money: run.money, quitDay: run.quitDay, pauseAnswers: run.pauseAnswers ?? {}, score: scoreOf(run), tags: run.tags };
        LS.set(KEYS.runs, [...LS.get(KEYS.runs, []), summary].slice(-100));
        track("run_end", summary);
        if (!run.dev) sync.runEnd({ id: key, version: VERSION, city: run.cityId, day: run.day, ending: run.ending, state: { score: summary.score, money: run.money, endReason: run.endReason ?? null, deathCause: summary.deathCause, quitDay: run.quitDay ?? null, mode: summary.mode, durationMs: summary.durationMs, build: BUILD } });
      }
    } else writeSave(run);
  }, [run, view, prefs.mode]);

  const act = (a) => {
    const next = reducer(run, a);
    if (next === run) return;
    dispatch({ ...a, elapsedMs: elapsed() });
    if (run && a.type !== "TIPS") track(a.type, { ...runMeta(next), day: a.type === "BEGIN" || a.type === "NEXT_DAY" ? next.day : run.day, id: a.id ?? a.i ?? a.where ?? null, ev: a.type === "CHOOSE" ? run.event : undefined, ok: a.type === "ACT" ? next.lastAction?.ok : a.type === "CHOOSE" ? next.lastChoice?.ok : undefined, answer: a.type === "PAUSE_ANSWER" ? a.answer : undefined });
  };
  const start = (cityId) => {
    const devConfig = readDev();
    const seed = devConfig.start?.seed ?? (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    const runId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    recorded.current = null;
    dispatch({ type: "START", cityId, seed, tips: prefs.tips, devConfig, runId, mode: prefs.mode });
    if (!hasOverrides(devConfig)) sync.runStart({ id: runId, version: VERSION, city: cityId });
    track("run_start", { city: cityId, seed, runId, dev: hasOverrides(devConfig) });
    setView("run");
  };
  const toggleTips = (a) => { act(a); setPrefs({ ...prefs, tips: a.on }); };

  return (
    <div ref={root} className="lsg">
      <style>{CSS}</style>
      <style>{HELP_CSS}</style>
      <div data-guide-content>
      <DevBanner active={hasOverrides(activeDev) || !!run?.dev} run={view === "run" ? run : null} act={act} />
      {view === "title" || !run ? (
        <TitleView saved={saved} prefs={prefs} setPrefs={setPrefs} onStart={start} onWiki={() => setWikiOpen(true)} onReplay={() => setTourRequested(true)}
          onContinue={() => { dispatch({ type: "LOAD", run: saved }); setView("run"); }} />
      ) : run.phase === "ending" ? (
        <EndingView s={run} onAgain={() => setView("title")} />
      ) : run.phase === "case-file" ? (
        <CaseFileView s={run} onBegin={() => act({ type: "BEGIN" })} />
      ) : (
        <RunView s={run} act={(a) => (a.type === "TIPS" ? toggleTips(a) : act(a))} sound={prefs.sound} mode={prefs.mode} onWiki={() => setWikiOpen(true)} onReplay={() => setTourRequested(true)}
          setSound={(v) => setPrefs({ ...prefs, sound: v })}
          onImport={(loaded) => { dispatch({ type: "LOAD", run: loaded }); setSaved(loaded); setView("run"); }}
          onMenu={() => { setSaved(loadSave()); setView("title"); }} />
      )}
      {tourRequested && <p className="guide-notice" role="status">Tour ready. {view === "title" ? "Choose a city or Continue, then reach the action cards to begin." : "The tour starts when the action cards are available."}</p>}
      {popup}
      </div>
      <Tour ready={!wikiOpen && view === "run" && run?.phase === "actions"} requested={tourRequested} onDone={() => setTourRequested(false)} />
      {wikiOpen && <Wiki actions={ACTIONS} stats={STATS} endings={ENDINGS} city={run ? cityOf(run) : CITIES.berlin} onClose={() => setWikiOpen(false)} />}
    </div>
  );
}

export { CITIES, WEATHER, STATS, START_STATS, ACTIONS, EVENTS, REV, ENDINGS, newRun, startDay, reducer, makeRng, scoreOf, actionStatus, getEvent, nightOptions, cityOf };
