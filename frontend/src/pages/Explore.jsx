import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import WorkspaceMap from "../components/WorkspaceMap";
import { fetchOffers, fetchWorkspaces } from "../api/site";
import { errorMessage } from "../api/client";
import {
  AMENITY_INFO, AMENITY_OPTIONS, AREA_OPTIONS, CATEGORY_TO_TYPE, NEARBY, PRICE_BOUNDS, TYPE_OPTIONS,
  fmtEGP, hourLabel, mapsLink, shortName,
} from "../lib/exploreData";
import { airKm, fetchRoute, fmtKm } from "../lib/route";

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
  const [selectedNear, setSelectedNear] = useState(null); // venue id
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [allVenues, setAllVenues] = useState([]); // unfiltered: feeds "near you" and "top rated"
  const [offers, setOffers] = useState([]);

  const [userPos, setUserPos] = useState(null);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState("");
  const [mode, setMode] = useState("car"); // car | foot
  const [route, setRoute] = useState(null);

  const locate = () => {
    setView("map");
    setLocError("");
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
    if (!navigator.geolocation) return setLocError("Your browser doesn't support location.");
    setLocating(true);
    const found = ({ coords }) => { setUserPos({ lat: coords.latitude, lng: coords.longitude }); setLocating(false); };
    const failed = (err) => {
      console.warn("Geolocation:", err.code, err.message);
      setLocError(`${err.code === 1 ? "Location is blocked." : "Couldn't find your location."} Click on the map to set it yourself.`);
      setLocating(false);
    };
    navigator.geolocation.getCurrentPosition(
      found,
      (err) => (err.code === 1 ? failed(err) : navigator.geolocation.getCurrentPosition(found, failed, { timeout: 20000, maximumAge: 600000 })),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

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

  // Filtering happens on the server; typing is debounced.
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let stale = false;
    setStatus("loading");
    const t = setTimeout(async () => {
      try {
        const { workspaces } = await fetchWorkspaces({
          q: query.trim() || undefined,
          type: filters.type || undefined,
          neighborhood: filters.area !== "All Alexandria" ? filters.area : undefined,
          amenities: filters.amenities.length ? filters.amenities.join(",") : undefined,
          minPrice: filters.min === "" ? undefined : Number(filters.min),
          maxPrice: filters.max === "" ? undefined : Number(filters.max),
        });
        if (stale) return;
        setResults(workspaces);
        setSelectedVenue((cur) => (workspaces.some((w) => w.id === cur) ? cur : workspaces[0]?.id ?? null));
        setStatus("ready");
      } catch (e) {
        if (!stale) { setLoadError(errorMessage(e)); setStatus("error"); }
      }
    }, 250);
    return () => { stale = true; clearTimeout(t); };
  }, [query, filters]);

  useEffect(() => {
    fetchWorkspaces().then((d) => setAllVenues(d.workspaces)).catch(() => {});
    fetchOffers().then((d) => setOffers(d.workspaces)).catch(() => {});
  }, []);

  const target = results.find((x) => x.id === selectedVenue) ?? results[0];
  const to = target?.location;

  useEffect(() => {
    setRoute(null);
    if (!userPos || !to) return;
    const ctrl = new AbortController();
    fetchRoute(userPos, to, mode, ctrl.signal)
      .then(setRoute)
      .catch(() => {
        if (!ctrl.signal.aborted) setRoute({ approx: true, km: airKm(userPos, to), path: [[userPos.lat, userPos.lng], [to.lat, to.lng]] });
      });
    return () => ctrl.abort();
  }, [userPos, to?.lat, to?.lng, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleLike = (id) => setLiked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const submit = (e) => { e.preventDefault(); document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }); };

  const nearby = NEARBY.map((n) => ({ ...n, v: allVenues.find((v) => v.id === n.workspace) })).filter((n) => n.v);
  const near = nearby.find((n) => n.workspace === selectedNear) || nearby[0];
  const topRated = [...allVenues].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount).slice(0, 3);

  return (
    <div className="fs-page">
      <SiteNav />

      <section className="fs-container fs-explore-head">
        <h1>Where will you work today?</h1>
        <form className="fs-search" onSubmit={submit} role="search">
          <i className="bi bi-search" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search Alexandria, hot desks, quiet pods…" aria-label="Search workspaces" />
          <button type="button" className={`fs-locate-btn ${userPos ? "on" : ""}`} onClick={locate} disabled={locating} aria-label="Show my location on the map" title="My location">
            <i className={`bi ${locating ? "bi-arrow-repeat fs-spin" : userPos ? "bi-geo-alt-fill" : "bi-crosshair"}`} />
          </button>
          <button type="button" className={`fs-filter-btn ${showFilters ? "on" : ""}`} aria-expanded={showFilters} onClick={() => setShowFilters((s) => !s)}>
            <i className="bi bi-sliders" /> Filters{active ? ` (on)` : ""}
          </button>
          <button type="submit" className="fs-btn-dark">Search</button>
        </form>
        {locError && <p className="fs-loc-error" role="alert">{locError}</p>}
      </section>

      {showFilters && (
        <section className="fs-container">
          <FilterPanel filters={filters} set={set} onClear={clearAll} />
        </section>
      )}

      <section className="fs-container fs-section" id="results">
        <div className="fs-section-head">
          <div>
            {view === "map" ? (
              <>
                <h2 className="fs-h2"><i className="bi bi-compass" /> Alexandria Workspace Radar</h2>
                <p className="fs-muted">Click any workspace pin on the map to preview its space types and day pass pricing</p>
              </>
            ) : (
              <>
                <h2 className="fs-h2"><i className="bi bi-stars" /> {query || active ? "Matching workspaces" : "Recommended for you"}</h2>
                <p className="fs-muted">{results.length} {results.length === 1 ? "workspace" : "workspaces"} {query || active ? "match your search" : "based on your recent requests"}</p>
              </>
            )}
          </div>
          <div className="fs-toggle" role="group" aria-label="Results view">
            <button type="button" className={view === "grid" ? "on" : ""} aria-pressed={view === "grid"} onClick={() => setView("grid")}><i className="bi bi-grid" /> All Listings</button>
            <button type="button" className={view === "map" ? "on" : ""} aria-pressed={view === "map"} onClick={() => setView("map")}><i className="bi bi-map" /> Map Split View</button>
          </div>
        </div>

        {status === "error" ? (
          <div className="fs-empty"><i className="bi bi-wifi-off" /><strong>Couldn't load workspaces</strong><span>{loadError}</span></div>
        ) : status === "loading" && results.length === 0 ? (
          <div className="fs-empty"><i className="bi bi-hourglass-split" /><strong>Loading workspaces…</strong></div>
        ) : results.length === 0 ? (
          <div className="fs-empty">
            <i className="bi bi-search" />
            <strong>No workspaces match those filters</strong>
            <span>Try a wider price range or fewer amenities.</span>
            <button type="button" className="fs-btn-dark" onClick={clearAll}>Clear all</button>
          </div>
        ) : view === "grid" ? (
          <div className="fs-grid-4">{results.map((v) => <WorkspaceCard key={v.id} v={v} liked={liked.has(v.id)} onLike={() => toggleLike(v.id)} />)}</div>
        ) : (
          <div className="fs-radar-big">
            <WorkspaceMap
              height={520}
              padBottom={170}
              userPos={userPos}
              onUserMove={setUserPos}
              onPick={locError ? (p) => { setUserPos(p); setLocError(""); } : undefined}
              route={route}
              pins={results.map((w) => ({ id: w.id, ...w.location, label: `${w.startingPrice} EGP · ${shortName(w.name)}`, aria: `${w.name}, from ${w.startingPrice} EGP a day` }))}
              selectedId={selectedVenue}
              onSelect={setSelectedVenue}
            >
              <span className="fs-map-chip"><i className="bi bi-circle-fill" /> {results.length} Active {results.length === 1 ? "Hub" : "Hubs"} · Click any pin</span>
              {(() => {
                const w = target;
                return w && (
                  <div className="fs-radar-card">
                    <span className="fs-radar-thumb" style={{ backgroundImage: `url(${w.photos[0]})` }} />
                    <div className="fs-radar-info">
                      <span className="fs-open"><i className="bi bi-circle-fill" /> Open daily {hourLabel(w.opensAt)} – {hourLabel(w.closesAt)}</span>
                      <strong>{w.name} · {w.neighborhood}</strong>
                      <small>{w.types.join(" · ")} · <i className="bi bi-star-fill" /> {w.rating} ({w.reviewCount} reviews)</small>
                    </div>
                    {userPos && (
                      <div className="fs-trip" aria-live="polite">
                        <div role="group" aria-label="Travel mode">
                          {[["car", "bi-car-front-fill", "Driving"], ["foot", "bi-person-walking", "Walking"]].map(([k, icon, name]) => (
                            <button key={k} type="button" className={mode === k ? "on" : ""} aria-pressed={mode === k} aria-label={name} title={name} onClick={() => setMode(k)}><i className={`bi ${icon}`} /></button>
                          ))}
                        </div>
                        <span>
                          {!route ? "Finding route…" : route.approx ? `${fmtKm(route.km)} straight line (route unavailable)` : <><strong>{route.minutes} min</strong> · {fmtKm(route.km)}</>}
                        </span>
                      </div>
                    )}
                    <div className="fs-radar-price"><small>Day pass from</small><strong>{fmtEGP(w.startingPrice)} EGP</strong></div>
                    <div className="fs-radar-actions">
                      <a className="fs-btn-outline sm" href={userPos ? `https://www.google.com/maps/dir/?api=1&origin=${userPos.lat},${userPos.lng}&destination=${w.location.lat},${w.location.lng}&travelmode=${mode === "car" ? "driving" : "walking"}` : mapsLink(w.location)} target="_blank" rel="noreferrer">Directions</a>
                      <Link to={`/workspaces/${w.id}`} className="fs-btn-dark sm">View spaces</Link>
                    </div>
                  </div>
                );
              })()}
            </WorkspaceMap>
          </div>
        )}
      </section>

      <section className="fs-container fs-section">
        <div className="fs-section-head">
          <div>
            <h2 className="fs-h2"><i className="bi bi-tag" /> Special Offers</h2>
            <p className="fs-muted">Seasonal deals on desks, quiet pods, meeting rooms, and private offices across Alexandria</p>
          </div>
          <Link to="/explore" className="fs-link-arrow">View more <i className="bi bi-arrow-right" /></Link>
        </div>
        <div className="fs-grid-4">
          {offers.map((o) => {
            const perk = AMENITY_INFO[o.amenities[0]];
            return (
              <article key={o.id} className="fs-space-card">
                <div className="fs-space-photo" style={{ backgroundImage: `url(${o.photos[0]})` }}>
                  <span className="fs-tags"><span className="gold">{o.offerBadge}</span><span>{o.types[0]}</span></span>
                  <button type="button" className="fs-heart" aria-pressed={liked.has(o.id)} aria-label={`Save ${o.name}`} onClick={() => toggleLike(o.id)}>
                    <i className={`bi ${liked.has(o.id) ? "bi-heart-fill" : "bi-heart"}`} />
                  </button>
                </div>
                <div className="fs-space-body">
                  <h3>{o.name}</h3>
                  <p className="fs-muted">{o.neighborhood}, Alexandria</p>
                  <div className="fs-rating-row">
                    <span className="fs-rating"><i className="bi bi-star-fill" /> {o.rating} ({o.reviewCount})</span>
                    {perk && <span className="fs-rating green"><i className={`bi ${perk.icon}`} /> {o.amenities[0]}</span>}
                  </div>
                  <div className="fs-space-foot">
                    <small>Starting from</small>
                    <div><strong>{fmtEGP(o.startingPrice)}</strong> EGP/day</div>
                    <Link to={`/workspaces/${o.id}`} className="fs-btn-dark block">Book now</Link>
                  </div>
                </div>
              </article>
            );
          })}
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
            {nearby.map(({ v, ...n }) => (
              <article key={n.workspace} className={`fs-near-card ${near?.workspace === n.workspace ? "selected" : ""}`} onClick={() => setSelectedNear(n.workspace)}>
                <div className="fs-near-photo" style={{ backgroundImage: `url(${v.photos[0]})` }}><span>{n.distance}</span></div>
                <div className="fs-near-body">
                  <span className="fs-open"><i className="bi bi-circle-fill" /> {n.open}</span>
                  <h3>{v.name}</h3>
                  <p className="fs-muted">{v.neighborhood}, Alexandria · {v.types.length} space {v.types.length === 1 ? "type" : "types"} available</p>
                  <div className="fs-chips">{v.types.map((c) => <span key={c}>{c}</span>)}</div>
                  <div className="fs-near-foot">
                    <span>From <strong>{v.startingPrice} EGP</strong> <small>/ day</small></span>
                    <span className="fs-match">{n.match}% Match</span>
                    <Link to={`/workspaces/${v.id}`} className="fs-btn-dark sm" onClick={(e) => e.stopPropagation()}>View Spaces</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="fs-radar">
            <div className="fs-radar-head">
              <span><i className="bi bi-compass" /> Alexandria Radar</span>
              <code>{near ? `${near.v.location.lat}° N, ${near.v.location.lng}° E` : "Alexandria"}</code>
              {near && <a href={mapsLink(near.v.location)} target="_blank" rel="noreferrer" aria-label="Open in Google Maps"><i className="bi bi-box-arrow-up-right" /></a>}
            </div>
            <WorkspaceMap
              height={340}
              pins={nearby.map((n) => ({ id: n.workspace, ...n.v.location, label: `${n.v.startingPrice} EGP`, aria: `${n.v.name}, from ${n.v.startingPrice} EGP a day` }))}
              selectedId={near?.workspace}
              onSelect={setSelectedNear}
            >
              <span className="fs-map-chip"><i className="bi bi-circle-fill" /> Alexandria Coastline Transit: Clear</span>
            </WorkspaceMap>
            {near && (
              <div className="fs-radar-foot">
                <span className="fs-radar-a">A</span>
                <div><strong>Selected: {near.v.name}</strong><small>{near.distance.replace(" walking", "")} away · {near.distance.includes("walking") ? "Fast walking route active" : "Drive or tram recommended"}</small></div>
                <a className="fs-btn-dark sm" href={mapsLink(near.v.location)} target="_blank" rel="noreferrer">Directions</a>
              </div>
            )}
          </aside>
        </div>
      </section>

      <section className="fs-container fs-section">
        <div className="fs-feature">
          <div className="fs-section-head">
            <div>
              <h2 className="fs-h2"><i className="bi bi-award" /> Top rated workspaces in Alexandria</h2>
              <p className="fs-muted">Ranked by member rating, then number of reviews</p>
            </div>
          </div>
          <div className="fs-grid-3">
            {topRated.map((v, i) => (
              <article key={v.id} className="fs-top-card">
                <div className="fs-top-head"><span className="fs-rank">#{i + 1} OVERALL RANK</span><small>{v.neighborhood}</small></div>
                <h3>{v.name}</h3>
                <p>{v.description}</p>
                <div className="fs-score-box"><span><b>★</b> Rating</span><span className="fs-score-val"><i className="bi bi-star-fill" /> {v.rating}<small>({v.reviewCount} reviews)</small></span></div>
                <div className="fs-top-foot"><span><strong>{v.startingPrice} EGP</strong> <small>/day</small></span><Link to={`/workspaces/${v.id}`} className="fs-btn-dark sm">Book Space</Link></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter variant="guest" />
    </div>
  );
}

function WorkspaceCard({ v, liked, onLike, row = false, selected = false, onSelect }) {
  return (
    <article className={`fs-space-card ${row ? "row" : ""} ${selected ? "selected" : ""}`} onClick={onSelect}>
      <div className="fs-space-photo" style={{ backgroundImage: `url(${v.photos[0]})` }}>
        <button type="button" className="fs-heart" aria-pressed={liked} aria-label={`Save ${v.name}`} onClick={(e) => { e.stopPropagation(); onLike(); }}>
          <i className={`bi ${liked ? "bi-heart-fill" : "bi-heart"}`} />
        </button>
      </div>
      <div className="fs-space-body">
        <h3>{v.name}</h3>
        <p className="fs-muted">{v.address}</p>
        <div className="fs-rating"><i className="bi bi-star-fill" /> {v.rating} ({v.reviewCount} reviews)</div>
        <div className="fs-chips">{v.types.map((c) => <span key={c}>{c}</span>)}</div>
        <div className="fs-space-foot">
          <small>Starting from</small>
          <div><strong>{v.startingPrice}</strong> EGP/day</div>
          <Link to={`/workspaces/${v.id}`} className="fs-btn-dark block" onClick={(e) => e.stopPropagation()}>View spaces</Link>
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
