import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetCounters } from "@workspace/api-client-react";

interface CountersCardProps {
  format: '3v3' | '5v5';
}

export function CountersCard({ format }: CountersCardProps) {
  const { data: counters, isLoading } = useGetCounters({ format }, { query: { enabled: !!format } });

  if (isLoading) {
    return (
      <Card className="border-primary/20 bg-background/50">
        <CardHeader>
          <CardTitle className="font-mono uppercase text-sm text-primary">Global Counter Intelligence</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-8 w-full bg-secondary/50" />
          <Skeleton className="h-8 w-full bg-secondary/50" />
        </CardContent>
      </Card>
    );
  }

  if (!counters || counters.length === 0) {
    return null;
  }

  return (
    <Card className="border-primary/20 bg-background/50 h-full">
      <CardHeader>
        <CardTitle className="font-mono uppercase text-sm text-primary">Global Counter Intelligence</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 overflow-y-auto max-h-64">
          {counters.slice(0, 5).map((counter, idx) => (
            <div key={idx} className="flex flex-col p-2 rounded bg-secondary/30 border border-border text-xs font-mono">
              <div className="flex justify-between mb-1">
                <span className="text-destructive font-bold">{counter.defense_leader || 'Unknown'} Lead</span>
                <span className={counter.win_rate > 70 ? 'text-green-500' : 'text-yellow-500'}>
                  {(counter.win_rate * 100).toFixed(1)}% WR
                </span>
              </div>
              <div className="text-primary truncate">Counter: {counter.offense_leader || counter.offense_team[0]} Lead</div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}