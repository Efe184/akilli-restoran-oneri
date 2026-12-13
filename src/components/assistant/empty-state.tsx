"use client";

import { Sparkles } from "lucide-react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";

const SUGGESTIONS: readonly MessageKey[] = ["chatSuggestion1", "chatSuggestion2", "chatSuggestion3", "chatSuggestion4"];

interface EmptyStateProps {
  onPick: (text: string) => void;
  disabled: boolean;
}

/** Sohbet boşken: kısa karşılama ve dokununca gönderilen örnek sorular. */
export function EmptyState({ onPick, disabled }: EmptyStateProps) {
  const t = useT();
  return (
    <div className="materialize flex flex-col gap-4 pt-2">
      <div className="flex flex-col items-start gap-2">
        <span className="flex size-10 items-center justify-center rounded-full bg-tint text-tint-foreground">
          <Sparkles className="size-5" aria-hidden />
        </span>
        <h3 className="text-headline">{t("chatIntroTitle")}</h3>
        <p className="text-subhead text-muted-foreground">{t("chatIntro")}</p>
      </div>
      <section aria-label={t("chatSuggestionsLabel")} className="flex flex-col items-start gap-2">
        {SUGGESTIONS.map((key) => (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onPick(t(key))}
            className="pressable rounded-[1.125rem] bg-tint px-3.5 py-2 text-left text-footnote font-medium text-tint-foreground outline-none hover:bg-primary/20 focus-visible:ring-3 focus-visible:ring-ring/60 disabled:opacity-45 max-md:min-h-11"
          >
            {t(key)}
          </button>
        ))}
      </section>
    </div>
  );
}
