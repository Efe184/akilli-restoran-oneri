"use client";

import { useT } from "@/i18n/use-t";

/** Kullanıcının mesajı: sağa yaslı, vurgu renginde balon (Mesajlar uygulamasındaki gibi). */
export function UserMessage({ content }: { content: string }) {
  const t = useT();
  return (
    <li className="flex max-w-[85%] self-end">
      <p className="rounded-[1.125rem] rounded-br-md bg-primary px-3.5 py-2 text-subhead break-words whitespace-pre-wrap text-primary-foreground">
        <span className="sr-only">{t("chatYou")}: </span>
        {content}
      </p>
    </li>
  );
}
