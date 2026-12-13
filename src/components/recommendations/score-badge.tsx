import { cn } from "@/lib/utils";

/** Yüksek puan yeşil, orta sarı, düşük nötr; hepsi kendi renginin hafif tonu üstünde koyu yazı. */
export function scoreTone(score: number): string {
  if (score >= 75) return "bg-score-high/14 text-score-high";
  if (score >= 50) return "bg-score-mid/16 text-score-mid";
  return "bg-fill text-muted-foreground";
}

/** Uygunluk puanı rozeti. Renk tek başına anlam taşımaz: sayı her zaman yazılır. */
export function ScoreBadge({ score, label, className }: { score: number; label: string; className?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-headline font-bold tabular-nums",
        scoreTone(score),
        className,
      )}
    >
      {score}
    </span>
  );
}
