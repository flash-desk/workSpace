import { useEffect, useRef } from "react";

// Accessible dialog: Esc / backdrop click closes, focus moves into it, page scroll is locked.
export default function Modal({ title, subtitle, icon = "bi-cup-hot", iconTone = "navy", badge, onClose, children, footer, size = "md" }) {
  const ref = useRef(null);

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && ref.current) { // keep focus inside the dialog
        const f = ref.current.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="fs-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`fs-modal ${size}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header className="fs-modal-head">
          <span className={`fs-modal-icon ${iconTone}`}><i className={`bi ${icon}`} /></span>
          <div className="fs-modal-titles">
            <h2>{title}{badge && <span className={`fs-modal-badge ${badge.tone || ""}`}>{badge.text}</span>}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="fs-modal-close" aria-label="Close" onClick={onClose}><i className="bi bi-x-lg" /></button>
        </header>
        <div className="fs-modal-body">{children}</div>
        {footer && <footer className="fs-modal-foot">{footer}</footer>}
      </div>
    </div>
  );
}
