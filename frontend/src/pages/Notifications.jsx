import { useState } from "react";
import { Link } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { notifyActions, timeAgo, unreadCount, useNotifications } from "../lib/store";

const TABS = [["all", "All"], ["booking", "Bookings"], ["feedback", "Feedback"], ["reward", "Rewards"]];
const PAGE = 10;

export default function Notifications() {
  const list = useNotifications();
  const [tab, setTab] = useState("all");
  const [shown, setShown] = useState(PAGE);
  const [armed, setArmed] = useState(false);

  const count = (k) => (k === "all" ? list.length : list.filter((n) => n.kind === k).length);
  const filtered = list.filter((n) => tab === "all" || n.kind === tab);
  const visible = filtered.slice(0, shown);
  const unread = unreadCount(list);

  return (
    <div className="fs-page">
      <SiteNav />
      <main className="fs-container fs-notif">
        <div className="fs-notif-head">
          <div>
            <h1>Notifications</h1>
            <p className="fs-muted">Your bookings, rewards and updates in one place</p>
          </div>
          <div className="fs-notif-actions">
            <span className="fs-unread"><i className="bi bi-circle-fill" /> {unread} Unread</span>
            <button type="button" className="fs-btn-outline" onClick={notifyActions.markAllRead} disabled={!unread}><i className="bi bi-check2-all" /> Mark all as read</button>
            <button type="button" className="fs-btn-danger-outline" disabled={!list.length} onClick={() => { if (armed) { notifyActions.deleteAll(); setArmed(false); } else setArmed(true); }} onBlur={() => setArmed(false)}>
              <i className="bi bi-trash3" /> {armed ? "Tap again to confirm" : "Delete all"}
            </button>
          </div>
        </div>

        <div className="fs-tabs" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => { setTab(k); setShown(PAGE); }}>
              {l} {k === "all" ? count(k) : `(${count(k)})`}
            </button>
          ))}
        </div>

        <div className="fs-notif-list">
          {visible.length === 0 ? (
            <div className="fs-empty flat">
              <i className="bi bi-bell-slash" />
              <strong>{list.length ? "Nothing in this tab" : "You're all caught up"}</strong>
              <span>{list.length ? "Try another filter." : "New booking updates and rewards will show up here."}</span>
              {!list.length && <button type="button" className="fs-link-btn" onClick={notifyActions.reset}>Restore sample notifications</button>}
            </div>
          ) : visible.map((n) => (
            <article key={n.id} className={`fs-notif-item ${n.unread ? "unread" : ""} ${n.highlight ? "highlight" : ""}`} onClick={() => n.unread && notifyActions.markRead(n.id)}>
              <span className={`fs-notif-icon ${n.tone}`}><i className={`bi ${n.icon}`} />{n.unread && <b className="fs-udot" aria-label="Unread" />}</span>
              <div className="fs-notif-body">
                <header><h3>{n.title}</h3><time>{timeAgo(n)}</time></header>
                <p>{n.body}</p>
                {n.actions?.length > 0 && (
                  <div className="fs-notif-btns">
                    {n.actions.map((a) => {
                      const cls = `fs-na ${a.primary ? "primary" : a.outline ? "outline" : a.pillOutline ? "pill-outline" : a.soft ? "soft" : a.danger ? "danger" : "ghost"}`;
                      const inner = <>{a.icon && <i className={`bi ${a.icon}`} />} {a.label}{a.arrow && <i className="bi bi-arrow-right" />}{a.external && <i className="bi bi-arrow-up-right" />}</>;
                      if (a.dismiss || a.cancel) return <button key={a.label} type="button" className={cls} onClick={(e) => { e.stopPropagation(); notifyActions.remove(n.id); }}>{inner}</button>;
                      return <Link key={a.label} to={a.to} className={cls}>{inner}</Link>;
                    })}
                  </div>
                )}
              </div>
              <button type="button" className="fs-trash" aria-label={`Delete notification: ${n.title}`} onClick={(e) => { e.stopPropagation(); notifyActions.remove(n.id); }}><i className="bi bi-trash3" /></button>
            </article>
          ))}
        </div>

        <div className="fs-notif-foot">
          <span className="fs-muted">Showing {visible.length} of {filtered.length} notifications</span>
          <button type="button" className="fs-btn-outline" disabled={shown >= filtered.length} onClick={() => setShown((s) => s + PAGE)}>Load more</button>
        </div>
      </main>
      <SiteFooter variant="guest" />
    </div>
  );
}
