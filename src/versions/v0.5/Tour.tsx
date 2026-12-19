import { useEffect, useLayoutEffect, useRef, useState } from "react";
import "./wiki.css";

const TOUR_KEY = "lsg_tour_done";
const STEPS = [
  { target: '[data-tour="scene"]', title: "Make it through 30 days", text: "Survive 30 days: everyone gets paid, few make it out. Watch your character and today's weather as you plan." },
  { target: '[data-tour="stats"]', title: "Look after yourself", text: "These rings show your health, warmth, food, energy, morale and reputation. If health reaches zero, your run ends." },
  { target: '[data-tour="ap"]', title: "Plan your day", text: "You get 4 Action Points (AP) each day. The dots show how many you have left." },
  { target: '[data-tour="actions"] .act', title: "Choose your actions", text: "Each card shows its AP cost and effects. Hover or focus a card to preview changes to your stats." },
  { target: '[data-tour="job"]', title: "Your job stays with you", text: "You keep your job unless you quit, even if you skip a shift. Quitting is permanent: you cannot get this job back." },
  { target: '[data-tour="end-day"]', title: "Finish the day and sleep", text: "END DAY opens your sleeping options. Sleep restores energy, but cold and hunger can hurt you overnight; unused AP does not carry over." },
  { target: '[data-tour="stats"] [data-help]', title: "Help is always nearby", text: "Press and hold an item marked ⓘ to read its help without using it. Open the Wiki any time to look up the rules." },
];

// Keep keyboard focus and game shortcuts inside either guide while it is open.
export function useGuideDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const content = document.querySelector<HTMLElement>('[data-guide-content]');
    const wasInert = content?.inert;
    if (content) content.inert = true;
    ref.current?.focus({ preventScroll: true });
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close.current(); }
      if (event.key === "Tab") {
        const items = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input, a[href], [tabindex="0"]') || []);
        const index = items.indexOf(document.activeElement as HTMLElement);
        if (!items.length) event.preventDefault();
        else if (event.shiftKey && index <= 0) { event.preventDefault(); items.at(-1)?.focus(); }
        else if (!event.shiftKey && (index < 0 || index === items.length - 1)) { event.preventDefault(); items[0].focus(); }
      }
      event.stopImmediatePropagation();
    };
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      if (content) content.inert = wasInert;
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);
  return ref;
}

function TourSteps({ onDone }) {
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [panelTop, setPanelTop] = useState<number | undefined>();
  const ref = useGuideDialog(onDone);
  const item = STEPS[step];
  useLayoutEffect(() => {
    const target = document.querySelector<HTMLElement>(item.target);
    target?.scrollIntoView({ block: "center", behavior: "instant" });
    const update = () => {
      const bounds = target?.getBoundingClientRect();
      const height = ref.current?.getBoundingClientRect().height || 230;
      const viewport = window.visualViewport;
      const top = viewport?.offsetTop || 0;
      const bottom = top + (viewport?.height || window.innerHeight);
      setRect(bounds || null);
      const below = (bounds?.bottom || top) + 16;
      setPanelTop(below + height < bottom - 12 ? below : Math.max(top + 12, (bounds?.top || bottom) - height - 16));
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [item, ref]);
  return (
    <div className="guide-layer tour-layer">
      {rect && <div className="tour-spotlight" aria-hidden="true" style={{ top: rect.top - 5, left: rect.left - 5, width: rect.width + 10, height: rect.height + 10 }} />}
      <div ref={ref} className="tour-panel" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" tabIndex={-1} style={{ top: panelTop }}>
        <div aria-live="polite" aria-atomic="true">
          <div className="eyebrow">Quick tour · {step + 1} / {STEPS.length}</div>
          <h2 id="tour-title">{item.title}</h2>
          <p id="tour-text">{item.text}</p>
        </div>
        <div className="guide-buttons">
          <button className="ghost" onClick={onDone}>Skip tour</button>
          <button className="ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          <button className="ghost" onClick={() => step === STEPS.length - 1 ? onDone() : setStep(step + 1)}>{step === STEPS.length - 1 ? "Finish" : "Next →"}</button>
        </div>
        <small>Tab to buttons · Enter to choose · Esc to skip</small>
      </div>
    </div>
  );
}

export default function Tour({ ready, requested, onDone }) {
  const [done, setDone] = useState(() => {
    try { return localStorage.getItem(TOUR_KEY) === "1"; } catch { return false; }
  });
  const [open, setOpen] = useState(false);
  useEffect(() => { if (ready && (requested || !done)) setOpen(true); }, [ready, requested, done]);
  const finish = () => {
    try { localStorage.setItem(TOUR_KEY, "1"); } catch { /* Still finish when browser storage is unavailable. */ }
    setDone(true); setOpen(false); onDone();
  };
  return open && ready ? <TourSteps onDone={finish} /> : null;
}
