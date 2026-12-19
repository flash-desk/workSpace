import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";

const OPTIONS = [
  {
    id: "customer",
    title: "Coworker & Remote Professional",
    badge: "GUEST / MEMBER",
    desc: "Reserve ergonomic workstations, sound-isolated focus pods, high-speed conference rooms, and order artisan refreshments across Alexandria.",
    perks: ["Instant turnstile & QR pass access", "Beverage & pantry tabs", "Acoustic comfort metrics live", "Tier discounts & reward points"],
  },
  {
    id: "owner",
    title: "Workspace & Space Owner",
    badge: "HOST / OPERATOR",
    desc: "List architectural real estate, calibrate automated access gates, dispatch kitchen orders, and track desk yield metrics in real-time.",
    perks: ["Real-time walk-in guest folios", "Barista & menu ticket dispatch", "Automated payout reconciliation", "IoT access gate synchronization"],
  },
];

export default function AccountType() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [type, setType] = useState(params.get("type") === "owner" ? "owner" : "customer");

  return (
    <AuthLayout>
      <h1 className="fd-title">Choose your account type</h1>
      <p className="fd-sub">You can always change how you use FlashDesk later.</p>

      <div className="fs-type-list" role="radiogroup" aria-label="Account type">
        {OPTIONS.map((o) => (
          <label key={o.id} className={`fs-type-card ${type === o.id ? "selected" : ""}`}>
            <input type="radio" name="accountType" value={o.id} checked={type === o.id} onChange={() => setType(o.id)} />
            <span className="fs-type-radio" aria-hidden="true" />
            <span className="fs-type-head">
              <strong>{o.title}</strong>
              <span className="fs-type-badge">{o.badge}</span>
            </span>
            <span className="fs-type-desc">{o.desc}</span>
            <span className="fs-type-perks">
              {o.perks.map((p) => <span key={p}><i className="bi bi-check-circle" /> {p}</span>)}
            </span>
          </label>
        ))}
      </div>

      <button type="button" className="btn fd-btn-navy w-100 mt-3" onClick={() => navigate(`/register?type=${type}`)}>
        Continue <i className="bi bi-arrow-right ms-1" />
      </button>
    </AuthLayout>
  );
}
