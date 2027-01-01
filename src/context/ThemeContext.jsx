import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { THEMES } from "../themes/themes.js";

const STORAGE_KEY = "neuralgram-preferences";
const defaults = {
  theme: "neural-dark",
  fontSize: 100,
  layoutDensity: "compact",
  animationIntensity: "standard",
  animationSpeed: "normal",
  showDiagramLabels: true,
  showExplanations: false,
  nerdMode: false,
  defaultExplanation: "visual",
};

const ThemeContext = createContext(null);

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (!saved || typeof saved !== "object") return defaults;
    return {
      ...defaults,
      ...saved,
      theme: THEMES.some((theme) => theme.id === saved.theme) ? saved.theme : defaults.theme,
      fontSize: Math.min(120, Math.max(90, Number(saved.fontSize) || defaults.fontSize)),
      layoutDensity: ["compact", "comfortable"].includes(saved.layoutDensity) ? saved.layoutDensity : defaults.layoutDensity,
      animationIntensity: ["reduced", "standard", "full"].includes(saved.animationIntensity) ? saved.animationIntensity : defaults.animationIntensity,
      animationSpeed: ["slow", "normal", "fast"].includes(saved.animationSpeed) ? saved.animationSpeed : defaults.animationSpeed,
      showDiagramLabels: typeof saved.showDiagramLabels === "boolean" ? saved.showDiagramLabels : defaults.showDiagramLabels,
      showExplanations: typeof saved.showExplanations === "boolean" ? saved.showExplanations : defaults.showExplanations,
      nerdMode: typeof saved.nerdMode === "boolean" ? saved.nerdMode : defaults.nerdMode,
      defaultExplanation: ["visual", "math"].includes(saved.defaultExplanation) ? saved.defaultExplanation : defaults.defaultExplanation,
    };
  } catch {
    return defaults;
  }
}

export function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(readPreferences);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.animation = settings.animationIntensity;
    document.documentElement.dataset.density = settings.layoutDensity;
    document.documentElement.dataset.nerdMode = settings.nerdMode ? "on" : "off";
    document.documentElement.style.setProperty("--root-font-size", (settings.fontSize * 0.16) + "px");
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Preferences remain active for the current session.
    }
  }, [settings]);

  const updateSetting = (key, value) => setSettings((current) => ({ ...current, [key]: value }));
  const resetSettings = () => setSettings(defaults);
  const value = useMemo(() => ({ settings, updateSetting, resetSettings }), [settings]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeSettings() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemeSettings must be used inside ThemeProvider");
  return context;
}
