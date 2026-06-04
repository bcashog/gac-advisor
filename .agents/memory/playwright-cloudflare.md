---
name: Playwright / Cloudflare on swgoh.gg
description: Why browser-based scraping of swgoh.gg GAC history pages doesn't work reliably from a server.
---

## Rule
Do not attempt to scrape swgoh.gg web pages using headless Chromium (Playwright, Puppeteer) from the API server. It will fail consistently after the first request due to Cloudflare Turnstile.

## Why
- swgoh.gg uses Cloudflare protection.
- From a fresh IP, the first request may get a lightweight "managed" JS challenge that a real browser resolves automatically — this worked once in testing.
- Subsequent requests from the same server IP (or any cloud/datacenter IP) receive the **Turnstile interactive challenge** ("Verify you are human" checkbox) which cannot be automated.
- The standalone test succeeded; every server-embedded test failed with `cf-block` screenshots showing the Turnstile widget.

## How to Apply
- The `fetchPlayerHistory()` stub in `swgoh.ts` correctly returns `[]` — leave it that way.
- If the user wants GAC history data, the correct integration is **SWGOH Comlink** (`github.com/swgoh-utils/swgoh-comlink`), which is a self-hosted proxy to the actual game servers and bypasses swgoh.gg entirely.
- `playwright-core` was installed and then removed. The Chromium Nix system dependency (`chromium`) remains installed but is unused.
