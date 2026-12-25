import ActionTabs from '../ActionTabs.js';
import { EmptyState } from '../ui.js';
import TaskRow from '../TaskRow.js';
import Drawer from './Drawer.js';

// Full Next actions list, opened from "View all" on Today.
export default function NextActionsDrawer({ tab, setTab, ready, waiting, onClose, onOpenDeal }) {
  const tasks = tab === 'ready' ? ready : waiting;
  return (
    <Drawer eyebrow="Today" title="All actions" onClose={onClose}>
      <ActionTabs tab={tab} setTab={setTab} ready={ready} waiting={waiting} label="All actions" className="drawer-tabs" />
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
