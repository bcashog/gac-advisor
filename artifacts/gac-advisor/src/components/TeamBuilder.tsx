import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { Character, VisibleTeam } from "@workspace/api-client-react";
import { getMetaTeammateKeywords } from "@/lib/meta-squads";

const WALL_LABELS: Record<number, string> = {
  1: "Front",
  2: "Middle",
  3: "Rear",
};

interface TeamBuilderProps {
  roster: Character[];
  format: "3v3" | "5v5";
  onAddTeam: (team: VisibleTeam) => void;
  showWallSelector?: boolean;
  addLabel?: string;
}

export function TeamBuilder({
  roster,
  format,
  onAddTeam,
  showWallSelector = true,
  addLabel,
}: TeamBuilderProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChars, setSelectedChars] = useState<Character[]>([]);
  const [wall, setWall] = useState<number>(1);

  const maxSize = format === "3v3" ? 3 : 5;
  const selectedIds = useMemo(() => new Set(selectedChars.map((c) => c.base_id)), [selectedChars]);

  // Meta teammate suggestions — boosted when a leader is selected
  const leaderName = selectedChars[0]?.name ?? "";
  const suggestionKeywords = useMemo(
    () => (selectedChars.length >= 1 ? getMetaTeammateKeywords(leaderName) : []),
    [leaderName, selectedChars.length]
  );

  const filteredRoster = useMemo(() => {
    const term = searchTerm.toLowerCase();
    const base = roster.filter(
      (c) => !selectedIds.has(c.base_id) && (!term || c.name.toLowerCase().includes(term))
    );

    if (suggestionKeywords.length > 0 && !term) {
      // Boost meta teammates to top
      const isSuggested = (c: Character) =>
        suggestionKeywords.some((kw) => c.name.toLowerCase().includes(kw.toLowerCase()));
      const suggested = base.filter(isSuggested).sort((a, b) => b.power - a.power);
      const rest = base.filter((c) => !isSuggested(c)).sort((a, b) => b.power - a.power);
      return [...suggested, ...rest].slice(0, 25);
    }

    return base.sort((a, b) => b.power - a.power).slice(0, searchTerm ? 12 : 20);
  }, [roster, searchTerm, selectedIds, suggestionKeywords]);

  const handleAddChar = (char: Character) => {
    if (selectedChars.length < maxSize) {
      setSelectedChars((prev) => [...prev, char]);
      setSearchTerm("");
    }
  };

  const handleRemoveChar = (id: string) => {
    setSelectedChars((prev) => prev.filter((c) => c.base_id !== id));
  };

  const handleSave = () => {
    if (selectedChars.length > 0) {
      onAddTeam({
        characters: selectedChars.map((c) => c.base_id),
        leader: selectedChars[0].base_id,
        wall,
      });
      setSelectedChars([]);
      setSearchTerm("");
    }
  };

  const hasSuggestions = suggestionKeywords.length > 0 && !searchTerm && selectedChars.length >= 1;
  const suggestedCount = hasSuggestions
    ? filteredRoster.filter((c) =>
        suggestionKeywords.some((kw) => c.name.toLowerCase().includes(kw.toLowerCase()))
      ).length
    : 0;

  return (
    <div className="space-y-3">
      {/* Wall selector */}
      {showWallSelector && (
        <div className="flex gap-2 items-center">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest shrink-0">Wall:</span>
          {[1, 2, 3].map((w) => (
            <Button
              key={w}
              variant={wall === w ? "default" : "outline"}
              size="sm"
              className="font-mono text-xs h-7 px-3"
              onClick={() => setWall(w)}
            >
              {WALL_LABELS[w]} W{w}
            </Button>
          ))}
          <span className="ml-auto text-sm font-mono text-muted-foreground shrink-0">
            {selectedChars.length}/{maxSize}
          </span>
        </div>
      )}

      {/* Selected characters tray */}
      <div className="min-h-[3.5rem] flex flex-wrap gap-2 p-2 border border-dashed border-primary/30 rounded bg-background/50">
        {selectedChars.length === 0 ? (
          <span className="text-muted-foreground text-xs font-mono flex items-center justify-center w-full">
            Click characters below to build team (first = leader)
          </span>
        ) : (
          selectedChars.map((c, i) => (
            <div key={c.base_id} className="relative group">
              {c.image_url ? (
                <img
                  src={c.image_url}
                  alt={c.name}
                  className="w-12 h-12 rounded border border-primary/50 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="w-12 h-12 rounded border border-primary/50 bg-secondary flex items-center justify-center text-[9px] text-center p-1 leading-tight font-mono">
                  {c.name.slice(0, 8)}
                </div>
              )}
              {i === 0 && (
                <Badge className="absolute -top-2 -left-2 text-[8px] px-1 py-0 h-4 bg-primary text-primary-foreground">
                  LDR
                </Badge>
              )}
              <button
                onClick={() => handleRemoveChar(c.base_id)}
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-white flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {/* Search + roster list */}
      <div className="space-y-1">
        {hasSuggestions && suggestedCount > 0 && (
          <div className="text-[10px] font-mono text-primary/70 uppercase tracking-widest px-1">
            ↑ {suggestedCount} suggested squadmates for {leaderName.split(" ").slice(-1)[0]}
          </div>
        )}
        <Input
          placeholder={`Search ${roster.length} units…`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="font-mono text-sm border-primary/20 focus-visible:ring-primary/50"
          disabled={selectedChars.length >= maxSize}
        />
        {filteredRoster.length > 0 && (
          <ScrollArea className="h-44 rounded border border-border bg-background">
            <div className="p-1 space-y-0.5">
              {filteredRoster.map((char) => {
                const isSuggested =
                  hasSuggestions &&
                  suggestionKeywords.some((kw) => char.name.toLowerCase().includes(kw.toLowerCase()));
                return (
                  <button
                    key={char.base_id}
                    className={`w-full text-left px-2 py-1.5 rounded text-sm font-mono flex justify-between items-center gap-2 transition-colors ${
                      isSuggested
                        ? "bg-primary/10 hover:bg-primary/20 border border-primary/20"
                        : "hover:bg-secondary"
                    }`}
                    onClick={() => handleAddChar(char)}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      {isSuggested && <span className="text-primary text-[10px]">★</span>}
                      {char.name}
                      {char.is_galactic_legend && (
                        <span className="text-[9px] text-yellow-400 shrink-0">GL</span>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {char.relic_tier > 0 ? `R${char.relic_tier}` : `G${char.gear_level}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </div>

      <Button
        className="w-full font-mono bg-primary hover:bg-primary/90 text-primary-foreground uppercase tracking-wider text-xs"
        onClick={handleSave}
        disabled={selectedChars.length === 0}
      >
        {addLabel ?? (showWallSelector ? `+ Add to ${WALL_LABELS[wall]} Wall (W${wall})` : "+ Add Team")}
      </Button>
    </div>
  );
}
