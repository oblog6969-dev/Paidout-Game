# Plan summary

Source: "1 in 8 Billion review and our plan.pdf" (Dec 19, 2026). The PDF stays in the project root.

## What it is
A review of the game *1 in 8 Billion* (one random birth, a full life, a shareable death record), and which parts we borrow for Paid Out. We borrow methods, not their game.

## Our core (unchanged)
- 30 short, turn-based days.
- The "quit or keep the job" decision.

## What to avoid
- Too dense: three columns and small text.
- Too long: about 8 minutes per life even at 16x speed.
- Heavy upsell at the end (pass, packs, subscription, gifts).
- Real-time clock. Our turn-based days fit careful survival choices better.

## What to borrow
| Their feature | Our version |
|---|---|
| Birth certificate + share | Day 0 "Case file": case number, the city, comparison with the player's real city, share button |
| Facts on decision cards | A real, sourced statistic on each event card |
| Arrows, not numbers | Story / Strategy toggle: Story shows arrows, Strategy shows exact numbers |
| Number keys 1-4 | Keyboard choices (easy to add early) |
| Pixel scene that changes | Scene follows player state (street or shelter, coat, dog, hidden spot) |
| Flashback slideshow | 6-8 key moments from the run log, shown at the end |
| Record of Death | "Record of 30 Days": story paragraph, percentile vs other players, hardest night, where the AP went |
| Grain with colour + name | 4 tag pairs (Self/Others, Safe/Risk, Honest/Bent, Now/Later) give an archetype name and colour; set after 3 hand-played runs |
| Auto mode + countdown | Smart bot plays; each choice waits a moment so the player can change it |
| Pauses with a question | Days 5, 15, 25: "Would you have quit by now?" |
| "Money never changes a life" | Any paid item stays cosmetic only |

## Versions
- The ending and the share card come first, because they drive sharing.
- Roadmap is 4 versions. v0.5 holds the database and Vercel work, so live social features ship with it.

## Open decision (from the PDF)
Build v0.4 features first as a new game file, or set up the database and Vercel first, then add v0.4.
Current stance: no database or hosting yet (Neon and Vercel are deferred).
