import { useEffect, useRef, useState } from 'react';
import TaskRow from './TaskRow.js';
import { EmptyState } from './ui.js';

const EXIT_MS = 240;

// Keeps removed tasks mounted long enough to collapse, while new tasks enter
// in their sorted position. Stable task keys keep unchanged rows still.
export default function AnimatedTaskList({ tasks, onOpen, emptyMessage }) {
  const [items, setItems] = useState(() => tasks.map((task) => ({ task, phase: 'present' })));
  const initialized = useRef(false);
  const taskSignature = tasks.map((task) => `${task.key}:${task.action}:${task.statusLabel}:${task.tone}`).join('|');

  useEffect(() => {
    if (!initialized.current) {
      initialized.current = true;
      setItems(tasks.map((task) => ({ task, phase: 'present' })));
      return undefined;
    }

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setItems(tasks.map((task) => ({ task, phase: 'present' })));
      return undefined;
    }

    setItems((current) => {
      const currentByKey = new Map(current.map((item) => [item.task.key, item]));
      const nextKeys = new Set(tasks.map((task) => task.key));
      const next = tasks.map((task) => {
        const existing = currentByKey.get(task.key);
        if (!existing || existing.phase === 'exiting') {
          return { task, phase: 'entering' };
        }
        return { task, phase: 'present' };
      });

      current.forEach((item, index) => {
        if (nextKeys.has(item.task.key)) return;
        next.splice(Math.min(index, next.length), 0, { ...item, phase: 'exiting' });
      });
      return next;
    });

    const timer = window.setTimeout(() => {
      setItems(tasks.map((task) => ({ task, phase: 'present' })));
    }, EXIT_MS);
    return () => window.clearTimeout(timer);
    // A primitive signature keeps ordinary parent rerenders from replaying motion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskSignature]);

  if (!items.length) return <div className="task-empty-enter"><EmptyState>{emptyMessage}</EmptyState></div>;

  return (
    <ul className="task-list" aria-live="polite">
      {items.map(({ task, phase }) => (
        <TaskRow key={task.key} task={task} onOpen={onOpen} itemClassName={`task-item-${phase}`} />
      ))}
    </ul>
  );
}
