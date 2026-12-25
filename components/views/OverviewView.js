import { useCallback, useEffect, useState } from 'react';
import { actionTasks, comingUp, isLive, nextUp, shouldShowTodayIntro, todayIntroStorageKey } from '@/lib/logic.js';
import { addDays, longWeekday } from '@/lib/format.js';
import { EmptyState, NewLeadButton, PageHead } from '../ui.js';
import TaskRow from '../TaskRow.js';
import NextActionsDrawer from '../drawers/NextActionsDrawer.js';
import TodayIntro from '../TodayIntro.js';

const dayHeading = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

// Today: decide what to do next. Left column: greeting and the Next actions
// checklist. Right column: Next up above the Coming up agenda.
// Mobile stacks in that order. The first visit of the local day opens the
// intro overlay; the docked layout stays visible behind it.
export default function OverviewView({ deals, today, onOpen, onNewLead, editable, userName = 'there', accountId = null, detailOpen = false, onLaterClosings }) {
  const [expandedDays, setExpandedDays] = useState(() => new Set());
  const [taskTab, setTaskTab] = useState('ready');
  const [actionsOpen, setActionsOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [introRun, setIntroRun] = useState(0);

  const toggleDay = (day) => setExpandedDays((current) => {
    const next = new Set(current);
    if (next.has(day)) next.delete(day);
    else next.add(day);
    return next;
  });

  const { ready, waiting } = actionTasks(deals, today);
  const tasks = taskTab === 'ready' ? ready : waiting;
  const preview = tasks.slice(0, 4);
  const next = nextUp(deals, today);
  const agenda = comingUp(deals, today);
  const cutoff = addDays(today, 7);
  const laterClosings = deals.filter((deal) => isLive(deal) && deal.closingDate && deal.closingDate > cutoff);
  const openDeal = (id) => { setActionsOpen(false); onOpen(id); };

  const markIntroSeen = useCallback(() => {
    if (!accountId) return;
    try { window.localStorage.setItem(todayIntroStorageKey(accountId), today); } catch (error) { /* storage can be blocked */ }
  }, [accountId, today]);

  // Open the intro once per local day per account. Reduced motion skips to docked.
  useEffect(() => {
    if (!accountId) return;
    let lastSeen = null;
    try { lastSeen = window.localStorage.getItem(todayIntroStorageKey(accountId)); } catch (error) { lastSeen = null; }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      markIntroSeen();
      return;
    }
    if (!shouldShowTodayIntro(lastSeen, today)) return;
    markIntroSeen();
    window.scrollTo(0, 0);
    setIntroRun((value) => value + 1);
    setIntroOpen(true);
  }, [accountId, today, markIntroSeen]);

  // Closing the intro only removes the overlay; the docked page is already behind it.
  const finishIntro = useCallback(() => {
    markIntroSeen();
    setIntroOpen(false);
  }, [markIntroSeen]);

  // Opening a deal keeps the intro mounted behind the drawer.
  const openFromIntro = useCallback((id) => {
    markIntroSeen();
    onOpen(id);
  }, [markIntroSeen, onOpen]);

  return (
    <div className={`today-page ${introOpen ? 'intro-active' : ''}`}>
      <PageHead kicker={longWeekday(today)} title="Today">
        <div className="today-actions">
          <NewLeadButton editable={editable} onClick={onNewLead} />
        </div>
      </PageHead>
      <div className="today-greeting-compact"><h2>Good day, {userName}<span className="greeting-dot">.</span></h2></div>
      <div className="today-dashboard-grid">
        <div className="today-main-column">
          <section className="today-actions-card" aria-labelledby="actions-heading">
            <div className="section-head">
              <div><span className="today-section-kicker">TODAY&apos;S CHECKLIST</span><h2 id="actions-heading">Next actions</h2></div>
              <div className="action-tabs" role="tablist" aria-label="Next actions">
                <button type="button" role="tab" aria-selected={taskTab === 'ready'} className={taskTab === 'ready' ? 'active' : ''} onClick={() => setTaskTab('ready')}>Ready <b>{ready.length}</b></button>
                <button type="button" role="tab" aria-selected={taskTab === 'waiting'} className={taskTab === 'waiting' ? 'active' : ''} onClick={() => setTaskTab('waiting')}>Waiting <b>{waiting.length}</b></button>
              </div>
            </div>
            {preview.length
              ? <ul className="task-list">{preview.map((task) => <TaskRow key={task.key} task={task} onOpen={openDeal} />)}</ul>
              : <EmptyState>{taskTab === 'ready' ? 'No moves ready right now.' : 'Nothing is waiting on a response.'}</EmptyState>}
            <div className="task-footer">
              {tasks.length > 4
                ? <button type="button" className="text-link" onClick={() => setActionsOpen(true)}>View all {tasks.length}</button>
                : <span className="task-hint">Open a deal to mark it waiting on them.</span>}
            </div>
          </section>
        </div>
        <div className="today-side-column">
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
          <section className="today-agenda" aria-labelledby="agenda-heading">
            <div className="section-head"><div><span className="today-section-kicker">NEXT 7 DAYS</span><h2 id="agenda-heading">Coming up</h2></div></div>
            <div className="agenda-list">
              {agenda.map(({ date, items }) => {
                const open = expandedDays.has(date);
                const shown = open ? items : items.slice(0, 2);
                return (
                  <div className="agenda-day" key={date}>
                    <div className="agenda-date">{dayHeading(date)}</div>
                    <div className="agenda-items">
                      {shown.map((item) => (
                        <button type="button" className="agenda-item" key={`${item.type}-${item.deal.id}`} onClick={() => onOpen(item.deal.id)}>
                          {item.type === 'closing' && <span className="agenda-tag">Closing</span>}
                          <span className="agenda-text">{item.type === 'closing' ? item.deal.homeowner : `${item.label} · ${item.deal.homeowner}`}</span>
                        </button>
                      ))}
                      {items.length > 2 && <button type="button" className="text-link agenda-more" onClick={() => toggleDay(date)}>{open ? 'Show less' : `+${items.length - 2} more`}</button>}
                      {!items.length && <span className="agenda-empty">No items</span>}
                    </div>
                  </div>
                );
              })}
            </div>
            {laterClosings.length > 0 && (
              <div className="agenda-footer">
                <button type="button" className="text-link" onClick={onLaterClosings}>Later closings</button>
              </div>
            )}
          </section>
        </div>
      </div>
      {actionsOpen && (
        <NextActionsDrawer
          tab={taskTab}
          setTab={setTaskTab}
          ready={ready}
          waiting={waiting}
          onClose={() => setActionsOpen(false)}
          onOpenDeal={openDeal}
        />
      )}
      {introOpen && (
        <TodayIntro
          key={introRun}
          tasks={ready}
          today={today}
          userName={userName}
          onDone={finishIntro}
          onOpenDeal={openFromIntro}
          externalPaused={detailOpen}
        />
      )}
    </div>
  );
}
