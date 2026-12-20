import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import { useAuth } from "../context/AuthContext";
import { unreadCount, useNotifications } from "../lib/store";

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/explore", label: "Explore" },
  { to: "/bookings", label: "My Bookings" },
  { to: "/plans", label: "Plans" },
];

const initials = (u) =>
  `${u?.firstName?.[0] ?? ""}${u?.lastName?.[0] ?? ""}`.toUpperCase() || "U";

export default function SiteNav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const unread = unreadCount(useNotifications());
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  // close the menu when clicking elsewhere / pressing Escape
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (!menuRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const signOut = async () => {
    setOpen(false);
    await logout();
    navigate("/");
  };

  return (
    <header className="fs-nav">
      <div className="fs-nav-inner">
        <Link to="/" aria-label="FlashDesk home"><Logo height={32} /></Link>

        <nav className="fs-links d-none d-md-flex" aria-label="Main">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `fs-link ${isActive || (l.to === "/explore" && pathname.startsWith("/workspaces")) ? "active" : ""}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="fs-nav-right" ref={menuRef}>
          {user ? (
            <>
              <Link to="/notifications" className={`fs-icon-btn ${pathname === "/notifications" ? "active" : ""}`} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
                <i className={`bi ${pathname === "/notifications" ? "bi-bell-fill" : "bi-bell"}`} />
                {unread > 0 && <span className="fs-dot" />}
              </Link>
              <span className="fs-user d-none d-sm-flex">
                <span className="fs-avatar">{initials(user)}</span>
                <span>{user.firstName} {user.lastName}</span>
              </span>
            </>
          ) : (
            <span className="d-none d-sm-flex gap-2">
              <Link to="/login" className="fs-link">Sign in</Link>
              <Link to="/get-started" className="fs-btn-dark">Create account</Link>
            </span>
          )}

          <button type="button" className="fs-icon-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <i className={`bi ${open ? "bi-x-lg" : "bi-list"}`} />
          </button>

          {open && (
            <div className="fs-menu" role="menu">
              <div className="d-md-none">
                {LINKS.map((l) => (
                  <Link key={l.to} to={l.to} role="menuitem" onClick={() => setOpen(false)}>{l.label}</Link>
                ))}
                <hr />
              </div>
              {user ? (
                <>
                  {user.role === "owner" && (
                    <Link to="/owner/hub" role="menuitem" onClick={() => setOpen(false)}>
                      <i className="bi bi-buildings" /> Owner Hub
                    </Link>
                  )}
                  <button type="button" role="menuitem" onClick={signOut}><i className="bi bi-box-arrow-right" /> Sign out</button>
                </>
              ) : (
                <>
                  <Link to="/login" role="menuitem" onClick={() => setOpen(false)}>Sign in</Link>
                  <Link to="/get-started" role="menuitem" onClick={() => setOpen(false)}>Create account</Link>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
