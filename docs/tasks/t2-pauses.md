# T2 Day pauses (medium -> codex gpt-6.1-sol)
owner: codex | branch: t2-pauses | allowed_paths: src/versions/v0.4/Game.tsx
Do: on days 5, 15, 25 (start of day, only if the player still has the job), show a one-time modal "Would you have quit by now?" with two buttons: Yes / No. Model it on QuitModal. Store the answer in run state (field `pauseAnswers`) and add it to the saved run summary. Do not change game balance.
Done when: `npm run build` passes.
Result:
