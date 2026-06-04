import { cn } from "@/lib/utils";

interface CharPortraitProps {
  imageUrl: string | null | undefined;
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  rounded?: boolean;
}

const sizeMap = {
  xs: "w-6 h-6 text-[6px]",
  sm: "w-8 h-8 text-[7px]",
  md: "w-10 h-10 text-[8px]",
  lg: "w-14 h-14 text-xs",
};

export function CharPortrait({ imageUrl, name, size = "sm", className, rounded = false }: CharPortraitProps) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-secondary border border-primary/20 flex items-center justify-center shrink-0",
        rounded ? "rounded-full" : "rounded",
        sizeMap[size],
        className
      )}
      title={name}
    >
      <span className="text-muted-foreground font-mono select-none leading-none">{initials}</span>
      {imageUrl && (
        <img
          src={imageUrl}
          alt={name}
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      )}
    </div>
  );
}

/** Renders a horizontal strip of small portraits for a list of characters */
export function TeamPortraitStrip({
  characterIds,
  charMap,
  max = 6,
}: {
  characterIds: string[];
  charMap: Map<string, { name: string; imageUrl: string | null }>;
  max?: number;
}) {
  const shown = characterIds.slice(0, max);
  const extra = characterIds.length - shown.length;
  return (
    <div className="flex items-center gap-0.5">
      {shown.map((id, i) => {
        const c = charMap.get(id);
        return (
          <CharPortrait
            key={id}
            imageUrl={c?.imageUrl ?? null}
            name={c?.name ?? id}
            size="xs"
            className={i === 0 ? "border-primary/50" : undefined}
          />
        );
      })}
      {extra > 0 && (
        <span className="text-[8px] text-muted-foreground font-mono ml-0.5">+{extra}</span>
      )}
    </div>
  );
}
