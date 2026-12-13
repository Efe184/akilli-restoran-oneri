"use client";

import { LoaderCircle, MessageCircleOff, WifiOff } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";

function Centered({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className="materialize flex flex-col items-center gap-3 px-4 py-10 text-center text-subhead text-muted-foreground">
      <span className="flex size-14 items-center justify-center rounded-full bg-fill text-foreground/70 [&_svg]:size-6">{icon}</span>
      {children}
    </div>
  );
}

/** Asistanın açık olup olmadığı henüz bilinmiyor: kontrol sürüyor ya da başarısız oldu. */
export function CheckingView({ failed, onRetry }: { failed: boolean; onRetry: () => void }) {
  const t = useT();
  if (!failed) {
    return (
      <Centered icon={<LoaderCircle className="animate-spin" aria-hidden />}>
        <p>{t("chatChecking")}</p>
      </Centered>
    );
  }
  return (
    <Centered icon={<WifiOff aria-hidden />}>
      <p className="max-w-72">{t("chatCheckFailed")}</p>
      <Button type="button" variant="tinted" onClick={onRetry}>
        {t("retry")}
      </Button>
    </Centered>
  );
}

/** Asistan yapılandırılmamış: sakin bir açıklama; uygulamanın geri kalanı çalışıyor. */
export function DisabledView() {
  const t = useT();
  return (
    <Centered icon={<MessageCircleOff aria-hidden />}>
      <p className="text-headline text-foreground">{t("chatDisabledTitle")}</p>
      <p className="max-w-72">{t("chatDisabled")}</p>
      <p className="max-w-72 text-caption">{t("chatDisabledDev")}</p>
    </Centered>
  );
}
