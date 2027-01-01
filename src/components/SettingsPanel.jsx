import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, Settings, X } from "lucide-react";
import { THEMES } from "../themes/themes.js";
import { useThemeSettings } from "../context/ThemeContext.jsx";

function SettingSelect({ id, label, value, onChange, children }) {
  return (
    <>
      <label className="setting-select-label" htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onChange(event.currentTarget.value)}>
        {children}
      </select>
    </>
  );
}

function SettingToggle({ label, checked, onChange }) {
  return (
    <label className="setting-toggle">
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.currentTarget.checked)} />
      <i />
    </label>
  );
}

export default function SettingsPanel() {
  const [open, setOpen] = useState(false);
  const { settings, updateSetting, resetSettings } = useThemeSettings();
  const reduceMotion = settings.animationIntensity === "reduced";

  return (
    <div className="settings-dock">
      <AnimatePresence>
        {open && (
          <motion.aside
            id="settings-panel"
            className="settings-panel"
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
            aria-label="Neuralgram settings"
          >
            <div className="settings-heading">
              <div><span className="panel-label">SITE-WIDE</span><h2>Preferences</h2></div>
              <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label="Close settings"><X size={16} /></button>
            </div>

            <section className="settings-section">
              <div className="settings-section-title">Theme <span>{THEMES.length}</span></div>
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
              <div className="settings-section-title">Layout</div>
              <SettingSelect id="layout-density" label="Spacing" value={settings.layoutDensity} onChange={(value) => updateSetting("layoutDensity", value)}>
                <option value="compact">Compact</option>
                <option value="comfortable">Comfortable</option>
              </SettingSelect>
              <div className="setting-control">
                <div className="setting-label-row"><label htmlFor="font-size">Text size</label><output>{settings.fontSize}%</output></div>
                <input id="font-size" type="range" min="90" max="120" step="5" value={settings.fontSize} onChange={(event) => updateSetting("fontSize", Number(event.currentTarget.value))} />
              </div>
            </section>

            <section className="settings-section">
              <div className="settings-section-title">Motion</div>
              <SettingSelect id="animation-intensity" label="Animation" value={settings.animationIntensity} onChange={(value) => updateSetting("animationIntensity", value)}>
                <option value="reduced">Reduced</option>
                <option value="standard">Standard</option>
                <option value="full">Full</option>
              </SettingSelect>
              <SettingSelect id="animation-speed" label="Animation speed" value={settings.animationSpeed} onChange={(value) => updateSetting("animationSpeed", value)}>
                <option value="slow">Slow</option>
                <option value="normal">Normal</option>
                <option value="fast">Fast</option>
              </SettingSelect>
            </section>

            <section className="settings-section">
              <div className="settings-section-title">Content</div>
              <SettingToggle label="Diagram labels" checked={settings.showDiagramLabels} onChange={(value) => updateSetting("showDiagramLabels", value)} />
              <SettingToggle label="Extra explanations" checked={settings.showExplanations} onChange={(value) => updateSetting("showExplanations", value)} />
              <SettingSelect id="default-explanation" label="Default lesson view" value={settings.defaultExplanation} onChange={(value) => updateSetting("defaultExplanation", value)}>
                <option value="visual">Visual</option>
                <option value="math">Math</option>
              </SettingSelect>
            </section>
            <button type="button" className="reset-settings" onClick={resetSettings}><RotateCcw size={14} /> Reset preferences</button>
          </motion.aside>
        )}
      </AnimatePresence>
      <button type="button" className={"settings-trigger" + (open ? " is-open" : "")} onClick={() => setOpen((value) => !value)} aria-label={open ? "Close settings" : "Open settings"} aria-expanded={open} aria-controls="settings-panel">
        {open ? <X size={18} /> : <Settings size={18} />}<span>Settings</span>
      </button>
    </div>
  );
}
