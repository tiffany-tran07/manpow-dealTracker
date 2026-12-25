import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { actionTasks, nextUp, shouldShowTodayIntro, todayIntroStorageKey } from '@/lib/logic.js';
import { greetingForHour, longWeekday } from '@/lib/format.js';
import { NewLeadButton, PageHead } from '../ui.js';
import AnimatedTaskList from '../AnimatedTaskList.js';
import NextActionsDrawer from '../drawers/NextActionsDrawer.js';
import TodayIntro from '../TodayIntro.js';
import NextUpCard from '../NextUpCard.js';
import ComingUp from '../ComingUp.js';

// Same breakpoint as the side-by-side phone layout in porchlight.css.
const PHONE_QUERY = '(max-width: 540px)';
const subscribeToPhone = (onChange) => {
  const query = window.matchMedia(PHONE_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const isPhoneNow = () => window.matchMedia(PHONE_QUERY).matches;

// Today: decide what to do next. Left column: greeting and the Next actions
// checklist. Right column: Next up above the Coming up calendar.
// On phones the checklist and Next up sit side by side above the
// calendar. The first visit of the local day opens the intro overlay; the
// docked layout stays visible behind it.
export default function OverviewView({ deals, today, onOpen, onNewLead, editable, userName = 'there', accountId = null, detailOpen = false }) {
  const [taskTab, setTaskTab] = useState('ready');
  const [actionsOpen, setActionsOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [introRun, setIntroRun] = useState(0);

  const { ready, waiting } = actionTasks(deals, today);
  const tasks = taskTab === 'ready' ? ready : waiting;
  const isPhone = useSyncExternalStore(subscribeToPhone, isPhoneNow, () => false);
  const previewLimit = isPhone ? 3 : 4;
  const preview = tasks.slice(0, previewLimit);
  const next = nextUp(deals, today);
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
      <div className="today-greeting-compact"><h2>{greetingForHour(new Date().getHours())}, {userName}<span className="greeting-dot">.</span></h2></div>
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
            <AnimatedTaskList
              key={taskTab}
              tasks={preview}
              onOpen={openDeal}
              emptyMessage={taskTab === 'ready' ? 'No moves ready right now.' : 'Nothing is waiting on a response.'}
            />
            <div className="task-footer">
              {tasks.length > previewLimit
                ? <button type="button" className="text-link" onClick={() => setActionsOpen(true)}>View all {tasks.length}</button>
                : <span className="task-hint">Open a deal to mark it waiting on them.</span>}
            </div>
          </section>
          <div className="today-art" role="img" aria-label="Painting of a sunny front porch with flower pots and a bench" />
        </div>
        <div className="today-side-column">
          <NextUpCard task={next} onOpen={onOpen} />
          <ComingUp deals={deals} today={today} onOpen={onOpen} />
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
