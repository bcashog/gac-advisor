import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useGacStore } from "@/store/gac-store";
import { usePlanAttack, useGetPlayerProfile } from "@workspace/api-client-react";
import type { VisibleTeam } from "@workspace/api-client-react";
import { ThrawnCommentary } from "@/components/ThrawnCommentary";
import { TeamBuilder } from "@/components/TeamBuilder";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function Attack() {
  const [_, setLocation] = useLocation();
  const { myAllyCode, opponentAllyCode, format } = useGacStore();
  const [visibleTeams, setVisibleTeams] = useState<VisibleTeam[]>([]);

  const { data: opponentProfile, isLoading: rosterLoading } = useGetPlayerProfile(opponentAllyCode);

  const planMutation = usePlanAttack();

  useEffect(() => {
    if (!myAllyCode || !opponentAllyCode) {
      setLocation("/");
    }
  }, [myAllyCode, opponentAllyCode, setLocation]);

  const handleAddTeam = (team: VisibleTeam) => {
    setVisibleTeams((prev) => [...prev, team]);
  };

  const handleRemoveTeam = (index: number) => {
    setVisibleTeams((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGeneratePlan = () => {
    planMutation.mutate({
      data: {
        my_ally_code: myAllyCode,
        opponent_ally_code: opponentAllyCode,
        format: format as "3v3" | "5v5",
        visible_teams: visibleTeams,
      },
    });
  };

  const plan = planMutation.data;
  const isPlanning = planMutation.isPending;

  const toPercent = (v: number) => (v <= 1 ? Math.round(v * 100) : Math.round(v));

  return (
    <div className="space-y-6">
      <ThrawnCommentary
        isLoading={isPlanning || rosterLoading}
        text={
          plan?.thrawn_commentary ||
          "Identify the enemy forces placed on the front lines. Search the opponent's roster below, build each visible team, then generate your assault plan."
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Team input */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="font-mono uppercase text-sm text-primary">
                Step 1 — Enter Visible Defense Teams
              </CardTitle>
              <p className="text-xs text-muted-foreground font-mono">
                Search the opponent's roster, select {format === "3v3" ? "3" : "5"} characters per team, then add it.
              </p>
            </CardHeader>
            <CardContent>
              {rosterLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full bg-secondary/50" />
                  <Skeleton className="h-40 w-full bg-secondary/50" />
                  <div className="text-xs text-primary/70 animate-pulse font-mono text-center mt-2">
                    LOADING OPPONENT ROSTER...
                  </div>
                </div>
              ) : opponentProfile ? (
                <TeamBuilder
                  roster={opponentProfile.characters}
                  format={format as "3v3" | "5v5"}
                  onAddTeam={handleAddTeam}
                />
              ) : (
                <p className="text-sm text-muted-foreground font-mono text-center py-8">
                  Could not load opponent roster. Check the ally code on Setup.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Added teams list */}
          <Card className="border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="font-mono uppercase text-sm">
                Step 2 — Visible Front ({visibleTeams.length} teams)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {visibleTeams.length === 0 ? (
                <p className="text-xs text-muted-foreground font-mono text-center py-4">
                  No teams added yet. You can still generate a plan based on roster predictions.
                </p>
              ) : (
                visibleTeams.map((team, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center p-2 bg-secondary/30 rounded border border-border text-sm font-mono"
                  >
                    <div className="truncate">
                      <span className="text-primary mr-2">W{team.wall}</span>
                      <span className="text-muted-foreground">{team.leader} lead</span>
                    </div>
                    <button
                      onClick={() => handleRemoveTeam(idx)}
                      className="text-muted-foreground hover:text-destructive transition-colors text-xs shrink-0 ml-2"
                    >
                      [×]
                    </button>
                  </div>
                ))
              )}

              <Button
                className="w-full mt-2 bg-primary text-primary-foreground font-mono uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50"
                onClick={handleGeneratePlan}
                disabled={isPlanning}
              >
                {isPlanning ? (
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-primary-foreground animate-pulse" />
                    Calculating Assault Plan…
                  </span>
                ) : (
                  "Step 3 — Generate Assault Plan"
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right: Results */}
        <div className="lg:col-span-8 space-y-6">
          {isPlanning && (
            <Card className="border-primary/20 bg-secondary/10">
              <CardContent className="pt-8 pb-8 flex flex-col items-center gap-4">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="w-3 h-3 rounded-full bg-primary animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
                <p className="text-sm font-mono text-muted-foreground uppercase tracking-widest animate-pulse">
                  Computing optimal assault assignments…
                </p>
              </CardContent>
            </Card>
          )}

          {plan && !isPlanning && (
            <>
              {plan.omicron_warnings && plan.omicron_warnings.length > 0 && (
                <Alert variant="destructive" className="bg-destructive/10 border-destructive">
                  <AlertTitle className="font-mono uppercase flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                    Omicron Dependency Warning
                  </AlertTitle>
                  <AlertDescription className="font-mono text-xs mt-2 space-y-1">
                    {plan.omicron_warnings.map((w, i) => (
                      <div key={i}>— {w}</div>
                    ))}
                  </AlertDescription>
                </Alert>
              )}

              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="font-mono uppercase text-primary flex justify-between items-center flex-wrap gap-2">
                    <span>Attack Assignments</span>
                    <Badge variant="outline" className="font-mono text-sm">
                      Avg Win Rate: {toPercent(plan.overall_win_probability)}%
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {plan.assignments.map((assignment, idx) => {
                    const wr = toPercent(assignment.win_rate);
                    return (
                      <div key={idx} className="border border-border rounded bg-secondary/20 overflow-hidden">
                        <div className="bg-secondary/40 px-3 py-1.5 flex justify-between items-center font-mono text-xs border-b border-border">
                          <span className="text-muted-foreground">
                            Target Wall {assignment.target_wall}
                            {(assignment.sample_size ?? 0) > 0 && (
                              <span className="ml-2 opacity-50">({assignment.sample_size} matches)</span>
                            )}
                          </span>
                          <div className="flex gap-3">
                            <span className={wr >= 60 ? "text-green-400" : wr >= 45 ? "text-yellow-400" : "text-red-400"}>
                              {wr}% win rate
                            </span>
                            <span className="text-muted-foreground">{Math.round(assignment.avg_banners)} banners</span>
                          </div>
                        </div>
                        <div className="p-3 grid grid-cols-2 gap-4 items-start">
                          <div className="space-y-1">
                            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Your Squad</div>
                            <div className="font-bold text-primary text-sm leading-tight">
                              {assignment.my_leader ?? assignment.my_team[0]}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono leading-relaxed">
                              {assignment.my_team.join(" · ")}
                            </div>
                            {assignment.omicron_warning && (
                              <div className="text-[10px] text-yellow-400 font-mono mt-1">
                                ⚠ {assignment.omicron_warning}
                              </div>
                            )}
                          </div>
                          <div className="space-y-1 text-right">
                            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Target</div>
                            <div className="font-bold text-destructive text-sm leading-tight">
                              {assignment.target_leader ?? assignment.target_team[0]}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono leading-relaxed">
                              {assignment.target_team.join(" · ")}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {plan.predicted_back_wall.length > 0 && (
                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="font-mono uppercase text-primary text-sm">
                      Predicted Rear Guard
                    </CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">
                      Estimated teams based on opponent's remaining roster and historical habits
                    </p>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {plan.predicted_back_wall.map((pred, idx) => (
                      <div key={idx} className="p-3 border border-border rounded bg-secondary/20">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-sm font-mono">{pred.leader ?? pred.characters[0]}</span>
                          <Badge variant="outline" className="text-xs font-mono">
                            {Math.round(pred.confidence * 100)}% likely
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {pred.characters.join(" · ")}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {!plan && !isPlanning && (
            <div className="h-full flex items-center justify-center border border-dashed border-border rounded-lg bg-card/50 p-8 text-center min-h-[200px]">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-full border border-primary/50 flex items-center justify-center mx-auto bg-secondary">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                </div>
                <h3 className="font-mono uppercase text-muted-foreground tracking-widest text-sm">
                  Awaiting Recon Data
                </h3>
                <p className="text-xs text-muted-foreground/70 max-w-sm mx-auto">
                  Add visible defense teams on the left (or none if unknown), then click "Generate Assault Plan."
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
