import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import OwnerShell from "../components/OwnerShell";
import FormAlert from "../components/FormAlert";
import LocationPicker from "../components/LocationPicker";
import DeleteWorkspaceModal from "../components/DeleteWorkspaceModal";
import { createWorkspace, fetchMyWorkspace, updateWorkspace, uploadWorkspacePhotos } from "../api/site";
import { blankForm, blankType, formToBody, toForm } from "../lib/workspaceForm";
import { AMENITY_INFO, AREA_OPTIONS, TYPE_OPTIONS, hourLabel } from "../lib/exploreData";

const HOURS = Array.from({ length: 49 }, (_, i) => i / 2); // 0, 0.5 ... 24
const PRESET_AMENITIES = [...Object.keys(AMENITY_INFO), "Whiteboard", "Call Booths", "Lockers", "Parking"];
const MAX_PHOTOS = 8;

function Field({ label, error, children, className = "" }) {
  return (
    <label className={`fs-field ${className}`}>
      <span>{label}</span>
      {children}
      {error && <small className="fs-field-err">{error}</small>}
    </label>
  );
}

export default function OwnerWorkspaceForm() {
  const { id } = useParams(); // missing = creating
  const editing = Boolean(id);
  const nav = useNavigate();
  const [f, setF] = useState(blankForm);
  const [loaded, setLoaded] = useState(!editing);
  const [loadError, setLoadError] = useState("");
  const [saved, setSaved] = useState(null); // the workspace as last saved (edit mode)
  const [errors, setErrors] = useState({});
  const [tried, setTried] = useState(false); // after the first save attempt, errors update as the owner fixes fields
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState("");
  const [custom, setCustom] = useState("");
  const [askDelete, setAskDelete] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!editing) return;
    fetchMyWorkspace(id)
      .then((d) => { setF(toForm(d.workspace)); setSaved(d.workspace); setLoaded(true); })
      .catch((err) => setLoadError(err.response?.status === 404 ? "We couldn't find that workspace." : "We couldn't load the workspace. Please try again."));
  }, [id, editing]);

  useEffect(() => { if (tried) setErrors(formToBody(f).errors); }, [f, tried]);

  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const setType = (i, patch) => setF((s) => ({ ...s, spaceTypes: s.spaceTypes.map((t, j) => (j === i ? { ...t, ...patch } : t)) }));
  const is247 = f.opensAt === 0 && f.closesAt === 24;
  const pin = Number.isFinite(parseFloat(f.lat)) && Number.isFinite(parseFloat(f.lng)) ? { lat: parseFloat(f.lat), lng: parseFloat(f.lng) } : null;

  const toggleAmenity = (a) => set({ amenities: f.amenities.includes(a) ? f.amenities.filter((x) => x !== a) : [...f.amenities, a] });
  const addCustom = () => {
    const a = custom.trim();
    if (!a) return;
    if (!f.amenities.some((x) => x.toLowerCase() === a.toLowerCase())) set({ amenities: [...f.amenities, a.slice(0, 40)] });
    setCustom("");
  };
  const shownAmenities = [...PRESET_AMENITIES, ...f.amenities.filter((a) => !PRESET_AMENITIES.includes(a))];

  const onFiles = async (e) => {
    const files = [...e.target.files];
    e.target.value = "";
    setPhotoError("");
    if (!files.length) return;
    if (f.photos.length + files.length > MAX_PHOTOS) return setPhotoError(`You can add up to ${MAX_PHOTOS} photos.`);
    const bad = files.find((x) => !["image/jpeg", "image/png", "image/webp"].includes(x.type) || x.size > 5 * 1024 * 1024);
    if (bad) return setPhotoError(`${bad.name}: use a JPG, PNG or WEBP image up to 5 MB.`);
    setUploading(true);
    try {
      const { urls } = await uploadWorkspacePhotos(files);
      setF((s) => ({ ...s, photos: [...s.photos, ...urls] }));
    } catch (err) { setPhotoError(err.response?.data?.message || "Upload failed. Try again."); }
    setUploading(false);
  };
  const makeCover = (i) => set({ photos: [f.photos[i], ...f.photos.filter((_, j) => j !== i)] });

  const submit = async (e) => {
    e.preventDefault();
    setServerError("");
    const { errors: errs, body } = formToBody(f);
    setErrors(errs);
    setTried(true);
    if (Object.keys(errs).length) {
      setServerError("Please fix the highlighted fields.");
      setTimeout(() => document.querySelector(".fs-field-err, .fs-section-err")?.scrollIntoView({ block: "center", behavior: "smooth" }), 50);
      return;
    }
    setSaving(true);
    try {
      if (editing) await updateWorkspace(id, body); else await createWorkspace(body);
      nav("/owner/workspaces", { state: { flash: editing ? `${body.name} was saved.` : `${body.name} was created.` } });
    } catch (err) {
      setServerError(err.response?.data?.message || "Could not save. Check your connection and try again.");
      setSaving(false);
    }
  };

  if (loadError) return <OwnerShell><FormAlert>{loadError}</FormAlert><Link to="/owner/workspaces" className="fs-btn-outline">Back to My Workspaces</Link></OwnerShell>;
  if (!loaded) return <OwnerShell><p className="fs-muted">Loading…</p></OwnerShell>;

  return (
    <OwnerShell>
      <form onSubmit={submit} noValidate className="fs-wform">
        <Link to="/owner/workspaces" className="fs-back"><i className="bi bi-arrow-left" /> Back to My Workspaces</Link>
        <div className="fs-owner-head">
          <div>
            <h1>{editing ? "Edit workspace" : "Add workspace"} <span className={`fs-status inline ${f.status}`}>{f.status === "published" ? "Published" : "Draft"}</span></h1>
            <p className="fs-muted">{editing ? `Update details, space types, amenities, photos, and booking settings for ${saved?.name ?? "this workspace"}.` : "Tell members about your place, what they can book, and what it costs."}</p>
          </div>
          {editing && f.status === "published" && <Link to={`/workspaces/${id}`} className="fs-btn-outline sm" target="_blank">View public page <i className="bi bi-box-arrow-up-right" /></Link>}
        </div>

        <FormAlert>{serverError}</FormAlert>

        {/* 1. basic details */}
        <section className="fs-card-form">
          <h2>Basic details</h2><p className="fs-muted">Core information members see when browsing your space.</p>
          <div className="fs-grid-2">
            <Field label="Workspace name" error={errors.name}><input value={f.name} maxLength={80} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. The Desk Hub" /></Field>
            <div className="fs-field">
              <span className="fs-hours-head">Opening hours <button type="button" className={`fs-chip-btn ${is247 ? "on" : ""}`} aria-pressed={is247} onClick={() => set(is247 ? { opensAt: 8, closesAt: 22 } : { opensAt: 0, closesAt: 24 })}><i className="bi bi-clock" /> 24/7</button></span>
              <div className="fs-hours">
                <select aria-label="Opens at" value={f.opensAt} onChange={(e) => set({ opensAt: Number(e.target.value) })}>{HOURS.slice(0, 48).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select>
                <span>to</span>
                <select aria-label="Closes at" value={f.closesAt} onChange={(e) => set({ closesAt: Number(e.target.value) })}>{HOURS.slice(1).map((h) => <option key={h} value={h}>{h === 24 ? "12:00 AM (midnight)" : hourLabel(h)}</option>)}</select>
              </div>
              {errors.hours && <small className="fs-field-err">{errors.hours}</small>}
            </div>
          </div>
          <Field label="Description"><textarea rows={3} maxLength={1000} value={f.description} onChange={(e) => set({ description: e.target.value })} placeholder="What is it like? Who is it for?" /></Field>
        </section>

        {/* 2. location */}
        <section className="fs-card-form">
          <h2>Location &amp; Directions</h2><p className="fs-muted">Exact street address and map pin shown to confirmed guests.</p>
          <div className="fs-grid-2">
            <Field label="City"><input value="Alexandria" disabled readOnly /></Field>
            <Field label="Neighborhood" error={errors.neighborhood}>
              <select value={f.neighborhood} onChange={(e) => set({ neighborhood: e.target.value })}><option value="">Select…</option>{AREA_OPTIONS.slice(1).map((a) => <option key={a}>{a}</option>)}</select>
            </Field>
          </div>
          <Field label="Street address" error={errors.address}><input value={f.address} maxLength={200} onChange={(e) => set({ address: e.target.value })} placeholder="14 Albert Al Awal, Smouha" /></Field>
          <Field label="Google Maps link (optional)" error={errors.mapsLink}><input value={f.mapsLink} onChange={(e) => set({ mapsLink: e.target.value })} placeholder="https://maps.google.com/…  (we create one from the pin if you leave it empty)" /></Field>
          <div className="fs-field">
            <span>Map location</span>
            <LocationPicker value={pin} onChange={({ lat, lng }) => set({ lat: String(lat), lng: String(lng) })} />
            <small className="fs-muted">Click the map or drag the pin to the entrance of your workspace.</small>
            <div className="fs-grid-2 mt-2">
              <Field label="Latitude"><input inputMode="decimal" value={f.lat} onChange={(e) => set({ lat: e.target.value })} placeholder="31.2156" /></Field>
              <Field label="Longitude"><input inputMode="decimal" value={f.lng} onChange={(e) => set({ lng: e.target.value })} placeholder="29.9422" /></Field>
            </div>
            {errors.location && <small className="fs-field-err">{errors.location}</small>}
          </div>
        </section>

        {/* 3. space types */}
        <section className="fs-card-form">
          <div className="fs-sec-head">
            <div><h2>Space types &amp; Pricing <span className="fs-count">{f.spaceTypes.length} space {f.spaceTypes.length === 1 ? "type" : "types"}</span></h2><p className="fs-muted">Names, capacities, quantities, and EGP rates for each kind of room.</p></div>
            <button type="button" className="fs-btn-dark sm" disabled={f.spaceTypes.length >= 10} onClick={() => setF((s) => ({ ...s, spaceTypes: [...s.spaceTypes, blankType()] }))}><i className="bi bi-plus-lg" /> Add space type</button>
          </div>
          {f.spaceTypes.map((t, i) => {
            const e = errors[`type${i}`] ?? {};
            return (
              <fieldset key={t.id ?? `new-${i}`} className="fs-type-edit">
                <legend>Space type {i + 1}</legend>
                <button type="button" className="fs-remove" disabled={f.spaceTypes.length === 1} onClick={() => setF((s) => ({ ...s, spaceTypes: s.spaceTypes.filter((_, j) => j !== i) }))}><i className="bi bi-trash" /> Remove</button>
                <div className="fs-grid-2">
                  <Field label="Space name" error={e.name}><input value={t.name} maxLength={60} onChange={(ev) => setType(i, { name: ev.target.value })} placeholder="e.g. Main Floor Flex Desk" /></Field>
                  <Field label="Type"><select value={t.type} onChange={(ev) => setType(i, { type: ev.target.value })}>{TYPE_OPTIONS.map((o) => <option key={o}>{o}</option>)}</select></Field>
                </div>
                <div className="fs-grid-4">
                  <Field label="Capacity (people)" error={e.capacity}><input type="number" min="1" step="1" value={t.capacity} onChange={(ev) => setType(i, { capacity: ev.target.value })} /></Field>
                  <Field label="Quantity (units)" error={e.quantity}><input type="number" min="1" step="1" value={t.quantity} onChange={(ev) => setType(i, { quantity: ev.target.value })} /></Field>
                  <Field label="Hourly (EGP)" error={e.hourlyPrice}><input type="number" min="0" step="1" value={t.hourlyPrice} onChange={(ev) => setType(i, { hourlyPrice: ev.target.value })} /></Field>
                  <Field label="Day pass (EGP)" error={e.dayPassPrice}><input type="number" min="0" step="1" value={t.dayPassPrice} onChange={(ev) => setType(i, { dayPassPrice: ev.target.value })} /></Field>
                </div>
              </fieldset>
            );
          })}
          {editing && <p className="fs-muted fs-note"><i className="bi bi-info-circle" /> A space type that has upcoming bookings can't be removed until they are canceled.</p>}
        </section>

        {/* 4. amenities */}
        <section className="fs-card-form">
          <div className="fs-sec-head">
            <h2>Included amenities <span className="fs-count">{f.amenities.length} selected</span></h2>
            <span className="fs-link-btns"><button type="button" onClick={() => set({ amenities: shownAmenities })}>Select all</button><button type="button" onClick={() => set({ amenities: [] })}>Clear</button></span>
          </div>
          <div className="fs-amen-chips" role="group" aria-label="Amenities">
            {shownAmenities.map((a) => (
              <button type="button" key={a} className={`fs-amen ${f.amenities.includes(a) ? "on" : ""}`} aria-pressed={f.amenities.includes(a)} onClick={() => toggleAmenity(a)}>
                <i className={`bi ${AMENITY_INFO[a]?.icon ?? "bi-check2-circle"}`} /> {a}
              </button>
            ))}
          </div>
          <div className="fs-custom">
            <input value={custom} maxLength={40} onChange={(e) => setCustom(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustom(); } }} placeholder="Add custom amenity (e.g. Rooftop terrace)" aria-label="Custom amenity" />
            <button type="button" className="fs-btn-outline sm" onClick={addCustom}>Add custom</button>
          </div>
        </section>

        {/* 5. photos + booking settings */}
        <section className="fs-card-form">
          <h2>Photos &amp; Booking settings</h2><p className="fs-muted">Manage photos and how new bookings are confirmed.</p>
          <div className="fs-photos">
            {f.photos.map((u, i) => (
              <figure key={u} className="fs-photo" style={{ backgroundImage: `url(${u})` }}>
                {i === 0 && <figcaption>Cover</figcaption>}
                <div className="fs-photo-btns">
                  {i > 0 && <button type="button" onClick={() => makeCover(i)}>Make cover</button>}
                  <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => set({ photos: f.photos.filter((_, j) => j !== i) })}><i className="bi bi-x-lg" /></button>
                </div>
              </figure>
            ))}
            {f.photos.length < MAX_PHOTOS && (
              <button type="button" className="fs-photo add" disabled={uploading} onClick={() => fileRef.current?.click()}>
                <i className={`bi ${uploading ? "bi-hourglass-split" : "bi-image"}`} /> {uploading ? "Uploading…" : "Add photo"}
              </button>
            )}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={onFiles} />
          </div>
          {photoError && <small className="fs-field-err">{photoError}</small>}
          {errors.photos && <small className="fs-field-err fs-section-err">{errors.photos}</small>}

          <div className="fs-setting">
            <div><strong>Auto-approve new bookings</strong><p className="fs-muted">{f.autoApprove ? "Enabled: eligible bookings are confirmed instantly with a digital QR pass." : "Disabled: you review each booking request before it is confirmed."}</p></div>
            <div className="fs-toggle" role="group" aria-label="Auto-approve">
              <button type="button" className={!f.autoApprove ? "on" : ""} aria-pressed={!f.autoApprove} onClick={() => set({ autoApprove: false })}>Off</button>
              <button type="button" className={f.autoApprove ? "on" : ""} aria-pressed={f.autoApprove} onClick={() => set({ autoApprove: true })}>On</button>
            </div>
          </div>
          <div className="fs-setting">
            <div><strong>Visibility</strong><p className="fs-muted">{f.status === "published" ? "Published: members can find and book this workspace." : "Draft: hidden from members while you work on it."}</p></div>
            <div className="fs-toggle" role="group" aria-label="Status">
              <button type="button" className={f.status === "draft" ? "on" : ""} aria-pressed={f.status === "draft"} onClick={() => set({ status: "draft" })}>Draft</button>
              <button type="button" className={f.status === "published" ? "on" : ""} aria-pressed={f.status === "published"} onClick={() => set({ status: "published" })}>Published</button>
            </div>
          </div>
        </section>

        <div className="fs-form-foot">
          {editing ? <button type="button" className="fs-link-danger" onClick={() => setAskDelete(true)}><i className="bi bi-trash" /> Delete workspace</button> : <span />}
          <div className="fs-form-foot-r">
            <Link to="/owner/workspaces" className="fs-btn-outline">Cancel</Link>
            <button type="submit" className="fs-btn-dark" disabled={saving || uploading}><i className="bi bi-floppy" /> {saving ? "Saving…" : editing ? "Save changes" : "Create workspace"}</button>
          </div>
        </div>
      </form>
      {askDelete && saved && <DeleteWorkspaceModal workspace={saved} onClose={() => setAskDelete(false)} onDeleted={(w) => nav("/owner/workspaces", { state: { flash: `${w.name} was deleted.` } })} />}
    </OwnerShell>
  );
}
