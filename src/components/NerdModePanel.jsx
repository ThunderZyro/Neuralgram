export default function NerdModePanel({ title, description, children }) {
  return (
    <section className="nerd-panel" aria-label="Formal mathematical analysis">
      <div className="nerd-panel-header">
        <span>NEURALGRAM / FORMAL ANALYSIS</span>
        <span>LIVE MODEL</span>
      </div>
      <h2 className="selectable-text">{title}</h2>
      <p className="nerd-panel-description selectable-text">{description}</p>
      <div className="nerd-panel-content">{children}</div>
    </section>
  );
}
