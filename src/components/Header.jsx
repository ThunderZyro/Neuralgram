import { BrainCircuit, Info, MessageCircle } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useThemeSettings } from "../context/ThemeContext.jsx";

export default function Header() {
  const location = useLocation();
  const { settings, updateSetting } = useThemeSettings();

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <Link className="brand" to="/" aria-label="Neuralgram home">
          <span className="brand-mark"><BrainCircuit size={20} /></span>
          <span>NEURAL<span className="brand-accent">GRAM</span></span>
        </Link>
        <div className="topbar-right">
          <nav className="top-nav" aria-label="Project navigation">
            <Link className={location.pathname === "/about" ? "nav-link active" : "nav-link"} to="/about" aria-current={location.pathname === "/about" ? "page" : undefined}>
              <Info size={14} /> <span>About</span>
            </Link>
            <Link className={location.pathname === "/feedback" ? "nav-link active" : "nav-link"} to="/feedback" aria-current={location.pathname === "/feedback" ? "page" : undefined}>
              <MessageCircle size={14} /> <span>Feedback</span>
            </Link>
          </nav>
          <button
            type="button"
            className={"nerd-mode-toggle" + (settings.nerdMode ? " active" : "")}
            onClick={() => updateSetting("nerdMode", !settings.nerdMode)}
            aria-pressed={settings.nerdMode}
            aria-label={settings.nerdMode ? "Disable Nerd Mode" : "Enable Nerd Mode"}
            title="Reveal advanced mathematical notation and technical terminology"
          >
            <BrainCircuit size={15} />
            <span>Nerd Mode</span>
            <small>{settings.nerdMode ? "ON" : "OFF"}</small>
          </button>
        </div>
      </header>
    </>
  );
}
