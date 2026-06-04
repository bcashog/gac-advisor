import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useGacStore } from "@/store/gac-store";
import { useAnalyzeMatchup, useGetPlayerProfile, useGetPlayerHistory } from "@workspace/api-client-react";
import { ThrawnCommentary } from "@/components/ThrawnCommentary";
import { WinProbability } from "@/components/WinProbability";
import { PlayerCard } from "@/components/PlayerCard";
import { CharPortrait } from "@/components/CharPortrait";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function Matchup() {
  const [_, setLocation] = useLocation();
  const { myAllyCode, opponentAllyCode, format } = useGacStore();
  const triggeredRef = useRef(false);
  const charImageUrl = (base_id: string) =>
    `https://game-assets.swgoh.gg/textures/tex.charportrait_${base_id.toLowerCase()}.png`;

  const { data: myProfile, isLoading: myLoading } = useGetPlayerProfile(myAllyCode);
  const { data: opponentProfile, isLoading: opponentLoading } = useGetPlayerProfile(opponentAllyCode);

  const analyzeMutation = useAnalyzeMatchup();

  useEffect(() => {
    if (!myAllyCode || !opponentAllyCode) {
      setLocation("/");
      return;
    }
    if (triggeredRef.current) return;
    triggeredRef.current = true;
    analyzeMutation.mutate({
      data: {
        my_ally_code: myAllyCode,
        opponent_ally_code: opponentAllyCode,
        format: format as "3v3" | "5v5",
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = analyzeMutation.data;
  const isAnalyzing = analyzeMutation.isPending;
  const isError = analyzeMutation.isError;

  const toPercent = (v: number) => (v <= 1 ? Math.round(v * 100) : Math.round(v));

  return (
    <div className="space-y-6">
      {/* Player cards */}
      <div className="grid grid-cols-2 gap-4">
        <PlayerCard profile={myProfile} isLoading={myLoading} label="You" />
        <PlayerCard profile={opponentProfile} isLoading={opponentLoading} label="Target" />
      </div>

      {/* Thrawn commentary */}
      <ThrawnCommentary
        isLoading={isAnalyzing}
        text={
          isError
            ? "The intelligence feed is disrupted, Commander. Verify the ally codes and try again."
            : result?.thrawn_commentary ||
              "Analyzing the adversary's tendencies. Their flaws are quite… predictable."
        }
      />

      {/* Loading skeleton for analysis */}
      {isAnalyzing && (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full bg-secondary/40" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-48 bg-secondary/40" />
            <Skeleton className="h-48 bg-secondary/40" />
          </div>
        </div>
      )}

      {isError && !isAnalyzing && (
        <div className="border border-destructive/50 rounded-lg p-4 bg-destructive/10 text-center">
          <p className="font-mono text-sm text-destructive">Analysis failed — could not reach swgoh.gg or the ally codes are invalid.</p>
          <Button
            variant="outline"
            className="mt-3 font-mono text-xs uppercase"
            onClick={() => {
              triggeredRef.current = false;
              analyzeMutation.mutate({
                data: {
                  my_ally_code: myAllyCode,
                  opponent_ally_code: opponentAllyCode,
                  format: format as "3v3" | "5v5",
                },
              });
              triggeredRef.current = true;
            }}
          >
            Retry Analysis
          </Button>
        </div>
      )}

      {result && !isAnalyzing && (
        <div className="space-y-6">
          {/* Win probability */}
          <Card className="border-primary/20">
            <CardContent className="pt-6">
              <WinProbability probability={result.win_probability} />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Opponent offense patterns */}
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="font-mono uppercase text-sm text-primary">Opponent Offense Habits</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">
                    Defense Consistency
                  </h4>
                  <div className="flex items-center gap-2">
                    <div className="text-2xl font-bold font-mono">
                      {toPercent(result.defense_pattern.consistency_score)}%
                    </div>
                    <Badge variant="outline" className="font-mono text-xs">
                      {toPercent(result.defense_pattern.consistency_score) >= 70
                        ? "Predictable"
                        : toPercent(result.defense_pattern.consistency_score) >= 40
                        ? "Moderate"
                        : "Varied"}
                    </Badge>
                  </div>
                </div>

                {result.defense_pattern.always_uses.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">Always Defends</h4>
                    <div className="flex flex-wrap gap-1">
                      {result.defense_pattern.always_uses.map((id) => (
                        <Badge key={id} className="text-xs font-mono bg-destructive/20 text-destructive border-destructive/40">
                          {id}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {result.opponent_offense_patterns.length > 0 && (
                  <div>
                    <h4 className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">Known Attack Leaders</h4>
                    <div className="flex flex-col gap-1">
                      {result.opponent_offense_patterns.slice(0, 6).map((p, i) => (
                        <div
                          key={i}
                          className="text-sm border-l-2 border-primary/50 pl-2 py-0.5 bg-secondary/30 font-mono"
                        >
                          {p}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {result.opponent_offense_patterns.length === 0 && result.defense_pattern.always_uses.length === 0 && (
                  <p className="text-xs text-muted-foreground font-mono">
                    No GAC history available for this opponent.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* My suggested defense */}
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="font-mono uppercase text-sm text-primary">Suggested Defense</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {result.my_suggested_defense.length === 0 ? (
                  <p className="text-xs text-muted-foreground font-mono">
                    No strong counter-defense recommendations found — prioritize your highest GP teams.
                  </p>
                ) : (
                  result.my_suggested_defense.map((def, idx) => (
                    <div key={idx} className="bg-secondary/30 p-3 rounded border border-border">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CharPortrait
                            imageUrl={charImageUrl(def.leader ?? def.characters[0] ?? "")}
                            name={def.leader ?? def.characters[0] ?? ""}
                            size="md"
                            className="border-primary/50 shrink-0"
                          />
                          <div className="font-bold text-sm font-mono truncate">
                            {def.leader ?? def.characters[0]}
                          </div>
                        </div>
                        <Badge variant="outline" className="font-mono text-xs shrink-0 ml-2">
                          {toPercent(def.estimated_difficulty)}% tough
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground font-mono mb-2 leading-relaxed">
                        {def.reason}
                      </div>
                      <div className="flex items-center gap-1 flex-wrap">
                        {def.characters.map((char, cIdx) => (
                          <div key={cIdx} className="flex items-center gap-1">
                            <CharPortrait
                              imageUrl={charImageUrl(char)}
                              name={char}
                              size="xs"
                            />
                            <span className="text-[10px] font-mono text-muted-foreground">{char}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex justify-end">
            <Button
              className="font-mono uppercase tracking-widest bg-primary hover:bg-primary/90"
              onClick={() => setLocation("/attack")}
            >
              Proceed to Attack Planning →
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
