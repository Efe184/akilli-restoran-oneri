"use client";

import { Badge } from "@/components/ui/badge";
import { reasonMessageKey } from "@/i18n/keys";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";
import { buildBreakdownRows, type BreakdownKey } from "@/lib/score-breakdown";
import type { ScoredPlace } from "@/lib/scoring";

const NAME_KEY: Record<BreakdownKey, MessageKey> = {
  category: "breakdown_category",
  distance: "breakdown_distance",
  price: "breakdown_price",
  history: "breakdown_history",
};

/** Dört puan bileşeni (ad, ağırlık, alınan puan) ve "neden önerildi" etiketleri. */
export function ScoreBreakdown({ scored }: { scored: ScoredPlace }) {
  const t = useT();
  const rows = buildBreakdownRows(scored.breakdown);

  return (
    <>
      <section aria-labelledby="detail-score" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="detail-score" className="text-sm font-semibold">
            {t("detailScoreTitle")}
          </h3>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            {t("detailScoreTotal", { score: scored.score })}
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {rows.map((row) => {
            const name = t(NAME_KEY[row.key]);
            const value = t("breakdownValue", { points: row.points, max: row.weight });
            return (
              <li key={row.key} className="flex flex-col gap-1">
                <div className="flex justify-between text-xs">
                  <span>{name}</span>
                  <span className="text-muted-foreground tabular-nums">{value}</span>
                </div>
                <div
                  role="progressbar"
                  aria-label={t("breakdownBar", { name, points: row.points, max: row.weight })}
                  aria-valuemin={0}
                  aria-valuemax={row.weight}
                  aria-valuenow={row.points}
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                >
                  <div className="h-full rounded-full bg-primary" style={{ width: `${row.ratio * 100}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="detail-reasons" className="flex flex-col gap-2">
        <h3 id="detail-reasons" className="text-sm font-semibold">
          {t("detailReasonsTitle")}
        </h3>
        {scored.reasons.length > 0 ? (
          <ul className="flex flex-wrap gap-1">
            {scored.reasons.map((reason) => (
              <li key={reason}>
                <Badge variant="outline" className="h-auto py-0.5 font-normal">
                  {t(reasonMessageKey(reason))}
                </Badge>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">{t("detailNoReasons")}</p>
        )}
      </section>
    </>
  );
}
