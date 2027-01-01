import { useMemo } from "react";
import { ArrowUpRight, Binary, BrainCircuit, GitBranch, Layers3, Play, TrendingUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useThemeSettings } from "../context/ThemeContext.jsx";

const modules = [
  { number: "01", title: "Neuron", description: "Inspect a single neuron.", icon: BrainCircuit, to: "/learn/neuron" },
  { number: "02", title: "Architecture", description: "Build a connected network.", icon: Layers3, to: "/learn/architecture" },
  { number: "03", title: "Forward Pass", description: "Follow values through layers.", icon: Play, to: "/learn/forward-pass" },
  { number: "04", title: "Tokenizers", description: "Turn text into tokens and IDs.", icon: Binary, to: "/learn/tokenizers" },
  { number: "05", title: "Training", description: "Minimize loss with gradient descent.", icon: TrendingUp, to: "/learn/training" },
  { number: "06", title: "Backpropagation", description: "Trace gradients through a network.", icon: GitBranch, to: "/learn/backpropagation" },
];

export default function HomePage() {
  const { settings } = useThemeSettings();
  const visibleModules = useMemo(
    () => modules.map((module) => ({ ...module, description: settings.showExplanations ? module.description : "" })),
    [settings.showExplanations]
  );

  return (
    <main className="main-content home-page">
      <section className="home-hero home-hero-minimal">
        <div className="eyebrow"><span className="eyebrow-line" /> NEURALGRAM</div>
        <h1>Learn how models <span>work.</span></h1>
        {settings.showExplanations && <p>Explore neural networks and the language-model tools built around them.</p>}
      </section>

      <section className="module-section">
        <div className="section-heading">
          <h2>Explore</h2>
          <span className="module-count">06 MODULES</span>
        </div>
        <div className="module-grid">
          {visibleModules.map((module) => {
            const Icon = module.icon;
            return (
              <Link className="module-card module-card-minimal" to={module.to} key={module.number}>
                <div className="module-card-top">
                  <span className="module-number">{module.number}</span>
                  <ArrowUpRight size={17} />
                </div>
                <div className="module-card-bottom">
                  <div>
                    <span className="module-card-icon"><Icon size={20} strokeWidth={1.7} /></span>
                    <h2>{module.title}</h2>
                    {settings.showExplanations && <p>{module.description}</p>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <footer className="footer footer-minimal">
        <Link className="footer-brand" to="/"><BrainCircuit size={15} /> NEURALGRAM</Link>
        <a href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">Source <ArrowUpRight size={13} /></a>
      </footer>
    </main>
  );
}
