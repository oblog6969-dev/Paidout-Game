---
name: delegate-agents
description: Use in the Paidout Game repo when Claude (the lead) hands coding, docs or review work to Codex, Antigravity (agy) or Cursor to save Claude tokens. Runs only on the owner's Windows PC.
---

# Delegate Paidout work to Codex, agy and Cursor

You are the lead. You plan, write the task file, run the agent, check the result. The agent only does what the task file says.
Full reference (all flags, quirks, model families): `D:\AI\PCEO\.claude\skills\delegate-agents\SKILL.md`. Read it only when something below fails.

**Where this works:** only on the Windows PC (`D:\AI\Paidout-Game`), from Git Bash or VS Code. A cloud session cannot call these tools.

## 1. Check usage first
`python -I D:/AI/PCEO/scripts/agent_usage.py`
- OK: use the first choice. LOW: small task only, or next route. BLOCKED: next route, tell the user when it resets.
- Cursor is always UNKNOWN: small tasks only.
- If the script path is wrong, ask the user. Do not guess.

## 2. Pick the agent
Model names copied from PCEO on 2026-12-16. Check `codex debug models` / `agy models` if one is refused.

| Work | First choice | Fallback |
|---|---|---|
| React UI (`src/components`, `src/versions`) | agy `claude-sonnet-5-5-high` | Codex `gpt-6.1-sol` |
| Engine logic (`src/engine`) | Codex `gpt-6.1-sol` | agy `claude-opus-5-5-high` |
| Docs, vault notes, fake test data | agy `gemini-4-hydrogen-medium` | Cursor `composer-2.5` |
| Bulk or repeated edits | Codex `gpt-6-luna` | Cursor `composer-2.5` |
| Review a diff | A different family from the writer | Cursor `grok-4.7-high` |

Families: Anthropic = `claude-*`, OpenAI = `gpt-*`, Google = `gemini-*`, xAI = `grok-*`, Cursor = `composer-*`.
Plans, design and real-world data (cities, prices) stay with the lead: agents must not invent data.

## 3. Write the task file
Copy `docs/tasks/_template.md` to `docs/tasks/<id>.md`. Fill goal, allowed files, branch, "Done when".
Make a worktree: `git worktree add ../paidout-<id> -b <branch>` then `npm ci` inside it.

## 4. Run it (inside the worktree)
Prompt: `Read CLAUDE.md and docs/tasks/<id>.md. Do only that task. Edit only allowed files. Do not install packages, push or delete files. List any step you could not do.`

- Codex: `codex exec -C ../paidout-<id> -m <slug> -c model_reasoning_effort=<effort> --sandbox workspace-write -o ../paidout-<id>/.agent-out.md "<prompt>"`
- agy: `bash D:/AI/PCEO/scripts/agy_run.sh -C ../paidout-<id> --model <slug> -p "<prompt>" --timeout 60m`
- Cursor: `"$LOCALAPPDATA/cursor-agent/agent.cmd" -p --trust --model <slug> --output-format json "<prompt>"`
- Read-only review: Codex `--sandbox read-only`, agy `--read-only`, Cursor `--mode ask`.
- Never use `danger-full-access`, `--dangerously-skip-permissions`, `--force` or `--yolo`.

## 5. Check it yourself
1. `git -C ../paidout-<id> diff --name-only main`: every file must be in the allowed list.
2. `npm run typecheck` and `npm run build` in the worktree.
3. If good, ask a different family for a read-only review.

## 6. Close
Merge locally, `git worktree remove ../paidout-<id>`, set the task to done. Do not push until the user says so.
Tell the user in one line: what was done, by which agent and model.
