import { Binary, BrainCircuit, GitBranch, Github, House, Network, TrendingUp, Zap } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export default function Header() {
  const location = useLocation();
  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Neuralgram home">
        <span className="brand-mark"><BrainCircuit size={20} /></span>
        <span>NEURAL<span className="brand-accent">GRAM</span></span>
      </Link>
      <nav className="top-nav" aria-label="Main navigation">
        <Link className={location.pathname === "/learn/neuron" ? "nav-link active" : "nav-link"} to="/learn/neuron"><House size={14} /> Neuron</Link>
        <Link className={location.pathname === "/learn/architecture" ? "nav-link active" : "nav-link"} to="/learn/architecture"><Network size={14} /> Architecture</Link>
        <Link className={location.pathname === "/learn/forward-pass" ? "nav-link active" : "nav-link"} to="/learn/forward-pass"><Zap size={14} /> Forward</Link>
        <Link className={location.pathname === "/learn/tokenizers" ? "nav-link active" : "nav-link"} to="/learn/tokenizers"><Binary size={14} /> Tokenizers</Link>
        <Link className={location.pathname === "/learn/training" ? "nav-link active" : "nav-link"} to="/learn/training"><TrendingUp size={14} /> Training</Link>
        <Link className={location.pathname === "/learn/backpropagation" ? "nav-link active" : "nav-link"} to="/learn/backpropagation"><GitBranch size={14} /> Backprop</Link>
        <a className="nav-link source-link" href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer"><Github size={14} /> Source</a>
      </nav>
    </header>
  );
}
