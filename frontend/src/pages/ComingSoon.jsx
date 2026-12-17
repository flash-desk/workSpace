import { Link, useLocation } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";

const TITLES = { "/bookings": "My Bookings" };

// Stand-in for nav destinations that don't have a design yet.
export default function ComingSoon() {
  const { pathname } = useLocation();
  const title = TITLES[pathname] ?? "This page";
  return (
    <div className="fs-page">
      <SiteNav />
      <main className="fs-container fs-soon">
        <span className="fs-eyebrow">COMING SOON</span>
        <h1>{title} is on its way.</h1>
        <p className="fs-muted">We're still building this part of FlashDesk.</p>
        <Link to="/" className="fs-btn-dark"><i className="bi bi-arrow-left" /> Back to Home</Link>
      </main>
      <SiteFooter variant="guest" />
    </div>
  );
}
