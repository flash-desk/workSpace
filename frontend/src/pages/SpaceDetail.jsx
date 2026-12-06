import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import Modal from "../components/Modal";
import QrCode from "../components/QrCode";
import RadarMap from "../components/RadarMap";
import { useAuth } from "../context/AuthContext";
import { bookingActions, notifyActions, useBookings } from "../lib/store";
import { MENU, MENU_ITEM_ICON, PAST_VISITS, REVIEWS, TRANSIT, fmtDate, fmtEGP, hourLabel, mapsLink, toISODate, unitById } from "../lib/exploreData";

const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const METHODS = {
  card: { label: "Visa / Mastercard", sub: "Instant authorization · Protected by FlashDesk", icon: "bi-credit-card", short: "Visa ••••4821" },
  instapay: { label: "InstaPay / Mobile Wallet", sub: "Instant EGP transfer via IPA handle", icon: "bi-wallet2", short: "InstaPay" },
  desk: { label: "Pay at Front Desk", sub: "Cash or card upon check-in", icon: "bi-shop", short: "Front Desk" },
};

export default function SpaceDetail() {
  const { id } = useParams();
  const unit = unitById(id);
  if (!unit) {
    return (
      <div className="fs-page">
        <SiteNav />
        <main className="fs-container fs-soon">
          <span className="fs-eyebrow">NOT FOUND</span>
          <h1>We couldn't find that space.</h1>
          <Link to="/explore" className="fs-btn-dark"><i className="bi bi-arrow-left" /> Back to Explore</Link>
        </main>
        <SiteFooter variant="guest" />
      </div>
    );
  }
  return <SpaceView key={unit.id} unit={unit} />;
}

