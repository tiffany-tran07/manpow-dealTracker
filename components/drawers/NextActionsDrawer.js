import { EmptyState } from '../ui.js';
import TaskRow from '../TaskRow.js';
import Drawer from './Drawer.js';

// Full Next actions list, opened from "View all" on Today.
export default function NextActionsDrawer({ tab, setTab, ready, waiting, onClose, onOpenDeal }) {
  const tasks = tab === 'ready' ? ready : waiting;
  return (
    <Drawer eyebrow="Today" title="All actions" onClose={onClose}>
      <div className="action-tabs drawer-tabs" role="tablist" aria-label="All actions">
        <button type="button" role="tab" aria-selected={tab === 'ready'} className={tab === 'ready' ? 'active' : ''} onClick={() => setTab('ready')}>Ready <b>{ready.length}</b></button>
        <button type="button" role="tab" aria-selected={tab === 'waiting'} className={tab === 'waiting' ? 'active' : ''} onClick={() => setTab('waiting')}>Waiting <b>{waiting.length}</b></button>
      </div>
      {tasks.length
        ? (
          <ul className="task-list drawer-task-list">
            {tasks.map((task) => (
              <TaskRow key={task.key} task={task} onOpen={onOpenDeal} />
            ))}
          </ul>
        )
        : <EmptyState>{tab === 'ready' ? 'Nothing due right now.' : 'No replies pending.'}</EmptyState>}
    </Drawer>
  );
}
