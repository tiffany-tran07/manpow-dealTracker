// One Next actions row: one short named action and one label. The whole row
// opens the deal. Tone sets the status label style.
export default function TaskRow({ task, onOpen, className = '', itemClassName = '' }) {
  return (
    <li className={`task-item ${itemClassName}`.trim()}>
      <button type="button" className={`task-row ${task.tone} ${className}`.trim()} onClick={() => onOpen(task.deal.id)}>
        <span className="task-action">{task.action}</span>
        <span className={`task-status ${task.tone}`}>{task.statusLabel}</span>
      </button>
    </li>
  );
}