function SpaceView({ unit }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const bookings = useBookings();
  const booking = bookings.find((b) => b.unitId === unit.id && b.status !== "canceled");

  const today = useMemo(() => new Date(), []);
  const [date, setDate] = useState(toISODate(today));
  const [mode, setMode] = useState("day"); // "day" | "hours"
  const [duration, setDuration] = useState("full");
  const [checkIn, setCheckIn] = useState(9);
  const [from, setFrom] = useState(9);
  const [to, setTo] = useState(13);
  const [guests, setGuests] = useState(1);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(params.get("menu") ? "menu" : params.get("directions") ? "directions" : null);
  const [method, setMethod] = useState("card");
  const [cart, setCart] = useState({});
  const [toast, setToast] = useState("");

  const { open, close } = unit.hours;
  const v = unit.venue;

  useEffect(() => { // ?menu=1 / ?directions=1 only open the modal once
    if (params.get("menu") || params.get("directions")) setParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // ---- price ----
  const hours = Math.max(0, to - from);
  const base = mode === "hours" ? unit.hourly * hours : duration === "half" ? unit.half : unit.full;
  const qty = unit.perGuest ? guests : 1;
  const total = base * qty;
  const lineLabel = `${qty}x Workspace Booking (${mode === "hours" ? `${hours} hr${hours === 1 ? "" : "s"}` : duration === "half" ? "Half Day" : "Full Day"})`;
  const dateObj = new Date(`${date}T00:00:00`);
  const arrivalText = `${dateObj.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${hourLabel(mode === "hours" ? from : checkIn)}`;

  const setFromSafe = (h) => { setFrom(h); if (to <= h) setTo(Math.min(h + 1, close)); };

  const requireLogin = () => { if (!user) { navigate("/login"); return false; } return true; };

  const startBooking = () => {
    if (!requireLogin()) return;
    if (!date || new Date(`${date}T23:59:59`) < today) return setError("Please pick today or a later date.");
    if (mode === "hours" && hours < 1) return setError("Choose an end time after the start time.");
    setError("");
    setModal("payment");
  };

  const confirmPayment = () => {
    const manual = unit.approval === "manual";
    const n = Math.floor(1000 + Math.random() * 9000);
    const b = {
      id: manual ? `REQ-${n}-ALEX` : `FD-${n}-ALEX`,
      status: manual ? "pending" : "confirmed",
      unitId: unit.id, unitName: unit.name, kind: unit.kind, venue: v.name, area: v.area,
      arrival: arrivalText, line: lineLabel, total, method,
    };
    bookingActions.add(b);
    notifyActions.add(manual
      ? { kind: "booking", tone: "sand", icon: "bi-clipboard-check", title: `Booking request sent: ${unit.name}`, body: `You requested ${unit.name} (${fmtEGP(total)} EGP) for ${arrivalText}. Host ${unit.host.name} will review and confirm shortly.`, actions: [{ label: "View Request", to: "/bookings", soft: true, arrow: true }] }
      : { kind: "booking", tone: "green", icon: "bi-check-circle", highlight: true, title: `Your booking is confirmed: ${v.name}`, body: `Your Workspace Booking (#${b.id}) for ${arrivalText} in ${v.area}, Alexandria is confirmed. Your Fast-Track QR pass is active.`, actions: [{ label: "View Pass & QR", to: "/bookings", primary: true, icon: "bi-qr-code-scan" }] });
    setModal(manual ? "pending" : "confirmed");
  };

  const cancelBooking = () => {
    if (!booking) return;
    bookingActions.update(booking.id, { status: "canceled" });
    notifyActions.add({ kind: "booking", tone: "red", icon: "bi-calendar-x", title: `Booking canceled: ${v.name}`, body: `You canceled ${booking.unitName} for ${booking.arrival}. ${booking.status === "pending" ? "The payment authorization was released." : `A full ${fmtEGP(booking.total)} EGP refund will be issued to your original payment method.`}`, actions: [{ label: "Book Another Space", to: "/explore", outline: true, arrow: true }] });
    setModal(null);
    setToast(booking.status === "pending" ? "Request canceled." : "Booking canceled.");
  };

  const cartItems = MENU.flatMap((c) => c.items).filter((i) => cart[i.id]);
  const cartCount = cartItems.reduce((s, i) => s + cart[i.id], 0);
  const cartTotal = cartItems.reduce((s, i) => s + cart[i.id] * i.price, 0);

  return (
    <div className="fs-page">
      <SiteNav />
      <main className="fs-container fs-detail">
        <div className="fs-crumbs">
          <Link to="/explore" className="fs-back-dark"><i className="bi bi-arrow-left" /> Back to {v.name}</Link>
          <span className="fs-chip-outline"><i className="bi bi-buildings" /> {v.name} · {unit.kind.split(" · ")[0]}</span>
        </div>

        <div className="fs-gallery">
          <div className="fs-gallery-main" style={{ backgroundImage: `url(${unit.main})` }}>
            <span className="fs-avail"><i className="bi bi-circle-fill" /> Available Today · 14 Desks Open</span>
          </div>
          {unit.gallery.map((g) => <div key={g} className="fs-gallery-side" style={{ backgroundImage: `url(${g})` }} />)}
        </div>

        <div className="fs-detail-grid">
          <div className="fs-detail-main">
            <div className="fs-detail-title">
              <div>
                <span className="fs-kind">{unit.kind}</span>
                <h1>{unit.name}</h1>
              </div>
              <div className="fs-detail-btns">
                <button type="button" className="fs-btn-green" onClick={() => setModal("directions")}><i className="bi bi-map" /> Map View</button>
                <button type="button" className="fs-btn-dark" onClick={() => setModal("menu")}><i className="bi bi-cup-hot" /> View menu</button>
              </div>
            </div>
            <div className="fs-meta">
              <span><i className="bi bi-star-fill gold" /> {unit.rating} ({unit.reviews} reviews)</span>
              <span><i className="bi bi-geo-alt" /> {v.name}, {v.area}</span>
              <span><i className="bi bi-clock" /> Open daily · {String(open).padStart(2, "0")}:00 – {close}:00</span>
            </div>
            <p className="fs-desc">{unit.desc}</p>

            <div className="fs-info-card">
              <span className="fs-info-thumb" style={{ backgroundImage: `url(${v.photo})` }} />
              <div><small>PART OF WORKSPACE</small><strong>{v.name}</strong><span>{v.address} · {v.rating} ({v.reviews} reviews) · {v.spaces} bookable spaces</span></div>
              <Link to="/explore" className="fs-btn-outline sm">View workspace <i className="bi bi-arrow-right" /></Link>
            </div>

            <div className="fs-info-card">
              <span className="fs-initials">{unit.host.initials}</span>
              <div><strong>Managed by {unit.host.name}</strong><span>{unit.host.role} · {unit.host.response} · Avg response: {unit.host.avg}</span></div>
              <button type="button" className="fs-btn-dark sm" onClick={() => requireLogin() && setModal("message")}>Message Host</button>
            </div>

            <div className="fs-info-card">
              <span className="fs-icon-circle"><i className="bi bi-clock" /></span>
              <div><strong>Opening Hours <span className="fs-open-pill"><i className="bi bi-circle-fill" /> Open now</span></strong><span>{unit.hours.text}</span></div>
              <span className="fs-chip-sand"><i className="bi bi-key" /> {unit.access}</span>
            </div>

            <h2 className="fs-h3">Included Amenities</h2>
            <div className="fs-amenities">
              {unit.amenities.map((a) => <div key={a.title}><i className={`bi ${a.icon}`} /><strong>{a.title}</strong><span>{a.text}</span></div>)}
            </div>

            <section className="fs-reviews">
              <div className="fs-reviews-head">
                <div><span className="fs-trust">DUAL TRUST SYSTEM</span> <small className="fs-muted">Independent Verified Ratings</small><h2>Community &amp; Verified Reviews</h2></div>
                <div className="fs-reviews-score"><strong>{unit.rating}</strong>/5.0<small>100% Host-Verified Stays</small><span className="fs-shield"><i className="bi bi-shield-check" /></span></div>
              </div>
              <div className="fs-reviews-cols">
                <div className="fs-review-box">
                  <h3><b className="fs-g">G</b> Google Place Rating</h3>
                  <p className="fs-big">{unit.rating === "4.8" ? "4.9" : unit.rating} <span className="fs-stars">★★★★★</span> <small>({unit.reviews === 120 ? 227 : unit.reviews} reviews)</small></p>
                  <blockquote>"Hands down the best work vibe in Alexandria. Reliable Wi-Fi during video sprint calls, polite staff, and an unbelievable Mediterranean sea view."</blockquote>
                  <a className="fs-btn-outline block" href={mapsLink(unit.coords).replace("/dir/", "/search/").replace("destination=", "query=")} target="_blank" rel="noreferrer">Verify on Google Maps <i className="bi bi-box-arrow-up-right" /></a>
                </div>
                <div className="fs-review-box">
                  <h3>FlashDesk Verified Desk Score</h3>
                  <p className="fs-muted sm">Collected exclusively via cryptographically generated reservation QR check-ins.</p>
                  {[["5 Star", 85], ["4 Star", 12], ["3 Star", 3], ["2 Star", 0]].map(([l, p]) => (
                    <div key={l} className="fs-bar"><span>{l}</span><i><b style={{ width: `${p}%` }} /></i><em>{p}%</em></div>
                  ))}
                  <div className="fs-score-chips"><span><i className="bi bi-wifi" /> Wi-Fi Speed 9.9/10</span><span><i className="bi bi-volume-mute" /> Noise Control 9.7/10</span><span><i className="bi bi-person-workspace" /> Chair Comfort 9.8/10</span></div>
                </div>
              </div>
              {REVIEWS.map((r) => (
                <article key={r.name} className="fs-review">
                  <header>
                    <span className={`fs-initials sm ${r.tone || ""}`}>{r.initials}</span>
                    <div><strong>{r.name}</strong> <span className="fs-verified"><i className="bi bi-patch-check" /> Verified Booking</span><small>{r.role} · Booked {r.booked} · Visited {r.visited}</small></div>
                    <span className="fs-stars gold">★★★★★</span>
                  </header>
                  <p>"{r.text}"</p>
                </article>
              ))}
            </section>

            {user && (
              <section className="fs-visits">
                <h2 className="fs-h3">Your recent visits</h2>
                {PAST_VISITS.map((p) => (
                  <article key={p.name} className="fs-visit">
                    {p.photo ? <span className="fs-info-thumb" style={{ backgroundImage: `url(${p.photo})` }} /> : <span className="fs-info-thumb blank" />}
                    <div><strong>{p.name}</strong><small>{p.meta}</small><small className="fs-yourrev"><b>Your Review:</b> <span className="gold">★★★★★</span> "{p.review}"</small></div>
                    <div className="fs-visit-right"><span><strong>{p.price} EGP</strong> <small>/day</small></span><Link to={`/spaces/${p.unit}`} className="fs-btn-outline sm">View details</Link></div>
                  </article>
                ))}
              </section>
            )}
          </div>

          {/* ---------------- booking widget ---------------- */}
          <aside className="fs-booking">
            {booking?.status === "pending" ? (
              <>
                <div className="fs-pending-head">
                  <span className="fs-pending-icon"><i className="bi bi-hourglass-split" /></span>
                  <div><strong>Pending Approval <span className="fs-tag yellow">AWAITING REVIEW</span></strong><small>#{booking.id}</small></div>
                </div>
                <div className="fs-locked"><i className="bi bi-lock" /><strong>QR Pass Locked</strong><span>Your turnstile QR pass unlocks automatically once {unit.host.name} accepts (avg. {unit.host.avg}).</span></div>
                <div className="fs-lines">
                  <div><span>{booking.line}</span><b>{fmtEGP(booking.total)} EGP</b></div>
                  <div><span>Requested Arrival</span><b>{booking.arrival}</b></div>
                  <div><span>Payment Status</span><b>Hold Only</b></div>
                </div>
                <div className="fs-total"><span>Authorized Hold</span><strong>{fmtEGP(booking.total)} EGP</strong></div>
                <p className="fs-muted sm">You will not be charged until the host approves your request.</p>
                <button type="button" className="fs-btn-dark block" onClick={() => setModal("message")}><i className="bi bi-chat-text" /> Message Host</button>
                <button type="button" className="fs-btn-danger block" onClick={() => setModal("pending")}><i className="bi bi-x-lg" /> Cancel Request</button>
              </>
            ) : booking?.status === "confirmed" ? (
              <>
                <div className="fs-pending-head">
                  <span className="fs-pending-icon green"><i className="bi bi-check-lg" /></span>
                  <div><strong>Booking confirmed</strong><small>#{booking.id}</small></div>
                </div>
                <div className="fs-lines">
                  <div><span>{booking.line}</span><b>{fmtEGP(booking.total)} EGP</b></div>
                  <div><span>Arrival</span><b>{booking.arrival}</b></div>
                </div>
                <button type="button" className="fs-btn-dark block" onClick={() => setModal("confirmed")}><i className="bi bi-qr-code" /> View QR Pass</button>
                <button type="button" className="fs-btn-outline block" onClick={() => setModal("menu")}><i className="bi bi-cup-hot" /> Order Café &amp; Snacks</button>
              </>
            ) : (
              <>
                <small className="fs-muted">Starting from</small>
                <p className="fs-from"><strong>{unit.hourly} EGP</strong> <span>/ hour</span></p>

                <label className="fs-w-label" htmlFor="arrival">Date of Arrival</label>
                <div className="fs-w-input"><i className="bi bi-calendar3" /><input id="arrival" type="date" min={toISODate(today)} value={date} onChange={(e) => setDate(e.target.value)} /></div>

                <div className="fs-w-row"><span className="fs-w-label">Booking</span><span className="fs-w-hint">{mode === "day" ? "Day rate" : `${unit.hourly} EGP / hr`}</span></div>
                <div className="fs-seg" role="group" aria-label="Booking type">
                  <button type="button" className={mode === "hours" ? "on" : ""} aria-pressed={mode === "hours"} onClick={() => setMode("hours")}>By Hours</button>
                  <button type="button" className={mode === "day" ? "on" : ""} aria-pressed={mode === "day"} onClick={() => setMode("day")}>Full Day</button>
                </div>

                {mode === "day" ? (
                  <>
                    <span className="fs-w-label">Duration</span>
                    <div className="fs-duration">
                      {[["half", "Half Day", "Up to 4 hrs", unit.half], ["full", "Full Day", `${hourLabel(open).replace(":00", "")} – ${hourLabel(close).replace(":00", "")}`, unit.full]].map(([k, t, s, p]) => (
                        <label key={k} className={duration === k ? "on" : ""}>
                          <input type="radio" name="duration" checked={duration === k} onChange={() => setDuration(k)} />
                          <span className="fs-dot-radio" aria-hidden="true" />
                          <strong>{t}</strong><small>{s}</small><b>{fmtEGP(p)} EGP</b>
                        </label>
                      ))}
                    </div>
                    <div className="fs-w-row"><label className="fs-w-label" htmlFor="checkin">Check-in Time</label><span className="fs-w-hint">Valid until {hourLabel(close)}</span></div>
                    <div className="fs-w-input"><i className="bi bi-clock" /><select id="checkin" value={checkIn} onChange={(e) => setCheckIn(Number(e.target.value))}>{range(open, close - 1).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></div>
                  </>
                ) : (
                  <div className="fs-w-two">
                    <div><label className="fs-w-label" htmlFor="from">From</label><div className="fs-w-input"><select id="from" value={from} onChange={(e) => setFromSafe(Number(e.target.value))}>{range(open, close - 1).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></div></div>
                    <div><label className="fs-w-label" htmlFor="to">To</label><div className="fs-w-input"><select id="to" value={to} onChange={(e) => setTo(Number(e.target.value))}>{range(from + 1, close).map((h) => <option key={h} value={h}>{hourLabel(h)}</option>)}</select></div></div>
                  </div>
                )}

                <label className="fs-w-label" htmlFor="guests">Number of Guests</label>
                <div className="fs-w-input stepper">
                  <i className="bi bi-person" /><span id="guests">{guests} Dedicated Guest{guests > 1 ? "s" : ""}</span>
                  <button type="button" aria-label="Fewer guests" disabled={guests <= 1} onClick={() => setGuests((g) => g - 1)}><i className="bi bi-dash" /></button>
                  <b>{guests}</b>
                  <button type="button" aria-label="More guests" disabled={guests >= 12} onClick={() => setGuests((g) => g + 1)}><i className="bi bi-plus" /></button>
                </div>

                <div className="fs-lines">
                  <div><span>{lineLabel}</span><b>{fmtEGP(total)} EGP</b></div>
                  <div><span>FlashDesk Fast-Track QR</span><b className="green">Included (0 EGP)</b></div>
                  <div><span>Specialty Coffee &amp; Fiber Backup</span><b className="green">Free</b></div>
                </div>
                <div className="fs-total"><span>Total Due</span><strong>{fmtEGP(total)} EGP</strong></div>
                {error && <p className="fs-w-error" role="alert">{error}</p>}
                <button type="button" className="fs-btn-dark block lg" onClick={startBooking}>
                  {unit.approval === "manual" ? "Request to Book" : "Continue to Secure Booking"} <i className="bi bi-arrow-right" />
                </button>
                <ul className="fs-w-notes">
                  <li><i className="bi bi-calendar-check" /> Free cancellation up to 2 hours before arrival</li>
                  <li><i className="bi bi-shield-check" /> {unit.approval === "manual" ? `Host reviews your request (avg. ${unit.host.avg})` : "Instant Confirmation & Digital Door Pass"}</li>
                </ul>
              </>
            )}
          </aside>
        </div>
      </main>
      <SiteFooter variant="guest" />

      {toast && <div className="fs-toast" role="status">{toast}</div>}

      {/* ---------------- modals ---------------- */}
      {modal === "menu" && (
        <MenuModal v={v} cart={cart} setCart={setCart} count={cartCount} total={cartTotal}
          onClose={() => setModal(null)} onReview={() => { if (requireLogin()) setModal("order"); }} />
      )}
      {modal === "order" && (
        <OrderModal items={cartItems} cart={cart} v={v} total={cartTotal}
          onClose={() => setModal(null)} onBack={() => setModal("menu")}
          onPlace={(desk) => {
            notifyActions.add({ kind: "booking", tone: "yellow", icon: "bi-cup-hot", title: `Café order placed: ${v.name}`, body: `${cartCount} item${cartCount === 1 ? "" : "s"} (${fmtEGP(cartTotal)} EGP) on its way to ${desk} in about 10 mins.`, actions: [] });
            setCart({}); setModal(null); setToast(`Order placed — arriving at ${desk} in ~10 mins.`);
          }} />
      )}
      {modal === "directions" && <DirectionsModal unit={unit} onClose={() => setModal(null)} />}
      {modal === "message" && (
        <MessageModal unit={unit} arrival={arrivalText}
          onClose={() => setModal(null)}
          onSend={() => { setModal(null); setToast(`Message sent to ${unit.host.name}.`); }} />
      )}
      {modal === "payment" && (
        <Modal title="Complete Your Booking" subtitle={`${unit.name}, ${v.name}, ${v.area}`} icon="bi-shield-check" onClose={() => setModal(null)}
          footer={<>
            <div className="fs-lines big"><div><span>{lineLabel}</span><b>{fmtEGP(total)} EGP</b></div><div><span>Deskside Order</span><b>0 EGP</b></div></div>
            <div className="fs-total"><span>Total Due</span><strong>{fmtEGP(total)} EGP</strong></div>
            <button type="button" className="fs-btn-dark block lg" onClick={confirmPayment}>
              {unit.approval === "manual" ? `Send Request · Hold ${fmtEGP(total)} EGP` : `Confirm & Pay ${fmtEGP(total)} EGP`} <i className="bi bi-arrow-right" />
            </button>
            <p className="fs-demo-note">Demo checkout: no payment is processed.</p>
          </>}>
          <div className="fs-sum-box"><div><small>{unit.kind} · {v.name}</small><strong>{unit.name}</strong><span>{lineLabel.replace(/\s\(.*\)/, "")} · {arrivalText}</span></div><b>{fmtEGP(total)} EGP</b></div>
          <h3 className="fs-h4">Choose Payment Method</h3>
          <PayMethods value={method} onChange={setMethod} options={["card", "instapay", "desk"]} />
        </Modal>
      )}
      {modal === "confirmed" && booking?.status === "confirmed" && (
        <ConfirmedModal booking={booking} unit={unit} onClose={() => setModal(null)} onCancel={cancelBooking} />
      )}
      {modal === "pending" && booking?.status === "pending" && (
        <Modal title="Pending Host Approval" badge={{ text: "AWAITING REVIEW", tone: "yellow" }} subtitle={`${unit.name} at ${v.name} · Host: ${unit.host.name}`} icon="bi-hourglass-split" iconTone="yellow" onClose={() => setModal(null)}
          footer={<>
            <button type="button" className="fs-btn-dark block lg" onClick={() => navigate("/bookings")}>View My Bookings <i className="bi bi-arrow-right" /></button>
            <CancelButton label="Cancel Request" onConfirm={cancelBooking} />
          </>}>
          <div className="fs-locked big"><span className="fs-pending-icon"><i className="bi bi-clock" /></span><strong>Your QR pass is locked until host approval</strong><span>{unit.host.name} typically responds within {unit.host.avg}. Your payment is authorized only and will not be captured until your booking is accepted.</span><code>Request ID #{booking.id}</code></div>
          <div className="fs-lines box">
            <div><span>Workspace</span><b>{v.name} · {v.area}</b></div>
            <div><span>Space</span><b>{unit.name} ({unit.kind.split(" · ")[0]})</b></div>
            <div><span>Workspace Pass</span><b>{booking.line.replace(/\s\(.*\)/, "")} · {fmtEGP(booking.total)} EGP</b></div>
            <div><span>Arrival</span><b>{booking.arrival}</b></div>
            <div className="fs-total flat"><span>Authorized ({METHODS[booking.method].short.split(" ")[0]})</span><strong>{fmtEGP(booking.total)} EGP</strong></div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- pieces
function CancelButton({ label, onConfirm }) {
  const [armed, setArmed] = useState(false);
  return (
    <button type="button" className="fs-btn-danger block" onClick={() => (armed ? onConfirm() : setArmed(true))} onBlur={() => setArmed(false)}>
      <i className="bi bi-x-lg" /> {armed ? "Tap again to confirm" : label}
    </button>
  );
}

function PayMethods({ value, onChange, options, extra }) {
  return (
    <div className="fs-pay-list" role="radiogroup">
      {options.map((k) => {
        const m = extra?.[k] || METHODS[k];
        return (
          <label key={k} className={value === k ? "on" : ""}>
            <input type="radio" name="pay" checked={value === k} onChange={() => onChange(k)} />
            <span className="fs-dot-radio" aria-hidden="true" />
            <i className={`bi ${m.icon}`} />
            <span className="fs-pay-text"><strong>{m.label}</strong><small>{m.sub}</small></span>
            {m.tag && <em>{m.tag}</em>}
          </label>
        );
      })}
    </div>
  );
}

function ConfirmedModal({ booking, unit, onClose, onCancel }) {
  const wrap = useRef(null);
  const v = unit.venue;
  const save = () => {
    const svg = wrap.current?.querySelector("svg");
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
    const a = document.createElement("a");
    a.href = url; a.download = `flashdesk-pass-${booking.id}.svg`; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  };
  return (
    <Modal title="Booking Confirmed" badge={{ text: "INSTANT PASS", tone: "green" }} subtitle={`${unit.name} at ${v.name} · ${v.area}`} icon="bi-check-lg" iconTone="green" onClose={onClose}
      footer={<>
        <button type="button" className="fs-btn-dark block lg" onClick={save}><i className="bi bi-qr-code" /> Save QR Pass</button>
        <CancelButton label="Cancel Booking" onConfirm={onCancel} />
      </>}>
      <div className="fs-qr-box" ref={wrap}>
        <div className="fs-qr"><QrCode value={`FLASHDESK|${booking.id}|${unit.id}|${booking.arrival}`} size={150} /></div>
        <strong>PASS #{booking.id}</strong>
        <span>Scan at the {v.area} turnstile for instant access</span>
      </div>
      <div className="fs-lines box">
        <div><span>Workspace</span><b>{v.name} · {v.area}</b></div>
        <div><span>Space</span><b>{unit.name} ({unit.kind.split(" · ")[0]})</b></div>
        <div><span>Workspace Pass</span><b>{booking.line.replace(/\s\(.*\)/, "")} · {fmtEGP(booking.total)} EGP</b></div>
        <div><span>Arrival</span><b>{booking.arrival}</b></div>
        <div className="fs-total flat"><span>Total Paid ({METHODS[booking.method].short})</span><strong>{fmtEGP(booking.total)} EGP</strong></div>
      </div>
    </Modal>
  );
}

function MenuModal({ v, cart, setCart, count, total, onClose, onReview }) {
  const [cat, setCat] = useState("All Items");
  const cats = ["All Items", ...MENU.map((c) => c.cat)];
  const add = (id, d) => setCart((c) => { const q = (c[id] || 0) + d; const n = { ...c }; if (q <= 0) delete n[id]; else n[id] = q; return n; });
  return (
    <Modal title={`${v.name} — Espresso Bar Menu`} subtitle={`${v.area}, Alexandria · All prices in EGP`} icon="bi-cup-hot" size="lg" onClose={onClose}
      footer={count > 0 && <button type="button" className="fs-btn-dark block lg" onClick={onReview}><i className="bi bi-bag" /> Review order · {count} item{count === 1 ? "" : "s"} · {fmtEGP(total)} EGP</button>}>
      <div className="fs-cat-pills" role="tablist">{cats.map((c) => <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? "on" : ""} onClick={() => setCat(c)}>{c}</button>)}</div>
      {MENU.filter((c) => cat === "All Items" || c.cat === cat).map((c) => (
        <section key={c.cat} className="fs-menu-sec">
          <h3>{c.cat} <small>{c.items.length} items</small></h3>
          <div className="fs-menu-grid">
            {c.items.map((i) => (
              <article key={i.id} className="fs-menu-item">
                <span className="fs-menu-ph"><i className={`bi ${MENU_ITEM_ICON[c.cat]}`} /></span>
                <div><strong>{i.name}</strong><small>{i.desc}</small></div>
                <b>{i.price} EGP</b>
                {cart[i.id] ? (
                  <span className="fs-qty"><button type="button" aria-label={`Remove one ${i.name}`} onClick={() => add(i.id, -1)}><i className="bi bi-dash" /></button><em>{cart[i.id]}</em><button type="button" aria-label={`Add one ${i.name}`} onClick={() => add(i.id, 1)}><i className="bi bi-plus" /></button></span>
                ) : (
                  <button type="button" className="fs-add" aria-label={`Add ${i.name}`} onClick={() => add(i.id, 1)}><i className="bi bi-plus-lg" /></button>
                )}
              </article>
            ))}
          </div>
        </section>
      ))}
    </Modal>
  );
}

function OrderModal({ items, cart, v, total, onClose, onBack, onPlace }) {
  const [desk, setDesk] = useState("Desk #14 · Sea View Hall");
  const [notes, setNotes] = useState({});
  const [pay, setPay] = useState("tab");
  const extra = { tab: { label: "Add to Desk Tab", sub: "Settled with your workspace session bill", icon: "bi-receipt", tag: "Active" }, card: METHODS.card, instapay: METHODS.instapay };
  return (
    <Modal title="Confirm Deskside Order" subtitle={`${v.name} Espresso Bar · ${v.area}`} icon="bi-cup-hot" onClose={onClose}
      footer={<>
        <div className="fs-lines big"><div><span>Order Subtotal</span><b>{fmtEGP(total)} EGP</b></div><div><span>Deskside Service</span><b className="green">Free</b></div></div>
        <div className="fs-total"><span>Total Due</span><strong>{fmtEGP(total)} EGP</strong></div>
        <div className="fs-two-btns">
          <button type="button" className="fs-btn-outline" onClick={onBack}>Back</button>
          <button type="button" className="fs-btn-dark grow" disabled={!desk.trim() || items.length === 0} onClick={() => onPlace(desk.trim())}>Confirm &amp; Place Order · {fmtEGP(total)} EGP <i className="bi bi-arrow-right" /></button>
        </div>
        <p className="fs-demo-note">Demo checkout: no payment is processed.</p>
      </>}>
      <label className="fs-deliver"><i className="bi bi-geo-alt" /><span><small>Delivering to</small><input value={desk} onChange={(e) => setDesk(e.target.value)} aria-label="Delivery desk" /></span><em><i className="bi bi-clock" /> ~10 mins</em></label>
      <h3 className="fs-h4">Order Summary <small>{items.reduce((s, i) => s + cart[i.id], 0)} items</small></h3>
      <div className="fs-order-lines">
        {items.map((i) => (
          <div key={i.id}>
            <span><strong>{cart[i.id]}x {i.name}</strong><input placeholder="Add a note (optional)" value={notes[i.id] || ""} onChange={(e) => setNotes((n) => ({ ...n, [i.id]: e.target.value }))} aria-label={`Note for ${i.name}`} /></span>
            <b>{fmtEGP(cart[i.id] * i.price)} EGP</b>
          </div>
        ))}
      </div>
      <h3 className="fs-h4">Payment Method</h3>
      <PayMethods value={pay} onChange={setPay} options={["tab", "card", "instapay"]} extra={extra} />
    </Modal>
  );
}

function DirectionsModal({ unit, onClose }) {
  const v = unit.venue;
  return (
    <Modal title={`${v.name} — Location & Directions`} subtitle={`${unit.addressLine} · ${unit.coords[0]}° N, ${unit.coords[1]}° E`} icon="bi-map" iconTone="green" size="lg" onClose={onClose}>
      <RadarMap height={230} labels={false} pins={[{ id: "here", label: `${v.name} · ${unit.full} EGP`, x: 46, y: 48 }]} selectedId="here" />
      <div className="fs-dir-card">
        <div><strong>{v.name} · {v.area}</strong><small>{unit.addressLine} · Open 24/7</small></div>
        <a className="fs-btn-dark sm" href={mapsLink(unit.coords)} target="_blank" rel="noreferrer"><i className="bi bi-signpost-split" /> Get Directions</a>
      </div>
      <div className="fs-transit">{TRANSIT.map((t) => <div key={t.name}><i className={`bi ${t.icon}`} /><span><strong>{t.name}</strong><small>{t.text}</small></span></div>)}</div>
      <p className="fs-demo-note left">Map is an illustration; “Get Directions” opens Google Maps. Coordinates are approximate.</p>
    </Modal>
  );
}

const TOPICS = ["Quiet Call Booth", "External Monitors", "Team Seating", "Early Check-in"];
function MessageModal({ unit, arrival, onClose, onSend }) {
  const [text, setText] = useState("");
  return (
    <Modal title={`Message ${unit.host.name}`} badge={{ text: `AVG · ${unit.host.avg.toUpperCase()}`, tone: "green" }} subtitle={`${unit.host.role.split(" &")[0]} · ${unit.venue.name}, ${unit.venue.area}`} icon="bi-chat-text" onClose={onClose}
      footer={<>
        <button type="button" className="fs-btn-dark block lg" disabled={!text.trim()} onClick={onSend}><i className="bi bi-send" /> Send Message</button>
        <button type="button" className="fs-btn-outline block" onClick={onClose}>Cancel</button>
      </>}>
      <div className="fs-inquiry">
        <div className="fs-inquiry-top"><span><i className="bi bi-calendar3" /> Inquiry for: Workspace Booking · {arrival.split(" · ")[0]}</span><b>{unit.host.response.replace(" rate", " Response Rate").replace("response", "Response")}</b></div>
        <p><span className="fs-initials sm">{unit.host.initials}</span> "Hi! I'm {unit.host.name.split(" ")[0]} at {unit.venue.name}. Feel free to ask about quiet call booths, monitor availability, or group seating before you book."</p>
      </div>
      <small className="fs-muted">Quick topics</small>
      <div className="fs-topics">{TOPICS.map((t) => <button key={t} type="button" onClick={() => setText((x) => (x ? `${x} ${t}?` : `Hi, ${t.toLowerCase()}?`).slice(0, 500))}>{t}</button>)}</div>
      <label className="fs-msg-label" htmlFor="msg"><span>Your Message</span><small>{text.length} / 500</small></label>
      <textarea id="msg" className="fs-textarea" rows={4} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Write your question to ${unit.host.name}…`} />
      <p className="fs-demo-note left">Demo: messages are not delivered yet (no messaging service is connected).</p>
    </Modal>
  );
}
