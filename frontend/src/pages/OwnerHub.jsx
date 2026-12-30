import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import OwnerShell from "../components/OwnerShell";
import { useAuth } from "../context/AuthContext";
import { fetchMyWorkspaces } from "../api/site";
import { fmtEGP } from "../lib/exploreData";


const showDate = (value) => {
  const d = new Date(`${value}T00:00`);
  return `${d.getDate()} ${d.toLocaleDateString("en-US", { month: "short" })} ${d.getFullYear()}`;
};

const toValue = (date) => date.toLocaleDateString("en-CA");

export default function OwnerHub() {
  const { user } = useAuth();
  const bookings = []; // need api

  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("requests");
  const [from, setFrom] = useState(toValue(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)));
  const [to, setTo] = useState(toValue(new Date()));
  const [showDates, setShowDates] = useState(false);

  
  const inRange = bookings.filter((b) => {
    const day = b.start.slice(0, 10);
    return day >= from && day <= to;
  });
  const count = (status) => inRange.filter((b) => b.status === status).length;
  const total = (status) => bookings.filter((b) => b.status === status).length;

  useEffect(() => {
    fetchMyWorkspaces()
      .then((d) => setList(d.workspaces))
      .catch(() => setError("We couldn't load your workspaces."));
  }, []);

  return (
    <OwnerShell active="Dashboard">
      <div className="fs-hub hub-layout">
        <div className="hub-main">
          <h1>Your bookings are live, {user?.firstName}.</h1>

          <div className="hub-filters">
            <h2><i className="bi bi-bar-chart-line" /> Statistics</h2>

            <div className="hub-select">
              <select aria-label="Workspace">
                <option>All workspaces</option>
                {list?.map((w) => <option key={w.id}>{w.name}</option>)}
              </select>
              <i className="bi bi-chevron-down" />
            </div>

            <div className="hub-date">
              <button type="button" onClick={() => setShowDates(!showDates)}>
                <i className="bi bi-calendar" />
                {showDate(from)} – {showDate(to)}
                <i className="bi bi-chevron-down" />
              </button>
              {showDates && (
                <div className="hub-date-menu">
                  <input type="date" aria-label="From" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} />
                  <input type="date" aria-label="To" value={to} min={from} onChange={(e) => e.target.value && setTo(e.target.value)} />
                </div>
              )}
            </div>
          </div>

          <div className="hub-cards">
            <section className="fs-panel">
              <div className="hub-head"><h2>Bookings</h2><span>Selected dates</span></div>
              <div className="hub-body">
                <div className="hub-donut"><strong>{inRange.length}</strong>bookings</div>
                <div className="hub-stats">
                  <div className="green"><b>{count("confirmed")}</b>Confirmed</div>
                  <div><b>{count("expired")}</b>Expired</div>
                  <div><b>{count("declined")}</b>Declined</div>
                  <div className="navy"><b>{count("cancelled")}</b>Cancelled</div>
                  <div><b>{count("no_show")}</b>No show</div>
                </div>
              </div>
            </section>

            <section className="fs-panel">
              <div className="hub-head"><h2>Bookings over time</h2><span>Weekly report <i className="bi bi-chevron-down" /></span></div>
              <p><span className="dot confirmed">●</span> Confirmed bookings <span className="dot">●</span> Missed bookings</p>
              <svg className="hub-chart" viewBox="0 0 300 140" width="100%">
                {[3, 2, 1, 0].map((n, i) => (
                  <g key={n}>
                    <text x="0" y={13 + i * 35}>{n}</text>
                    <line x1="15" x2="300" y1={10 + i * 35} y2={10 + i * 35} stroke="#e6e3da" />
                  </g>
                ))}
                {[1, 2, 3, 4, 5].map((week, i) => (
                  <text key={week} x={20 + i * 62} y="135">Week {week}</text>
                ))}
              </svg>
            </section>
          </div>

          <section className="fs-panel hub-customers">
            <span><i className="bi bi-person-plus" /> New customers <strong>{new Set(inRange.map((b) => b.customer)).size}</strong></span>
            <span>Across all workspaces</span>
          </section>

          <section className="fs-panel">
            <div className="hub-head">
              <h2>Listings <small>{list?.length ?? 0} workspaces</small></h2>
              <Link to="/owner/workspaces">See all <i className="bi bi-arrow-up-right" /></Link>
            </div>
            {error && <p>{error}</p>}
            {!list && !error && <p>Loading…</p>}
            {list?.length === 0 && <p>No workspaces yet.</p>}
            {list?.length > 0 && (
              <div className="table-responsive">
                <table className="table align-middle">
                  <thead>
                    <tr><th>Photo</th><th>Listing name</th><th>Type</th><th>Capacity</th><th>Payment</th><th>Qty</th><th>Status</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {list.map((w) => {
                      const first = w.spaceTypes[0];
                      return (
                        <tr key={w.id}>
                          <td>{w.photos[0] && <img className="hub-photo" src={w.photos[0]} alt="" />}</td>
                          <td>{w.name}</td>
                          <td>{first?.type ?? "—"}</td>
                          <td>{first?.capacity ?? "—"}</td>
                          <td>{first ? `EGP ${fmtEGP(first.hourlyPrice)}/h` : "—"}</td>
                          <td>{first?.quantity ?? "—"}</td>
                          <td>{w.status === "published" ? "Published" : "Draft"}</td>
                          <td><Link to={`/owner/workspaces/${w.id}/edit`}>Open</Link></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="hub-side">
          <div className="hub-tabs">
            <button type="button" className={tab === "requests" ? "on" : ""} onClick={() => setTab("requests")}>Request {total("pending")}</button>
            <button type="button" className={tab === "recent" ? "on" : ""} onClick={() => setTab("recent")}>Recent bookings {total("confirmed")}</button>
          </div>

          <p>{tab === "requests" ? "No pending requests." : "No bookings yet."}</p>

          <div className="hub-guide">
            <strong>Keep your listings moving.</strong>
            <p>Add clear photos and publish your workspaces.</p>
          </div>

          <div className="hub-help">
            <span><i className="bi bi-question-circle" /> Need a hand?</span>
            <span>Support <i className="bi bi-arrow-up-right" /></span>
          </div>
        </aside>
      </div>
    </OwnerShell>
  );
}
