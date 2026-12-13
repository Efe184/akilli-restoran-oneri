"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface Option<V extends string> {
  value: V;
  /** Erişilebilir ad; görünen içerik yalnızca simge ya da kısaltma olabilir. */
  label: string;
  content: ReactNode;
}

interface OptionGroupProps<V extends string> {
  label: string;
  options: readonly Option<V>[];
  value: V;
  onChange: (value: V) => void;
  className?: string;
}

/**
 * Seçeneklerden birinin basılı olduğu düğme grubu (tema ve dil seçimi için). Dar ekranda her düğme
 * 44px; seçili olan vurgu renginin hafif tonuyla dolar.
 */
export function OptionGroup<V extends string>({ label, options, value, onChange, className }: OptionGroupProps<V>) {
  return (
    <div role="group" aria-label={label} className={cn("flex items-center gap-0.5 max-md:flex-col", className)}>
      {options.map((option) => {
        const pressed = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-label={option.label}
            title={option.label}
            aria-pressed={pressed}
            onClick={() => onChange(option.value)}
            className={cn(
              "pressable inline-flex size-9 items-center justify-center rounded-control text-caption font-bold tracking-wide outline-none max-md:size-11",
              "focus-visible:ring-3 focus-visible:ring-ring/60 [&_svg]:size-[1.125rem]",
              pressed ? "bg-card text-primary shadow-raised dark:bg-[#3a3a3c]" : "text-foreground/75 hover:bg-fill hover:text-foreground active:bg-fill-strong",
            )}
          >
            {option.content}
          </button>
        );
      })}
    </div>
  );
}
