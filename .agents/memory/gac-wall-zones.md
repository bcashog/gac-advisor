---
name: GAC wall zone system
description: How GAC arena zones are numbered and labeled throughout the codebase
---

## Zone numbering (updated from 3-zone to 4-zone)
- 1 = Top W1 (top left / top sector 1)
- 2 = Top W2 (top right / top sector 2)
- 3 = Bot W1 (bottom left / bottom sector 1)
- 4 = Bot W2 (bottom right / bottom sector 2)

No "middle" exists in actual GAC 5v5 layout. User corrected the earlier Front/Middle/Rear labeling.

**Why:** Real GAC map has a top half and bottom half, each with two attack zones (W1 and W2). No middle tier.

## Defense team sentinel
My defense teams are stored with `wall: 0` as a sentinel value (not assigned to a zone). `VisibleTeam` requires `wall: integer` and Zod accepts 0 (no min constraint). The backend only uses `characters` from defense teams to exclude from offense pool.

## Attack plan filtering
The attack route (index.ts) no longer filters `visible_teams` by wall — ALL visible zones are sent to GPT for planning. Previous code had `filter(t => t.wall <= 2)` which was wrong.

## Predicted hidden zones
`predictBackWall()` output is now shown under "Hidden Zone Intelligence" (not "Predicted Rear Guard") to reflect that any un-scouted zone might be hidden.
