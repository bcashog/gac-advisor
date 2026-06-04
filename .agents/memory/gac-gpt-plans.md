---
name: GPT plan functions
description: How the GPT-powered attack and defense planning functions work in thrawn.ts
---

## generateGPTAttackPlan
- Sends indexed roster (index, base_id, name, relic_tier, is_galactic_legend) + resolved target teams (with character names)
- GPT responds with `{my_roster_numbers[], target_team_index, win_rate, avg_banners, reasoning}`
- Post-parse enforcement: GL exclusivity (no two GLs per team), character deduplication, team size padding
- Falls back to GP-sorted algorithmic plan if GPT call throws

## generateGPTDefensePlan
- Sends indexed roster, asks for N teams (5 for 5v5, 3 for 3v3) as meta compositions
- GPT responds with `{roster_numbers[], reason, estimated_difficulty}`
- Same post-parse enforcement (GL rule, dedup, padding)
- Falls back to GL-anchor + high-relic GP sort if GPT call throws
- Called in matchup route PARALLEL with Thrawn commentary (both in Promise.all)

## IndexedChar shared type
`IndexedChar` is now exported from thrawn.ts so both functions share the same type. Construct it as: `myProfile.characters.map((c, i) => ({ index: i+1, base_id, name, relic_tier, is_galactic_legend }))`.

## Known limitation: GPT may hallucinate character names
The GPT prompt uses character names for context quality, but the response uses roster index numbers to reference characters. This prevents hallucination of characters the user doesn't have.
