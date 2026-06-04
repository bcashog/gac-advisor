import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { CharPortrait } from "@/components/CharPortrait";
import type { Character, VisibleTeam } from "@workspace/api-client-react";
import { getMetaTeammateKeywords } from "@/lib/meta-squads";

const WALL_LABELS: Record<number, string> = {
  1: "Top W1",
  2: "Top W2",
  3: "Bot W1",
  4: "Bot W2",
};

interface TeamBuilderProps {
  roster: Character[];
  format: "3v3" | "5v5";
  onAddTeam: (team: VisibleTeam) => void;
  onSaveTeam?: (team: VisibleTeam) => void;
  showWallSelector?: boolean;
  addLabel?: string;
}

export function TeamBuilder({
  roster,
  format,
  onAddTeam,
  onSaveTeam,
  showWallSelector = true,
  addLabel,
}: TeamBuilderProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChars, setSelectedChars] = useState<Character[]>([]);
  const [wall, setWall] = useState<number>(1);

  const maxSize = format === "3v3" ? 3 : 5;
  const selectedIds = useMemo(() => new Set(selectedChars.map((c) => c.base_id)), [selectedChars]);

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
      const isSuggested = (c: Character) =>
        suggestionKeywords.some((kw) => c.name.toLowerCase().includes(kw.toLowerCase()));
      const suggested = base.filter(isSuggested).sort((a, b) => b.power - a.power);
      const rest = base.filter((c) => !isSuggested(c)).sort((a, b) => b.power - a.power);
      return [...suggested, ...rest].slice(0, 30);
    }

    return base.sort((a, b) => b.power - a.power).slice(0, searchTerm ? 15 : 20);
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

  const buildTeam = (): VisibleTeam => ({
    characters: selectedChars.map((c) => c.base_id),
    leader: selectedChars[0]?.base_id ?? null,
    wall,
  });

  const handleAdd = () => {
    if (selectedChars.length > 0) {
      onAddTeam(buildTeam());
      setSelectedChars([]);
      setSearchTerm("");
    }
  };

  const handleAddAndSave = () => {
    if (selectedChars.length > 0 && onSaveTeam) {
      const team = buildTeam();
      onAddTeam(team);
      onSaveTeam(team);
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
      {/* Wall selector — 4 zones */}
      {showWallSelector && (
        <div className="flex gap-1.5 items-center flex-wrap">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest shrink-0 mr-1">
            Zone:
          </span>
          {[1, 2, 3, 4].map((w) => (
            <Button
              key={w}
              variant={wall === w ? "default" : "outline"}
              size="sm"
              className="font-mono text-xs h-7 px-2.5"
              onClick={() => setWall(w)}
            >
              {WALL_LABELS[w]}
            </Button>
          ))}
          <span className="ml-auto text-sm font-mono text-muted-foreground shrink-0">
            {selectedChars.length}/{maxSize}
          </span>
        </div>
      )}

      {/* Selected characters tray */}
      <div className="min-h-[4rem] flex flex-wrap gap-3 p-2.5 border border-dashed border-primary/30 rounded bg-background/50">
        {selectedChars.length === 0 ? (
          <span className="text-muted-foreground text-xs font-mono flex items-center justify-center w-full">
            Click characters below to build team — first added = leader
          </span>
        ) : (
          selectedChars.map((c, i) => (
            <div key={c.base_id} className="relative group flex flex-col items-center gap-0.5">
              {/* Portrait: text always visible as fallback, image overlays if it loads */}
              <div
                className="relative w-14 h-14 rounded border border-primary/50 bg-secondary flex items-center justify-center overflow-hidden cursor-pointer"
                onClick={() => handleRemoveChar(c.base_id)}
                title={c.name}
              >
                <span className="text-[8px] text-center px-0.5 leading-tight font-mono text-muted-foreground select-none z-0">
                  {c.name.slice(0, 12)}
                </span>
                {c.image_url && (
                  <img
                    src={c.image_url}
                    alt={c.name}
                    className="absolute inset-0 w-full h-full object-cover z-10 rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                )}
                {/* Remove overlay on hover */}
                <div className="absolute inset-0 bg-destructive/80 z-20 rounded flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-white text-lg font-bold">×</span>
                </div>
              </div>
              {/* Name label + leader badge */}
              <div className="flex flex-col items-center">
                {i === 0 && (
                  <Badge className="text-[7px] px-1 py-0 h-3.5 bg-primary text-primary-foreground leading-none mb-0.5">
                    LDR
                  </Badge>
                )}
                <span className="text-[8px] font-mono text-muted-foreground max-w-[3.5rem] text-center leading-tight truncate">
                  {c.name.split(" ")[0]}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Search + roster list */}
      <div className="space-y-1">
        {hasSuggestions && suggestedCount > 0 && (
          <div className="text-[10px] font-mono text-primary/70 uppercase tracking-widest px-1">
            ★ {suggestedCount} suggested squadmates for {leaderName.split(" ").slice(-1)[0]}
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
                    className={`w-full text-left px-2 py-1 rounded text-sm font-mono flex items-center gap-2 transition-colors ${
                      isSuggested
                        ? "bg-primary/10 hover:bg-primary/20 border border-primary/20"
                        : "hover:bg-secondary"
                    }`}
                    onClick={() => handleAddChar(char)}
                  >
                    <CharPortrait imageUrl={char.image_url} name={char.name} size="xs" />
                    <span className="truncate flex items-center gap-1.5 flex-1">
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

      {/* Action buttons */}
      <div className="flex gap-2">
        <Button
          className="flex-1 font-mono bg-primary hover:bg-primary/90 text-primary-foreground uppercase tracking-wider text-xs"
          onClick={handleAdd}
          disabled={selectedChars.length === 0}
        >
          {addLabel ?? (showWallSelector ? `+ Add to ${WALL_LABELS[wall]}` : "+ Add Team")}
        </Button>
        {onSaveTeam && selectedChars.length > 0 && (
          <Button
            variant="outline"
            className="font-mono text-xs border-primary/30 text-primary hover:bg-primary/10 whitespace-nowrap"
            onClick={handleAddAndSave}
          >
            + Add & Save
          </Button>
        )}
      </div>
    </div>
  );
}
