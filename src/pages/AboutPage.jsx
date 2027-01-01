import { ArrowUpRight, BrainCircuit } from "lucide-react";
import { Link } from "react-router-dom";

const modules = [
  { number: "01", title: "Neuron", detail: "Inputs, weights, bias, and activation.", to: "/learn/neuron" },
  { number: "02", title: "Architecture", detail: "Build dense network topologies.", to: "/learn/architecture" },
  { number: "03", title: "Forward Pass", detail: "Follow computations through layers.", to: "/learn/forward-pass" },
  { number: "04", title: "Tokenizers", detail: "Explore text-to-token conversion.", to: "/learn/tokenizers" },
  { number: "05", title: "Training", detail: "Train a network on small datasets.", to: "/learn/training" },
  { number: "06", title: "Backpropagation", detail: "Trace gradients through a network.", to: "/learn/backpropagation" },
  { number: "07", title: "Reinforcement Learning", detail: "Train an agent through rewards.", to: "/learn/reinforcement-learning" },
  { number: "08", title: "Transformers & Attention", detail: "Explore embeddings and self-attention.", to: "/learn/transformer" },
];

export default function AboutPage() {
  return (
    <main id="main-content" tabIndex={-1} className="main-content info-page">
      <header className="page-heading info-page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-line" /> PROJECT CONTEXT</div>
          <h1>About <span>Neuralgram.</span></h1>
          <p>A compact lab for understanding how modern AI systems work.</p>
        </div>
      </header>

      <section className="info-panel">
        <span className="panel-label">THE PROJECT</span>
        <p>
          Neuralgram turns core ideas behind neural networks, language-model
          foundations, and reinforcement learning into interactive experiments.
          Change inputs, inspect calculations, and see how each part behaves.
        </p>
        <p className="info-muted">
          It is an educational visual lab, not a production machine-learning
          framework or a service for training large models.
        </p>
      </section>

      <section className="info-section">
        <div className="section-heading">
          <h2>Inside the lab</h2>
          <span className="module-count">08 MODULES</span>
        </div>
        <div className="about-module-grid">
          {modules.map((module) => (
            <Link className="about-module-link" to={module.to} key={module.number}>
              <span className="about-module-number">{module.number}</span>
              <span className="about-module-copy">
                <strong>{module.title}</strong>
                <small>{module.detail}</small>
              </span>
              <ArrowUpRight size={15} />
            </Link>
          ))}
        </div>
      </section>

      <section className="info-note">
        <BrainCircuit size={17} />
        <p><strong>Nerd Mode</strong> switches the interface to technical terminology and mathematical notation. It changes the presentation, not the calculations.</p>
      </section>

      <footer className="info-footer">
        <Link to="/">Back to the lab</Link>
        <a href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">
          Source on GitHub <ArrowUpRight size={13} />
        </a>
      </footer>
    </main>
  );
}
