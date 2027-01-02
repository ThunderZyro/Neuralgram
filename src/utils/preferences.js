import { THEMES } from "../themes/themes.js";

export const DEFAULT_PREFERENCES = Object.freeze({
  theme: "neural-dark",
  fontSize: 100,
  layoutDensity: "compact",
  contentWidth: "standard",
  contrastMode: "standard",
  animationIntensity: "standard",
  animationSpeed: "normal",
  motionStyle: "fade",
  pageTransitions: true,
  hoverEffects: true,
  ambientMotion: true,
  showDiagramLabels: true,
  showExplanations: false,
  nerdMode: false,
  defaultExplanation: "visual",
});

const isBooleanOrDefault = (value, fallback) =>
  typeof value === "boolean" ? value : fallback;

export function normalizePreferences(saved) {
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) {
    return { ...DEFAULT_PREFERENCES };
  }

  const fontSize = saved.fontSize == null || saved.fontSize === "" ? Number.NaN : Number(saved.fontSize);
  return {
    ...DEFAULT_PREFERENCES,
    theme: THEMES.some((theme) => theme.id === saved.theme)
      ? saved.theme
      : DEFAULT_PREFERENCES.theme,
    fontSize: Number.isFinite(fontSize)
      ? Math.min(120, Math.max(90, fontSize))
      : DEFAULT_PREFERENCES.fontSize,
    layoutDensity: ["compact", "comfortable"].includes(saved.layoutDensity)
      ? saved.layoutDensity
      : DEFAULT_PREFERENCES.layoutDensity,
    contentWidth: ["standard", "wide"].includes(saved.contentWidth)
      ? saved.contentWidth
      : DEFAULT_PREFERENCES.contentWidth,
    contrastMode: ["standard", "high"].includes(saved.contrastMode)
      ? saved.contrastMode
      : DEFAULT_PREFERENCES.contrastMode,
    animationIntensity: ["reduced", "standard", "full"].includes(saved.animationIntensity)
      ? saved.animationIntensity
      : DEFAULT_PREFERENCES.animationIntensity,
    animationSpeed: ["slow", "normal", "fast"].includes(saved.animationSpeed)
      ? saved.animationSpeed
      : DEFAULT_PREFERENCES.animationSpeed,
    motionStyle: ["fade", "slide", "scale", "spring"].includes(saved.motionStyle)
      ? saved.motionStyle
      : DEFAULT_PREFERENCES.motionStyle,
    pageTransitions: isBooleanOrDefault(saved.pageTransitions, DEFAULT_PREFERENCES.pageTransitions),
    hoverEffects: isBooleanOrDefault(saved.hoverEffects, DEFAULT_PREFERENCES.hoverEffects),
    ambientMotion: isBooleanOrDefault(saved.ambientMotion, DEFAULT_PREFERENCES.ambientMotion),
    showDiagramLabels: isBooleanOrDefault(saved.showDiagramLabels, DEFAULT_PREFERENCES.showDiagramLabels),
    showExplanations: isBooleanOrDefault(saved.showExplanations, DEFAULT_PREFERENCES.showExplanations),
    nerdMode: isBooleanOrDefault(saved.nerdMode, DEFAULT_PREFERENCES.nerdMode),
    defaultExplanation: ["visual", "math"].includes(saved.defaultExplanation)
      ? saved.defaultExplanation
      : DEFAULT_PREFERENCES.defaultExplanation,
  };
}
