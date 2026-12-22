import { useState } from "react";
import { useGuideDialog } from "./Tour";
import "./wiki.css";

const STAT_HELP = {
  health: "At 0, the run ends. Medicine and some food restore health. A warm, well-fed night can also heal you.",
  warmth: "Cold lowers warmth. After sleep effects, below 10 costs 12 health; otherwise below 20 costs 7 health overnight.",
  food: "Each night uses 18 food. After that loss, 0 food costs 10 health and 5 morale; otherwise below 15 costs 5 health and 3 morale.",
  energy: "Work needs at least 15 energy, day labor needs 20, and searching or helping needs 10. Rest and sleep restore energy.",
  morale: "Below 20 before sleep halves the energy restored by sleeping, rounded to a whole number.",
  reputation: "Actions and event choices affect how others see you. Reputation helps decide your ending.",
};

// Describe preview effects directly, without invoking random action results or exposing job pay.
function describeAction(action, city, stats) {
  if (action.id === "work") return "Work a shift at your permanent job. Needs energy; injury can prevent work. Later shifts can hurt health and morale.";
  const sample = { day: 1, stats: { health: 50, warmth: 50, food: 50, energy: 50, morale: 50, reputation: 50 }, inv: { medicine: 1 }, flags: {}, hasJob: true };
  const effects = action.fx(sample, city);
  const increases = Object.keys(effects).filter((key) => effects[key] > 0).map((key) => key === "money" ? "money" : stats[key]?.label.toLowerCase() || key);
  const costs = Object.keys(effects).filter((key) => effects[key] < 0).map((key) => key === "money" ? "money" : stats[key]?.label.toLowerCase() || key);
  const gear = Object.keys(typeof action.inv === "object" ? action.inv : {}).filter((key) => action.inv[key] === true);
  return [increases.length ? `Can restore or increase ${increases.join(", ")}.` : "", gear.length ? `Adds ${gear.join(", ")} to your gear.` : "", costs.length ? `Uses ${costs.join(", ")}.` : "", action.id === "use_med" ? "Uses one saved dose." : "", action.run ? "Availability or results can vary; check the card's help." : ""].filter(Boolean).join(" ");
}

