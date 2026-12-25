import { useState } from 'react';
import { calendarMonth } from '@/lib/logic.js';

const dayHeading = (date) => new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const monthHeading = (year, month) => new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const weekdayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Month calendar of closings and next steps, with the selected day's deals.
export default function ComingUp({ deals, today, onOpen, initialDay = today }) {
  const todayDate = new Date(`${today}T00:00:00`);
  const [calMonth, setCalMonth] = useState(() => ({ year: todayDate.getFullYear(), month: todayDate.getMonth() }));
  const [selectedDay, setSelectedDay] = useState(initialDay);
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
  return (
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
  );
}
