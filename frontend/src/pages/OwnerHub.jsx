import { Link } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { useAuth } from "../context/AuthContext";
import { formatEGP, loadOwnerSetup, planById, planPrice } from "../lib/ownerSetup";

// Placeholder: the real Owner Hub (spaces, bookings, payouts) is a later milestone.
export default function OwnerHub() {
  const { user } = useAuth();
  const setup = loadOwnerSetup(user);
  const profile = setup.profile;
  const plan = setup.plan ? planById(setup.plan) : null;

  return (
    <div className="fs-page">
      <SiteNav />
      <main className="fs-container fs-hub">
        <span className="fs-eyebrow">OWNER HUB</span>
        <h1>Welcome{user?.firstName ? `, ${user.firstName}` : ""}.</h1>

        {!profile && (
          <div className="fs-banner">
            <div><strong>Finish your partner profile</strong><span>Add your organization, payout and notification details to start listing.</span></div>
            <Link to="/owner/setup/profile" className="fs-btn-dark">Complete profile</Link>
          </div>
        )}

        <div className="fs-hub-grid">
          <section className="fs-panel">
            <h2>Organization</h2>
            {profile ? (
              <dl>
                <dt>Name</dt><dd>{profile.orgName}</dd>
                <dt>Contact</dt><dd>{profile.contactName} · {profile.email}</dd>
                <dt>City</dt><dd>{profile.city}</dd>
                <dt>Payouts</dt><dd>{profile.payoutMethod} · {profile.schedule}</dd>
              </dl>
            ) : <p>No profile saved yet.</p>}
          </section>
          <section className="fs-panel">
            <h2>Partner plan</h2>
            {plan ? (
              <dl>
                <dt>Plan</dt><dd>{plan.name}</dd>
                <dt>Price</dt><dd>{plan.price === 0 ? "Free for 30 days" : `EGP ${formatEGP(planPrice(plan, setup.billing))} / month`}</dd>
                <dt>Booking fee</dt><dd>{plan.fee}</dd>
              </dl>
            ) : <p>No plan selected yet.</p>}
            <Link to="/owner/setup/plan" className="fs-link-arrow">Change plan <i className="bi bi-arrow-right" /></Link>
          </section>
        </div>

        <div className="fs-banner">
          <div><strong>Your workspaces</strong><span>Add, edit, publish or delete the places you list on FlashDesk.</span></div>
          <Link to="/owner/workspaces" className="fs-btn-dark">Manage workspaces</Link>
        </div>
        <p className="fs-muted">Bookings and earnings are coming soon.</p>
      </main>
      <SiteFooter variant="partner" />
    </div>
  );
}
