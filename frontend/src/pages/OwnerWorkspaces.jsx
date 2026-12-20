import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import OwnerShell from "../components/OwnerShell";
import FormAlert from "../components/FormAlert";
import DeleteWorkspaceModal from "../components/DeleteWorkspaceModal";
import { fetchMyWorkspaces, updateWorkspace } from "../api/site";
import { toForm, formToBody } from "../lib/workspaceForm";
import { fmtEGP } from "../lib/exploreData";

export default function OwnerWorkspaces() {
  const location = useLocation();
  const nav = useNavigate();
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.flash || "");
  const [toDelete, setToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = () => fetchMyWorkspaces().then((d) => setList(d.workspaces)).catch(() => setError("We couldn't load your workspaces. Please try again."));
  useEffect(() => { load(); window.history.replaceState({}, ""); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Publish / hide = save the same workspace with another status
  const toggleStatus = async (w) => {
    const next = w.status === "published" ? "draft" : "published";
    const { errors, body } = formToBody({ ...toForm(w), status: next });
    if (Object.keys(errors).length) { setError(errors.photos || "Open the workspace and fix the highlighted fields first."); return; }
    setBusyId(w.id); setError(""); setNotice("");
    try {
      await updateWorkspace(w.id, body);
      setNotice(next === "published" ? `${w.name} is published.` : `${w.name} is hidden (draft).`);
      await load();
    } catch (err) { setError(err.response?.data?.message || "Could not change the status."); }
    setBusyId(null);
  };

  return (
    <OwnerShell>
      <div className="fs-owner-head">
        <div>
          <h1>My Workspaces</h1>
          <p className="fs-muted">Places you list on FlashDesk. Each one can have several space types (desks, meeting rooms…).</p>
        </div>
        <Link to="/owner/workspaces/new" className="fs-btn-dark"><i className="bi bi-plus-lg" /> Add Workspace</Link>
      </div>

      {notice && <FormAlert type="success">{notice}</FormAlert>}
      <FormAlert>{error}</FormAlert>

      {!list && !error && <p className="fs-muted">Loading…</p>}
      {list && list.length === 0 && (
        <div className="fs-owner-empty">
          <i className="bi bi-building" />
          <h2>No workspaces yet</h2>
          <p>Add your first workspace and members can start booking it.</p>
          <Link to="/owner/workspaces/new" className="fs-btn-dark">Add your first workspace</Link>
        </div>
      )}

      {list && list.length > 0 && (
        <div className="fs-owner-grid">
          {list.map((w) => {
            const from = w.spaceTypes.length ? Math.min(...w.spaceTypes.map((t) => t.dayPassPrice)) : null;
            return (
              <article key={w.id} className="fs-owner-card">
                <div className="fs-owner-cover" style={w.photos[0] ? { backgroundImage: `url(${w.photos[0]})` } : undefined} role="img" aria-label={w.photos[0] ? `${w.name} cover photo` : "No photo yet"}>
                  {!w.photos[0] && <i className="bi bi-image" />}
                  <span className={`fs-status ${w.status}`}>{w.status === "published" ? "Published" : "Draft"}</span>
                </div>
                <div className="fs-owner-info">
                  <h2>{w.name}</h2>
                  <p className="fs-muted"><i className="bi bi-geo-alt" /> {w.neighborhood}, Alexandria</p>
                  <p className="fs-owner-stats">
                    <span>{w.spaceTypes.length} space {w.spaceTypes.length === 1 ? "type" : "types"}</span>
                    {from !== null && <span>from {fmtEGP(from)} EGP / day</span>}
                    <span>{w.upcomingBookings} upcoming {w.upcomingBookings === 1 ? "booking" : "bookings"}</span>
                  </p>
                </div>
                <div className="fs-owner-btns">
                  <Link to={`/owner/workspaces/${w.id}/edit`} className="fs-btn-dark sm"><i className="bi bi-pencil" /> Edit</Link>
                  {w.status === "published" && <Link to={`/workspaces/${w.id}`} className="fs-btn-outline sm">View page</Link>}
                  <button type="button" className="fs-btn-outline sm" disabled={busyId === w.id} onClick={() => toggleStatus(w)}>{w.status === "published" ? "Hide" : "Publish"}</button>
                  <button type="button" className="fs-btn-icon-danger" aria-label={`Delete ${w.name}`} onClick={() => setToDelete(w)}><i className="bi bi-trash" /></button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {toDelete && <DeleteWorkspaceModal workspace={toDelete} onClose={() => setToDelete(null)}
        onDeleted={(w) => { setToDelete(null); setList((l) => l.filter((x) => x.id !== w.id)); setNotice(`${w.name} was deleted.`); }} />}
    </OwnerShell>
  );
}
