import { Link } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { useAuth } from "../context/AuthContext";
import { comparePlansPath, listWorkspacePath } from "../lib/ownerSetup";

const STEPS = [
  { n: "01", icon: "bi-building-add", title: "List & Configure", text: "Publish your desks, quiet FlexPods, meeting rooms, and café menu in minutes with zero upfront setup fee." },
  { n: "02", icon: "bi-qr-code-scan", title: "Accept & Check In", text: "Choose instant auto-accept or manual booking review, and verify arriving guests at the desk with a quick QR scan." },
  { n: "03", icon: "bi-bank", title: "Automated Payouts", text: "Seat passes and deskside café orders settle automatically to your designated bank account within 48 hours." },
];

const SUITE = [
  { icon: "bi-qr-code", tone: "green", title: "Instant QR Check-In & Session Tracking", text: "Eliminate manual sign-in sheets. Front-desk staff scan each guest's digital pass to start or end sessions, keeping live seat counts accurate across your floor." },
  { icon: "bi-cup-hot", tone: "yellow", title: "Deskside Café & Add-On Revenue", text: "Publish your espresso bar, snacks, and printing packages directly on your listing. Guests order from their desk and every item is itemized on one unified receipt." },
  { icon: "bi-calendar3", tone: "", title: "Granular Schedule & Override Control", text: "Set weekly operating hours per room, block out private events with date overrides, and toggle between instant confirmation and manual host approval anytime." },
  { icon: "bi-people", tone: "", title: "Team Roles & Multi-Branch Control", text: "Invite receptionists, baristas, and branch managers with role-scoped access so your whole team can manage check-ins and orders across all Alexandria locations." },
];

const STATS = [["Free", "Listing Setup"], ["45+", "Partner Venues"], ["12k+", "Monthly Check-ins"], ["99.4%", "On-Time Payouts"]];

const FAQ = [
  { q: "Is there any upfront cost to list my workspace?", a: "No. Listing setup and onboarding on FlashDesk are free. You only pay a transparent platform fee on completed bookings, with lower rates available on Partner Plans." },
  { q: "How fast are payouts settled to my bank account?", a: "Completed seat bookings and deskside café orders are batched and settled within 48 hours, with full downloadable receipts in your Earnings dashboard." },
  { q: "Can I require manual approval for private suites or meeting rooms?", a: "Yes. You can enable Instant Accept for open hot desks while keeping manual host review enabled for private suites, studios, or large conference rooms." },
];

export default function PartnerNetwork() {
  const { user } = useAuth();
  const listPath = listWorkspacePath(user);

  return (
    <div className="fs-page">
      <SiteNav />

      <section className="fs-partner-hero">
        <div className="fs-container">
          <Link to="/" className="fs-back-light"><i className="bi bi-arrow-left" /> Back to Home</Link>
          <span className="fs-eyebrow gold">PARTNER NETWORK</span>
          <h1>Built for Alexandria Workspace Owners.</h1>
          <p>
            From Stanley Waterfront to Smouha and Kafr Abdo, FlashDesk gives independent coworking spaces and private office
            operators the infrastructure to fill seats, streamline check-ins, and settle payouts automatically.
          </p>
          <div className="fs-hero-actions">
            <Link to={listPath} className="fs-btn-light">List Your Workspace <i className="bi bi-arrow-right" /></Link>
            <Link to={comparePlansPath(user)} className="fs-btn-light"><i className="bi bi-award" /> Compare Partner Plans</Link>
          </div>
        </div>
      </section>

      <section className="fs-container fs-section">
        <span className="fs-eyebrow">HOW IT WORKS</span>
        <h2 className="fs-h2">Launch in Three Simple Steps</h2>
        <div className="fs-grid-3">
          {STEPS.map((s) => (
            <article key={s.n} className="fs-step-card">
              <div className="fs-step-top"><span className="fs-cat-icon"><i className={`bi ${s.icon}`} /></span><small>Step {s.n}</small></div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="fs-container fs-section">
        <span className="fs-eyebrow">OPERATIONS SUITE</span>
        <h2 className="fs-h2">Everything Included in Your Owner Portal</h2>
        <div className="fs-grid-2">
          {SUITE.map((s) => (
            <article key={s.title} className="fs-suite-card">
              <header><span className={`fs-cat-icon ${s.tone}`}><i className={`bi ${s.icon}`} /></span><h3>{s.title}</h3></header>
              <p>{s.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="fs-container fs-section">
        <div className="fs-stats-band">
          {STATS.map(([v, l]) => <div key={l}><strong>{v}</strong><span>{l}</span></div>)}
        </div>
      </section>

      <section className="fs-container fs-section">
        <h2 className="fs-h2">Frequently Asked Questions</h2>
        <div className="fs-faq">
          {FAQ.map((f) => (
            <article key={f.q}><h3>{f.q}</h3><p>{f.a}</p></article>
          ))}
        </div>
      </section>

      <section className="fs-container fs-section">
        <div className="fs-cta">
          <div>
            <h2>Ready to list your Alexandria workspace?</h2>
            <p>Join 45+ verified local hubs and start accepting flexible desk and room bookings today.</p>
          </div>
          <div className="fs-cta-actions">
            <Link to={listPath} className="fs-btn-light">List Your Workspace <i className="bi bi-arrow-right" /></Link>
            <Link to="/owner/hub" className="fs-btn-ghost-light">Open Owner Hub</Link>
          </div>
        </div>
      </section>

      <SiteFooter variant="partner" />
    </div>
  );
}
