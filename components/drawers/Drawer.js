import { useEffect } from 'react';

// Full-page deal view. The page behind is locked while this view scrolls.
export default function Drawer({ eyebrow, title, subtitle, onClose, children }) {
  useEffect(() => {
    const { body, documentElement } = document;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight };
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      body.style.overflow = previous.overflow;
      body.style.paddingRight = previous.paddingRight;
    };
  }, []);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <div className="drawer-page">
          <div className="drawer-head">
            <button className="drawer-back" aria-label="Back" onClick={onClose}><span aria-hidden="true">←</span></button>
            <div>
              {eyebrow && <div className="eyebrow">{eyebrow}</div>}
              <h2>{title}</h2>
              <div className="detail-address">{subtitle}</div>
            </div>
          </div>
          {children}
        </div>
      </aside>
    </div>
  );
}
