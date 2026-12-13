"use client";

import { OptionGroup } from "@/components/option-group";
import { LOCALES } from "@/i18n/messages";
import { useLocale, useT } from "@/i18n/use-t";
import { useSettingsStore } from "@/stores/settings-store";

export function LocaleSwitcher() {
  const t = useT();
  const locale = useLocale();
  const setLocale = useSettingsStore((s) => s.setLocale);
  const options = LOCALES.map((value) => ({
    value,
    label: t(`language_${value}`),
    content: value.toUpperCase(),
  }));

  return <OptionGroup label={t("languageGroup")} options={options} value={locale} onChange={setLocale} />;
}
