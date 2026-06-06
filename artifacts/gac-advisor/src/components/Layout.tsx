import { Link } from "wouter";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col dark">
      <header className="border-b border-border bg-card/50 backdrop-blur sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary hover:text-primary/80 transition-colors">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            <span className="font-mono font-bold tracking-widest text-lg uppercase">GAC Advisor</span>
          </Link>
          <nav className="flex gap-4 font-mono text-sm uppercase tracking-wider">
            <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">Setup</Link>
            <Link href="/matchup" className="text-muted-foreground hover:text-foreground transition-colors">Analysis</Link>
            <Link href="/attack" className="text-muted-foreground hover:text-foreground transition-colors">Attack Plan</Link>
            <Link href="/counters" className="text-muted-foreground hover:text-foreground transition-colors">Intel</Link>
          </nav>
        </div>
      </header>
      <main className="flex-1 container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}