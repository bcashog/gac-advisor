import { useEffect, useState } from "react";

type ComlinkPhase =
  | "idle"
  | "checking"
  | "downloading"
  | "extracting"
  | "starting"
  | "ready"
  | "failed";

interface StatusResponse {
  server: "ready";
  comlink: {
    phase: ComlinkPhase;
    progress: number;
    message: string;
    error?: string;
  };
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const PHASE_LABELS: Record<ComlinkPhase, string> = {
  idle: "Offline",
  checking: "Checking cache…",
  downloading: "Downloading…",
  extracting: "Extracting…",
  starting: "Starting…",
  ready: "Operational",
  failed: "Unavailable",
};

const PHASE_COLOR: Record<ComlinkPhase, string> = {
  idle: "text-muted-foreground",
  checking: "text-yellow-400",
  downloading: "text-blue-400",
  extracting: "text-blue-400",
  starting: "text-yellow-400",
  ready: "text-green-400",
  failed: "text-red-400",
};

const DOT_COLOR: Record<ComlinkPhase, string> = {
  idle: "bg-muted-foreground",
  checking: "bg-yellow-400 animate-pulse",
  downloading: "bg-blue-400 animate-pulse",
  extracting: "bg-blue-400 animate-pulse",
  starting: "bg-yellow-400 animate-pulse",
  ready: "bg-green-400",
  failed: "bg-red-400",
};

export function SystemStatus() {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const poll = async () => {
      try {
        const res = await fetch(`${BASE}/api/status`);
        if (!res.ok) return;
        const data: StatusResponse = await res.json();
        setStatus(data);
        if (data.comlink.phase === "ready" || data.comlink.phase === "failed") {
          if (intervalId) clearInterval(intervalId);
          if (data.comlink.phase === "ready") {
            setTimeout(() => setCollapsed(true), 3000);
          }
        }
      } catch {
        // network not ready yet — keep polling
      }
    };

    poll();
    intervalId = setInterval(poll, 2000);
    return () => { if (intervalId) clearInterval(intervalId); };
  }, []);

  if (collapsed) return null;

  const comlink = status?.comlink;
  const phase = comlink?.phase ?? "idle";
  const isActive = phase !== "idle" && phase !== "ready" && phase !== "failed";

  return (
    <div className="w-full rounded-md border border-primary/10 bg-background/60 backdrop-blur overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-primary/10">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-primary/60">
          System Initialization
        </span>
        {(phase === "ready" || phase === "failed") && (
          <button
            onClick={() => setCollapsed(true)}
            className="text-[10px] font-mono text-muted-foreground hover:text-foreground transition-colors"
          >
            Dismiss
          </button>
        )}
      </div>

      <div className="px-3 py-2.5 space-y-2">
        {/* Row: API Server */}
        <StatusRow
          label="API Server"
          statusText="Operational"
          dotClass="bg-green-400"
          textClass="text-green-400"
        />

        {/* Row: SWGOH Data */}
        <StatusRow
          label="SWGOH Data Link"
          statusText={status ? "Operational" : "Connecting…"}
          dotClass={status ? "bg-green-400" : "bg-yellow-400 animate-pulse"}
          textClass={status ? "text-green-400" : "text-yellow-400"}
        />

        {/* Row: Comlink */}
        <div className="space-y-1">
          <StatusRow
            label="GAC History (Comlink)"
            statusText={PHASE_LABELS[phase]}
            dotClass={DOT_COLOR[phase]}
            textClass={PHASE_COLOR[phase]}
          />

          {/* Progress bar — only during active phases */}
          {isActive && comlink && (
            <div className="ml-2 space-y-0.5">
              <div className="w-full h-1 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500 ease-out rounded-full"
                  style={{ width: `${comlink.progress}%` }}
                />
              </div>
              <p className="text-[9px] font-mono text-muted-foreground leading-tight">
                {comlink.message}
              </p>
            </div>
          )}

          {/* Failed message */}
          {phase === "failed" && comlink?.error && (
            <p className="ml-2 text-[9px] font-mono text-red-400/70 leading-tight">
              GAC history will not be available this session. Other features work normally.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusRow({
  label,
  statusText,
  dotClass,
  textClass,
}: {
  label: string;
  statusText: string;
  dotClass: string;
  textClass: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-2">
        <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotClass}`} />
        <span className="text-[10px] font-mono text-muted-foreground">{label}</span>
      </div>
      <span className={`text-[10px] font-mono font-bold ${textClass}`}>{statusText}</span>
    </div>
  );
}
