import { BrainCircuit, GitBranch, House } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

export default function Header() {
  const location = useLocation();
  const isLesson = location.pathname.startsWith("/learn");

  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Neuralgram home">
        <span className="brand-mark"><BrainCircuit size={21} strokeWidth={1.9} /></span>
        <span>NEURAL<span className="brand-accent">GRAM</span></span>
      </Link>
      <div className="topbar-right">
        {isLesson && <Link className="home-link" to="/"><House size={14} /> Home</Link>}
        <span className="topbar-status"><span className="status-dot" /> LEARNING MODE</span>
        <a className="github-link" href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">
          <GitBranch size={15} /> Source
        </a>
      </div>
    </header>
  );
}