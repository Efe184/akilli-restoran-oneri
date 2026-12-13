"use client";

import { ArrowUp, Square } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useExpandSheet } from "@/components/panel/sheet-expand";
import { useT } from "@/i18n/use-t";
import { shouldShowCounter } from "@/lib/assistant-view";
import { CHAT_LIMITS } from "@/lib/chat/types";
import { cn } from "@/lib/utils";

interface ComposerProps {
  /** Yanıt bekleniyor ya da akıyor: gönder düğmesi "Durdur" olur. */
  busy: boolean;
  /** Gönderme kapalıysa nedeni (ör. henüz mekan listesi yok); açıkken `null`. */
  disabledReason: string | null;
  onSend: (text: string) => void;
  onStop: () => void;
}

const MAX = CHAT_LIMITS.maxMessageChars;

/**
 * Giriş alanı: çok satırlı, içeriğe göre uzar. Enter gönderir, Shift+Enter satır atlar; IME bileşimi
 * sırasında Enter göndermez. Gönderince odak alanda kalır. Alt panelde odaklanınca panel büyür.
 */
export function Composer({ busy, disabledReason, onSend, onStop }: ComposerProps) {
  const t = useT();
  const expandSheet = useExpandSheet();
  const [text, setText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const hintId = useId();
  const counterId = useId();
  const canSend = !busy && disabledReason === null && text.trim() !== "";
  const showCounter = shouldShowCounter(text.length, MAX);

  const submit = () => {
    if (!canSend) return;
    onSend(text);
    setText("");
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <div className="flex flex-col gap-1.5">
      {disabledReason && (
        <p id={hintId} className="px-1 text-caption text-muted-foreground">
          {disabledReason}
        </p>
      )}
      <div className="flex items-end gap-2 rounded-[1.375rem] bg-card/80 p-1.5 pl-3.5 shadow-raised focus-within:ring-3 focus-within:ring-ring/50 dark:bg-fill-strong">
        <textarea
          ref={inputRef}
          value={text}
          rows={1}
          maxLength={MAX}
          disabled={disabledReason !== null}
          aria-label={t("chatInputLabel")}
          aria-describedby={[disabledReason ? hintId : "", showCounter ? counterId : ""].filter(Boolean).join(" ") || undefined}
          placeholder={t("chatInputPlaceholder")}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={expandSheet}
          className="max-h-32 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-body outline-none [field-sizing:content] placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={t("chatStop")}
            title={t("chatStop")}
            className="pressable flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground text-background outline-none focus-visible:ring-3 focus-visible:ring-ring/60 max-md:size-9"
          >
            <Square className="size-3.5 fill-current" aria-hidden />
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={!canSend}
            aria-label={t("chatSend")}
            title={t("chatSend")}
            className="pressable flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/60 disabled:bg-fill-strong disabled:text-muted-foreground max-md:size-9"
          >
            <ArrowUp className="size-4.5" aria-hidden />
          </button>
        )}
      </div>
      {showCounter && (
        <p
          id={counterId}
          className={cn("px-1 text-right text-caption tabular-nums", text.length >= MAX ? "text-destructive" : "text-muted-foreground")}
        >
          {t("chatCharCount", { count: text.length, max: MAX })}
        </p>
      )}
    </div>
  );
}
