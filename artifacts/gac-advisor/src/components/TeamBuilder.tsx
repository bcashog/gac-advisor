import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { Character, VisibleTeam } from "@workspace/api-client-react";

interface TeamBuilderProps {
  roster: Character[];
  format: "3v3" | "5v5";
  onAddTeam: (team: VisibleTeam) => void;
}

export function TeamBuilder({ roster, format, onAddTeam }: TeamBuilderProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChars, setSelectedChars] = useState<Character[]>([]);
  const [wall, setWall] = useState<number>(1);

  const maxSize = format === "3v3" ? 3 : 5;

  const selectedIds = useMemo(() => new Set(selectedChars.map((c) => c.base_id)), [selectedChars]);

  const filteredRoster = useMemo(() => {
    const term = searchTerm.toLowerCase();
    return roster
      .filter((c) => !selectedIds.has(c.base_id) && (!term || c.name.toLowerCase().includes(term)))
      .sort((a, b) => b.power - a.power)
      .slice(0, searchTerm ? 10 : 20);
  }, [roster, searchTerm, selectedIds]);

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

  return (
    <div className="space-y-4">
      <div className="flex gap-2 items-center">
        <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Wall:</span>
        {[1, 2, 3].map((w) => (
          <Button
            key={w}
            variant={wall === w ? "default" : "outline"}
            size="sm"
            className="font-mono text-xs h-7 px-3"
            onClick={() => setWall(w)}
          >
            W{w}
          </Button>
        ))}
        <span className="ml-auto text-sm font-mono text-muted-foreground">
          {selectedChars.length}/{maxSize}
        </span>
      </div>

      <div className="min-h-[3.5rem] flex flex-wrap gap-2 p-2 border border-dashed border-primary/30 rounded bg-background/50">
        {selectedChars.length === 0 ? (
          <span className="text-muted-foreground text-xs font-mono flex items-center justify-center w-full">
            Search roster below and click to add units
          </span>
        ) : (
          selectedChars.map((c, i) => (
            <div key={c.base_id} className="relative group">
              {c.image_url ? (
                <img src={c.image_url} alt={c.name} className="w-12 h-12 rounded border border-primary/50 object-cover" />
              ) : (
                <div className="w-12 h-12 rounded border border-primary/50 bg-secondary flex items-center justify-center text-[9px] text-center p-1 leading-tight">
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

      <div className="space-y-1">
        <Input
          placeholder={`Search ${roster.length} units… (top 20 shown by default)`}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="font-mono text-sm border-primary/20 focus-visible:ring-primary/50"
          disabled={selectedChars.length >= maxSize}
        />

        {filteredRoster.length > 0 && (
          <ScrollArea className="h-40 rounded border border-border bg-background">
            <div className="p-1 space-y-0.5">
              {filteredRoster.map((char) => (
                <button
                  key={char.base_id}
                  className="w-full text-left px-2 py-1.5 hover:bg-secondary rounded text-sm font-mono flex justify-between items-center gap-2 transition-colors"
                  onClick={() => handleAddChar(char)}
                >
                  <span className="truncate">{char.name}</span>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {char.relic_tier > 0 ? `R${char.relic_tier}` : `G${char.gear_level}`}
                  </span>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      <Button
        className="w-full font-mono bg-primary hover:bg-primary/90 text-primary-foreground uppercase tracking-wider text-xs"
        onClick={handleSave}
        disabled={selectedChars.length === 0}
      >
        + Add Team to Front Wall
      </Button>
    </div>
  );
}
