"use client";

import { Clock, ExternalLink, MapPin, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { usePlaceAddress } from "@/hooks/use-place-address";
import { useT } from "@/i18n/use-t";
import type { Coordinates } from "@/lib/geo";
import { toSafeWebUrl } from "@/lib/web-url";

interface PlaceInfoProps {
  id: string;
  address: string | null;
  position: Coordinates;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
}

function InfoRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-3 py-2.5">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-tint text-tint-foreground">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-caption text-muted-foreground">{label}</dt>
        <dd className="text-subhead break-words">{children}</dd>
      </div>
    </div>
  );
}

function AddressValue({ id, address, position }: Pick<PlaceInfoProps, "id" | "address" | "position">) {
  const t = useT();
  const result = usePlaceAddress({ id, address, position });
  switch (result.status) {
    case "found":
      return <>{result.address}</>;
    case "loading":
      return (
        <span role="status" className="text-muted-foreground">
          {t("detailAddressLoading")}
        </span>
      );
    case "not_found":
      return (
        <span role="status" className="text-muted-foreground">
          {t("detailAddressNotFound")}
        </span>
      );
    case "error":
      return (
        <span role="status" className="flex flex-wrap items-center gap-2 text-muted-foreground">
          {t("detailAddressError")}
          <Button type="button" variant="tinted" size="xs" onClick={result.retry}>
            {t("retry")}
          </Button>
        </span>
      );
  }
}

/** Adres, açılış saatleri, telefon ve web sitesi; olmayanlar gösterilmez (adres hariç). */
export function PlaceInfo({ id, address, position, openingHours, phone, website }: PlaceInfoProps) {
  const t = useT();
  const web = toSafeWebUrl(website);

  return (
    // Gruplanmış liste: satırlar tek bir dolgu kartında, aralarında ince ayırıcı yerine boşluk ve girinti.
    <dl className="flex flex-col divide-y divide-border/70 rounded-card bg-fill">
      <InfoRow icon={<MapPin className="size-3.5" aria-hidden />} label={t("detailAddress")}>
        <AddressValue id={id} address={address} position={position} />
      </InfoRow>
      {openingHours && (
        <InfoRow icon={<Clock className="size-3.5" aria-hidden />} label={t("detailHours")}>
          {openingHours}
        </InfoRow>
      )}
      {phone && (
        <InfoRow icon={<Phone className="size-3.5" aria-hidden />} label={t("detailPhone")}>
          <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="font-medium text-tint-foreground underline-offset-2 hover:underline">
            {phone}
          </a>
        </InfoRow>
      )}
      {web && (
        <InfoRow icon={<ExternalLink className="size-3.5" aria-hidden />} label={t("detailWebsite")}>
          <a
            href={web.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t("detailWebsiteOpen", { host: web.host })}
            className="font-medium text-tint-foreground underline-offset-2 hover:underline"
          >
            {web.host}
          </a>
        </InfoRow>
      )}
    </dl>
  );
}
