import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_PREFERENCES, normalizePreferences } from "../src/utils/preferences.js";

test("returns fresh defaults for missing or malformed saved preferences", () => {
  const first = normalizePreferences(null);
  const second = normalizePreferences([]);
  assert.deepEqual(first, DEFAULT_PREFERENCES);
  assert.deepEqual(second, DEFAULT_PREFERENCES);
  assert.notEqual(first, DEFAULT_PREFERENCES);
});

test("migrates older preference objects while preserving their supported values", () => {
  const result = normalizePreferences({
    theme: "deep-ocean",
    fontSize: 115,
    layoutDensity: "comfortable",
    animationIntensity: "reduced",
    animationSpeed: "slow",
    showDiagramLabels: false,
    showExplanations: true,
    nerdMode: true,
    defaultExplanation: "math",
  });

  assert.equal(result.theme, "deep-ocean");
  assert.equal(result.fontSize, 115);
  assert.equal(result.layoutDensity, "comfortable");
  assert.equal(result.animationIntensity, "reduced");
  assert.equal(result.animationSpeed, "slow");
  assert.equal(result.showDiagramLabels, false);
  assert.equal(result.showExplanations, true);
  assert.equal(result.nerdMode, true);
  assert.equal(result.defaultExplanation, "math");
  assert.equal(result.contentWidth, "standard");
  assert.equal(result.pageTransitions, true);
  assert.equal(result.motionStyle, "fade");
});

test("accepts the new layout, contrast, and motion controls", () => {
  const result = normalizePreferences({
    contentWidth: "wide",
    contrastMode: "high",
    motionStyle: "spring",
    pageTransitions: false,
    hoverEffects: false,
    ambientMotion: false,
  });

  assert.equal(result.contentWidth, "wide");
  assert.equal(result.contrastMode, "high");
  assert.equal(result.motionStyle, "spring");
  assert.equal(result.pageTransitions, false);
  assert.equal(result.hoverEffects, false);
  assert.equal(result.ambientMotion, false);
});

test("normalizes unsupported values and invalid boolean preferences safely", () => {
  const result = normalizePreferences({
    theme: "missing-theme",
    fontSize: 999,
    layoutDensity: "dense",
    contentWidth: "ultra",
    contrastMode: "maximum",
    animationIntensity: "cinematic",
    animationSpeed: "instant",
    motionStyle: "teleport",
    pageTransitions: "yes",
    hoverEffects: 1,
    ambientMotion: null,
    defaultExplanation: "code",
    extraInjectedPreference: true,
  });

  assert.equal(result.theme, DEFAULT_PREFERENCES.theme);
  assert.equal(result.fontSize, 120);
  assert.equal(result.layoutDensity, "compact");
  assert.equal(result.contentWidth, "standard");
  assert.equal(result.contrastMode, "standard");
  assert.equal(result.animationIntensity, "standard");
  assert.equal(result.animationSpeed, "normal");
  assert.equal(result.motionStyle, "fade");
  assert.equal(result.pageTransitions, true);
  assert.equal(result.hoverEffects, true);
  assert.equal(result.ambientMotion, true);
  assert.equal(result.defaultExplanation, "visual");
  assert.equal("extraInjectedPreference" in result, false);
});

test("clamps text size at the lower bound and defaults non-numeric values", () => {
  assert.equal(normalizePreferences({ fontSize: 10 }).fontSize, 90);
  assert.equal(normalizePreferences({ fontSize: "large" }).fontSize, 100);
});
