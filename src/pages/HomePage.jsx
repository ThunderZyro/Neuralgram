import { useMemo } from "react";
import { ArrowUpRight, Binary, BrainCircuit, Bot, GitBranch, Layers3, Play, TrendingUp, Workflow } from "lucide-react";
import { Link } from "react-router-dom";
import { useThemeSettings } from "../context/ThemeContext.jsx";

const modules = [
  { number: "01", title: "Neuron", technicalTitle: "Affine Operator", description: "Inspect a single neuron.", icon: BrainCircuit, to: "/learn/neuron" },
  { number: "02", title: "Architecture", technicalTitle: "Topology Tensor", description: "Build a connected network.", icon: Layers3, to: "/learn/architecture" },
  { number: "03", title: "Forward Pass", technicalTitle: "Forward Propagation", description: "Follow values through layers.", icon: Play, to: "/learn/forward-pass" },
  { number: "04", title: "Tokenizers", technicalTitle: "Lexical Encoding", description: "Turn text into tokens and IDs.", icon: Binary, to: "/learn/tokenizers" },
  { number: "05", title: "Training", technicalTitle: "Risk Optimization", description: "Train a multi-layer network.", icon: TrendingUp, to: "/learn/training" },
  { number: "06", title: "Backpropagation", technicalTitle: "Reverse Differentiation", description: "Trace gradients through a network.", icon: GitBranch, to: "/learn/backpropagation" },
  { number: "07", title: "Reinforcement Learning", technicalTitle: "Policy Optimization", description: "Teach an agent through rewards.", icon: Bot, to: "/learn/reinforcement-learning" },
  { number: "08", title: "Transformers & Attention", technicalTitle: "Scaled Dot-Product Attention", description: "Explore embeddings, attention, and transformer blocks.", icon: Workflow, to: "/learn/transformer" },
];

export default function HomePage() {
  const { settings } = useThemeSettings();
  const visibleModules = useMemo(
    () => modules.map((module) => ({
      ...module,
      title: settings.nerdMode ? module.technicalTitle : module.title,
      description: settings.showExplanations && !settings.nerdMode ? module.description : "",
    })),
    [settings.showExplanations, settings.nerdMode]
  );

  return (
    <main id="main-content" tabIndex={-1} className={"main-content home-page" + (settings.nerdMode ? " nerd-home" : "")}>
      <section className="home-hero home-hero-minimal">
        <div className="eyebrow"><span className="eyebrow-line" /> {settings.nerdMode ? "NEURALGRAM / COMPUTATIONAL SYSTEMS" : "NEURALGRAM"}</div>
        <h1 className="selectable-text">{settings.nerdMode ? <>Mathematical <span>substrates.</span></> : <>Learn how models <span>work.</span></>}</h1>
        {settings.nerdMode
          ? <p className="nerd-home-notation selectable-text">fθ : ℝⁿ → ℝᵐ&nbsp; · &nbsp; θ ∈ ℝᴾ&nbsp; · &nbsp; ∇θL(θ)</p>
          : settings.showExplanations && <p>Explore neural networks and the language-model tools built around them.</p>}
        <Link className="studio-home-entry" to="/studio">
          <Workflow size={16} />
          <span><strong>Open Model Studio</strong><small>Configure · Train · Inspect · Evaluate</small></span>
          <ArrowUpRight size={16} />
        </Link>
      </section>

      <section className="module-section">
        <div className="section-heading">
          <h2>{settings.nerdMode ? "Computational domains" : "Explore"}</h2>
          <span className="module-count">{settings.nerdMode ? "08 DOMAINS" : "08 MODULES"}</span>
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
                    {module.description && <p>{module.description}</p>}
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
