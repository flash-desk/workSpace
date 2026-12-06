import { useState } from "react";
import { useNavigate } from "react-router-dom";
import OwnerSetupLayout from "../components/OwnerSetupLayout";
import { useAuth } from "../context/AuthContext";
import { ANNUAL_DISCOUNT, PLANS, formatEGP, loadOwnerSetup, planById, planPrice, saveOwnerSetup } from "../lib/ownerSetup";

export default function OwnerPlan() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const saved = loadOwnerSetup(user);
  const [planId, setPlanId] = useState(saved.plan || "growth");
  const [billing, setBilling] = useState(saved.billing || "monthly");
  const selected = planById(planId);
  const annual = billing === "annual";

  const finish = () => {
    saveOwnerSetup(user, { plan: planId, billing, seen: true, completed: true });
    navigate("/owner/hub");
  };

  return (
    <OwnerSetupLayout
      step={3}
      wide
      title="Choose your partner plan"
      subtitle="Pick a plan for your workspace group. You can upgrade, pause, or switch tiers anytime from your Owner Hub."
      action={{ label: "Back to profile", to: "/owner/setup/profile", icon: "bi-arrow-left" }}
    >
      <div className="fs-billing" role="group" aria-label="Billing cycle">
        <button type="button" className={!annual ? "on" : ""} aria-pressed={!annual} onClick={() => setBilling("monthly")}>Monthly</button>
        <button type="button" className={annual ? "on" : ""} aria-pressed={annual} onClick={() => setBilling("annual")}>
          Annual <span className="fs-pill-green">-{Math.round(ANNUAL_DISCOUNT * 100)}%</span>
        </button>
      </div>

      <div className="fs-plans">
        {PLANS.map((p) => {
          const on = p.id === planId;
          const price = planPrice(p, billing);
          return (
            <article key={p.id} className={`fs-plan ${on ? "selected" : ""}`}>
              <header>
                <h3>{p.name}</h3>
                <span className={`fs-tag ${p.badgeTone}`}>{p.badge}</span>
              </header>
              <div className="fs-plan-price">
                <strong>EGP {formatEGP(price)}</strong> <span>{p.period}</span>
              </div>
              {annual && p.price > 0 && <small className="fs-plan-billed">Billed annually</small>}
              <p className="fs-plan-sum">{p.summary}</p>
              <ul>
                {p.features.map((ft) => <li key={ft}><i className="bi bi-check-circle" /> {ft}</li>)}
              </ul>
              <button type="button" className={on ? "fs-btn-dark" : "fs-btn-outline"} onClick={() => setPlanId(p.id)} aria-pressed={on}>
                {on ? `Selected · ${p.name.split(" ")[0]}` : `Select ${p.name.split(" ")[0]}`}
              </button>
            </article>
          );
        })}
      </div>

      <section className="fs-panel fs-selected-plan" aria-live="polite">
        <span className="fs-eyebrow">SELECTED PARTNER PLAN</span>
        <h2>
          {selected.name} ·{" "}
          {selected.price === 0 ? "Free for 30 days" : `EGP ${formatEGP(planPrice(selected, billing))} / month`} · {selected.fee} booking fee
        </h2>
        <p>{selected.note}</p>
      </section>

      <div className="fs-actions">
        <button type="button" className="fs-btn-outline" onClick={() => navigate("/owner/setup/profile")}>
          <i className="bi bi-arrow-left" /> Back to profile
        </button>
        <button type="button" className="fs-btn-dark lg" onClick={finish}>
          Complete setup &amp; open Owner Hub <i className="bi bi-arrow-right" />
        </button>
      </div>
    </OwnerSetupLayout>
  );
}
