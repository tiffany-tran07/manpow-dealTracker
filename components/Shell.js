import { useState } from 'react';

const NAV = {
  overview: { icon: '◷', label: 'Overview' },
  deals: { icon: '▥', label: 'Deals' },
  agents: { icon: '◉', label: 'Agents' },
  homes: { icon: '⌂', label: 'Homes' },
  contacts: { icon: '◎', label: 'Contacts' }
};

export const navFor = (role) => (role === 'Priya'
  ? ['overview', 'agents', 'homes', 'contacts']
  : ['overview', 'deals', 'homes', 'contacts']);

export function Sidebar({ user, view, onNavigate, onSignOut }) {
  const role = user.name;
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand"><span className="brand-mark">◐</span><span>porchlight</span></div>
      <button
        type="button"
        className="sidebar-toggle"
        aria-label={collapsed ? 'Expand sidebar' : 'Compress sidebar'}
        aria-expanded={!collapsed}
        onClick={() => setCollapsed((value) => !value)}
      >
        <span aria-hidden="true">{collapsed ? '›' : '‹'}</span><b>{collapsed ? '' : 'Compress'}</b>
      </button>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="nav-list">
        {navFor(role).map((item) => (
          <button
            className={`nav-item ${view === item ? 'active' : ''}`}
            key={item}
            title={collapsed ? NAV[item].label : undefined}
            aria-label={collapsed ? NAV[item].label : undefined}
            onClick={() => onNavigate(item)}
          >
            <span className="nav-icon">{NAV[item].icon}</span><span className="nav-label">{NAV[item].label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="workspace-label">SIGNED IN</div>
        <div className="account-card">
          <span className="avatar">{user.initials}</span>
          <span className="account-copy"><strong>{user.name} · {user.role}</strong><small>{user.email}</small></span>
        </div>
        <div className="role-note">{user.role === 'Manager' ? 'Read-only manager view across every deal.' : 'You see and edit your own deals.'}</div>
        <button type="button" className="sign-out" onClick={onSignOut} title={collapsed ? 'Sign out' : undefined} aria-label="Sign out">
          <span aria-hidden="true">⎋</span><b>Sign out</b>
        </button>
      </div>
    </aside>
  );
}

export function Topbar({ user, onSignOut }) {
  return (
    <header className="topbar">
      <div className="mobile-brand"><span className="brand-mark">◐</span> porchlight</div>
      <div className="topbar-actions">
        <span className="topbar-user">{user.name}</span>
        <button type="button" className="sign-out topbar-sign-out" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}
