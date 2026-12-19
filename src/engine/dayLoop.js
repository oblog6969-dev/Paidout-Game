// Phase 1: the day loop (turn-based, 30 days). Stub only.

/** Advance the game by one day. Pure function: returns a new state. */
export function advanceDay(state) {
  return { ...state, day: state.day + 1 }
}
