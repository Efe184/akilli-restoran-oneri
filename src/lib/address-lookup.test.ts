import { describe, expect, it } from "vitest";
import { parseAddressBody } from "./address-lookup";

describe("parseAddressBody", () => {
  it("adresi döner", () => {
    expect(parseAddressBody({ address: "Atatürk Cd. 5" })).toEqual({ ok: true, address: "Atatürk Cd. 5" });
  });
  it("null ve boş adresi 'bulunamadı' sayar", () => {
    expect(parseAddressBody({ address: null })).toEqual({ ok: true, address: null });
    expect(parseAddressBody({ address: "  " })).toEqual({ ok: true, address: null });
  });
  it("beklenmeyen gövdeleri hata sayar", () => {
    expect(parseAddressBody({ error: "x" })).toEqual({ ok: false });
    expect(parseAddressBody({ address: 5 })).toEqual({ ok: false });
    expect(parseAddressBody(null)).toEqual({ ok: false });
    expect(parseAddressBody("x")).toEqual({ ok: false });
  });
});
