"use client";

import { Clock, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import { ERROR_VIEW } from "@/lib/assistant-view";
import type { ChatErrorCode } from "@/lib/chat/types";
import { cn } from "@/lib/utils";

interface ErrorBannerProps {
  code: ChatErrorCode;
  onRetry: (() => void) | null;
}

/**
 * Son isteğin hatası. Yoğunluk ve hız sınırı "arıza" değil, bekleme durumudur: saat simgesi ve nötr
 * renkle; gerçek hatalar uyarı simgesi ve hata rengiyle gösterilir.
 */
export function ErrorBanner({ code, onRetry }: ErrorBannerProps) {
  const t = useT();
  const view = ERROR_VIEW[code];
  const waiting = code === "provider_busy" || code === "rate_limited";
  const Icon = waiting ? Clock : TriangleAlert;

  return (
    <div role="alert" className="materialize flex items-start gap-2.5 rounded-card bg-fill p-3 text-footnote">
      <Icon className={cn("mt-0.5 size-4 shrink-0", waiting ? "text-score-mid" : "text-destructive")} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <p>{t(view.messageKey)}</p>
        {view.retry && onRetry && (
          <Button type="button" variant="tinted" size="xs" onClick={onRetry}>
            {t("retry")}
          </Button>
        )}
      </div>
    </div>
  );
}
