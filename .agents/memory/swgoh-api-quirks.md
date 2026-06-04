---
name: swgoh.gg API quirks
description: Critical gotchas when fetching from swgoh.gg public JSON API
---

## Cloudflare TLS fingerprint block
Node.js `fetch()` is blocked by Cloudflare on swgoh.gg. Must use `curl` subprocess instead.
Endpoint: `https://swgoh.gg/api/player/{allyCode}/` (singular, with trailing slash).

**Why:** Node.js TLS fingerprint is detected and blocked; curl passes through.

**How to apply:** Any new swgoh.gg fetch must use the curl subprocess pattern in `swgoh.ts`.

## Relic tier offset
swgoh.gg API `relic_tier` field is offset by 2 from the in-game display value.
- `relic_tier: 0` = below G13
- `relic_tier: 1` = G13 (relic unlocked but no levels applied)
- `relic_tier: 2` = Relic 1 (R1 in-game)
- `relic_tier: 12` = Relic 10 (R10, current max)

**Fix applied:** `displayRelic = rawRelic >= 2 ? rawRelic - 2 : 0` in `swgoh.ts`.

## No public GAC history endpoint
`/api/player/{code}/gac-history/` returns 404. The swgoh.gg website uses an internal (non-public) API for history. `fetchPlayerHistory()` returns `[]` gracefully — never throws.

**Why:** The public REST API simply doesn't expose this data.
