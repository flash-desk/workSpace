import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { addBaseLayer } from "../lib/tiles";

const ALEX = [31.2156, 29.9422];
const round = (n) => Math.round(n * 1e6) / 1e6;

// Pick a place on the map: click it, or drag the pin. value = { lat, lng } (numbers) or null.
export default function LocationPicker({ value, onChange, height = 260 }) {
  const box = useRef(null);
  const map = useRef(null);
  const marker = useRef(null);
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    const m = L.map(box.current, { center: value ? [value.lat, value.lng] : ALEX, zoom: value ? 16 : 12, scrollWheelZoom: false });
    addBaseLayer(m);
    const icon = L.divIcon({ className: "fs-lpin-wrap", html: '<span class="fs-lpin selected"><i class="bi bi-geo-alt-fill"></i> Workspace</span>', iconSize: null });
    const put = (lat, lng) => {
      if (!marker.current) {
        marker.current = L.marker([lat, lng], { icon, draggable: true, title: "Workspace location (drag to move)" }).addTo(m);
        marker.current.on("dragend", () => { const p = marker.current.getLatLng(); cb.current({ lat: round(p.lat), lng: round(p.lng) }); });
      } else marker.current.setLatLng([lat, lng]);
    };
    m.on("click", (e) => { put(e.latlng.lat, e.latlng.lng); cb.current({ lat: round(e.latlng.lat), lng: round(e.latlng.lng) }); });
    if (value) put(value.lat, value.lng);
    m._put = put;
    map.current = m;
    const ro = new ResizeObserver(() => m.invalidateSize());
    ro.observe(box.current);
    return () => { ro.disconnect(); m.remove(); map.current = null; marker.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the lat / lng inputs moved the pin
  useEffect(() => {
    const m = map.current;
    if (!m || !value || !Number.isFinite(value.lat) || !Number.isFinite(value.lng)) return;
    m._put(value.lat, value.lng);
    if (!m.getBounds().contains([value.lat, value.lng])) m.panTo([value.lat, value.lng]);
  }, [value?.lat, value?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="fs-picker" style={{ height }}><div ref={box} className="fs-picker-box" role="application" aria-label="Pick the workspace location on the map" /></div>;
}
