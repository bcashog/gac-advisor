import { Progress } from '@/components/ui/progress';

interface WinProbabilityProps {
  probability: number;
}

export function WinProbability({ probability }: WinProbabilityProps) {
  let colorClass = 'bg-destructive';
  if (probability >= 65) {
    colorClass = 'bg-green-500';
  } else if (probability >= 40) {
    colorClass = 'bg-yellow-500';
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
        <span className="text-sm font-mono text-muted-foreground uppercase tracking-wider">Projected Outcome</span>
        <span className="text-2xl font-mono font-bold">{probability.toFixed(1)}%</span>
      </div>
      <div className="relative h-2 w-full bg-secondary overflow-hidden rounded-sm">
        <div 
          className={`absolute top-0 left-0 h-full ${colorClass} transition-all duration-1000 ease-out`}
          style={{ width: `${probability}%` }}
        />
      </div>
    </div>
  );
}