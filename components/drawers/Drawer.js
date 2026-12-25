// Centered dialog over a backdrop. Clicking the backdrop or × closes it.
export default function Drawer({ eyebrow, title, subtitle, onClose, children }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <div className="eyebrow">{eyebrow}</div>
            <h2>{title}</h2>
            <div className="detail-address">{subtitle}</div>
          </div>
          <button className="close-btn" aria-label="Close" onClick={onClose}>×</button>
        </div>
        {children}
      </aside>
    </div>
  );
}
