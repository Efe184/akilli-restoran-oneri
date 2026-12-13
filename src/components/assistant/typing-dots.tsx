import { cn } from "@/lib/utils";

/** Üç noktalı yazma göstergesi. Hareket azaltılmışsa noktalar durur (yalnızca biçim kalır). */
export function TypingDots({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-center gap-0.5 align-middle", className)}>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1.5 animate-pulse rounded-full bg-current opacity-60 motion-reduce:animate-none"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </span>
  );
}
