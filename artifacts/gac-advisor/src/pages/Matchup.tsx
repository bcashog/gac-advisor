import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useGacStore } from "@/store/gac-store";
import { useAnalyzeMatchup, useGetPlayerProfile } from "@workspace/api-client-react";
import { ThrawnCommentary } from "@/components/ThrawnCommentary";
import { WinProbability } from "@/components/WinProbability";
import { PlayerCard } from "@/components/PlayerCard";
import { PlayerHistoryCard } from "@/components/PlayerHistoryCard";
import { CountersCard } from "@/components/CountersCard";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function Matchup() {
  const [_, setLocation] = useLocation();
  const { myAllyCode, opponentAllyCode, format } = useGacStore();
  const [hasInitiated, setHasInitiated] = useState(false);

  const { data: myProfile, isLoading: myLoading } = useGetPlayerProfile(myAllyCode, { query: { enabled: !!myAllyCode } });
  const { data: opponentProfile, isLoading: opponentLoading } = useGetPlayerProfile(opponentAllyCode, { query: { enabled: !!opponentAllyCode } });
  
  const analyzeMutation = useAnalyzeMatchup();

  useEffect(() => {
    if (!myAllyCode || !opponentAllyCode) {
      setLocation("/");
      return;
    }

    if (!hasInitiated) {
      analyzeMutation.mutate({
        data: {
          my_ally_code: myAllyCode,
          opponent_ally_code: opponentAllyCode,
          format: format as "3v3" | "5v5"
        }
      });
      setHasInitiated(true);
    }
  }, [myAllyCode, opponentAllyCode, format, setLocation, hasInitiated, analyzeMutation]);

  const result = analyzeMutation.data;
  const isAnalyzing = analyzeMutation.isPending;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-4">
          <PlayerCard profile={myProfile} isLoading={myLoading} label="You" />
          <PlayerHistoryCard allyCode={myAllyCode} />
        </div>
        <div className="space-y-4">
          <PlayerCard profile={opponentProfile} isLoading={opponentLoading} label="Target" />
          <PlayerHistoryCard allyCode={opponentAllyCode} />
        </div>
      </div>

      <ThrawnCommentary 
        isLoading={isAnalyzing || myLoading || opponentLoading}
        text={result?.thrawn_commentary || "Analyzing the adversary's tendencies. Their flaws are quite... predictable."}
      />

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="border-primary/20 md:col-span-2">
            <CardContent className="pt-6">
              <WinProbability probability={result.win_probability} />
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="font-mono uppercase text-primary">Opponent Offense Patterns</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-mono text-muted-foreground mb-2">Consistency Score</h4>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold">{result.defense_pattern.consistency_score}%</div>
                    <Badge variant="outline" className="font-mono">Routine-based</Badge>
                  </div>
                </div>
                
                {result.opponent_offense_patterns.length > 0 && (
                  <div>
                    <h4 className="text-sm font-mono text-muted-foreground mb-2">Known Attacks</h4>
                    <ul className="space-y-2">
                      {result.opponent_offense_patterns.map((p, i) => (
                        <li key={i} className="text-sm border-l-2 border-primary/50 pl-2 py-1 bg-secondary/50">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="font-mono uppercase text-primary">Suggested Defense</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {result.my_suggested_defense.map((def, idx) => (
                  <div key={idx} className="bg-secondary/50 p-3 rounded border border-border">
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-bold text-sm">
                        {def.leader || def.characters[0]} Lead
                      </div>
                      <Badge variant="outline" className="font-mono text-xs">Diff: {def.estimated_difficulty}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground font-mono">
                      Reason: {def.reason}
                    </div>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {def.characters.map((char, cIdx) => (
                        <Badge key={cIdx} variant="secondary" className="text-[10px]">
                          {char}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="md:col-span-2">
            <CountersCard format={format as "3v3" | "5v5"} />
          </div>
        </div>
      )}

      {result && (
        <div className="flex justify-end">
          <Button 
            className="font-mono uppercase tracking-widest bg-primary hover:bg-primary/90"
            onClick={() => setLocation("/attack")}
          >
            Proceed to Attack Planning
          </Button>
        </div>
      )}
    </div>
  );
}