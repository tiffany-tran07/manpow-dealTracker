// Ready / Waiting switch with a count on each tab.
export default function ActionTabs({ tab, setTab, ready, waiting, label, className = '' }) {
  return (
    <div className={`action-tabs ${className}`.trim()} role="tablist" aria-label={label}>
      {[['ready', 'Ready', ready], ['waiting', 'Waiting', waiting]].map(([key, name, tasks]) => (
        <button type="button" role="tab" key={key} aria-selected={tab === key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{name} <b>{tasks.length}</b></button>
      ))}
    </div>
  );
}
