import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { setMemberPlan, useMemberPlan } from "../lib/store";
import { fmtEGP } from "../lib/exploreData";

const DISCOUNT = 0.2;

const PLANS = [
  { id: "payg", name: "Pay-As-You-Go", badge: "Free forever", tone: "green", price: 0, sum: "Pay only when you book · Ideal for occasional drop-in sessions.",
    features: ["Book any desk or pod at standard daily rates", "Instant FlashDesk Pass & Fast-Track QR door entry", "In-app specialty coffee & snack ordering", "Free cancellation up to 2 hours before arrival"] },
  { id: "flex", name: "Flex Explorer", badge: "Most popular", tone: "yellow", price: 950, sum: "10 day passes included · Built for hybrid remote workers.",
    features: ["10 full-day flex passes across all partner spaces", "10% member discount on café & amenity orders", "Priority desk hold & instant approval spaces", "Rollover up to 2 unused passes each month"] },
  { id: "nomad", name: "Unlimited Nomad", badge: "All-access", tone: "gray", price: 2400, sum: "Unlimited access · Best for full-time founders & consultants.",
    features: ["Unlimited day passes & quiet acoustic pods", "4 hours/month private meeting room credits", "15% off specialty coffee, snacks & adapters", "2 complimentary guest day passes per month"] },
];

const FAQ = [
  { q: "How do Flex Explorer day passes work?", a: "Each pass unlocks a full-day hot desk or quiet focus zone at any FlashDesk partner space across Alexandria and Cairo. Pick your preferred space, select your check-in window, and scan your Fast-Track QR code at the front desk." },
  { q: "Do unused day passes roll over to the next month?", a: "On Flex Explorer you can roll over up to 2 unused passes each month. Unlimited Nomad doesn't need rollover because access is unlimited." },
  { q: "Can I switch, pause, or cancel my membership anytime?", a: "Yes. You can upgrade, downgrade, pause, or cancel from your account at any time. Changes apply from your next billing date." },
  { q: "How do the café & meeting room discounts apply?", a: "Your member discount is applied automatically at checkout on café orders, and meeting room credits are deducted from your booking before any remaining balance is charged." },
  { q: "What is the cancellation policy for individual bookings?", a: "Individual bookings can be canceled free of charge up to 2 hours before arrival. Later cancellations may be charged by the host." },
];

export default function Plans() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const saved = useMemberPlan();
  const [localBilling, setLocalBilling] = useState("monthly"); // logged-out visitors can still preview annual pricing
  const [saveError, setSaveError] = useState("");
  const plan = user ? saved.plan : null;
  const billing = user ? saved.billing : localBilling;
  const save = (patch) => {
    if (!user) { if (patch.billing) return setLocalBilling(patch.billing); return navigate("/login"); }
    setSaveError("");
    setMemberPlan(patch).catch((e) => setSaveError(e.message));
  };
  const [openFaq, setOpenFaq] = useState(0);
  const annual = billing === "annual";
  const price = (p) => (annual ? Math.round(p.price * (1 - DISCOUNT)) : p.price);

  return (
    <div className="fs-page">
      <SiteNav />
      <main className="fs-container fs-plans-page">
        <div className="fs-plans-head">
          <div>
            <h1>Choose your workspace member pass</h1>
            <p className="fs-muted">Book desks, focus pods, and café perks across Alexandria and Cairo. Switch, pause, or upgrade your pass anytime.</p>
          </div>
          <div className="fs-billing" role="group" aria-label="Billing cycle">
            <button type="button" className={!annual ? "on" : ""} aria-pressed={!annual} onClick={() => save({ billing: "monthly" })}>Monthly</button>
            <button type="button" className={annual ? "on" : ""} aria-pressed={annual} onClick={() => save({ billing: "annual" })}>Annual <span className="fs-pill-green">-{Math.round(DISCOUNT * 100)}%</span></button>
          </div>
        </div>

        <div className="fs-plans">
          {PLANS.map((p) => {
            const on = plan === p.id;
            return (
              <article key={p.id} className={`fs-plan ${on ? "selected" : ""}`}>
                <header><h3>{p.name}</h3><span className={`fs-tag ${p.tone}`}>{p.badge}</span></header>
                <div className="fs-plan-price"><strong>EGP {fmtEGP(price(p))}</strong> <span>/ month</span></div>
                {annual && p.price > 0 && <small className="fs-plan-billed">Billed annually</small>}
                <p className="fs-plan-sum">{p.sum}</p>
                <ul>{p.features.map((f) => <li key={f}><i className="bi bi-check-circle" /> {f}</li>)}</ul>
                <button type="button" className={on ? "fs-btn-dark" : "fs-btn-outline"} aria-pressed={on} onClick={() => save({ plan: p.id })}>
                  {on ? `Selected · ${p.name}` : `Select ${p.name}`}
                </button>
              </article>
            );
          })}
        </div>
        {saveError && <p className="fs-w-error" role="alert">{saveError}</p>}
        <p className="fs-demo-note left">Your selection is saved to your account. Billing isn't connected yet, so you won't be charged.</p>

        <section className="fs-faq-sec">
          <h2>Frequently asked questions</h2>
          <p className="fs-muted">Everything you need to know about member passes, rollovers, and cancellations.</p>
          <div className="fs-accordion">
            {FAQ.map((f, i) => {
              const open = openFaq === i;
              return (
                <article key={f.q} className={open ? "open" : ""}>
                  <h3><button type="button" aria-expanded={open} aria-controls={`faq-${i}`} onClick={() => setOpenFaq(open ? -1 : i)}>{f.q}<i className={`bi ${open ? "bi-chevron-up" : "bi-chevron-down"}`} /></button></h3>
                  {open && <p id={`faq-${i}`}>{f.a}</p>}
                </article>
              );
            })}
          </div>
        </section>
      </main>
      <SiteFooter variant="guest" />
    </div>
  );
}
