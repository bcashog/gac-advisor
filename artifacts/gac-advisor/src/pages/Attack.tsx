import { useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { useGacStore } from "@/store/gac-store";
import { usePlanAttack, useGetPlayerProfile } from "@workspace/api-client-react";
import { ThrawnCommentary } from "@/components/ThrawnCommentary";
import { TeamBuilder } from "@/components/TeamBuilder";
import { CharPortrait, TeamPortraitStrip } from "@/components/CharPortrait";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const WALL_LABELS: Record<number, string> = {
  1: "Top W1",
  2: "Top W2",
  3: "Bot W1",
  4: "Bot W2",
};
const wallLabel = (w: number) => WALL_LABELS[w] ?? `Zone ${w}`;

export default function Attack() {
  const [_, setLocation] = useLocation();
  const {
    myAllyCode, opponentAllyCode, format,
    visibleTeams, myDefenseTeams, attackPlan,
    savedTeams,
    addVisibleTeam, removeVisibleTeam,
    addMyDefenseTeam, removeMyDefenseTeam,
    setAttackPlan, clearAttack,
    addSavedTeam, removeSavedTeam,
  } = useGacStore();

  const { data: myProfile, isLoading: myLoading } = useGetPlayerProfile(myAllyCode);
  const { data: opponentProfile, isLoading: oppLoading } = useGetPlayerProfile(opponentAllyCode);

  const planMutation = usePlanAttack();

  // Redirect to setup if no ally codes
  useEffect(() => {
    if (!myAllyCode || !opponentAllyCode) setLocation("/");
  }, [myAllyCode, opponentAllyCode, setLocation]);

  // Persist plan to store when mutation succeeds
  useEffect(() => {
    if (planMutation.data) setAttackPlan(planMutation.data);
  }, [planMutation.data, setAttackPlan]);

  // Display plan from mutation (fresh) or store (persisted)
  const plan = planMutation.data ?? attackPlan;
  const isPlanning = planMutation.isPending;

  // Resolve base_id → character name + image from both rosters
  const charNameMap = useMemo(() => {
    const map = new Map<string, string>();
    myProfile?.characters.forEach((c) => map.set(c.base_id, c.name));
    opponentProfile?.characters.forEach((c) => map.set(c.base_id, c.name));
    return map;
  }, [myProfile, opponentProfile]);
  const charName = (id: string) => charNameMap.get(id) ?? id;

  const charPortraitMap = useMemo(() => {
    const map = new Map<string, { name: string; imageUrl: string | null }>();
    myProfile?.characters.forEach((c) => map.set(c.base_id, { name: c.name, imageUrl: c.image_url ?? null }));
    opponentProfile?.characters.forEach((c) => map.set(c.base_id, { name: c.name, imageUrl: c.image_url ?? null }));
    return map;
  }, [myProfile, opponentProfile]);

  const toPercent = (v: number) => (v <= 1 ? Math.round(v * 100) : Math.round(v));

  const handleGeneratePlan = () => {
    planMutation.mutate({
      data: {
        my_ally_code: myAllyCode,
        opponent_ally_code: opponentAllyCode,
        format: format as "3v3" | "5v5",
        visible_teams: visibleTeams,
        my_placed_defense: myDefenseTeams,
      },
    });
  };

  // Characters on defense (to show exclusion list)
  const defenseCharIds = useMemo(
    () => new Set(myDefenseTeams.flatMap((t) => t.characters)),
    [myDefenseTeams]
  );

  // Group visible teams by zone (top = 1,2; bottom = 3,4)
  const topTeams = visibleTeams.filter((t) => t.wall === 1 || t.wall === 2);
  const bottomTeams = visibleTeams.filter((t) => t.wall === 3 || t.wall === 4);

  return (
    <div className="space-y-6">
      <ThrawnCommentary
        isLoading={isPlanning}
        text={
          plan?.thrawn_commentary ||
          "Survey the battlefield, Commander. Enter your defense lineup to exclude those units from offense, then input every enemy team you can see. The assault plan will cover all revealed zones."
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
                    {defenseCharIds.size} chars locked to defense
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Characters placed on defense are excluded from your offense pool. Use "Add &amp; Save" to keep a team for future matchups.
              </p>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Saved teams quick-add */}
              {savedTeams.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono text-primary uppercase tracking-widest">
                    Saved Teams — Quick Add
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {savedTeams.map((team) => (
                      <div key={team.id} className="flex items-center gap-0.5">
                        <button
                          className="font-mono text-[10px] px-2 py-1 rounded border border-primary/30 bg-primary/5 hover:bg-primary/15 text-primary transition-colors"
                          onClick={() =>
                            addMyDefenseTeam({
                              characters: team.characters,
                              leader: team.leader ?? undefined,
                              wall: 0,
                            })
                          }
                          title={`${team.characters.map((id) => charName(id)).join(", ")}`}
                        >
                          {team.name}
                        </button>
                        <button
                          className="text-muted-foreground hover:text-destructive text-[10px] px-0.5"
                          onClick={() => removeSavedTeam(team.id)}
                          title="Delete saved team"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {myLoading ? (
                <Skeleton className="h-32 w-full bg-secondary/50" />
              ) : myProfile ? (
                <TeamBuilder
                  roster={myProfile.characters}
                  format={format as "3v3" | "5v5"}
                  showWallSelector={false}
                  addLabel="+ Add to Defense"
                  onAddTeam={(team) => addMyDefenseTeam({ ...team, wall: 0 })}
                  onSaveTeam={(team) => {
                    const leaderName = charName(team.leader ?? team.characters[0] ?? "");
                    addSavedTeam({
                      name: leaderName || "Team",
                      characters: team.characters,
                      leader: team.leader ?? null,
                    });
                  }}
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
                      className="flex justify-between items-center p-2 bg-secondary/20 rounded border border-border text-xs font-mono gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <TeamPortraitStrip characterIds={team.characters} charMap={charPortraitMap} />
                        <div className="min-w-0">
                          <span className="text-primary font-bold truncate block">
                            {charName(team.leader ?? team.characters[0] ?? "")}
                          </span>
                          <div className="text-muted-foreground text-[10px] truncate">
                            {team.characters.slice(1).map(charName).join(" · ")}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => removeMyDefenseTeam(idx)}
                        className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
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
                Select the zone (Top W1/W2 or Bottom W1/W2), pick the team you see in-game, then add it. All entered zones are included in the assault plan.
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

              {/* Visible teams summary grouped Top / Bottom */}
              {visibleTeams.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  {[
                    { label: "Top Half", teams: topTeams },
                    { label: "Bottom Half", teams: bottomTeams },
                  ]
                    .filter(({ teams }) => teams.length > 0)
                    .map(({ label, teams }) => (
                      <div key={label}>
                        <div className="text-[10px] font-mono text-primary uppercase tracking-widest mb-1">
                          {label}
                        </div>
                        {teams.map((team, idx) => {
                          const globalIdx = visibleTeams.indexOf(team);
                          return (
                            <div
                              key={idx}
                              className="flex justify-between items-center p-1.5 bg-secondary/20 rounded border border-border text-xs font-mono mb-1 gap-2"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <TeamPortraitStrip characterIds={team.characters} charMap={charPortraitMap} />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <Badge variant="outline" className="text-[9px] font-mono px-1 py-0 h-4 border-primary/30 text-primary shrink-0">
                                      {wallLabel(team.wall)}
                                    </Badge>
                                    <span className="text-destructive font-bold truncate">
                                      {charName(team.leader ?? team.characters[0] ?? "")}
                                    </span>
                                  </div>
                                  <div className="text-muted-foreground text-[10px] truncate">
                                    {team.characters.slice(1).map(charName).join(" · ")}
                                  </div>
                                </div>
                              </div>
                              <button
                                onClick={() => removeVisibleTeam(globalIdx)}
                                className="text-muted-foreground hover:text-destructive transition-colors shrink-0"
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

              {/* Error display */}
              {planMutation.isError && (
                <Alert variant="destructive" className="bg-destructive/10 border-destructive text-xs font-mono">
                  <AlertTitle className="font-mono uppercase text-xs">Plan Generation Failed</AlertTitle>
                  <AlertDescription className="text-xs mt-1">
                    {planMutation.error instanceof Error
                      ? planMutation.error.message
                      : "An error occurred. Check that both ally codes are valid and try again."}
                  </AlertDescription>
                </Alert>
              )}

              {/* Generate + Clear */}
              <div className="flex gap-2 pt-1">
                <Button
                  className="flex-1 font-mono bg-primary text-primary-foreground uppercase tracking-widest hover:bg-primary/90 disabled:opacity-50 text-xs"
                  onClick={handleGeneratePlan}
                  disabled={isPlanning || visibleTeams.length === 0}
                  title={visibleTeams.length === 0 ? "Enter at least one enemy team first" : ""}
                >
                  {isPlanning ? (
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-primary-foreground animate-pulse" />
                      Calculating…
                    </span>
                  ) : (
                    `Generate Assault Plan${visibleTeams.length > 0 ? ` (${visibleTeams.length} team${visibleTeams.length !== 1 ? "s" : ""})` : ""}`
                  )}
                </Button>
                {(visibleTeams.length > 0 || myDefenseTeams.length > 0 || plan) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="font-mono text-xs border-destructive/30 text-muted-foreground hover:text-destructive hover:border-destructive"
                    onClick={clearAttack}
                  >
                    Clear
                  </Button>
                )}
              </div>

              {visibleTeams.length === 0 && !plan && (
                <p className="text-[10px] font-mono text-muted-foreground/60 text-center">
                  Add at least one enemy team above to enable plan generation.
                </p>
              )}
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
                  {plan.assignments.length === 0 ? (
                    <p className="text-sm font-mono text-muted-foreground text-center py-6">
                      No assignments generated — the AI returned no valid counters for the entered teams. Try adding more enemy teams or regenerating.
                    </p>
                  ) : (
                    plan.assignments.map((a, idx) => {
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
                            <div className="space-y-1.5">
                              <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                                My Squad
                              </div>
                              <div className="flex items-center gap-2">
                                <CharPortrait
                                  imageUrl={charPortraitMap.get(a.my_leader ?? a.my_team[0] ?? "")?.imageUrl ?? null}
                                  name={charName(a.my_leader ?? a.my_team[0] ?? "")}
                                  size="md"
                                  className="border-primary/50"
                                />
                                <div>
                                  <div className="font-bold text-primary text-sm leading-tight">
                                    {charName(a.my_leader ?? a.my_team[0] ?? "")}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground font-mono leading-relaxed">
                                    {a.my_team.slice(1).map(charName).join(" · ")}
                                  </div>
                                </div>
                              </div>
                              <TeamPortraitStrip characterIds={a.my_team.slice(1)} charMap={charPortraitMap} />
                            </div>
                            <div className="space-y-1.5 text-right">
                              <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                                Target
                              </div>
                              <div className="flex items-center justify-end gap-2">
                                <div>
                                  <div className="font-bold text-destructive text-sm leading-tight">
                                    {charName(a.target_leader ?? a.target_team[0] ?? "")}
                                  </div>
                                  <div className="text-[10px] text-muted-foreground font-mono leading-relaxed">
                                    {a.target_team.slice(1).map(charName).join(" · ")}
                                  </div>
                                </div>
                                <CharPortrait
                                  imageUrl={charPortraitMap.get(a.target_leader ?? a.target_team[0] ?? "")?.imageUrl ?? null}
                                  name={charName(a.target_leader ?? a.target_team[0] ?? "")}
                                  size="md"
                                  className="border-destructive/50"
                                />
                              </div>
                              <div className="flex justify-end">
                                <TeamPortraitStrip characterIds={a.target_team.slice(1)} charMap={charPortraitMap} />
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
                    })
                  )}
                </CardContent>
              </Card>

              {/* Predicted hidden zones */}
              {plan.predicted_back_wall && plan.predicted_back_wall.length > 0 && (
                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="font-mono uppercase text-primary text-sm">
                      Hidden Zone Intelligence
                    </CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">
                      Predicted teams for zones you haven't scouted yet, based on opponent's remaining roster. Confidence shown per team.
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
                  Enter enemy visible teams on the left using the zone selectors (Top W1/W2, Bot W1/W2), then click <strong>Generate Assault Plan</strong>.
                  Optionally, add your defense lineup first so those units are excluded from your offense pool.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
