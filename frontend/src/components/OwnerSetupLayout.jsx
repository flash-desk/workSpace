import { Link } from "react-router-dom";
import Logo from "./Logo";

// Shared shell for the owner onboarding steps (step 1 is account creation).
// `action` is the button on the right of the header: { label, to?, onClick?, icon? }.
export default function OwnerSetupLayout({ step, total = 3, title, subtitle, action, children, wide = false }) {
  const actionContent = action && (
    <>
      {action.icon && <i className={`bi ${action.icon}`} />} {action.label}
    </>
  );
  return (
    <div className="fs-page fs-setup">
      <header className="fs-nav">
        <div className="fs-nav-inner">
          <Link to="/" aria-label="FlashDesk home"><Logo height={32} /></Link>
          <div className="d-flex align-items-center gap-3">
            <span className="fs-step-label">Step {step} of {total}</span>
            {action && (action.to
              ? <Link to={action.to} className="fs-btn-outline">{actionContent}</Link>
              : <button type="button" className="fs-btn-outline" onClick={action.onClick}>{actionContent}</button>)}
          </div>
        </div>
      </header>

      <main className={`fs-setup-main ${wide ? "wide" : ""}`}>
        <div className="fs-progress" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={`Step ${step} of ${total}`}>
          {Array.from({ length: total }, (_, i) => <span key={i} className={i < step ? "on" : ""} />)}
        </div>
        <h1 className="fs-setup-title">{title}</h1>
        {subtitle && <p className="fs-setup-sub">{subtitle}</p>}
        {children}
      </main>

      <footer className="fs-setup-footer">
        <div className="fs-nav-inner">
          <span>© {new Date().getFullYear()} WorkSpace Alexandria LLC. All rights reserved.</span>
          <span className="d-flex gap-3"><span>Terms</span><span>Privacy</span><span>Partner Support</span></span>
        </div>
      </footer>
    </div>
  );
}
