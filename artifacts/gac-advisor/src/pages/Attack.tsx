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
  
  const { data: opponentProfile, isLoading: rosterLoading } = useGetPlayerProfile(opponentAllyCode, { query: { enabled: !!opponentAllyCode } });
  
  const planMutation = usePlanAttack();

  useEffect(() => {
    if (!myAllyCode || !opponentAllyCode) {
      setLocation("/");
    }
  }, [myAllyCode, opponentAllyCode, setLocation]);

  const handleAddTeam = (team: VisibleTeam) => {
    setVisibleTeams([...visibleTeams, team]);
  };

  const handleRemoveTeam = (index: number) => {
    setVisibleTeams(visibleTeams.filter((_, i) => i !== index));
  };

  const handleGeneratePlan = () => {
    planMutation.mutate({
      data: {
        my_ally_code: myAllyCode,
        opponent_ally_code: opponentAllyCode,
        format: format as "3v3" | "5v5",
        visible_teams: visibleTeams
      }
    });
  };

  const plan = planMutation.data;
  const isPlanning = planMutation.isPending;

  return (
    <div className="space-y-6">
      <ThrawnCommentary 
        isLoading={isPlanning || rosterLoading}
        text={plan?.thrawn_commentary || "Identify the enemy forces placed on the front lines. Do not omit details; an unseen advantage is the most dangerous kind."}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-6">
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="font-mono uppercase text-sm text-primary">Reconnaissance</CardTitle>
            </CardHeader>
            <CardContent>
              {opponentProfile ? (
                <TeamBuilder 
                  roster={opponentProfile.characters} 
                  format={format as "3v3" | "5v5"} 
                  onAddTeam={handleAddTeam} 
                />
              ) : (
                <Skeleton className="h-64 w-full bg-secondary/50" />
              )}
            </CardContent>
          </Card>

          {visibleTeams.length > 0 && (
            <Card className="border-primary/20">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="font-mono uppercase text-sm">Visible Front</CardTitle>
                <Badge variant="outline">{visibleTeams.length} Squads</Badge>
              </CardHeader>
              <CardContent className="space-y-2">
                {visibleTeams.map((team, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 bg-secondary/30 rounded border border-border text-sm font-mono">
                    <div>
                      <span className="text-primary mr-2">W{team.wall}</span>
                      <span>{team.leader} Lead</span>
                    </div>
                    <button 
                      onClick={() => handleRemoveTeam(idx)}
                      className="text-muted-foreground hover:text-destructive transition-colors text-xs"
                    >
                      [X]
                    </button>
                  </div>
                ))}
                
                <Button 
                  className="w-full mt-4 bg-primary text-primary-foreground font-mono uppercase tracking-widest hover:bg-primary/90"
                  onClick={handleGeneratePlan}
                  disabled={isPlanning}
                >
                  Generate Assault Plan
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-8 space-y-6">
          {plan ? (
            <>
              {plan.omicron_warnings && plan.omicron_warnings.length > 0 && (
                <Alert variant="destructive" className="bg-destructive/10 border-destructive">
                  <AlertTitle className="font-mono uppercase flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                    Critical Intelligence: Omicron Abilities Detected
                  </AlertTitle>
                  <AlertDescription className="font-mono text-xs mt-2 space-y-1">
                    {plan.omicron_warnings.map((w, i) => (
                      <div key={i}>- {w}</div>
                    ))}
                  </AlertDescription>
                </Alert>
              )}

              <Card className="border-primary/20 shadow-[0_0_20px_rgba(0,150,255,0.05)]">
                <CardHeader>
                  <CardTitle className="font-mono uppercase text-primary flex justify-between">
                    <span>Attack Assignments</span>
                    <span>Expected Win Rate: {(plan.overall_win_probability).toFixed(1)}%</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {plan.assignments.map((assignment, idx) => (
                    <div key={idx} className="border border-border rounded bg-secondary/20 overflow-hidden">
                      <div className="bg-secondary/40 p-2 flex justify-between items-center font-mono text-xs border-b border-border">
                        <span className="text-muted-foreground">Target Wall {assignment.target_wall}</span>
                        <div className="flex gap-4">
                          <span className={assignment.win_rate > 70 ? 'text-green-500' : 'text-yellow-500'}>
                            {assignment.win_rate.toFixed(1)}% WR
                          </span>
                          <span>{assignment.avg_banners.toFixed(1)} Banners</span>
                        </div>
                      </div>
                      <div className="p-4 grid grid-cols-2 gap-4 items-center">
                        <div className="space-y-1">
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Your Squad</div>
                          <div className="font-bold text-primary truncate">{assignment.my_leader} Lead</div>
                          <div className="text-xs text-muted-foreground truncate">{assignment.my_team.join(', ')}</div>
                        </div>
                        <div className="space-y-1 text-right">
                          <div className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">Target</div>
                          <div className="font-bold text-destructive truncate">{assignment.target_leader} Lead</div>
                          <div className="text-xs text-muted-foreground truncate">{assignment.target_team.join(', ')}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {plan.predicted_back_wall.length > 0 && (
                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="font-mono uppercase text-primary text-sm">Predicted Rear Guard</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    {plan.predicted_back_wall.map((pred, idx) => (
                      <div key={idx} className="p-3 border border-border rounded bg-secondary/20">
                        <div className="flex justify-between items-center mb-2">
                          <span className="font-bold text-sm">{pred.leader} Lead</span>
                          <Badge variant="outline" className="text-xs">{Math.round(pred.confidence * 100)}% Prob</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono truncate">
                          {pred.characters.join(', ')}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <div className="h-full flex items-center justify-center border border-dashed border-border rounded-lg bg-card/50 p-8 text-center">
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-full border border-primary/50 flex items-center justify-center mx-auto mb-4 bg-secondary">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                </div>
                <h3 className="font-mono uppercase text-muted-foreground tracking-widest">Awaiting Recon Data</h3>
                <p className="text-sm text-muted-foreground/70 max-w-md mx-auto">
                  Input the enemy's front-line defenses to generate an optimal assault strategy and predict their remaining forces.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}