---
name: GAC store design
description: Zustand persist store structure for the GAC Advisor app
---

## Store fields
- `myAllyCode`, `opponentAllyCode`, `format` — persisted across sessions
- `visibleTeams: VisibleTeam[]` — opponent's defense teams entered by user (W1/W2/W3)
- `myDefenseTeams: VisibleTeam[]` — user's defense placement; wall set to 0 as sentinel
- `attackPlan: AttackPlan | null` — last generated plan, persisted across navigation

## Auto-clear on ally code change
Changing `myAllyCode` or `opponentAllyCode` automatically clears `visibleTeams`, `myDefenseTeams`, and `attackPlan`. This prevents stale data from a previous matchup being displayed for a new one.

**Why:** Users may change opponents between sessions; old visible teams and plans are meaningless for a new matchup.

## Attack plan display
`Attack.tsx` shows `planMutation.data ?? attackPlan` so fresh results take precedence but persisted plan shows on navigation-back without re-fetching.

## OpenAPI spec: Character schema
`is_galactic_legend` must be in the Character schema (openapi.yaml) for the frontend TypeScript types to include it. Was missing initially, causing a TS2339 error in TeamBuilder.tsx.
