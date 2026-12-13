"use client";

import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useT } from "@/i18n/use-t";
import { isNearBottom } from "@/lib/assistant-view";

interface MessageListProps {
  /** Akış sürüyor: ekran okuyucu parça parça değil, yanıt bitince duyursun diye `aria-busy`. */
  busy: boolean;
  children: ReactNode;
}

/**
 * Kaydırılan mesaj alanı. Yeni içerik gelince en alta yapışır; kullanıcı yukarı kaydırdıysa onu
 * zorla aşağı çekmez, "en alta in" düğmesi gösterir.
 */
export function MessageList({ busy, children }: MessageListProps) {
  const t = useT();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [atBottom, setAtBottom] = useState(true);

  // İçerik ya da alan boyutu değişince (yeni parça, yeni mesaj, temizleme, panel yüksekliği):
  // en alttaysak aşağıda kal; "en alta in" düğmesinin görünürlüğünü de yeniden hesapla.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const content = contentRef.current;
    if (!scroller || !content) return;
    const observer = new ResizeObserver(() => {
      if (stick.current) scroller.scrollTop = scroller.scrollHeight;
      setAtBottom(isNearBottom(scroller));
    });
    observer.observe(content);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, []);

  const handleScroll = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const near = isNearBottom(scroller);
    stick.current = near;
    setAtBottom(near);
  };

  const jumpToBottom = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    stick.current = true;
    scroller.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
  };

  return (
    <div className="relative min-h-0 flex-1">
      {/* İçerik alt boşluğu kapsayıcıda; kaydırıcının kendi alt panel payı sıfırlanır. */}
      <div
        ref={scrollerRef}
        onScroll={handleScroll}
        role="log"
        aria-label={t("chatLogLabel")}
        aria-busy={busy}
        tabIndex={0}
        className="scroll-edge absolute inset-0 overflow-y-auto px-(--inset) pt-2 outline-none [--sheet-hidden:0px] focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:ring-inset"
      >
        <div ref={contentRef}>{children}</div>
      </div>
      {!atBottom && (
        <button
          type="button"
          onClick={jumpToBottom}
          aria-label={t("chatScrollToBottom")}
          title={t("chatScrollToBottom")}
          className="material-regular materialize-fast pressable absolute bottom-2 left-1/2 flex size-9 -translate-x-1/2 items-center justify-center rounded-full text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/60 max-md:size-11"
        >
          <ArrowDown className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}
