import L from "leaflet";

const osmLink = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors';

// OpenStreetMap tiles. If that server can't be reached from the user's network, switch to another free
// server that serves the same OpenStreetMap data, so the map is never blank.
export function addBaseLayer(map) {
  const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: osmLink }).addTo(map);
  let loaded = false, swapped = false;
  osm.on("tileload", () => { loaded = true; });
  osm.on("tileerror", () => {
    if (loaded || swapped) return;
    swapped = true;
    map.removeLayer(osm);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      maxZoom: 19, subdomains: "abcd",
      attribution: `${osmLink} &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>`,
    }).addTo(map);
  });
}
