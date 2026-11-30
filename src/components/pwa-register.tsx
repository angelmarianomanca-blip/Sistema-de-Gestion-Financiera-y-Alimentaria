"use client";

import { useEffect } from "react";
import { getStoredDarkMode, getStoredPalette } from "@/lib/themes";

export function PwaRegister() {
  useEffect(() => {
    const isDark = getStoredDarkMode();
    const palette = getStoredPalette();
    document.documentElement.classList.toggle("dark", isDark);
    if (palette === "bosque") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", palette);
    }

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Silencioso en entornos sin soporte SW
      });
    }
  }, []);
  return null;
}
