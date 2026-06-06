---
name: Comlink subprocess integration
description: How to run swgoh-comlink as a child process inside the Replit API server container
---

## Required env vars when spawning Comlink
- `PORT=<number>` — controls Comlink's HTTP listen port. NOT `APP_PORT` (that's unrelated).
- `APP_NAME=<string>` — required; Comlink exits with an error without it.

**Why:** Comlink reads `PORT` for its listen port. The API server already has `PORT=8080` in its environment. Without explicitly overriding it, the spawned child inherits `PORT=8080`, tries to bind to the already-occupied port, and crashes silently.

**How to apply:** In the spawn call, always pass both:
```ts
env: { ...process.env, PORT: String(COMLINK_PORT), APP_NAME: "gac-advisor" }
```

## Download: use curl -L, not Node's http module
GitHub release URLs redirect (301→S3/CDN). The Node `http`/`https` module requires manually following redirects; `curl -L` handles the chain automatically.

**How to apply:** Use `spawn("curl", ["-L", "-o", outputPath, "--silent", "--show-error", url])` for binary downloads. Poll file size with `setInterval` to report progress rather than parsing curl output.

## Binary details
- Version 4.4.0, ~55MB uncompressed, statically linked (no glibc deps).
- Health endpoint: `GET /readyz` — only returns 200 when fully ready (can take 5-15s).
- Live endpoint: `GET /livez` — returns 200 once process is alive.
- Cache dir: `artifacts/api-server/.comlink-cache/` (gitignored, persists across restarts).
