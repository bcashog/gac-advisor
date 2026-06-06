import { useState, useCallback, useRef } from "react";
import { useGacStore } from "@/store/gac-store";
import { useParseScreenshot } from "@workspace/api-client-react";
import { ThrawnCommentary } from "@/components/ThrawnCommentary";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SavedCounter {
  id: string;
  defense_team_name: string;
  defense_characters: string[];
  counter_team_name: string;
  counter_characters: string[];
  win_rate: number | null;
  avg_banners: number | null;
  notes: string | null;
  confidence: "high" | "medium" | "low";
  source: "screenshot" | "manual";
  added_at: string;
}

const STORAGE_KEY = "gac-advisor-personal-counters";

function loadSavedCounters(): SavedCounter[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

function saveCounters(counters: SavedCounter[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(counters));
}

const CONFIDENCE_COLOR: Record<string, string> = {
  high: "text-green-400 border-green-400/30",
  medium: "text-yellow-400 border-yellow-400/30",
  low: "text-red-400 border-red-400/30",
};

export default function Counters() {
  const { format } = useGacStore();
  const [savedCounters, setSavedCounters] = useState<SavedCounter[]>(loadSavedCounters);
  const [dragActive, setDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [context, setContext] = useState("swgoh.gg counters page");
  const [parseFormat, setParseFormat] = useState<"3v3" | "5v5">(format as "3v3" | "5v5" || "5v5");
  const fileRef = useRef<HTMLInputElement>(null);

  const parseMutation = useParseScreenshot();

  const handleFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      setPreviewUrl(dataUrl);
      // Strip the "data:image/...;base64," prefix
      const base64 = dataUrl.split(",")[1] ?? "";
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => setDragActive(false);

  const handleParse = () => {
    if (!imageBase64) return;
    parseMutation.mutate({
      data: {
        image_base64: imageBase64,
        format: parseFormat,
        context,
      },
    });
  };

  const handleSaveEntry = (entry: {
    defense_team_name: string;
    defense_characters?: string[];
    counter_team_name: string;
    counter_characters?: string[];
    win_rate?: number | null;
    avg_banners?: number | null;
    notes?: string | null;
    confidence: string;
  }) => {
    const existing = loadSavedCounters();
    const newEntry: SavedCounter = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      defense_team_name: entry.defense_team_name,
      defense_characters: entry.defense_characters ?? [],
      counter_team_name: entry.counter_team_name,
      counter_characters: entry.counter_characters ?? [],
      win_rate: entry.win_rate ?? null,
      avg_banners: entry.avg_banners ?? null,
      notes: entry.notes ?? null,
      confidence: (["high", "medium", "low"].includes(entry.confidence) ? entry.confidence : "medium") as "high" | "medium" | "low",
      source: "screenshot",
      added_at: new Date().toISOString(),
    };
    const updated = [newEntry, ...existing];
    saveCounters(updated);
    setSavedCounters(updated);
  };

  const handleSaveAll = () => {
    const entries = parseMutation.data?.entries ?? [];
    entries.forEach(handleSaveEntry);
  };

  const handleDelete = (id: string) => {
    const updated = savedCounters.filter((c) => c.id !== id);
    saveCounters(updated);
    setSavedCounters(updated);
  };

  const handleClearAll = () => {
    saveCounters([]);
    setSavedCounters([]);
  };

  const result = parseMutation.data;
  const isParsing = parseMutation.isPending;

  return (
    <div className="space-y-6">
      <ThrawnCommentary
        isLoading={isParsing}
        text={
          result?.summary ||
          "Commander. Upload a screenshot from the swgoh.gg counters page or a post-battle result. My analysis will extract the tactical intelligence and integrate it into your planning database."
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT: Upload + Parse ─────────────────── */}
        <div className="lg:col-span-5 space-y-4">

          {/* Upload panel */}
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="font-mono uppercase text-sm text-primary">
                Import Counter Intelligence
              </CardTitle>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Upload a screenshot from the swgoh.gg counters tab, Ahnald's videos, or any post-battle result. GPT-4o Vision will extract the team matchup data.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Drop zone */}
              <div
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onClick={() => fileRef.current?.click()}
                className={`
                  border-2 border-dashed rounded cursor-pointer transition-colors p-6 text-center
                  ${dragActive ? "border-primary bg-primary/10" : "border-border hover:border-primary/50 hover:bg-secondary/20"}
                `}
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFile(file);
                  }}
                />
                {previewUrl ? (
                  <div className="space-y-2">
                    <img src={previewUrl} alt="Preview" className="max-h-48 mx-auto rounded border border-border object-contain" />
                    <p className="text-xs text-muted-foreground font-mono">Click to change image</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="text-3xl">📸</div>
                    <p className="text-sm font-mono text-muted-foreground">
                      Drop screenshot here or click to upload
                    </p>
                    <p className="text-xs text-muted-foreground/60 font-mono">
                      swgoh.gg counters page · post-battle screen · Ahnald video capture
                    </p>
                  </div>
                )}
              </div>

              {/* Format + context options */}
              {previewUrl && (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    {(["5v5", "3v3"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setParseFormat(f)}
                        className={`flex-1 py-1.5 font-mono text-xs border rounded transition-colors ${
                          parseFormat === f
                            ? "border-primary text-primary bg-primary/10"
                            : "border-border text-muted-foreground hover:border-primary/50"
                        }`}
                      >
                        {f} Format
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono text-primary uppercase tracking-widest">
                      Screenshot Context
                    </label>
                    <div className="flex flex-wrap gap-1">
                      {[
                        "swgoh.gg counters page",
                        "post-battle result",
                        "GAC defense screen",
                        "tier list / guide",
                      ].map((ctx) => (
                        <button
                          key={ctx}
                          onClick={() => setContext(ctx)}
                          className={`px-2 py-1 font-mono text-[10px] border rounded transition-colors ${
                            context === ctx
                              ? "border-primary text-primary bg-primary/10"
                              : "border-border text-muted-foreground hover:border-primary/50"
                          }`}
                        >
                          {ctx}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Button
                    className="w-full font-mono bg-primary text-primary-foreground uppercase tracking-widest hover:bg-primary/90 text-xs"
                    onClick={handleParse}
                    disabled={isParsing || !imageBase64}
                  >
                    {isParsing ? (
                      <span className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-primary-foreground animate-pulse" />
                        Analyzing with GPT-4o Vision…
                      </span>
                    ) : (
                      "Extract Counter Intelligence"
                    )}
                  </Button>
                </div>
              )}

              {parseMutation.isError && (
                <Alert variant="destructive" className="bg-destructive/10 border-destructive">
                  <AlertDescription className="text-xs font-mono">
                    {parseMutation.error instanceof Error
                      ? parseMutation.error.message
                      : "Analysis failed. Try a clearer screenshot."}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* How to get good screenshots */}
          <Card className="border-primary/20 bg-secondary/5">
            <CardContent className="pt-4 pb-4 space-y-2">
              <div className="text-[10px] font-mono text-primary uppercase tracking-widest">
                Tips for best results
              </div>
              <ul className="text-xs font-mono text-muted-foreground space-y-1">
                <li>→ swgoh.gg/gac/counters/ — screenshot the counter list with win rates visible</li>
                <li>→ After a GAC battle — screenshot the results screen showing both teams</li>
                <li>→ Capture the full counter row including both team portrait strips</li>
                <li>→ Higher resolution = better character recognition</li>
                <li>→ Ahnald video paused on a team matchup screen works too</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* ── RIGHT: Results + Saved database ──────── */}
        <div className="lg:col-span-7 space-y-4">

          {/* Parse results */}
          {result && !isParsing && (
            <Card className="border-primary/20">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <CardTitle className="font-mono uppercase text-sm text-primary">
                    Extracted Matchups
                  </CardTitle>
                  <div className="flex gap-2">
                    <Badge variant="outline" className="font-mono text-xs">
                      {result.entries.length} matchup{result.entries.length !== 1 ? "s" : ""}
                    </Badge>
                    {result.entries.length > 0 && (
                      <Button
                        size="sm"
                        className="font-mono text-[10px] h-6 px-2 bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30"
                        onClick={handleSaveAll}
                      >
                        Save All to Database
                      </Button>
                    )}
                  </div>
                </div>
                {result.raw_description && (
                  <p className="text-[10px] text-muted-foreground/70 font-mono mt-1 italic">
                    Vision: {result.raw_description}
                  </p>
                )}
              </CardHeader>
              <CardContent className="space-y-2">
                {result.entries.length === 0 ? (
                  <p className="text-sm font-mono text-muted-foreground text-center py-6">
                    No counter matchups detected. Try a screenshot that shows both the defense team and counter team side by side with stats.
                  </p>
                ) : (
                  result.entries.map((entry, i) => (
                    <MatchupRow
                      key={i}
                      entry={entry}
                      onSave={() => handleSaveEntry(entry)}
                      alreadySaved={false}
                    />
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {/* Personal counter database */}
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <CardTitle className="font-mono uppercase text-sm text-primary">
                  Personal Counter Database
                </CardTitle>
                <div className="flex gap-2 items-center">
                  <Badge variant="outline" className="font-mono text-xs">
                    {savedCounters.length} saved
                  </Badge>
                  {savedCounters.length > 0 && (
                    <button
                      onClick={handleClearAll}
                      className="text-[10px] font-mono text-muted-foreground hover:text-destructive transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Counters you've saved are fed into the Attack Plan alongside the built-in meta database. Your personal experience takes priority.
              </p>
            </CardHeader>
            <CardContent className="space-y-2">
              {savedCounters.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <p className="text-sm font-mono text-muted-foreground">
                    No personal counters saved yet.
                  </p>
                  <p className="text-xs font-mono text-muted-foreground/60">
                    Upload a screenshot above and save the extracted matchups.
                  </p>
                </div>
              ) : (
                savedCounters.map((c) => (
                  <MatchupRow
                    key={c.id}
                    entry={c}
                    onDelete={() => handleDelete(c.id)}
                    showDate={c.added_at}
                    alreadySaved={true}
                  />
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MatchupRow({
  entry,
  onSave,
  onDelete,
  showDate,
  alreadySaved,
}: {
  entry: {
    defense_team_name: string;
    defense_characters?: string[];
    counter_team_name: string;
    counter_characters?: string[];
    win_rate?: number | null;
    avg_banners?: number | null;
    notes?: string | null;
    confidence: string;
  };
  onSave?: () => void;
  onDelete?: () => void;
  showDate?: string;
  alreadySaved: boolean;
}) {
  const wr = entry.win_rate != null ? Math.round(entry.win_rate * 100) : null;
  const confColor = CONFIDENCE_COLOR[entry.confidence] ?? "text-muted-foreground border-border";

  return (
    <div className="border border-border rounded bg-secondary/20 overflow-hidden">
      <div className="bg-secondary/40 px-3 py-1.5 flex justify-between items-center font-mono text-xs border-b border-border">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className={`text-[9px] font-mono px-1 py-0 h-4 ${confColor}`}>
            {entry.confidence}
          </Badge>
          {wr != null && (
            <span className={wr >= 65 ? "text-green-400" : wr >= 45 ? "text-yellow-400" : "text-red-400"}>
              {wr}% win rate
            </span>
          )}
          {entry.avg_banners != null && (
            <span className="text-muted-foreground">~{entry.avg_banners} banners</span>
          )}
        </div>
        <div className="flex gap-2 items-center">
          {showDate && (
            <span className="text-muted-foreground/50 text-[9px]">
              {new Date(showDate).toLocaleDateString()}
            </span>
          )}
          {!alreadySaved && onSave && (
            <button
              onClick={onSave}
              className="text-primary hover:text-primary/80 font-mono text-[10px] transition-colors"
            >
              [Save]
            </button>
          )}
          {onDelete && (
            <button
              onClick={onDelete}
              className="text-muted-foreground hover:text-destructive font-mono text-[10px] transition-colors"
            >
              [×]
            </button>
          )}
        </div>
      </div>
      <div className="p-3 grid grid-cols-2 gap-4">
        <div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono mb-1">Defense</div>
          <div className="font-bold text-destructive text-sm">{entry.defense_team_name}</div>
          {entry.defense_characters && entry.defense_characters.length > 0 && (
            <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
              {entry.defense_characters.join(" · ")}
            </div>
          )}
        </div>
        <div>
          <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono mb-1">Counter</div>
          <div className="font-bold text-primary text-sm">{entry.counter_team_name}</div>
          {entry.counter_characters && entry.counter_characters.length > 0 && (
            <div className="text-[10px] text-muted-foreground font-mono mt-0.5">
              {entry.counter_characters.join(" · ")}
            </div>
          )}
        </div>
      </div>
      {entry.notes && (
        <div className="px-3 pb-2 text-[10px] font-mono text-muted-foreground/70 italic border-t border-border/50 pt-1.5">
          {entry.notes}
        </div>
      )}
    </div>
  );
}
