---
name: daily-recap
description: Summarize recent changes to Fantasy Fantasy, analyze their impact, and suggest next steps. Use when the user asks for a daily recap, session summary, progress report, or "what did we work on."
---

# DailyRecap

When invoked, produce a structured recap of all changes made to Fantasy Fantasy since the last recap (or since the start of the current session if no prior recap exists).

## How to Execute

### Step 1: Gather Changes

1. Run `git log --oneline --since="<last_recap_date>" --no-merges` to find all commits since the last recap
   - If no last recap date exists in the state file, use the last 24 hours: `git log --oneline --since="24 hours ago"`
2. For each commit, run `git show --stat <hash>` to understand scope of changes
3. For significant commits, read the changed files to understand what was done

### Step 2: Write the Recap

Structure the output in this exact format:

```
## Daily Recap — [Date]

### Changes Since Last Recap
- [Change 1]: Brief description of what was added/modified and which files were touched
- [Change 2]: ...
(List every meaningful change, skip trivial formatting-only commits)

### Impact Analysis
For each change, explain:
- What problem it solved or what capability it added
- How it connects to the broader game experience (player engagement, economy, progression, etc.)
- Any technical improvements (performance, security, code quality)

### 3 Suggestions for Next Steps
1. **[Suggestion Title]**: What to build/improve and why it matters for the game
2. **[Suggestion Title]**: ...
3. **[Suggestion Title]**: ...

Suggestions should be:
- Concrete and actionable (not vague)
- Prioritized by impact on player experience
- Connected to the existing systems and design documents
- Informed by the design priorities in public/design-exercises/
```

### Step 3: Update State File

After generating the recap, update the state file at `.agents/skills/daily-recap/last-recap.json`:

```json
{
  "lastRecapDate": "YYYY-MM-DDTHH:mm:ssZ",
  "lastCommitHash": "<hash of most recent commit included>",
  "sessionNotes": "Brief note about what the session focused on"
}
```

## Context for Suggestions

When making suggestions, reference these project resources:
- `public/design-exercises/idle-game-cohesion-design.md` — System cohesion design doc
- `public/design-exercises/Fantasy_Fantasy_Design_Recos_Feb2026.md` — Strategic recommendations with prioritized execution plan
- `replit.md` — Current project architecture and feature list
- `.agents/skills/battle-system/SKILL.md` — Battle system reference
- `.agents/skills/performance-optimization/SKILL.md` — Performance optimization guide

Prioritize suggestions that:
1. Weave existing systems together (the core design problem identified in the design docs)
2. Strengthen the daily engagement loop
3. Add visible player-facing value (things players will notice and enjoy)

## Important Notes

- Use the test account (test@fantasyfantasy.com / password321) if you need to verify any current game state
- The user refers to Character Events as "Moments" and the Dashboard Fantasy tab as "Fantasy tab"
- "Battle System" = main scenarios/PVP/PVE system, "RPG Battle System" = separate turn-based combat on /rpg page
