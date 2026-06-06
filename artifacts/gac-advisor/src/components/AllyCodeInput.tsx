import { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";

const STORAGE_KEY = "gac_ally_code_history";
const MAX_HISTORY = 8;

function loadHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as string[];
  } catch {
    return [];
  }
}

export function saveAllyCode(code: string) {
  if (!code.trim()) return;
  const normalized = code.replace(/[-\s]/g, "").replace(/(\d{3})(\d{3})(\d{3})/, "$1-$2-$3");
  const history = loadHistory().filter((c) => c !== normalized);
  history.unshift(normalized);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(0, MAX_HISTORY)));
}

interface AllyCodeInputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  accentColor?: "primary" | "destructive";
}

export function AllyCodeInput({ value, onChange, placeholder = "123-456-789", className = "", accentColor = "primary" }: AllyCodeInputProps) {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHistory(loadHistory());
  }, [open]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const focusBorder = accentColor === "destructive"
    ? "focus-visible:ring-destructive"
    : "focus-visible:ring-primary";

  const filteredHistory = history.filter((c) =>
    !value || c.toLowerCase().includes(value.replace(/[-\s]/g, ""))
  );

  return (
    <div ref={containerRef} className="relative">
      <Input
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        className={`font-mono bg-background border-border ${focusBorder} ${className}`}
      />
      {open && filteredHistory.length > 0 && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 rounded-md border border-border bg-popover shadow-lg overflow-hidden">
          <div className="px-2 py-1 border-b border-border">
            <span className="text-[9px] font-mono uppercase tracking-[0.15em] text-muted-foreground">Recent</span>
          </div>
          {filteredHistory.map((code) => (
            <button
              key={code}
              type="button"
              className="w-full px-3 py-1.5 text-left font-mono text-sm hover:bg-secondary transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(code);
                setOpen(false);
              }}
            >
              {code}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
