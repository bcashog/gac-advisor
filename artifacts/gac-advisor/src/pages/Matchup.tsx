import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { useGacStore } from "@/store/gac-store";
import {
  useAnalyzeMatchup,
  useGetPlayerProfile,
  useGetPlayerGacProfile,
} from "@workspace/api-client-react";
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
  const { data: opponentGacProfile } = useGetPlayerGacProfile(opponentAllyCode);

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

  // Build a base_id → name lookup from the player's roster
  const myNameMap = new Map(myProfile?.characters?.map((c) => [c.base_id, c.name]) ?? []);
  const resolveName = (base_id: string) => myNameMap.get(base_id) ?? base_id;

  const LEAGUE_ORDER = ["Carbonite", "Bronzium", "Chromium", "Aurodium", "Kyber"];
  const leagueColor = (league: string | null | undefined) => {
    if (!league) return "text-muted-foreground";
    const idx = LEAGUE_ORDER.findIndex((l) => l.toLowerCase() === league.toLowerCase());
    if (idx >= 4) return "text-yellow-400";
    if (idx >= 3) return "text-amber-400";
    if (idx >= 2) return "text-cyan-400";
    return "text-muted-foreground";
  };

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

      {/* Loading skeleton */}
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
            {/* Opponent intel */}
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="font-mono uppercase text-sm text-primary">Opponent Intel</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* GAC season profile from Comlink */}
                {opponentGacProfile ? (
                  <>
                    {opponentGacProfile.current_league && (
                      <div>
                        <h4 className="text-xs font-mono text-muted-foreground mb-1.5 uppercase tracking-wider">
                          Current Season
                        </h4>
                        <div className="flex items-center gap-3">
                          <div className={`text-lg font-bold font-mono ${leagueColor(opponentGacProfile.current_league)}`}>
                            {opponentGacProfile.current_league}
                          </div>
                          <div className="text-xs font-mono text-muted-foreground">
                            Div {opponentGacProfile.current_division} · Rank #{opponentGacProfile.current_rank?.toLocaleString()}
                          </div>
                        </div>
                      </div>
                    )}

                    {opponentGacProfile.recent_seasons.length > 1 && (
                      <div>
                        <h4 className="text-xs font-mono text-muted-foreground mb-1.5 uppercase tracking-wider">
                          Recent Seasons
                        </h4>
                        <div className="space-y-1">
                          {opponentGacProfile.recent_seasons.slice(0, 4).map((s, i) => (
                            <div key={i} className="flex items-center justify-between text-xs font-mono bg-secondary/30 px-2 py-1 rounded">
                              <span className="text-muted-foreground">{s.season}</span>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-[9px] font-mono px-1 py-0">
                                  {s.format}
                                </Badge>
                                <span className={leagueColor(s.league)}>{s.league}</span>
                                <span className="text-muted-foreground">#{s.rank.toLocaleString()}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {result.opponent_offense_patterns.length > 0 && (
                      <div>
                        <h4 className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">Known Attack Leaders</h4>
                        <div className="flex flex-col gap-1">
                          {result.opponent_offense_patterns.slice(0, 6).map((p, i) => (
                            <div key={i} className="text-sm border-l-2 border-primary/50 pl-2 py-0.5 bg-secondary/30 font-mono">
                              {p}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="space-y-3">
                    {result.opponent_offense_patterns.length > 0 ? (
                      <div>
                        <h4 className="text-xs font-mono text-muted-foreground mb-1 uppercase tracking-wider">Known Attack Leaders</h4>
                        <div className="flex flex-col gap-1">
                          {result.opponent_offense_patterns.slice(0, 6).map((p, i) => (
                            <div key={i} className="text-sm border-l-2 border-primary/50 pl-2 py-0.5 bg-secondary/30 font-mono">
                              {p}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground font-mono">
                        Comlink initializing — GAC season data will appear once ready.
                      </p>
                    )}
                  </div>
                )}

                {/* Defense consistency (when we have history) */}
                {result.defense_pattern.consistency_score > 0 && (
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
                    No strong counter-defense recommendations — prioritize your highest GP teams.
                  </p>
                ) : (
                  result.my_suggested_defense.map((def, idx) => {
                    const leaderName = resolveName(def.leader ?? def.characters[0] ?? "");
                    return (
                      <div key={idx} className="bg-secondary/30 p-3 rounded border border-border">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <CharPortrait
                              imageUrl={charImageUrl(def.leader ?? def.characters[0] ?? "")}
                              name={leaderName}
                              size="md"
                              className="border-primary/50 shrink-0"
                            />
                            <div className="font-bold text-sm font-mono truncate">{leaderName}</div>
                          </div>
                          <Badge variant="outline" className="font-mono text-xs shrink-0 ml-2">
                            {toPercent(def.estimated_difficulty)}% tough
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono mb-2 leading-relaxed">
                          {def.reason}
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          {def.characters.map((char, cIdx) => (
                            <div key={cIdx} className="flex items-center gap-1">
                              <CharPortrait
                                imageUrl={charImageUrl(char)}
                                name={resolveName(char)}
                                size="xs"
                              />
                              <span className="text-[10px] font-mono text-muted-foreground">
                                {resolveName(char)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })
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
