"use client";

import { useEffect } from "react";
import { getSetting, setSetting, getAllSettings } from "@/lib/storage";

export function SettingsInitializer() {
  useEffect(() => {
    const loadSettings = async () => {
      if (typeof window === "undefined") return;

      try {
        // Load settings from IndexedDB and apply to CSS variables
        const [fontSize, lineHeight, measureWidth] = await Promise.all([
          getSetting<number>("fontSize"),
          getSetting<number>("lineHeight"),
          getSetting<number>("measureWidth"),
        ]);

        if (typeof fontSize === "number") {
          document.documentElement.style.setProperty("--font-size-base", `${fontSize}px`);
        }
        if (typeof lineHeight === "number") {
          document.documentElement.style.setProperty("--line-height-base", lineHeight.toString());
        }
        if (typeof measureWidth === "number") {
          document.documentElement.style.setProperty("--measure-width", `${measureWidth}ch`);
        }
      } catch (e) {
        console.warn("Failed to load settings:", e);
      }
    };

    loadSettings();
  }, []);

  return null;
}