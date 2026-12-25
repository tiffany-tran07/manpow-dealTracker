const NAV = {
  overview: { icon: '◷', label: 'Today' },
  deals: { icon: '▥', label: 'Deals' },
  agents: { icon: '◉', label: 'Agents' },
  homes: { icon: '⌂', label: 'Properties' }
};

const navFor = (user) => (user.name === 'Priya'
  ? ['overview', 'agents', 'homes']
  : ['overview', 'deals', 'homes']);

export default function Topbar({ user, view, onNavigate, onSignOut }) {
  return (
    <header className="app-topbar">
      <div className="topbar-brand">
        <span className="brand-mark" aria-hidden="true">◐</span>
        <span>porchlight</span>
      </div>
      <nav className="topbar-nav" aria-label="Workspace">
        {navFor(user).map((item) => {
          const label = item === 'overview' && user.name === 'Priya' ? 'Manager' : NAV[item].label;
          const active = view === item;
          return (
            <button
              type="button"
              className={`topbar-link ${active ? 'active' : ''}`}
              key={item}
              aria-current={active ? 'page' : undefined}
              onClick={() => onNavigate(item)}
            >
              <span aria-hidden="true">{NAV[item].icon}</span>
              {label}
            </button>
          );
        })}
      </nav>
      <div className="topbar-profile">
        <span className="topbar-avatar" aria-hidden="true">{user.initials}</span>
        <span className="topbar-profile-copy"><b>{user.name}</b><small>{user.role}</small></span>
        <button type="button" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}
