import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetPlayerHistory } from "@workspace/api-client-react";

interface PlayerHistoryCardProps {
  allyCode: string;
}

export function PlayerHistoryCard({ allyCode }: PlayerHistoryCardProps) {
  const { data: history, isLoading } = useGetPlayerHistory(allyCode, { query: { enabled: !!allyCode } });

  if (isLoading) {
    return (
      <Card className="border-primary/20 bg-background/50">
        <CardHeader>
          <CardTitle className="font-mono uppercase text-sm text-primary">Recent Combat Log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Skeleton className="h-10 w-full bg-secondary/50" />
          <Skeleton className="h-10 w-full bg-secondary/50" />
        </CardContent>
      </Card>
    );
  }

  if (!history || history.length === 0) {
    return null;
  }

  return (
    <Card className="border-primary/20 bg-background/50">
      <CardHeader>
        <CardTitle className="font-mono uppercase text-sm text-primary">Recent Combat Log</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {history.slice(0, 3).map((round, idx) => (
            <div key={idx} className="flex justify-between items-center p-2 rounded bg-secondary/30 border border-border text-xs font-mono">
              <span className="truncate pr-2">{round.opponent_name}</span>
              <Badge variant={round.result === 'win' ? 'default' : round.result === 'loss' ? 'destructive' : 'outline'} className="uppercase text-[10px]">
                {round.result}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}