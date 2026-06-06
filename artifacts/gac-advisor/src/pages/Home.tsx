import { useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useGacStore } from '@/store/gac-store';
import { ThrawnCommentary } from '@/components/ThrawnCommentary';
import { SystemStatus } from '@/components/SystemStatus';

export default function Home() {
  const [_, setLocation] = useLocation();
  const { myAllyCode, opponentAllyCode, format, setMyAllyCode, setOpponentAllyCode, setFormat } = useGacStore();

  const handleAnalyze = () => {
    if (myAllyCode && opponentAllyCode) {
      setLocation('/matchup');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="text-center space-y-2 mb-12">
        <h1 className="text-4xl font-mono font-bold tracking-tight text-primary uppercase">Tactical Command</h1>
        <p className="text-muted-foreground font-mono">Initialize Grand Arena Championship Analysis</p>
      </div>

      <ThrawnCommentary 
        text="To defeat an enemy, you must know them. Not simply their battle tactics, but their history, philosophy, art. Enter the coordinates of your adversary, and we shall dismantle their strategy." 
      />

      <SystemStatus />

      <Card className="border-primary/20 shadow-[0_0_20px_rgba(0,150,255,0.1)]">
        <CardHeader>
          <CardTitle className="font-mono uppercase tracking-wider text-sm text-primary">Matchup Parameters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Your Ally Code</Label>
              <Input 
                placeholder="123-456-789" 
                value={myAllyCode} 
                onChange={(e) => setMyAllyCode(e.target.value)}
                className="font-mono bg-background border-border focus-visible:ring-primary"
              />
            </div>
            <div className="space-y-2">
              <Label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Target Ally Code</Label>
              <Input 
                placeholder="987-654-321" 
                value={opponentAllyCode} 
                onChange={(e) => setOpponentAllyCode(e.target.value)}
                className="font-mono bg-background border-border focus-visible:ring-destructive"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Combat Format</Label>
            <Select value={format} onValueChange={(v: '3v3' | '5v5') => setFormat(v)}>
              <SelectTrigger className="font-mono">
                <SelectValue placeholder="Select format" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3v3" className="font-mono">3v3 Squads</SelectItem>
                <SelectItem value="5v5" className="font-mono">5v5 Squads</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
        <CardFooter>
          <Button 
            className="w-full font-mono uppercase tracking-widest bg-primary hover:bg-primary/90 text-primary-foreground" 
            onClick={handleAnalyze}
            disabled={!myAllyCode || !opponentAllyCode}
          >
            Commence Analysis
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}