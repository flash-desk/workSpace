import { useState } from "react";

// Stylised Alexandria map (static illustration, not a live map). Pins are real buttons.
// pins: [{ id, label, x, y }]  (x/y in % of the map box)
export default function RadarMap({ pins = [], selectedId, onSelect, height = 300, labels = true, controls = true, children }) {
  const [zoom, setZoom] = useState(1);
  const clamp = (z) => Math.min(1.6, Math.max(1, Math.round(z * 10) / 10));

  return (
    <div className="fs-map" style={{ height }}>
      <div className="fs-map-layer" style={{ transform: `scale(${zoom})` }}>
        <svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
          <rect width="400" height="300" fill="#e8ecf4" />
          <path d="M0 0H400V86 C340 70 300 98 240 84 C180 70 120 104 0 78Z" fill="#cfe0f3" />
          {/* parks */}
          <rect x="34" y="150" width="46" height="36" rx="6" fill="#d7ead9" />
          <rect x="190" y="206" width="44" height="30" rx="6" fill="#d7ead9" />
          <rect x="240" y="170" width="60" height="26" rx="6" fill="#d7ead9" />
          {/* street grid */}
          <g stroke="#fff" strokeWidth="5">
            <path d="M0 130H400M0 196H400M0 250H400" />
            <path d="M70 90V300M150 90V300M230 90V300M320 90V300" />
          </g>
          {/* corniche + tram */}
          <path d="M0 176 C120 150 240 150 400 118" stroke="#f3cf5c" strokeWidth="6" fill="none" />
          <path d="M20 160 C120 140 220 134 380 104" stroke="#5d6478" strokeWidth="1.5" strokeDasharray="5 5" fill="none" />
        </svg>
        {labels && (
          <>
            <span className="fs-map-label sea" style={{ left: "26%", top: "18%" }}>Mediterranean Sea</span>
            <span className="fs-map-label" style={{ left: "60%", top: "44%" }}>Roushdy</span>
            <span className="fs-map-label" style={{ left: "10%", top: "58%" }}>Sporting</span>
            <span className="fs-map-label" style={{ left: "36%", top: "92%" }}>Smouha</span>
          </>
        )}
        {pins.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`fs-pin ${selectedId === p.id ? "selected" : ""}`}
            style={{ left: `${p.x}%`, top: `${p.y}%` }}
            onClick={() => onSelect?.(p.id)}
            aria-pressed={selectedId === p.id}
            aria-label={p.aria || p.label}
          >
            {p.label}
          </button>
        ))}
      </div>
      {controls && (
        <div className="fs-map-zoom">
          <button type="button" aria-label="Zoom in" disabled={zoom >= 1.6} onClick={() => setZoom((z) => clamp(z + 0.2))}><i className="bi bi-plus" /></button>
          <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((z) => clamp(z - 0.2))}><i className="bi bi-dash" /></button>
        </div>
      )}
      {children}
    </div>
  );
}
