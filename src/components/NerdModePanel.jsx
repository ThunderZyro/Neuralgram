export default function NerdModePanel({ title, description, children }) {
  return (
    <section className="nerd-panel" aria-label="Advanced mathematical analysis">
      <div className="nerd-panel-header">
        <span>NERD MODE / TECHNICAL APPENDIX</span>
        <span>ADVANCED</span>
      </div>
      <h2>{title}</h2>
      <p className="nerd-panel-description">{description}</p>
      <div className="nerd-panel-content">{children}</div>
    </section>
  );
}
