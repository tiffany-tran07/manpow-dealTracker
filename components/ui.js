// Small shared building blocks.

import { missingContactInfo } from '@/lib/logic.js';

// Red dot shown beside a person or deal that has no phone or email yet.
export function ContactDot({ deal, label = 'No phone or email' }) {
  if (!missingContactInfo(deal)) return null;
  return <span className="need-dot" role="img" aria-label={label} title="No phone or email" />;
}

export function Button({ children, className = '', ...props }) {
  return <button className={`button ${className}`} {...props}>{children}</button>;
}

export function StatusPill({ label, tone }) {
  return <span className={`status-pill ${tone}`}>{label}</span>;
}

export function PageHead({ kicker, title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        {kicker && <div className="eyebrow">{kicker}</div>}
        <h1>{title}</h1>
        {sub && <div className="subhead">{sub}</div>}
      </div>
      {children}
    </div>
  );
}

export function SearchInput({ value, onChange, label = 'Search deals', placeholder = 'Search deals' }) {
  return <input className="search" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />;
}

export function NewLeadButton({ editable, onClick }) {
  return editable ? <Button onClick={onClick}>＋ New lead</Button> : null;
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      {title && <strong>{title}</strong>}
      {children}
    </div>
  );
}

// Decorative "PORCHLIGHT / ..." header line used by the landscape panels.
export function Topline({ label, live, className = 'landscape-topline', liveClass = 'landscape-live' }) {
  return (
    <div className={className}>
      <span>{label}</span>
      {live && <span className={liveClass}><i /> {live}</span>}
    </div>
  );
}

export function SortSelect({ options, value, onChange }) {
  return (
    <label className="sort-select">
      Sort
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
  );
}
