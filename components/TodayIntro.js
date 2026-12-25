import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { animate, stagger } from 'animejs';
import { briefingSummary, todayBriefing } from '@/lib/logic.js';
import { greetingForHour, longWeekday } from '@/lib/format.js';
import TaskRow from './TaskRow.js';

// First-visit-of-the-day briefing for Today. One static card shows Today, the
// date, a time-appropriate greeting and a short summary of what must be done
// today plus high-priority closings. Up to three top tasks are shown as rows.
// Clicking a task opens its deal; clicking outside docks the checklist into
// place. Watching or closing the briefing never changes a deal.
export default function TodayIntro({ tasks, today, userName, onDone, onOpenDeal, externalPaused = false }) {
  const overlayRef = useRef(null);
  const cardRef = useRef(null);
  const dockingRef = useRef(false);
  const mountedRef = useRef(true);

  const { mustDo, highPriority, topTasks } = todayBriefing(tasks, 3);
  const summary = briefingSummary(mustDo, highPriority, tasks.length);

  const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  // The card and its task rows settle in once. Nothing moves after that.
  useEffect(() => {
    const card = cardRef.current;
    if (!card || reducedMotion()) return undefined;
    const rows = card.querySelectorAll('.today-brief-task');
    const anims = [animate(card, { opacity: [0, 1], translateY: [16, 0], scale: [0.985, 1], duration: 420, ease: 'out(3)' })];
    if (rows.length) anims.push(animate(rows, { opacity: [0, 1], translateY: [10, 0], duration: 360, delay: stagger(70), ease: 'out(3)' }));
    return () => anims.forEach((anim) => { if (anim && anim.revert) anim.revert(); });
  }, []);

  const dock = useCallback(() => {
    if (dockingRef.current) return;
    const card = cardRef.current;
    const overlay = overlayRef.current;
    const target = document.querySelector('.today-actions-card');
    if (!card || !overlay || !target || reducedMotion()) {
      onDone();
      return;
    }
    const from = card.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    dockingRef.current = true;
    const chrome = overlay.querySelectorAll('.today-intro-chrome');
    if (chrome.length) animate(chrome, { opacity: 0, duration: 160, ease: 'out(2)' });
    const backdrop = overlay.querySelector('.today-intro-backdrop');
    if (backdrop) animate(backdrop, { opacity: 0, duration: 540, ease: 'inOut(2)' });
    Object.assign(card.style, {
      position: 'fixed',
      left: `${from.left}px`,
      top: `${from.top}px`,
      width: `${from.width}px`,
      height: `${from.height}px`,
      margin: '0',
      zIndex: '2',
      overflow: 'hidden'
    });
    animate(card, {
      left: to.left,
      top: to.top,
      width: to.width,
      height: to.height,
      duration: 560,
      ease: 'inOut(3)',
      onComplete: () => { if (mountedRef.current) onDone(); }
    });
  }, [onDone]);

  const handleOverlayClick = (event) => {
    if (event.target.closest('.today-brief-task')) return;
    dock();
  };

  const skip = (event) => {
    if (event) event.stopPropagation();
    if (!dockingRef.current) onDone();
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || dockingRef.current || externalPaused) return;
      event.preventDefault();
      onDone();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [externalPaused, onDone]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="today-intro" ref={overlayRef} role="dialog" aria-modal="true" aria-label="Today briefing" onClick={handleOverlayClick}>
      <div className="today-intro-backdrop" />
      <div className="today-intro-controls today-intro-chrome">
        <button type="button" className="today-intro-esc" aria-label="Close briefing (Escape)" title="Close briefing (Escape)" onClick={skip}>Esc</button>
      </div>
      <div className="today-intro-inner">
        <div className="today-brief-card" ref={cardRef}>
          <div className="today-brief-head">
            <h1>Today</h1>
            <p className="today-brief-date">{longWeekday(today)}</p>
            <p className="today-brief-hello">{greetingForHour(new Date().getHours())}, {userName}<span className="greeting-dot">.</span></p>
          </div>
          <p className="today-brief-summary">{summary}</p>
          {topTasks.length ? (
            <ul className="today-brief-list">
              {topTasks.map((task) => <TaskRow key={task.key} task={task} onOpen={onOpenDeal} className="today-brief-task" />)}
            </ul>
          ) : <p className="today-brief-empty">No moves ready right now.</p>}
        </div>
      </div>
    </div>,
    document.body
  );
}
