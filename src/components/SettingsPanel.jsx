import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Settings, Volume2, X } from "lucide-react";
import { THEMES } from "../themes/themes.js";
import { useThemeSettings } from "../context/ThemeContext.jsx";

export default function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const { settings, updateSetting, resetSettings } = useThemeSettings();

  return (
    <div className="settings-dock">
      <AnimatePresence>
        {open && (
          <motion.aside
            className="settings-panel"
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            aria-label="Neuralgram settings"
          >
            <div className="settings-heading">
              <div>
                <span className="settings-kicker">PERSONALIZE YOUR LAB</span>
                <h2>Settings</h2>
              </div>
              <button className="icon-button" onClick={() => setOpen(false)} aria-label="Close settings">
                <X size={17} />
              </button>
            </div>

            <section className="settings-section">
              <div className="settings-section-title">Appearance <span>THEMES</span></div>
              <div className="theme-grid">
                {THEMES.map((theme) => (
                  <button
                    type="button"
                    key={theme.id}
                    className={"theme-choice" + (settings.theme === theme.id ? " selected" : "")}
                    onClick={() => updateSetting("theme", theme.id)}
                    aria-pressed={settings.theme === theme.id}
                    title={theme.description}
                  >
                    <span className="theme-swatches">
                      {theme.swatches.map((color) => <i key={color} style={{ backgroundColor: color }} />)}
                    </span>
                    <span className="theme-choice-name">{theme.name}</span>
                    {settings.theme === theme.id && <span className="theme-check">Selected</span>}
                  </button>
                ))}
              </div>
            </section>

            <section className="settings-section">
              <div className="settings-section-title">Display <span>CUSTOMIZE</span></div>
              <div className="setting-control">
                <div className="setting-label-row">
                  <label htmlFor="font-size">Font size</label>
                  <output>{settings.fontSize}%</output>
                </div>
                <input
                  id="font-size"
                  className="setting-range"
                  type="range"
                  min="90"
                  max="120"
                  step="5"
                  value={settings.fontSize}
                  onChange={(event) => updateSetting("fontSize", Number(event.target.value))}
                />
                <div className="setting-hints"><span>Compact</span><span>Large</span></div>
              </div>

              <div className="setting-control">
                <label htmlFor="animation-intensity">Animation intensity</label>
                <select id="animation-intensity" value={settings.animationIntensity} onChange={(event) => updateSetting("animationIntensity", event.target.value)}>
                  <option value="reduced">Reduced</option>
                  <option value="standard">Standard</option>
                  <option value="full">Full</option>
                </select>
              </div>

              <label className="setting-toggle">
                <span><strong>Diagram labels</strong><small>Show neuron names, layer names and weights.</small></span>
                <input type="checkbox" checked={settings.showDiagramLabels} onChange={(event) => updateSetting("showDiagramLabels", event.target.checked)} />
                <i aria-hidden="true" />
              </label>

              <div className="setting-control">
                <label htmlFor="default-explanation">Default explanation</label>
                <select id="default-explanation" value={settings.defaultExplanation} onChange={(event) => updateSetting("defaultExplanation", event.target.value)}>
                  <option value="visual">Visual — simple explanations</option>
                  <option value="math">Math — equations first</option>
                </select>
              </div>
            </section>

            <section className="settings-section future-settings">
              <div className="settings-section-title">More controls <span>PLANNED</span></div>
              <div className="future-setting-row">
                <span><strong>Custom backgrounds</strong><small>Use your own background images.</small></span>
                <span className="coming-soon">Coming soon</span>
              </div>
              <div className="future-setting-row">
                <span><strong><Volume2 size={13} /> Sound effects</strong><small>Optional interface and signal sounds.</small></span>
                <span className="coming-soon">Coming soon</span>
              </div>
            </section>

            <button className="reset-settings" onClick={resetSettings}>
              <RotateCcw size={14} /> Reset all preferences
            </button>
          </motion.aside>
        )}
      </AnimatePresence>

      <button className={"settings-trigger" + (open ? " is-open" : "")} onClick={() => setOpen((value) => !value)} aria-label={open ? "Close settings panel" : "Open settings panel"} aria-expanded={open}>
        {open ? <X size={20} /> : <Settings size={20} />}
        <span>Settings</span>
      </button>
    </div>
  );
}