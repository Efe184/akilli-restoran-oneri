"use client";

import { createContext, useContext } from "react";

/**
 * Panel içinden "beni büyüt" isteği (ör. asistanın giriş alanına odaklanınca). Alt panel bunu sağlar;
 * masaüstünde sağlayıcı olmadığı için varsayılan hiçbir şey yapmaz.
 */
export const SheetExpandContext = createContext<() => void>(() => undefined);

export function useExpandSheet(): () => void {
  return useContext(SheetExpandContext);
}
