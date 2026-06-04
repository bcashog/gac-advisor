import { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import type { Character, VisibleTeam } from "@workspace/api-client-react";

interface TeamBuilderProps {
  roster: Character[];
  format: '3v3' | '5v5';
  onAddTeam: (team: VisibleTeam) => void;
}

export function TeamBuilder({ roster, format, onAddTeam }: TeamBuilderProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedChars, setSelectedChars] = useState<Character[]>([]);
  const [wall, setWall] = useState<number>(1);
  
  const maxSize = format === '3v3' ? 3 : 5;

  const filteredRoster = useMemo(() => {
    if (!searchTerm) return [];
    const lower = searchTerm.toLowerCase();
    return roster.filter(c => 
      c.name.toLowerCase().includes(lower) && 
      !selectedChars.find(sc => sc.base_id === c.base_id)
    ).slice(0, 10);
  }, [roster, searchTerm, selectedChars]);

  const handleAddChar = (char: Character) => {
    if (selectedChars.length < maxSize) {
      setSelectedChars([...selectedChars, char]);
      setSearchTerm("");
    }
  };

  const handleRemoveChar = (id: string) => {
    setSelectedChars(selectedChars.filter(c => c.base_id !== id));
  };

  const handleSave = () => {
    if (selectedChars.length > 0) {
      onAddTeam({
        characters: selectedChars.map(c => c.base_id),
        leader: selectedChars[0].base_id,
        wall
      });
      setSelectedChars([]);
    }
  };

  return (
    <div className="space-y-4 border border-border bg-card p-4 rounded-md">
      <div className="flex gap-4 items-center">
        <div className="flex gap-2">
          <Button 
            variant={wall === 1 ? "default" : "outline"} 
            size="sm" 
            className="font-mono text-xs"
            onClick={() => setWall(1)}
          >
            Wall 1
          </Button>
          <Button 
            variant={wall === 2 ? "default" : "outline"} 
            size="sm" 
            className="font-mono text-xs"
            onClick={() => setWall(2)}
          >
            Wall 2
          </Button>
        </div>
        <div className="text-sm font-mono text-muted-foreground ml-auto">
          {selectedChars.length} / {maxSize} Units
        </div>
      </div>

      <div className="min-h-[4rem] flex flex-wrap gap-2 p-2 border border-dashed border-primary/30 rounded bg-background/50">
        {selectedChars.length === 0 && (
          <span className="text-muted-foreground text-sm font-mono flex items-center justify-center w-full">
            Empty slots
          </span>
        )}
        {selectedChars.map((c, i) => (
          <div key={c.base_id} className="relative group">
            {c.image_url ? (
              <img src={c.image_url} alt={c.name} className="w-12 h-12 rounded border border-primary/50" />
            ) : (
              <div className="w-12 h-12 rounded border border-primary/50 bg-secondary flex items-center justify-center text-xs text-center p-1">
                {c.name.slice(0, 5)}
              </div>
            )}
            {i === 0 && <Badge className="absolute -top-2 -left-2 text-[8px] px-1 py-0 h-4 bg-primary text-primary-foreground">LDR</Badge>}
            <button 
              onClick={() => handleRemoveChar(c.base_id)}
              className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-white flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
            >
              X
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Input 
          placeholder="Search opponent roster..." 
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="font-mono text-sm border-primary/20 focus-visible:ring-primary/50"
          disabled={selectedChars.length >= maxSize}
        />
        
        {filteredRoster.length > 0 && (
          <ScrollArea className="h-32 rounded border border-border bg-background">
            <div className="p-2 space-y-1">
              {filteredRoster.map(char => (
                <button
                  key={char.base_id}
                  className="w-full text-left p-2 hover:bg-secondary rounded text-sm font-mono flex justify-between items-center"
                  onClick={() => handleAddChar(char)}
                >
                  <span>{char.name}</span>
                  <span className="text-xs text-muted-foreground">Relic {char.relic_tier}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      <Button 
        className="w-full font-mono bg-primary hover:bg-primary/90 text-primary-foreground"
        onClick={handleSave}
        disabled={selectedChars.length === 0}
      >
        Confirm Defense Team
      </Button>
    </div>
  );
}