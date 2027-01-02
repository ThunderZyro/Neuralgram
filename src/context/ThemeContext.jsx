import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { normalizePreferences, DEFAULT_PREFERENCES } from "../utils/preferences.js";

const STORAGE_KEY = "neuralgram-preferences";
const ThemeContext = createContext(null);

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    return normalizePreferences(saved);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(readPreferences);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.animation = settings.animationIntensity;
    root.dataset.animationSpeed = settings.animationSpeed;
    root.dataset.motionStyle = settings.motionStyle;
    root.dataset.pageTransitions = settings.pageTransitions ? "on" : "off";
    root.dataset.hoverEffects = settings.hoverEffects ? "on" : "off";
    root.dataset.ambientMotion = settings.ambientMotion ? "on" : "off";
    root.dataset.density = settings.layoutDensity;
    root.dataset.contentWidth = settings.contentWidth;
    root.dataset.contrast = settings.contrastMode;
    root.dataset.nerdMode = settings.nerdMode ? "on" : "off";
    root.style.setProperty("--root-font-size", (settings.fontSize * 0.16) + "px");
    root.style.setProperty(
      "--content-width",
      settings.contentWidth === "wide" ? "1440px" : "1180px"
    );
    root.style.setProperty(
      "--motion-duration",
      settings.animationSpeed === "slow" ? "360ms" :
        settings.animationSpeed === "fast" ? "120ms" : "220ms"
    );

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Preferences remain active for the current session.
    }
  }, [settings]);

  const updateSetting = (key, value) => setSettings((current) => ({ ...current, [key]: value }));
  const resetSettings = () => setSettings({ ...DEFAULT_PREFERENCES });
  const value = useMemo(() => ({ settings, updateSetting, resetSettings }), [settings]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeSettings() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemeSettings must be used inside ThemeProvider");
  return context;
}
