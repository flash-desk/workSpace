import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { addBaseLayer } from "../lib/tiles";

// A real map: Leaflet + OpenStreetMap tiles.
// pins: [{ id, lat, lng, label, aria }]. Clicking a pin calls onSelect(id).
const ALEX = [31.2156, 29.9422];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export default function WorkspaceMap({ pins = [], selectedId, onSelect, height = 320, zoom = 14, padBottom = 60, children }) {
  const box = useRef(null);
  const map = useRef(null);
  const layer = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  // create once
  useEffect(() => {
    const m = L.map(box.current, { center: ALEX, zoom, scrollWheelZoom: false, zoomControl: false });
    L.control.zoom({ position: "topright" }).addTo(m);
    addBaseLayer(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // pins
  const sig = JSON.stringify(pins) + "|" + selectedId; // re-render with the same pins must not rebuild the markers
  const key = pins.map((p) => p.id).join("|");
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    m.invalidateSize();
    if (pins.length === 1) m.setView([pins[0].lat, pins[0].lng], zoom, { animate: false });
    else if (pins.length > 1)
      m.fitBounds(L.latLngBounds(pins.map((p) => [p.lat, p.lng])), { paddingTopLeft: [60, 50], paddingBottomRight: [60, padBottom], maxZoom: 15, animate: false });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const g = layer.current;
    if (!g) return;
    g.clearLayers();
    for (const p of pins) {
      const icon = L.divIcon({
        className: "fs-lpin-wrap",
        html: `<span class="fs-lpin ${p.id === selectedId ? "selected" : ""}">${esc(p.label)}</span>`,
        iconSize: null,
        iconAnchor: [0, 0],
      });
      const marker = L.marker([p.lat, p.lng], { icon, title: p.aria || p.label, keyboard: true, zIndexOffset: p.id === selectedId ? 1000 : 0 });
      if (onSelectRef.current) marker.on("click", () => onSelectRef.current?.(p.id));
      marker.addTo(g);
    }
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // follow the selected pin
  useEffect(() => {
    const p = pins.find((x) => x.id === selectedId);
    if (p && map.current && pins.length > 1) map.current.panTo([p.lat, p.lng], { animate: true });
  }, [selectedId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="fs-lmap" style={{ height }}>
      <div ref={box} className="fs-lmap-box" role="application" aria-label="Map of workspaces" />
      {children}
    </div>
  );
}
