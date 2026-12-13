"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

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
}

/** Seçeneklerden birinin basılı olduğu düğme grubu (tema ve dil seçimi için). */
export function OptionGroup<V extends string>({ label, options, value, onChange }: OptionGroupProps<V>) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5">
      {options.map((option) => (
        <Button
          key={option.value}
          type="button"
          size="icon-sm"
          variant={option.value === value ? "default" : "ghost"}
          aria-label={option.label}
          title={option.label}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="w-auto min-w-7 px-1.5 text-xs font-semibold"
        >
          {option.content}
        </Button>
      ))}
    </div>
  );
}
