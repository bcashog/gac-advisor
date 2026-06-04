import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import type { PlayerProfile } from "@workspace/api-client-react";

interface PlayerCardProps {
  profile?: PlayerProfile;
  isLoading: boolean;
  label: string;
}

export function PlayerCard({ profile, isLoading, label }: PlayerCardProps) {
  if (isLoading || !profile) {
    return (
      <Card className="border-primary/20 bg-background/50 backdrop-blur">
        <CardContent className="p-4 flex items-center gap-4">
          <Skeleton className="h-16 w-16 rounded-full bg-primary/10" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-24 bg-primary/10" />
            <Skeleton className="h-4 w-32 bg-primary/10" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const formatGp = (gp: number) => {
    return (gp / 1000000).toFixed(2) + "M";
  };

  return (
    <Card className="border-primary/20 bg-background/50 backdrop-blur">
      <CardContent className="p-4 flex items-center gap-4">
        {profile.portrait_image ? (
          <img src={profile.portrait_image} alt={profile.name} className="h-16 w-16 rounded-full border border-primary/50" />
        ) : (
          <div className="h-16 w-16 rounded-full border border-primary/50 bg-secondary flex items-center justify-center text-primary font-mono text-xl">
            {profile.name.charAt(0)}
          </div>
        )}
        <div className="space-y-1">
          <div className="text-xs font-mono uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-bold text-lg">{profile.name}</div>
          <div className="flex gap-2 text-sm text-muted-foreground">
            <Badge variant="outline" className="font-mono text-xs">{formatGp(profile.galactic_power)} GP</Badge>
            <Badge variant="outline" className="font-mono text-xs">{profile.characters.length} Units</Badge>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}