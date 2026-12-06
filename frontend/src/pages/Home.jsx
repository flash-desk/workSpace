import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";

const STATS = [
  { value: "45+", label: "Verified Sanctuaries" },
  { value: "10 Gbps", label: "Dedicated Fiber" },
  { value: "120 EGP", unit: "/hr", label: "Starting Entry Rate" },
];

const CATEGORIES = [
  { icon: "bi-laptop", title: "Coworking Spaces", text: "Open, flexible, inspiring" },
  { icon: "bi-book", title: "Study Spaces", text: "Quiet & comfortable" },
  { icon: "bi-door-open", title: "Meeting Rooms", text: "For your next big idea" },
  { icon: "bi-briefcase", title: "Private Offices", text: "Focus & privacy" },
];

// Placeholder photos live in /public/assets/home — swap them for the real ones.
const SPACES = [
  { id: 1, name: "Icons Co-working Space", address: "Lotus Building, 3rd Floor, Sidi Gaber", tags: ["Barista Coffee", "Gigabit Wi-Fi"], amenities: ["Hot Desks", "Quiet FlexPods", "Meeting Rooms"], google: "4.8", checkins: "4.8 (38 check-ins)", price: 180 },
  { id: 2, name: "Flux Co-working Space", address: "Abdel Qader Ragab St, Kafr Abdo", tags: ["Garden Patio", "Gigabit Wi-Fi"], amenities: ["Hot Desks", "Garden Rooms", "Private Suites"], google: "4.8", checkins: "4.9 (42 check-ins)", price: 110 },
  { id: 3, name: "Pivot Co-working Space", address: "Fawzy Moaz St., Green Plaza District", tags: ["Dual Displays", "Printing"], amenities: ["Hot Desks", "Meeting Rooms", "Private Suites"], google: "4.7", checkins: "4.8 (56 check-ins)", price: 195 },
  { id: 4, name: "Aura Co-working Space", address: "Corniche Blvd, Stanley Bridge", tags: ["Sea Terrace", "Podcast Studio"], amenities: ["Hot Desks", "Quiet FlexPods", "Meeting Rooms"], google: "4.6", checkins: "4.7 (26 check-ins)", price: 210 },
];

const WHY_US = [
  { icon: "bi-shield-check", title: "Verified Spaces", text: "Trusted & secure facilities verified by our team on-site." },
  { icon: "bi-hand-index-thumb", title: "Easy Booking", text: "In just a few clicks, secure your desk without deposit delays." },
  { icon: "bi-map", title: "Best Locations", text: "Across Alexandria, from Stanley waterfront to central Smouha." },
];
const WHY_US_STATS = [["45+", "Verified Workspaces"], ["12k+", "Booked Hours"], ["99.4%", "Satisfaction Rate"]];

