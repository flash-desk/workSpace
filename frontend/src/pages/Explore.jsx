import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import RadarMap from "../components/RadarMap";
import {
  AMENITY_OPTIONS, AREA_OPTIONS, CATEGORY_TO_TYPE, NEARBY, OFFERS, PRICE_BOUNDS, TOP_RATED, TYPE_OPTIONS, VENUES,
  fmtEGP, mapsLink, venueById,
} from "../lib/exploreData";

const EMPTY = { type: "", amenities: [], area: "All Alexandria", min: "", max: "" };

export default function Explore() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const initialType = CATEGORY_TO_TYPE[params.get("category")] || (TYPE_OPTIONS.includes(params.get("type")) ? params.get("type") : "");
  const [query, setQuery] = useState(params.get("q") || "");
  const [filters, setFilters] = useState({ ...EMPTY, type: initialType });
  const [showFilters, setShowFilters] = useState(Boolean(initialType));
  const [view, setView] = useState(params.get("view") === "map" ? "map" : "grid");
  const [liked, setLiked] = useState(() => new Set());
  const [selectedNear, setSelectedNear] = useState("n1");
  const [selectedVenue, setSelectedVenue] = useState(VENUES[0].id);

  // keep state in sync if the user navigates to /explore?... again (e.g. from Home search)
  useEffect(() => {
    setQuery(params.get("q") || "");
    const t = CATEGORY_TO_TYPE[params.get("category")];
    if (t) { setFilters((f) => ({ ...f, type: t })); setShowFilters(true); }
    if (params.get("view") === "map") setView("map");
  }, [params]);

  const set = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  const active = filters.type || filters.amenities.length || filters.area !== "All Alexandria" || filters.min !== "" || filters.max !== "";
  const clearAll = () => { setFilters(EMPTY); setQuery(""); };

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = filters.min === "" ? -Infinity : Number(filters.min);
    const max = filters.max === "" ? Infinity : Number(filters.max);
    return VENUES.filter((v) => {
      if (q && !`${v.name} ${v.address} ${v.area} ${v.chips.join(" ")} ${v.amenities.join(" ")}`.toLowerCase().includes(q)) return false;
      if (filters.type && !v.types.includes(filters.type)) return false;
      if (filters.amenities.length && !filters.amenities.every((a) => v.amenities.includes(a))) return false;
      if (filters.area !== "All Alexandria" && v.area !== filters.area) return false;
      return v.from >= min && v.from <= max;
    });
  }, [query, filters]);

  const toggleLike = (id) => setLiked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const submit = (e) => { e.preventDefault(); document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }); };

  const near = NEARBY.find((n) => n.id === selectedNear) || NEARBY[0];

  return (
    <div className="fs-page">
      <SiteNav />

      <section className="fs-container fs-explore-head">
        <h1>Where will you work today?</h1>
        <form className="fs-search" onSubmit={submit} role="search">
          <i className="bi bi-search" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Alexandria, hot desks, quiet pods…" aria-label="Search workspaces" />
          <button type="button" className={`fs-filter-btn ${showFilters ? "on" : ""}`} aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
            <i className="bi bi-sliders" /> Filters{active ? ` (on)` : ""}
          </button>
          <button type="submit" className="fs-btn-dark">Search</button>
        </form>
      </section>

      {showFilters && (
        <section className="fs-container">
          <FilterPanel filters={filters} set={set} onClear={clearAll} />
        </section>
      )}

      <section className="fs-container fs-section" id="results">
        <div className="fs-section-head">
          <div>
            <h2 className="fs-h2"><i className="bi bi-stars" /> {query || active ? "Matching workspaces" : "Recommended for you"}</h2>
            <p className="fs-muted">{results.length} {results.length === 1 ? "venue" : "venues"} {query || active ? "match your search" : "based on your recent requests"}</p>
          </div>
          <div className="fs-toggle" role="group" aria-label="Results view">
            <button type="button" className={view === "grid" ? "on" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")}><i className="bi bi-grid" /> Grid View</button>
            <button type="button" className={view === "map" ? "on" : ""} aria-pressed={view === "map"} onClick={() => setView("map")}><i className="bi bi-map" /> Map Split View</button>
          </div>
        </div>

        {results.length === 0 ? (
          <div className="fs-empty">
            <i className="bi bi-search" />
            <strong>No workspaces match those filters</strong>
            <span>Try a wider price range or fewer amenities.</span>
            <button type="button" className="fs-btn-dark" onClick={clearAll}>Clear all</button>
          </div>
        ) : view === "grid" ? (
          <div className="fs-grid-4">{results.map((v) => <VenueCard key={v.id} v={v} liked={liked.has(v.id)} onLike={() => toggleLike(v.id)} />)}</div>
        ) : (
          <div className="fs-split">
            <div className="fs-split-list">{results.map((v) => <VenueCard key={v.id} v={v} row liked={liked.has(v.id)} onLike={() => toggleLike(v.id)} selected={selectedVenue === v.id} onSelect={() => setSelectedVenue(v.id)} />)}</div>
            <div className="fs-split-map">
              <RadarMap
                height={460}
                pins={results.map((v) => ({ id: v.id, label: `${v.from} EGP`, x: v.pin.x, y: v.pin.y, aria: `${v.name}, from ${v.from} EGP` }))}
                selectedId={selectedVenue}
                onSelect={setSelectedVenue}
              />
            </div>
          </div>
        )}
      </section>

      <section className="fs-container fs-section">
        <div className="fs-section-head">
          <div>
            <h2 className="fs-h2"><i className="bi bi-tag" /> Special Offers</h2>
            <p className="fs-muted">Seasonal deals on Hot Desks, Quiet FlexPods, Meeting Rooms, and Private Suites across Alexandria</p>
          </div>
          <Link to="/explore" className="fs-link-arrow">View more <i className="bi bi-arrow-right" /></Link>
        </div>
        <div className="fs-grid-4">
          {OFFERS.map((o) => (
            <article key={o.id} className="fs-space-card">
              <div className="fs-space-photo" style={{ backgroundImage: `url(${o.photo})` }}>
                <span className="fs-tags"><span className="gold">{o.badge}</span><span>{o.kind}</span></span>
                <button type="button" className="fs-heart" aria-pressed={liked.has(o.id)} aria-label={`Save ${o.name}`} onClick={() => toggleLike(o.id)}>
                  <i className={`bi ${liked.has(o.id) ? "bi-heart-fill" : "bi-heart"}`} />
                </button>
              </div>
              <div className="fs-space-body">
                <h3>{o.name}</h3>
                <p className="fs-muted">{o.place}</p>
                <div className="fs-rating-row">
                  <span className="fs-rating"><i className="bi bi-star-fill" /> {o.google} (Google)</span>
                  <span className="fs-rating green"><i className={`bi ${o.feature.icon}`} /> {o.feature.text}</span>
                </div>
                <div className="fs-space-foot">
                  <small>{o.label}</small>
                  <div><strong>{fmtEGP(o.price)}</strong> EGP/{o.per}</div>
                  <Link to={`/spaces/${o.unit}`} className="fs-btn-dark block">Book now</Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="fs-container fs-section">
        <div className="fs-section-head">
          <div>
            <h2 className="fs-h2"><i className="bi bi-cursor" /> Workspaces near you</h2>
            <p className="fs-muted">Real-time occupancy status, walking transit proximities, and geo-pinned desk hubs</p>
          </div>
          <Link to="/explore?view=map" className="fs-link-arrow">View more <i className="bi bi-arrow-right" /></Link>
        </div>
        <div className="fs-near">
          <div className="fs-near-list">
            {NEARBY.map((n) => (
              <article key={n.id} className={`fs-near-card ${selectedNear === n.id ? "selected" : ""}`} onClick={() => setSelectedNear(n.id)}>
                <div className="fs-near-photo" style={{ backgroundImage: `url(${n.photo})` }}><span>{n.distance}</span></div>
                <div className="fs-near-body">
                  <span className="fs-open"><i className="bi bi-circle-fill" /> {n.open}</span>
                  <h3>{n.name}</h3>
                  <p className="fs-muted">{n.line}</p>
                  <div className="fs-chips">{n.chips.map((c) => <span key={c}>{c}</span>)}</div>
                  <div className="fs-near-foot">
                    <span>From <strong>{n.from} EGP</strong> <small>/ pass</small></span>
                    <span className="fs-match">{n.match}% Match</span>
                    <Link to={`/spaces/${venueById(n.venue).unit}`} className="fs-btn-dark sm" onClick={(e) => e.stopPropagation()}>View Spaces</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="fs-radar">
            <div className="fs-radar-head">
              <span><i className="bi bi-compass" /> Alexandria Radar</span>
              <code>31.2001° N, 29.9187° E</code>
              <a href={mapsLink(near.coords)} target="_blank" rel="noreferrer" aria-label="Open in Google Maps"><i className="bi bi-box-arrow-up-right" /></a>
            </div>
            <RadarMap
              height={340}
              pins={NEARBY.map((n) => ({ id: n.id, label: `${n.pin.price} EGP`, x: n.pin.x, y: n.pin.y, aria: `${n.name}, from ${n.from} EGP` }))}
              selectedId={selectedNear}
              onSelect={setSelectedNear}
            >
              <span className="fs-map-chip"><i className="bi bi-circle-fill" /> Alexandria Coastline Transit: Clear</span>
            </RadarMap>
            <div className="fs-radar-foot">
              <span className="fs-radar-a">A</span>
              <div><strong>Selected: {near.name}</strong><small>{near.distance.replace(" walking", "")} away · {near.distance.includes("walking") ? "Fast walking route active" : "Drive or tram recommended"}</small></div>
              <a className="fs-btn-dark sm" href={mapsLink(near.coords)} target="_blank" rel="noreferrer">Directions</a>
            </div>
          </aside>
        </div>
      </section>

      <section className="fs-container fs-section">
        <div className="fs-feature">
          <div className="fs-section-head">
            <div>
              <h2 className="fs-h2"><i className="bi bi-award" /> Top rated workspaces in Alexandria</h2>
              <p className="fs-muted">Ranked by two distinct, unmixed verification layers: public Google Reviews &amp; FlashDesk Platform</p>
            </div>
          </div>
          <div className="fs-grid-3">
            {TOP_RATED.map((t) => (
              <article key={t.rank} className="fs-top-card">
                <div className="fs-top-head"><span className="fs-rank">#{t.rank} OVERALL RANK</span><small>{t.area}</small></div>
                <h3>{t.name}</h3>
                <p>{t.blurb}</p>
                <div className="fs-score-box"><span><b>G</b> Google rating</span><span className="fs-score-val"><i className="bi bi-star-fill" /> {t.google}<small>({t.reviews} reviews)</small></span></div>
                <div className="fs-score-box green"><span><i className="bi bi-shield-check" /> Verified check-in score</span><span className="fs-score-val">{t.score} / 5.0<small>({t.checkins} check-ins)</small></span></div>
                <div className="fs-top-foot"><span><strong>{t.price} EGP</strong> <small>/day</small></span><Link to={`/spaces/${venueById(t.venue).unit}`} className="fs-btn-dark sm">Book Space</Link></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter variant="guest" />
    </div>
  );
}

function VenueCard({ v, liked, onLike, row = false, selected = false, onSelect }) {
  return (
    <article className={`fs-space-card ${row ? "row" : ""} ${selected ? "selected" : ""}`} onClick={onSelect}>
      <div className="fs-space-photo" style={{ backgroundImage: `url(${v.photo})` }}>
        <button type="button" className="fs-heart" aria-pressed={liked} aria-label={`Save ${v.name}`} onClick={(e) => { e.stopPropagation(); onLike(); }}>
          <i className={`bi ${liked ? "bi-heart-fill" : "bi-heart"}`} />
        </button>
      </div>
      <div className="fs-space-body">
        <h3>{v.name}</h3>
        <p className="fs-muted">{v.address}</p>
        <div className="fs-rating"><i className="bi bi-star-fill" /> {v.google} (Google)</div>
        <div className="fs-rating green"><i className="bi bi-check-circle" /> {v.checkins}</div>
        <div className="fs-chips">{v.chips.map((c) => <span key={c}>{c}</span>)}</div>
        <div className="fs-space-foot">
          <small>Starting from</small>
          <div><strong>{v.from}</strong> EGP/pass</div>
          <Link to={`/spaces/${v.unit}`} className="fs-btn-dark block" onClick={(e) => e.stopPropagation()}>View spaces</Link>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------- filters
function FilterPanel({ filters, set, onClear }) {
  const [open, setOpen] = useState(null); // "type" | "amenities" | "area" | null
  const ref = useRef(null);

  useEffect(() => {
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(null); };
    const onKey = (e) => { if (e.key === "Escape") setOpen(null); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, []);

  const toggleAmenity = (a) => set("amenities", filters.amenities.includes(a) ? filters.amenities.filter((x) => x !== a) : [...filters.amenities, a]);
  const priceLabel = filters.min === "" && filters.max === "" ? "Any price" : `${filters.min === "" ? PRICE_BOUNDS.min : filters.min} - ${filters.max === "" ? `${PRICE_BOUNDS.max}+` : filters.max}`;

  return (
    <div className="fs-filters" ref={ref}>
      <div className="fs-filters-head">
        <span className="fs-filters-title"><i className="bi bi-sliders" /> Filters</span>
        <button type="button" className="fs-clear" onClick={onClear}>Clear all</button>
      </div>
      <div className="fs-filter-grid">
        <div className="fs-filter">
          <span className="fs-filter-label">Workspace type</span>
          <button type="button" className="fs-select" aria-expanded={open === "type"} onClick={() => setOpen(open === "type" ? null : "type")}>
            {filters.type || "All types"} <i className="bi bi-caret-down-fill" />
          </button>
          {open === "type" && (
            <ul className="fs-dropdown" role="listbox">
              {TYPE_OPTIONS.map((t) => (
                <li key={t}><button type="button" role="option" aria-selected={filters.type === t} className={filters.type === t ? "on" : ""} onClick={() => { set("type", filters.type === t ? "" : t); setOpen(null); }}>
                  {filters.type === t && <i className="bi bi-check-lg" />} {t}
                </button></li>
              ))}
            </ul>
          )}
        </div>

        <div className="fs-filter">
          <span className="fs-filter-label">Amenities</span>
          <button type="button" className="fs-select" aria-expanded={open === "amenities"} onClick={() => setOpen(open === "amenities" ? null : "amenities")}>
            {filters.amenities.length ? filters.amenities.join(", ") : "Any amenity"} <i className="bi bi-caret-down-fill" />
          </button>
          {open === "amenities" && (
            <ul className="fs-dropdown">
              {AMENITY_OPTIONS.map((a) => (
                <li key={a}><label className="fs-check-row">
                  <input type="checkbox" checked={filters.amenities.includes(a)} onChange={() => toggleAmenity(a)} />
                  <span className="fs-box"><i className="bi bi-check-lg" /></span> {a}
                </label></li>
              ))}
            </ul>
          )}
        </div>

        <div className="fs-filter">
          <span className="fs-filter-label">Area</span>
          <button type="button" className="fs-select" aria-expanded={open === "area"} onClick={() => setOpen(open === "area" ? null : "area")}>
            {filters.area} <i className="bi bi-caret-down-fill" />
          </button>
          {open === "area" && (
            <ul className="fs-dropdown" role="listbox">
              {AREA_OPTIONS.map((a) => (
                <li key={a}><button type="button" role="option" aria-selected={filters.area === a} className={filters.area === a ? "on" : ""} onClick={() => { set("area", a); setOpen(null); }}>
                  {filters.area === a && <i className="bi bi-check-lg" />} {a}
                </button></li>
              ))}
            </ul>
          )}
        </div>

        <div className="fs-filter">
          <span className="fs-filter-label">Price range <small>(EGP / pass)</small></span>
          <div className="fs-select static">{priceLabel}</div>
          <div className="fs-minmax">
            <label>Min<input type="number" inputMode="numeric" min="0" value={filters.min} placeholder="0" onChange={(e) => set("min", e.target.value)} /></label>
            <label>Max<input type="number" inputMode="numeric" min="0" value={filters.max} placeholder="Any" onChange={(e) => set("max", e.target.value)} /></label>
          </div>
        </div>
      </div>
    </div>
  );
}
