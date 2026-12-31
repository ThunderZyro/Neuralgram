import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Settings, X } from "lucide-react";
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
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            aria-label="Neuralgram settings"
          >
            <div className="settings-heading"><div><span className="panel-label">PREFERENCES</span><h2>Settings</h2></div><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close settings"><X size={16} /></button></div>

            <section className="settings-section">
              <div className="settings-section-title">Theme <span>{THEMES.length} AVAILABLE</span></div>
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
                    <span className="theme-swatches">{theme.swatches.map((color) => <i key={color} style={{ backgroundColor: color }} />)}</span>
                    <span className="theme-choice-name">{theme.name}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="settings-section">
              <div className="settings-section-title">Display</div>
              <div className="setting-control">
                <div className="setting-label-row"><label htmlFor="font-size">Font size</label><output>{settings.fontSize}%</output></div>
                <input id="font-size" type="range" min="90" max="120" step="5" value={settings.fontSize} onChange={(event) => updateSetting("fontSize", Number(event.target.value))} />
              </div>
              <label className="setting-select-label" htmlFor="animation-intensity">Animation</label>
              <select id="animation-intensity" value={settings.animationIntensity} onChange={(event) => updateSetting("animationIntensity", event.target.value)}>
                <option value="reduced">Reduced</option><option value="standard">Standard</option><option value="full">Full</option>
              </select>
              <label className="setting-toggle"><span>Diagram labels</span><input type="checkbox" checked={settings.showDiagramLabels} onChange={(event) => updateSetting("showDiagramLabels", event.target.checked)} /><i /></label>
              <label className="setting-select-label" htmlFor="default-explanation">Default explanation</label>
              <select id="default-explanation" value={settings.defaultExplanation} onChange={(event) => updateSetting("defaultExplanation", event.target.value)}>
                <option value="visual">Visual</option><option value="math">Math</option>
              </select>
            </section>
            <button className="reset-settings" onClick={resetSettings}><RotateCcw size={14} /> Reset preferences</button>
          </motion.aside>
        )}
      </AnimatePresence>
      <button className={"settings-trigger" + (open ? " is-open" : "")} onClick={() => setOpen((value) => !value)} aria-label={open ? "Close settings" : "Open settings"} aria-expanded={open}>
        {open ? <X size={18} /> : <Settings size={18} />}<span>Settings</span>
      </button>
    </div>
  );
}