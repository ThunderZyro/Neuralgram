import { Binary, BrainCircuit, Bot, GitBranch, Github, House, Network, TrendingUp, Zap } from "lucide-react";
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
          <nav className="top-nav" aria-label="Primary navigation">
            <Link className={location.pathname === "/learn/neuron" ? "nav-link active" : "nav-link"} to="/learn/neuron" aria-current={location.pathname === "/learn/neuron" ? "page" : undefined}><House size={14} /> Neuron</Link>
            <Link className={location.pathname === "/learn/architecture" ? "nav-link active" : "nav-link"} to="/learn/architecture" aria-current={location.pathname === "/learn/architecture" ? "page" : undefined}><Network size={14} /> Architecture</Link>
            <Link className={location.pathname === "/learn/forward-pass" ? "nav-link active" : "nav-link"} to="/learn/forward-pass" aria-current={location.pathname === "/learn/forward-pass" ? "page" : undefined}><Zap size={14} /> Forward</Link>
            <Link className={location.pathname === "/learn/tokenizers" ? "nav-link active" : "nav-link"} to="/learn/tokenizers" aria-current={location.pathname === "/learn/tokenizers" ? "page" : undefined}><Binary size={14} /> Tokenizers</Link>
            <Link className={location.pathname === "/learn/training" ? "nav-link active" : "nav-link"} to="/learn/training" aria-current={location.pathname === "/learn/training" ? "page" : undefined}><TrendingUp size={14} /> Training</Link>
            <Link className={location.pathname === "/learn/backpropagation" ? "nav-link active" : "nav-link"} to="/learn/backpropagation" aria-current={location.pathname === "/learn/backpropagation" ? "page" : undefined}><GitBranch size={14} /> Backprop</Link>
            <Link className={location.pathname === "/learn/reinforcement-learning" ? "nav-link active" : "nav-link"} to="/learn/reinforcement-learning" aria-current={location.pathname === "/learn/reinforcement-learning" ? "page" : undefined}><Bot size={14} /> RL</Link>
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
    </>
  );
}
