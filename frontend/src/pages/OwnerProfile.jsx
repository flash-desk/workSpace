import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OwnerSetupLayout from "../components/OwnerSetupLayout";
import FormAlert from "../components/FormAlert";
import { useAuth } from "../context/AuthContext";
import { loadOwnerSetup, saveOwnerSetup } from "../lib/ownerSetup";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CITIES = ["Alexandria, Egypt", "Cairo, Egypt", "Giza, Egypt", "Other"];
const METHODS = ["InstaPay", "Bank transfer (IBAN)"];
const SCHEDULES = ["Weekly (Every Sunday)", "Every two weeks", "Monthly"];

const NOTIFICATIONS = [
  { key: "bookings", title: "New booking requests", desc: "Instant email and portal alerts when a guest books a desk or meeting room." },
  { key: "cafe", title: "Café & kitchen orders", desc: "Live ticket alerts when seated guests place drink or snack orders." },
  { key: "digest", title: "Weekly earnings digest", desc: "Monday summary of net EGP revenue and occupancy across your spaces." },
];

export default function OwnerProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const saved = loadOwnerSetup(user).profile;

  const [f, setF] = useState(() => ({
    orgName: "",
    contactName: `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
    email: user?.email ?? "",
    phone: "",
    taxId: "",
    city: CITIES[0],
    payoutMethod: METHODS[0],
    payoutHandle: "",
    schedule: SCHEDULES[0],
    vatEmail: "",
    notify: { bookings: true, cafe: true, digest: false },
    ...saved,
  }));
  const [error, setError] = useState("");

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const toggle = (k) => setF((s) => ({ ...s, notify: { ...s.notify, [k]: !s.notify[k] } }));

  const validate = () => {
    if (!f.orgName.trim()) return "Please enter your organization or group name.";
    if (!f.contactName.trim()) return "Please enter the primary contact name.";
    if (!EMAIL.test(f.email.trim())) return "Please enter a valid business email.";
    if (f.vatEmail.trim() && !EMAIL.test(f.vatEmail.trim())) return "The VAT invoice email is not valid.";
    return "";
  };

  const persist = (extra = {}) => saveOwnerSetup(user, { profile: f, seen: true, ...extra });

  const submit = (goTo) => (e) => {
    e?.preventDefault();
    const problem = validate();
    if (problem) { setError(problem); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    setError("");
    persist();
    navigate(goTo);
  };

  const skip = () => { saveOwnerSetup(user, { seen: true }); navigate("/owner/hub"); };

  return (
    <OwnerSetupLayout
      step={2}
      title="Complete your partner profile"
      subtitle="Add your workspace group details, payout destination, and alert preferences to finish setting up your Owner Hub."
      action={{ label: "Skip for now", onClick: skip }}
    >
      <form onSubmit={submit("/owner/setup/plan")} noValidate>
        <FormAlert>{error}</FormAlert>

        <section className="fs-panel">
          <h2>Organization &amp; host details</h2>
          <p>This information appears on your partner profile and guest booking receipts.</p>
          <div className="fs-fields">
            <Field label="Organization / group name" id="orgName"><input id="orgName" value={f.orgName} onChange={set("orgName")} placeholder="e.g. Gleem Bay Studio" /></Field>
            <Field label="Primary contact name" id="contactName"><input id="contactName" value={f.contactName} onChange={set("contactName")} placeholder="e.g. Tarek El-Gamal" autoComplete="name" /></Field>
            <Field label="Business email" id="email"><input id="email" type="email" value={f.email} onChange={set("email")} placeholder="tarek@gleembay.eg" autoComplete="email" /></Field>
            <Field label="Phone number" id="phone"><input id="phone" type="tel" value={f.phone} onChange={set("phone")} placeholder="+20 100 512 3409" autoComplete="tel" /></Field>
            <Field label="Tax registration ID" id="taxId"><input id="taxId" value={f.taxId} onChange={set("taxId")} placeholder="EG-304-918-221" /></Field>
            <Field label="Primary city" id="city">
              <select id="city" value={f.city} onChange={set("city")}>{CITIES.map((c) => <option key={c}>{c}</option>)}</select>
            </Field>
          </div>
        </section>

        <section className="fs-panel">
          <h2>Payout &amp; billing preferences</h2>
          <p>Set up where your net booking and café earnings are settled in EGP.</p>
          <div className="fs-fields">
            <Field label="Payout method" id="payoutMethod">
              <select id="payoutMethod" value={f.payoutMethod} onChange={set("payoutMethod")}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
            </Field>
            <Field label="InstaPay handle or IBAN" id="payoutHandle"><input id="payoutHandle" value={f.payoutHandle} onChange={set("payoutHandle")} placeholder="tarek.gleem@instapay" autoComplete="off" /></Field>
            <Field label="Payout schedule" id="schedule">
              <select id="schedule" value={f.schedule} onChange={set("schedule")}>{SCHEDULES.map((s) => <option key={s}>{s}</option>)}</select>
            </Field>
            <Field label="VAT invoice email" id="vatEmail"><input id="vatEmail" type="email" value={f.vatEmail} onChange={set("vatEmail")} placeholder="billing@gleembay.eg" /></Field>
          </div>
        </section>

        <section className="fs-panel">
          <h2>Notification preferences</h2>
          <p>Choose which operational alerts you want to receive right away. You can adjust these anytime in Settings.</p>
          <ul className="fs-notify">
            {NOTIFICATIONS.map((n) => (
              <li key={n.key}>
                <label>
                  <span><strong>{n.title}</strong><small>{n.desc}</small></span>
                  <input type="checkbox" checked={!!f.notify[n.key]} onChange={() => toggle(n.key)} />
                  <span className="fs-check" aria-hidden="true"><i className="bi bi-check-lg" /></span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <div className="fs-actions">
          <button type="button" className="fs-btn-outline" onClick={submit("/owner/hub")}>Save &amp; go to Owner Hub</button>
          <button type="submit" className="fs-btn-dark lg">Continue to Partner Plans <i className="bi bi-arrow-right" /></button>
        </div>
      </form>
    </OwnerSetupLayout>
  );
}

function Field({ label, id, children }) {
  return (
    <div className="fs-field">
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
