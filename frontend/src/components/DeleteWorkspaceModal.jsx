import { useState } from "react";
import Modal from "./Modal";
import FormAlert from "./FormAlert";
import { deleteWorkspace } from "../api/site";

// Asks first. The server refuses while there are upcoming bookings and says why.
export default function DeleteWorkspaceModal({ workspace, onClose, onDeleted }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const confirm = async () => {
    setBusy(true); setError("");
    try { await deleteWorkspace(workspace.id); onDeleted(workspace); }
    catch (err) { setError(err.response?.data?.message || "Could not delete the workspace. Try again."); setBusy(false); }
  };
  return (
    <Modal title="Delete this workspace?" subtitle={workspace.name} icon="bi-trash" iconTone="red" onClose={onClose}
      footer={<>
        <button type="button" className="fs-btn-outline" onClick={onClose} disabled={busy}>Keep it</button>
        <button type="button" className="fs-btn-danger" onClick={confirm} disabled={busy}>{busy ? "Deleting…" : "Delete workspace"}</button>
      </>}>
      <p>This permanently removes the workspace, its space types, photos and past bookings. It can't be undone.</p>
      <p className="fs-muted">Just want to hide it for a while? Edit it and set the status to Draft instead.</p>
      <FormAlert>{error}</FormAlert>
    </Modal>
  );
}
