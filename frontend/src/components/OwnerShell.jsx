import { Link, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";

const MENU = [
  { label: "Dashboard", icon: "bi-grid" },
  { label: "My Workspaces", icon: "bi-building", to: "/owner/workspaces" },
  { label: "Team", icon: "bi-people" },
  { label: "Bookings", icon: "bi-calendar-check" },
  { label: "Availability", icon: "bi-calendar3" },
  { label: "Earnings", icon: "bi-graph-up-arrow" },
  { label: "Reviews", icon: "bi-chat-square-text" },
  { label: "Partner Plan", icon: "bi-person-badge", to: "/owner/setup/plan" },
  { label: "Settings", icon: "bi-gear" },
  { label: "Support", icon: "bi-headset" },
];

// Layout of the owner area: top bar + sidebar. Only the pages that exist are links.
export default function OwnerShell({ active = "My Workspaces", children }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Owner";
  const initials = name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="fs-owner">
      <header className="fs-owner-top">
        <Link to="/owner/hub" aria-label="Owner hub"><Logo height={30} /></Link>
        <div className="fs-owner-actions">
          <Link to="/owner/workspaces/new" className="fs-btn-dark sm"><i className="bi bi-plus-lg" /> Add Workspace</Link>
          <span className="fs-avatar" aria-hidden="true">{initials}</span>
          <span className="fs-owner-name">{name}</span>
          <button type="button" className="fs-btn-outline sm" onClick={async () => { await logout(); nav("/login"); }}>Sign out</button>
        </div>
      </header>
      <div className="fs-owner-body">
        <nav className="fs-owner-side" aria-label="Owner menu">
          {MENU.map((m) => m.to
            ? <Link key={m.label} to={m.to} className={m.label === active ? "on" : ""} aria-current={m.label === active ? "page" : undefined}><i className={`bi ${m.icon}`} /> {m.label}</Link>
            : <span key={m.label} className="soon" title="Coming soon"><i className={`bi ${m.icon}`} /> {m.label}</span>)}
        </nav>
        <main className="fs-owner-main">{children}</main>
      </div>
    </div>
  );
}
