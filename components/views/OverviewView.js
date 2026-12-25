import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { actionTasks, calendarMonth, nextUp, shouldShowTodayIntro, todayIntroStorageKey } from '@/lib/logic.js';
import { greetingForHour, longWeekday } from '@/lib/format.js';
import { NewLeadButton, PageHead } from '../ui.js';
import AnimatedTaskList from '../AnimatedTaskList.js';
import NextActionsDrawer from '../drawers/NextActionsDrawer.js';
import TodayIntro from '../TodayIntro.js';

const dayHeading = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const monthHeading = (year, month) => new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const weekdayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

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
  const todayDate = new Date(`${today}T00:00:00`);
  const [calMonth, setCalMonth] = useState(() => ({ year: todayDate.getFullYear(), month: todayDate.getMonth() }));
  const [selectedDay, setSelectedDay] = useState(today);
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
  const weeks = calendarMonth(deals, calMonth.year, calMonth.month);
  const selectedItems = weeks.flat().find((cell) => cell.date === selectedDay)?.items || [];

  // Where the selected week sits in the grid, so the desktop callout can point at it.
  const selectedRow = Math.max(0, weeks.findIndex((week) => week.some((cell) => cell.date === selectedDay)));
  const calloutStyle = { '--cal-row-center': `${((selectedRow + 0.5) / weeks.length) * 100}%` };

  const shiftMonth = (delta) => {
    const target = new Date(calMonth.year, calMonth.month + delta, 1);
    const year = target.getFullYear();
    const month = target.getMonth();
    setCalMonth({ year, month });
    const cells = calendarMonth(deals, year, month).flat().filter((cell) => cell.inMonth);
    const withItems = cells.find((cell) => cell.items.length);
    setSelectedDay(withItems ? withItems.date : (cells[0]?.date || null));
  };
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
            <div className="section-head"><div><span className="today-section-kicker">CALENDAR</span><h2 id="agenda-heading">Coming up</h2></div></div>
            <div className="cal-head">
              <button type="button" className="cal-nav" aria-label="Previous month" onClick={() => shiftMonth(-1)}>‹</button>
              <strong className="cal-month">{monthHeading(calMonth.year, calMonth.month)}</strong>
              <button type="button" className="cal-nav" aria-label="Next month" onClick={() => shiftMonth(1)}>›</button>
            </div>
            <div className="cal-weekdays" aria-hidden="true">
              {weekdayNames.map((name, index) => <span key={index}>{name}</span>)}
            </div>
            <div className="cal-body">
              <div className="cal-grid">
                {weeks.flat().map((cell) => {
                  const hasClosing = cell.items.some((item) => item.type === 'closing');
                  const hasStep = cell.items.some((item) => item.type === 'step');
                  const classes = ['cal-day'];
                  if (!cell.inMonth) classes.push('outside');
                  if (cell.date === today) classes.push('today');
                  if (cell.date === selectedDay) classes.push('selected');
                  const label = `${dayHeading(cell.date)}${cell.items.length ? `, ${cell.items.length} ${cell.items.length === 1 ? 'item' : 'items'}` : ''}`;
                  return (
                    <button type="button" key={cell.date} className={classes.join(' ')} aria-label={label} aria-pressed={cell.date === selectedDay} onClick={() => setSelectedDay((day) => (day === cell.date ? null : cell.date))}>
                      <span className="cal-number">{cell.day}</span>
                      <span className="cal-dots" aria-hidden="true">
                        {hasClosing && <i className="cal-dot closing" />}
                        {hasStep && <i className="cal-dot step" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              {selectedDay && (
                <div className="cal-panel" aria-live="polite" style={calloutStyle}>
                  <div className="cal-panel-date">{dayHeading(selectedDay)}</div>
                  <div className="cal-items">
                    {selectedItems.map((item) => (
                      <button type="button" className={`agenda-item ${item.type}`} key={`${item.type}-${item.deal.id}`} onClick={() => onOpen(item.deal.id)}>
                        <span className="agenda-text">
                          <strong className="agenda-name">{item.deal.homeowner}</strong>
                          {item.type === 'step' && <span className="agenda-step">{item.label}</span>}
                        </span>
                        <span className="agenda-tag">{item.type === 'closing' ? 'Closing' : 'Next step'}</span>
                      </button>
                    ))}
                    {!selectedItems.length && <span className="agenda-empty">No items</span>}
                  </div>
                </div>
              )}
            </div>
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