export default function Wiki({ actions, stats, endings, city, onClose }) {
  const [query, setQuery] = useState("");
  const ref = useGuideDialog(onClose);
  const sections = [
    { title: "Goal & how a day works", entries: ["Everyone gets paid. Few make it out. Survive 30 days while keeping health above zero.", "Start the day with 4 AP and new weather. Resolve any event, choose actions, then press END DAY and choose where to sleep. Read the night summary and start the next day. Unused AP does not carry over."] },
    { title: "Stats", entries: ["All six stats range from 0 to 100. Red rings are warnings, not automatic damage: night damage uses the thresholds below.", ...Object.entries(stats).map(([key, stat]: [string, any]) => `${stat.label}: ${STAT_HELP[key]} ${stat.danger >= 0 ? `The ring warns at ${stat.danger} or lower.` : "There is no red warning threshold."}`), "If no cold or hunger health penalty applies, at least 60 food after the nightly loss and at least 40 warmth after sleep effects give 4 health. Other sleep effects still apply."] },
    { title: "Actions", entries: ["Cards show AP costs, effects and any reason an action is unavailable. You need enough AP, money and any required supplies or energy. Some actions have a chance of failing.", ...actions.map((action) => `${action.icon} ${action.label} · ${action.ap} AP — ${describeAction(action, city, stats)}`)] },
    { title: "Sleeping options", entries: ["Street sleep is free: it restores 35 energy but costs 2 health and 2 morale, plus weather-dependent warmth loss. A blanket adds 6 warmth, a dog adds 3, and a claimed spot reduces street cold by 40%.", "A shelter bed costs the price shown for your city. It adds at least 12 warmth (or enough to reach 45), 55 energy and 4 morale before overnight needs. Low morale halves either sleep option's energy recovery.", "Check the sleep preview: sleep effects happen first, then nightly food loss and cold or hunger penalties. Back returns to actions when you have AP left."] },
    { title: "Weather & cold", entries: ["Weather ranges from Clear to Blizzard. Its cold effect depends on the city's winter severity. The displayed Cold number is game severity, not a temperature or your final warmth loss.", "Cold reduces warmth at the start of the day and during street sleep. A coat reduces cold by 40%. Shelter avoids street cold. The scene shows today's weather and tomorrow's forecast."] },
    { title: "Events", entries: ["A day can begin with an event that must be answered before taking actions. Some days are quiet. Events depend on your situation, avoid recent repeats, and can offer choices with requirements or uncertain results.", "Read each choice's preview and help before deciding. Job story events can appear while you still have the job. Occasional Yes/No questions record your opinion; answering them does not quit the job."] },
    { title: "Money & the job", entries: ["City prices are game estimates. The differences between cities follow World Bank country price levels (International Comparison Program 2021, CC BY 4.0), scaled and rounded for the game. They are not real city prices.", "You start with a job and no money. The job stays yours unless you quit; skipping a shift does not remove it. Work needs energy and cannot be done while injured.", "Quitting ends your run. The Quit job card asks you to confirm. Day labor and other actions can offer other ways to get money; prices depend on the city."] },
    { title: "Endings", entries: endings.map((ending) => `${ending.icon} ${ending.name} — ${ending.desc}`) },
    { title: "Controls & shortcuts", entries: ["Tap or click buttons to play. In an event, keys 1–4 choose the matching available option. They do not trigger action cards or sleeping options.", "Press and hold an item marked ⓘ for about half a second to read help without activating it. Move away to cancel; tap elsewhere or press Esc to dismiss help. Hover or keyboard focus previews effects on the rings.", "Use Tab and Enter or Space to operate buttons. Tour buttons work by touch and keyboard; Esc skips the tour. In this Wiki, use search or section links, then Back (or Esc) to return.", "Sound toggles ambient audio. Story mode shows condition rings and arrows for effects; Strategy mode shows exact stat and effect numbers. Pick the mode on the title screen. Tips can be toggled there too."] },
    { title: "FAQ", entries: ["Why is a card grey or missing? You may lack AP, money, energy or supplies; it may already be used today, or no longer apply. Soup kitchen and Warm up can each be tried once per day.", "Do I have to spend all my AP? No. You can END DAY early, but spare AP is lost when you sleep.", "Can I get my job back? No. Quitting is permanent.", "Is my run saved? Active runs save automatically on this device. Menu returns to city selection; Continue resumes the save. Starting a new city replaces it.", "How do I see the tour again? Choose Replay tour on the title screen or in the run menu. It begins when action cards are available, after any event or other day screen."] },
  ];
  const normalized = query.trim().toLowerCase();
  const visible = sections.map((section, index) => ({ ...section, index, entries: !normalized || section.title.toLowerCase().includes(normalized) ? section.entries : section.entries.filter((entry) => entry.toLowerCase().includes(normalized)) })).filter((section) => section.entries.length);
  return (
    <div className="guide-layer wiki-layer">
      <div ref={ref} className="wiki-panel" role="dialog" aria-modal="true" aria-labelledby="wiki-title" tabIndex={-1}>
        <header className="wiki-header"><h1 id="wiki-title">📖 Wiki</h1><button className="ghost" onClick={onClose}>← Back</button></header>
        <label className="wiki-search">Search the Wiki<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try warmth, AP, sleep…" /></label>
        <nav className="wiki-nav" aria-label="Wiki sections">{visible.map((section) => <a key={section.index} href={`#wiki-section-${section.index}`}>{section.title}</a>)}</nav>
        <div role="status" className="wiki-count">{visible.length ? `${visible.length} sections` : "No matches. Try a different word."}</div>
        {visible.map((section) => <section id={`wiki-section-${section.index}`} key={section.index}><h2>{section.title}</h2>{section.entries.map((entry) => <p key={entry}>{entry}</p>)}</section>)}
      </div>
    </div>
  );
}
