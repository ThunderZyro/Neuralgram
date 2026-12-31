import { ArrowRight, BookOpen, BrainCircuit, Layers3, Sparkles, Workflow } from "lucide-react";
import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <main className="main-content home-page">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" /> MODULE 01 <span className="eyebrow-muted">/ FOUNDATIONS</span></div>
          <h1>Neural networks,<br /><span>made visible.</span></h1>
          <p className="hero-description">Explore the tiny building blocks behind machine learning. Start with circles and connections, then discover the mathematics when you're ready.</p>
          <Link className="primary-link" to="/learn/neuron">Explore the neuron <ArrowRight size={16} /></Link>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />
          <div className="hero-core"><BrainCircuit size={54} strokeWidth={1.25} /></div>
          <span className="orbit-node node-a" />
          <span className="orbit-node node-b" />
          <span className="orbit-node node-c" />
          <span className="orbit-node node-d" />
          <span className="hero-coordinate coordinate-a">w₁</span>
          <span className="hero-coordinate coordinate-b">x₂</span>
          <span className="hero-coordinate coordinate-c">Σ</span>
        </div>
      </section>

      <div className="module-strip">
        <div className="module-strip-icon"><BookOpen size={17} /></div>
        <div><strong>Start simple. Go deeper when you're ready.</strong><span>Every concept has a visual explanation and an optional math view.</span></div>
        <span className="module-counter">01 <i>/</i> 08</span>
      </div>

      <section className="home-feature-grid" aria-label="Learning approach">
        <article className="feature-card">
          <span className="feature-icon"><Workflow size={19} /></span>
          <h2>See the structure</h2>
          <p>Explore neurons and connections as diagrams you can change and inspect.</p>
        </article>
        <article className="feature-card">
          <span className="feature-icon"><Sparkles size={19} /></span>
          <h2>Learn in plain English</h2>
          <p>Start with circles, labels and simple explanations. Equations are optional.</p>
        </article>
        <article className="feature-card">
          <span className="feature-icon"><Layers3 size={19} /></span>
          <h2>Build up gradually</h2>
          <p>Move from a single neuron toward layers, training and learning algorithms.</p>
        </article>
      </section>

      <section className="next-module-card">
        <div className="next-module-copy">
          <span className="eyebrow"><span className="eyebrow-line" /> YOUR FIRST LESSON</span>
          <h2>Start with one neuron.</h2>
          <p>Choose how many input neurons to show, select individual neurons, and switch between visual and mathematical explanations.</p>
          <Link className="primary-link" to="/learn/neuron">Open neuron explorer <ArrowRight size={16} /></Link>
        </div>
        <div className="next-module-art"><BrainCircuit size={64} strokeWidth={1.1} /><span>01</span></div>
      </section>

      <footer className="footer">
        <Link className="footer-brand" to="/"><BrainCircuit size={16} /> NEURALGRAM</Link>
        <span>Built for curiosity, one neuron at a time.</span>
        <a href="https://github.com/ThunderZyro/Neuralgram" target="_blank" rel="noreferrer">Open source <ArrowRight size={13} /></a>
      </footer>
    </main>
  );
}