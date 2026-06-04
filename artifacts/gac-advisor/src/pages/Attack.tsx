import { useEffect, useRef, useMemo } from "react";
import { useLocation } from "wouter";
import { useGacStore } from "@/store/gac-store";
import { usePlanAttack, useGetPlayerProfile } from "@workspace/api-client-react";
import { ThrawnCommentary } from "@/components/ThrawnCommentary";
import { TeamBuilder } from "@/components/TeamBuilder";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const WALL_LABELS: Record<number, string> = {
  1: "Front Wall",
  2: "Middle Wall",
  3: "Rear Wall",
};
const wallLabel = (w: number) => WALL_LABELS[w] ?? `Wall ${w}`;

export default function Attack() {
  const [_, setLocation] = useLocation();
  const {
    myAllyCode, opponentAllyCode, format,
    visibleTeams, myDefenseTeams, attackPlan,
    addVisibleTeam, removeVisibleTeam,
    addMyDefenseTeam, removeMyDefenseTeam,
    setAttackPlan, clearAttack,
  } = useGacStore();

  const { data: myProfile, isLoading: myLoading } = useGetPlayerProfile(myAllyCode);
  const { data: opponentProfile, isLoading: oppLoading } = useGetPlayerProfile(opponentAllyCode);

  const planMutation = usePlanAttack();

  // Redirect to setup if no ally codes
  useEffect(() => {
    if (!myAllyCode || !opponentAllyCode) setLocation("/");
  }, [myAllyCode, opponentAllyCode, setLocation]);

  // Persist fresh plan result to store
  useEffect(() => {
    if (planMutation.data) setAttackPlan(planMutation.data);
  }, [planMutation.data, setAttackPlan]);

  // Display plan from mutation (fresh) or store (persisted)
  const plan = planMutation.data ?? attackPlan;
  const isPlanning = planMutation.isPending;

  // Resolve base_id → character name from both rosters
  const charNameMap = useMemo(() => {
    const map = new Map<string, string>();
    myProfile?.characters.forEach((c) => map.set(c.base_id, c.name));
    opponentProfile?.characters.forEach((c) => map.set(c.base_id, c.name));
    return map;
  }, [myProfile, opponentProfile]);
  const charName = (id: string) => charNameMap.get(id) ?? id;

  const toPercent = (v: number) => (v <= 1 ? Math.round(v * 100) : Math.round(v));

  const handleGeneratePlan = () => {
    planMutation.mutate({
      data: {
        my_ally_code: myAllyCode,
        opponent_ally_code: opponentAllyCode,
        format: format as "3v3" | "5v5",
        visible_teams: visibleTeams.filter((t) => t.wall <= 2),
        my_placed_defense: myDefenseTeams,
      },
    });
  };

  // Characters on defense (to show exclusion list)
  const defenseCharIds = useMemo(
    () => new Set(myDefenseTeams.flatMap((t) => t.characters)),
    [myDefenseTeams]
  );
  const w1Teams = visibleTeams.filter((t) => t.wall === 1);
  const w2Teams = visibleTeams.filter((t) => t.wall === 2);
  const w3Teams = visibleTeams.filter((t) => t.wall === 3);

  return (
    <div className="space-y-6">
      <ThrawnCommentary
        isLoading={isPlanning}
        text={
          plan?.thrawn_commentary ||
          "Identify the enemy forces on the front lines. Enter your defense lineup first, then input visible enemy teams. The assault plan covers Front and Middle walls only."
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ── LEFT: Input panels ───────────────────────────── */}
        <div className="lg:col-span-5 space-y-4">

          {/* MY DEFENSE */}
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="font-mono uppercase text-sm text-primary">
                  My Defense Lineup
                </CardTitle>
                {myDefenseTeams.length > 0 && (
                  <span className="text-xs text-muted-foreground font-mono">
                    {myDefenseTeams.length} team{myDefenseTeams.length !== 1 ? "s" : ""} — {defenseCharIds.size} chars excluded from offense
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Characters placed on defense will be excluded from your assault pool.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {myLoading ? (
                <Skeleton className="h-32 w-full bg-secondary/50" />
              ) : myProfile ? (
                <TeamBuilder
                  roster={myProfile.characters}
                  format={format as "3v3" | "5v5"}
                  showWallSelector={false}
                  addLabel="+ Add Defense Team"
                  onAddTeam={(team) => addMyDefenseTeam({ ...team, wall: 0 })}
                />
              ) : (
                <p className="text-xs text-muted-foreground font-mono text-center py-4">
                  Could not load your roster.
                </p>
              )}
              {myDefenseTeams.length > 0 && (
                <div className="space-y-1 pt-1 border-t border-border">
                  {myDefenseTeams.map((team, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-start p-2 bg-secondary/20 rounded border border-border text-xs font-mono"
                    >
                      <div className="space-y-0.5">
                        <span className="text-primary font-bold">
                          {charName(team.leader ?? team.characters[0] ?? "")}
                        </span>
                        <div className="text-muted-foreground text-[10px]">
                          {team.characters.slice(1).map(charName).join(" · ")}
                        </div>
                      </div>
                      <button
                        onClick={() => removeMyDefenseTeam(idx)}
                        className="text-muted-foreground hover:text-destructive transition-colors ml-2 shrink-0"
                      >
                        [×]
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* ENEMY VISIBLE TEAMS */}
          <Card className="border-primary/20">
            <CardHeader className="pb-2">
              <CardTitle className="font-mono uppercase text-sm text-primary">
                Enemy Visible Teams
              </CardTitle>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Select wall, pick the team you can see, add it. Assault plan uses Front + Middle only.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {oppLoading ? (
                <Skeleton className="h-40 w-full bg-secondary/50" />
              ) : opponentProfile ? (
                <TeamBuilder
                  roster={opponentProfile.characters}
                  format={format as "3v3" | "5v5"}
                  showWallSelector={true}
                  onAddTeam={addVisibleTeam}
                />
              ) : (
                <p className="text-xs text-muted-foreground font-mono text-center py-4">
                  Could not load opponent roster.
                </p>
              )}

              {/* Visible teams summary by wall */}
              {visibleTeams.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  {[
                    { label: "Front Wall (W1)", teams: w1Teams, wallIdx: 1 },
                    { label: "Middle Wall (W2)", teams: w2Teams, wallIdx: 2 },
                    { label: "Rear Wall (W3)", teams: w3Teams, wallIdx: 3 },
                  ]
                    .filter(({ teams }) => teams.length > 0)
                    .map(({ label, teams, wallIdx }) => (
                      <div key={wallIdx}>
                        <div className="text-[10px] font-mono text-primary uppercase tracking-widest mb-1">
                          {label}
                          {wallIdx === 3 && (
                            <span className="text-muted-foreground ml-1">(tracked only — not in plan)</span>
                          )}
                        </div>
                        {teams.map((team, idx) => {
                          const globalIdx = visibleTeams.indexOf(team);
                          return (
                            <div
                              key={idx}
                              className="flex justify-between items-start p-1.5 bg-secondary/20 rounded border border-border text-xs font-mono mb-1"
                            >
                              <div className="space-y-0.5">
                                <span className="text-destructive font-bold">
                                  {charName(team.leader ?? team.characters[0] ?? "")}
                                </span>
                                <div className="text-muted-foreground text-[10px]">
                                  {team.characters.slice(1).map(charName).join(" · ")}
                                </div>
                              </div>
                              <button
                                onClick={() => removeVisibleTeam(globalIdx)}
                                className="text-muted-foreground hover:text-destructive transition-colors ml-2 shrink-0"
                              >
                                [×]
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                </div>
              )}

              {/* Generate + Clear buttons */}
              <div className="flex gap-2 pt-1">
                <Button
                  className="flex-1 font-mono bg-primary text-primary-foreground uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50 text-xs"
                  onClick={handleGeneratePlan}
                  disabled={isPlanning}
                >
                  {isPlanning ? (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-primary-foreground animate-pulse" />
                      Calculating…
                    </span>
                  ) : (
                    "Generate Assault Plan"
                  )}
                </Button>
                {(visibleTeams.length > 0 || myDefenseTeams.length > 0 || plan) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="font-mono text-xs border-destructive/30 text-muted-foreground hover:text-destructive hover:border-destructive"
                    onClick={clearAttack}
                  >
                    Clear All
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── RIGHT: Results ────────────────────────────────── */}
        <div className="lg:col-span-7 space-y-6">
          {isPlanning && (
            <Card className="border-primary/20 bg-secondary/10">
              <CardContent className="pt-10 pb-10 flex flex-col items-center gap-4">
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
                <p className="text-xs text-muted-foreground/60 font-mono">
                  Thrawn is consulting the battle data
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

              {/* Attack Assignments */}
              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="font-mono uppercase text-primary flex justify-between items-center flex-wrap gap-2">
                    <span>Assault Assignments</span>
                    <Badge variant="outline" className="font-mono text-sm">
                      Avg {toPercent(plan.overall_win_probability)}% win rate
                    </Badge>
                  </CardTitle>
                  <p className="text-xs text-muted-foreground font-mono">
                    AI-generated counter suggestions. Verify team availability before committing.
                  </p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {plan.assignments.map((a, idx) => {
                    const wr = toPercent(a.win_rate);
                    return (
                      <div key={idx} className="border border-border rounded bg-secondary/20 overflow-hidden">
                        <div className="bg-secondary/40 px-3 py-1.5 flex justify-between items-center font-mono text-xs border-b border-border">
                          <span className="text-muted-foreground font-bold">
                            vs {wallLabel(a.target_wall)}
                          </span>
                          <div className="flex gap-3">
                            <span
                              className={
                                wr >= 65
                                  ? "text-green-400"
                                  : wr >= 45
                                  ? "text-yellow-400"
                                  : "text-red-400"
                              }
                            >
                              {wr}% win rate
                            </span>
                            <span className="text-muted-foreground">
                              ~{Math.round(a.avg_banners)} banners
                            </span>
                          </div>
                        </div>
                        <div className="p-3 grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                              My Squad
                            </div>
                            <div className="font-bold text-primary text-sm">
                              {charName(a.my_leader ?? a.my_team[0] ?? "")}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono leading-relaxed">
                              {a.my_team.slice(1).map(charName).join(" · ")}
                            </div>
                          </div>
                          <div className="space-y-1 text-right">
                            <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                              Target
                            </div>
                            <div className="font-bold text-destructive text-sm">
                              {charName(a.target_leader ?? a.target_team[0] ?? "")}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono leading-relaxed">
                              {a.target_team.slice(1).map(charName).join(" · ")}
                            </div>
                          </div>
                        </div>
                        {"reasoning" in a && a.reasoning && (
                          <div className="px-3 pb-2 text-[11px] font-mono text-muted-foreground/80 italic border-t border-border/50 pt-2">
                            {String(a.reasoning)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>

              {/* Predicted rear guard */}
              {plan.predicted_back_wall && plan.predicted_back_wall.length > 0 && (
                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="font-mono uppercase text-primary text-sm">
                      Predicted Rear Guard (W3)
                    </CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">
                      Estimated teams based on opponent's remaining roster. Confidence shown per team.
                    </p>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {plan.predicted_back_wall.map((pred, idx) => (
                      <div key={idx} className="p-3 border border-border rounded bg-secondary/20">
                        <div className="flex justify-between items-center mb-1">
                          <span className="font-bold text-sm font-mono">
                            {charName(pred.leader ?? pred.characters[0] ?? "")}
                          </span>
                          <Badge variant="outline" className="text-xs font-mono">
                            {Math.round(pred.confidence * 100)}% likely
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {pred.characters.slice(1).map(charName).join(" · ")}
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
                  Enter enemy visible teams on the left (Front + Middle walls), then click Generate.
                  Add your defense lineup first so those units are excluded from your offense pool.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
