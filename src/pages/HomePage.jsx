import { ArrowUpRight, Binary, BrainCircuit, Layers3, Play } from "lucide-react";
import { Link } from "react-router-dom";

function ModuleCard({ number, title, description, icon: Icon, to, status }) {
  return (
    <Link className="module-card" to={to}>
      <div className="module-card-top">
        <span className="module-number">{number}</span>
        <span className="module-status">{status}</span>
      </div>
      <div className="module-card-icon"><Icon size={23} strokeWidth={1.7} /></div>
      <div className="module-card-bottom">
        <div><h2>{title}</h2><p>{description}</p></div>
        <ArrowUpRight size={19} />
      </div>
    </Link>
  );
}

export default function HomePage() {
  return (
    <main className="main-content home-page">
      <section className="home-hero">
        <div className="eyebrow"><span className="eyebrow-line" /> INTERACTIVE LEARNING LAB</div>
        <h1>Understand neural networks<span>.</span></h1>
        <p>Explore the parts. Change the structure. See what happens.</p>
        <div className="hero-mini-visual" aria-hidden="true">
          <span /><span /><span /><span /><span /><i /><i /><i /><b />
        </div>
      </section>

      <section className="module-section">
        <div className="section-heading">
          <div><span className="section-kicker">LEARNING MODULES</span><h2>Choose where to start</h2></div>
          <span className="module-count">04 MODULES</span>
        </div>
        <div className="module-grid">
          <ModuleCard number="01" title="Neuron Explorer" description="Inspect neurons, inputs and signals." icon={BrainCircuit} to="/learn/neuron" status="AVAILABLE" />
          <ModuleCard number="02" title="Network Architecture" description="Build a network with connected layers." icon={Layers3} to="/learn/architecture" status="V0.3" />
          <ModuleCard number="03" title="Forward Pass" description="Watch values travel through a network." icon={Play} to="/learn/forward-pass" status="V0.5.1" />
          <ModuleCard number="04" title="Tokenizers" description="Split text into tokens and token IDs." icon={Binary} to="/learn/tokenizers" status="NEW IN 0.6" />
        </div>
      </section>

      <footer className="footer">
        <Link className="footer-brand" to="/"><BrainCircuit size={15} /> NEURALGRAM</Link>
        <span>Explore one connection at a time.</span>
        <a href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">Open source <ArrowUpRight size={13} /></a>
      </footer>
    </main>
  );
}
