// One Next actions row: the homeowner, the action under it and one status. The
// whole row opens the deal. Tone sets the edge and status colour.
export default function TaskRow({ task, onOpen, className = '', itemClassName = '' }) {
  return (
    <li className={`task-item ${itemClassName}`.trim()}>
      <button type="button" className={`task-row ${task.tone} ${className}`.trim()} data-task-key={task.key} onClick={() => onOpen(task.deal.id)}>
        <strong className="task-name">{task.deal.homeowner}</strong>
        <span className="task-action">{task.plainAction}</span>
        <span className={`task-status ${task.tone}`}>{task.statusLabel}</span>
      </button>
    </li>
  );
}
