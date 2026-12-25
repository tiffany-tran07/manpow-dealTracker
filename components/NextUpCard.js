// The painted "Next up" card: one deal and the action to take on it.
export default function NextUpCard({ task: next, onOpen }) {
  return (
    <section className="today-feature" aria-label="Next up">
      <div className="today-feature-top"><span>NEXT UP</span></div>
      {next ? (
        <div className="today-feature-card">
          <span className="today-feature-label">{next.deal.stage}</span>
          <h2><button type="button" className="today-feature-link" onClick={() => onOpen(next.deal.id)}>{next.deal.homeowner}</button></h2>
          <p>{next.deal.address}, {next.deal.city}</p>
          <div className="today-feature-action">
            <strong>{next.plainAction}</strong>
            <span className={`task-status ${next.tone}`}>{next.statusLabel}</span>
          </div>
        </div>
      ) : (
        <div className="today-feature-card"><h2>All caught up</h2><p>Nothing needs attention right now.</p></div>
      )}
    </section>
  );
}
