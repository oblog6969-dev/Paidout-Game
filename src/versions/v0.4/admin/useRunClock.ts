import { useEffect, useRef } from 'react';

// Count foreground game time, excluding hidden tabs and the city menu.
export function useRunClock(run: any, view: string, dispatch: (a: any) => void) {
  const clock = useRef(Date.now());
  useEffect(() => {
    clock.current = Date.now();
    const tick = () => {
      const now = Date.now(), elapsedMs = now - clock.current;
      clock.current = now;
      if (view === 'run' && run && run.phase !== 'ending') dispatch({ type: 'CLOCK', elapsedMs });
    };
    const visibility = () => {
      if (document.hidden) tick(); else clock.current = Date.now();
    };
    const timer = window.setInterval(() => { if (!document.hidden) tick(); }, 10000);
    document.addEventListener('visibilitychange', visibility);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', visibility); };
  }, [view, run?.runId, run?.phase === 'ending', dispatch]);
  return () => {
    const now = Date.now(), elapsedMs = document.hidden ? 0 : now - clock.current;
    clock.current = now;
    return elapsedMs;
  };
}
