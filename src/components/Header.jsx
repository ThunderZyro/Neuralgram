import { Binary, BrainCircuit, GitBranch, Github, House, Network, TrendingUp, Zap } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useThemeSettings } from "../context/ThemeContext.jsx";

export default function Header() {
  const location = useLocation();
  const { settings, updateSetting } = useThemeSettings();

  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Neuralgram home">
        <span className="brand-mark"><BrainCircuit size={20} /></span>
        <span>NEURAL<span className="brand-accent">GRAM</span></span>
      </Link>
      <div className="topbar-right">
        <nav className="top-nav" aria-label="Main navigation">
          <Link className={location.pathname === "/learn/neuron" ? "nav-link active" : "nav-link"} to="/learn/neuron"><House size={14} /> Neuron</Link>
          <Link className={location.pathname === "/learn/architecture" ? "nav-link active" : "nav-link"} to="/learn/architecture"><Network size={14} /> Architecture</Link>
          <Link className={location.pathname === "/learn/forward-pass" ? "nav-link active" : "nav-link"} to="/learn/forward-pass"><Zap size={14} /> Forward</Link>
          <Link className={location.pathname === "/learn/tokenizers" ? "nav-link active" : "nav-link"} to="/learn/tokenizers"><Binary size={14} /> Tokenizers</Link>
          <Link className={location.pathname === "/learn/training" ? "nav-link active" : "nav-link"} to="/learn/training"><TrendingUp size={14} /> Training</Link>
          <Link className={location.pathname === "/learn/backpropagation" ? "nav-link active" : "nav-link"} to="/learn/backpropagation"><GitBranch size={14} /> Backprop</Link>
          <a className="nav-link source-link" href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer"><Github size={14} /> Source</a>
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
  );
}
