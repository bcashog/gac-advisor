import path from "path";
import fs from "fs";
import http from "http";
import { spawn, type ChildProcess } from "child_process";
import { logger } from "../lib/logger";

const COMLINK_VERSION = "4.4.0";
const COMLINK_PORT = 3200;
const CACHE_DIR = path.join(process.cwd(), ".comlink-cache");
const BINARY_PATH = path.join(CACHE_DIR, "swgoh-comlink");
const TGZ_PATH = path.join(CACHE_DIR, "comlink.tgz");
const DOWNLOAD_URL = `https://github.com/swgoh-utils/swgoh-comlink/releases/download/v${COMLINK_VERSION}/swgoh-comlink-linux-${COMLINK_VERSION}.tgz`;

export type ComlinkPhase =
  | "idle"
  | "checking"
  | "downloading"
  | "extracting"
  | "starting"
  | "ready"
  | "failed";

export interface ComlinkStatus {
  phase: ComlinkPhase;
  progress: number;
  message: string;
  error?: string;
}

let _status: ComlinkStatus = {
  phase: "idle",
  progress: 0,
  message: "Tactical systems offline",
};

let _process: ChildProcess | null = null;

export function getComlinkStatus(): ComlinkStatus {
  return { ..._status };
}

export function getComlinkUrl(): string | null {
  return _status.phase === "ready" ? `http://localhost:${COMLINK_PORT}` : null;
}

function set(phase: ComlinkPhase, progress: number, message: string, error?: string) {
  _status = { phase, progress, message, error };
  logger.info({ phase, progress }, `[comlink] ${message}`);
}

function downloadBinary(): Promise<void> {
  return new Promise((resolve, reject) => {
    const tmpPath = TGZ_PATH + ".tmp";
    const TOTAL = 22_219_776;

    // Poll the growing file size for live progress updates
    const progressTimer = setInterval(() => {
      try {
        const size = fs.statSync(tmpPath).size;
        const pct = Math.round((size / TOTAL) * 55);
        const mb = (size / 1024 / 1024).toFixed(1);
        const totalMb = (TOTAL / 1024 / 1024).toFixed(1);
        set("downloading", 10 + pct, `Downloading tactical systems (${mb} / ${totalMb} MB)…`);
      } catch { /* file not yet created */ }
    }, 1000);

    // curl -L follows GitHub's redirect chain to S3/CDN automatically
    const child = spawn("curl", ["-L", "-o", tmpPath, "--silent", "--show-error", DOWNLOAD_URL], {
      stdio: "pipe",
    });

    let stderr = "";
    child.stderr?.on("data", (d: Buffer) => { stderr += d.toString(); });

    child.on("close", (code) => {
      clearInterval(progressTimer);
      if (code === 0) {
        fs.renameSync(tmpPath, TGZ_PATH);
        resolve();
      } else {
        reject(new Error(`curl exited ${code}: ${stderr.trim()}`));
      }
    });

    child.on("error", (err) => {
      clearInterval(progressTimer);
      reject(err);
    });
  });
}

function extractBinary(): Promise<void> {
  set("extracting", 70, "Extracting tactical systems…");
  return new Promise((resolve, reject) => {
    const child = spawn("tar", ["-xzf", TGZ_PATH, "-C", CACHE_DIR], { stdio: "pipe" });
    child.on("close", (code) => {
      if (code !== 0) { reject(new Error(`tar exited ${code}`)); return; }
      const files = fs.readdirSync(CACHE_DIR);
      const bin = files.find(
        (f) => !f.endsWith(".tgz") && !f.endsWith(".tmp") && !f.endsWith(".log")
          && (f.startsWith("swgoh") || f === "comlink")
      );
      if (!bin) { reject(new Error("Binary not found after extraction")); return; }
      const src = path.join(CACHE_DIR, bin);
      if (src !== BINARY_PATH) fs.renameSync(src, BINARY_PATH);
      fs.chmodSync(BINARY_PATH, 0o755);
      resolve();
    });
    child.on("error", reject);
  });
}

async function waitForReady(maxWaitMs = 90_000): Promise<void> {
  const start = Date.now();
  let attempt = 0;

  while (Date.now() - start < maxWaitMs) {
    const ok = await new Promise<boolean>((resolve) => {
      const req = http.get(`http://localhost:${COMLINK_PORT}/readyz`, (res) => {
        resolve(res.statusCode === 200);
        res.resume();
      });
      req.on("error", () => resolve(false));
      req.setTimeout(2000, () => { req.destroy(); resolve(false); });
    });
    if (ok) return;
    attempt++;
    const elapsed = Math.round((Date.now() - start) / 1000);
    set("starting", Math.min(80 + attempt, 98), `Initializing tactical systems… (${elapsed}s)`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("Comlink did not become ready within 90 seconds");
}

export async function startComlink(): Promise<void> {
  set("checking", 5, "Checking tactical systems cache…");

  if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

  if (!fs.existsSync(BINARY_PATH)) {
    if (!fs.existsSync(TGZ_PATH)) {
      set("downloading", 10, "Preparing download…");
      try {
        await downloadBinary();
      } catch (err) {
        set("failed", 0, "Download failed — GAC history unavailable", String(err));
        return;
      }
    }
    try {
      await extractBinary();
    } catch (err) {
      set("failed", 0, "Extraction failed — GAC history unavailable", String(err));
      return;
    }
  } else {
    set("starting", 78, "Cache found — starting tactical systems…");
  }

  set("starting", 80, "Starting Comlink process…");

  _process = spawn(BINARY_PATH, [], {
    env: {
      ...process.env,
      PORT: String(COMLINK_PORT), // override inherited PORT (API server's port)
      APP_NAME: "gac-advisor",
    },
    stdio: "ignore",
    detached: false,
  });

  _process.on("error", (err) => {
    logger.error({ err }, "[comlink] spawn error");
    set("failed", 0, "Failed to start process", err.message);
  });

  _process.on("exit", (code, signal) => {
    if (_status.phase === "ready") {
      logger.warn({ code, signal }, "[comlink] process exited unexpectedly");
      set("failed", 0, `Process exited (${signal ?? code})`);
    }
  });

  try {
    await waitForReady();
    set("ready", 100, "Tactical systems operational");
  } catch (err) {
    set("failed", 0, "Comlink timed out — GAC history unavailable", String(err));
    _process?.kill();
  }
}

process.on("exit", () => { _process?.kill(); });
process.on("SIGTERM", () => { _process?.kill("SIGTERM"); process.exit(0); });