const WHY_PARTNER = [
  { icon: "bi-qr-code-scan", title: "Instant QR Check-In", text: "Verify arriving guests in seconds with automated front-desk pass scanning." },
  { icon: "bi-cash-stack", title: "Automated Payouts", text: "Track seat revenue and deskside café orders with 48-hour bank settlements." },
  { icon: "bi-sliders", title: "Full Schedule Control", text: "Set operating hours, date overrides, and instant or manual booking approvals." },
];
const PARTNER_STATS = [["45+", "Partner Venues"], ["12k+", "Monthly Check-ins"], ["99.4%", "On-Time Payouts"]];

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [liked, setLiked] = useState(() => new Set());

  const toggleLike = (id) =>
    setLiked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const search = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/explore?q=${encodeURIComponent(query.trim())}` : "/explore");
  };

  return (
    <div className="fs-page">
      <SiteNav />

      <section className="fs-hero">
        <div className="fs-container">
          <h1>Find your perfect<br />workspace in Alexandria.</h1>
          <p>
            Architectural, quiet, and hyper-connected work sanctuaries across Smouha, Stanley Waterfront, and Sidi Gaber.
            Book flexible desks or private suites in seconds.
          </p>
          <div className="fs-hero-actions">
            <Link to="/explore" className="fs-btn-light">Explore Available Spaces <i className="bi bi-arrow-right" /></Link>
            <Link to="/explore?view=map" className="fs-btn-light"><i className="bi bi-map" /> View Map</Link>
          </div>

          <div className="fs-hero-row">
            {STATS.map((s) => (
              <div key={s.label} className="fs-stat-tile">
                <strong>{s.value}{s.unit && <small>{s.unit}</small>}</strong>
                <span>{s.label}</span>
              </div>
            ))}
            <div className="fs-featured">
              <span className="fs-featured-icon"><i className="bi bi-buildings" /></span>
              <div>
                <strong>The Lighthouse Loft</strong>
                <small>Stanley, Alexandria · <i className="bi bi-star-fill" /> 4.9 (184 reviews)</small>
              </div>
              <div className="fs-featured-price">
                <strong>160 <small>EGP/hr</small></strong>
                <span>Instant Booking</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="fs-container fs-search-section">
        <h2 className="fs-h2 text-center">Find Your Next Workspace Now!</h2>
        <form className="fs-search" onSubmit={search} role="search">
          <i className="bi bi-search" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Alexandria, hot desks, quiet pods…" aria-label="Search workspaces" />
          <button type="button" className="fs-filter-btn"><i className="bi bi-sliders" /> Filters</button>
          <button type="submit" className="fs-btn-dark">Search</button>
        </form>
      </section>

      <section className="fs-container fs-section">
        <h2 className="fs-h2">Browse by Category</h2>
        <div className="fs-grid-4">
          {CATEGORIES.map((c) => (
            <Link key={c.title} to={`/explore?category=${encodeURIComponent(c.title)}`} className="fs-cat-card">
              <span className="fs-cat-icon"><i className={`bi ${c.icon}`} /></span>
              <strong>{c.title}</strong>
              <small>{c.text}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="fs-container fs-section">
        <div className="fs-section-head">
          <div>
            <h2 className="fs-h2">Popular Workspaces</h2>
            <p className="fs-muted">Multi-space hubs across Alexandria — explore desks, pods, and rooms inside each venue.</p>
          </div>
          <Link to="/explore" className="fs-link-arrow">View all <i className="bi bi-arrow-right" /></Link>
        </div>
        <div className="fs-grid-4">
          {SPACES.map((s) => (
            <article key={s.id} className="fs-space-card">
              <div className="fs-space-photo" style={{ backgroundImage: `url(/assets/home/space-${s.id}.jpg)` }}>
                <span className="fs-tags">{s.tags.map((t) => <span key={t}>{t}</span>)}</span>
                <button type="button" className="fs-heart" aria-pressed={liked.has(s.id)} aria-label={`Save ${s.name}`} onClick={() => toggleLike(s.id)}>
                  <i className={`bi ${liked.has(s.id) ? "bi-heart-fill" : "bi-heart"}`} />
                </button>
              </div>
              <div className="fs-space-body">
                <h3>{s.name}</h3>
                <p className="fs-muted">{s.address}</p>
                <div className="fs-chips">{s.amenities.map((a) => <span key={a}>{a}</span>)}</div>
                <div className="fs-rating"><i className="bi bi-star-fill" /> {s.google} (Google)</div>
                <div className="fs-rating green"><i className="bi bi-check-circle" /> {s.checkins}</div>
                <div className="fs-space-foot">
                  <small>Starting from</small>
                  <div><strong>{s.price}</strong> EGP/pass</div>
                  <Link to="/explore" className="fs-btn-dark block">View spaces</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="fs-container fs-section">
        <article className="fs-feature">
          <div className="fs-feature-photo" style={{ backgroundImage: "url(/assets/home/coast.jpg)" }}>
            <div><span>LOCAL HERITAGE</span><strong>Alexandria Mediterranean Coast</strong></div>
          </div>
          <h2 className="fs-h2">Why choose us?</h2>
          <div className="fs-grid-3">
            {WHY_US.map((w) => (
              <div key={w.title} className="fs-point"><i className={`bi ${w.icon}`} /><strong>{w.title}</strong><p>{w.text}</p></div>
            ))}
          </div>
          <div className="fs-stats-row">{WHY_US_STATS.map(([v, l]) => <div key={l}><strong>{v}</strong><span>{l}</span></div>)}</div>
        </article>
      </section>

      <section className="fs-container fs-section">
        <article className="fs-feature">
          <div className="fs-feature-photo" style={{ backgroundImage: "url(/assets/home/coast.jpg)" }}>
            <div><span>PARTNER NETWORK</span><strong>Built for Alexandria Workspace Owners</strong></div>
          </div>
          <div className="fs-section-head">
            <h2 className="fs-h2 mb-0">Why partner with FlashDesk?</h2>
            <Link to="/partners" className="fs-link-arrow">Read more <i className="bi bi-arrow-right" /></Link>
          </div>
          <div className="fs-grid-3">
            {WHY_PARTNER.map((w) => (
              <div key={w.title} className="fs-point"><i className={`bi ${w.icon}`} /><strong>{w.title}</strong><p>{w.text}</p></div>
            ))}
          </div>
          <div className="fs-stats-row">{PARTNER_STATS.map(([v, l]) => <div key={l}><strong>{v}</strong><span>{l}</span></div>)}</div>
        </article>
      </section>

      <SiteFooter variant="guest" />
    </div>
  );
}
