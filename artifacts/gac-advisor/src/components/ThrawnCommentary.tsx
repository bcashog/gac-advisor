import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface ThrawnCommentaryProps {
  text?: string;
  isLoading?: boolean;
}

export function ThrawnCommentary({ text, isLoading }: ThrawnCommentaryProps) {
  const [displayedText, setDisplayedText] = useState('');
  
  useEffect(() => {
    if (isLoading || !text) {
      setDisplayedText('');
      return;
    }
    
    setDisplayedText('');
    let i = 0;
    const intervalId = setInterval(() => {
      setDisplayedText(text.slice(0, i + 1));
      i++;
      if (i === text.length) {
        clearInterval(intervalId);
      }
    }, 30);
    
    return () => clearInterval(intervalId);
  }, [text, isLoading]);

  return (
    <Card className="flex items-start gap-4 p-4 border-primary/20 bg-background/50 backdrop-blur">
      <div className="relative shrink-0">
        <div className="w-16 h-16 rounded-md overflow-hidden border-2 border-primary/50">
          <img 
            src="https://game-assets.swgoh.gg/textures/tex.charportrait_grandadmiralthrawn.png" 
            alt="Grand Admiral Thrawn"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-primary rounded-full animate-pulse shadow-[0_0_10px_rgba(0,150,255,0.8)]" />
      </div>
      <div className="flex-1 min-h-[4rem] flex flex-col justify-center">
        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-4 w-[90%] bg-primary/10" />
            <Skeleton className="h-4 w-[75%] bg-primary/10" />
            <div className="text-xs text-primary/70 animate-pulse font-mono mt-2">
              ANALYZING TACTICAL DATA...
            </div>
          </div>
        ) : (
          <div>
            <p className="text-sm font-serif leading-relaxed text-foreground/90">
              "{displayedText}"
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}