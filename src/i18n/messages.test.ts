import { describe, expect, it } from "vitest";
import { messages } from "./messages";

describe("messages", () => {
  it("iki dilde de aynı anahtarlar var ve hiçbiri boş değil", () => {
    const tr = Object.keys(messages.tr).sort();
    const en = Object.keys(messages.en).sort();
    expect(en).toEqual(tr);
    for (const locale of ["tr", "en"] as const) {
      for (const [key, value] of Object.entries(messages[locale])) {
        expect(value.trim(), `${locale}.${key}`).not.toBe("");
      }
    }
  });
});
