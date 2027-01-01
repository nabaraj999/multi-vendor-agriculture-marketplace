import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import area from '../../data/godawari.json';

const ring = area.ring.map(([lng, lat]) => [lat, lng]);

export function insideGodawari([lat, lng]) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [yi, xi] = ring[i];
        const [yj, xj] = ring[j];
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
}

/** OpenStreetMap with the municipality outlined. Pass onChange to let the user place the pin. */
export default function LocationMap({ value, onChange, focus, points, className = 'h-80' }) {
    const box = useRef(null);
    const map = useRef(null);
    const pin = useRef(null);
    const change = useRef(onChange);
    change.current = onChange;

    useEffect(() => {
        const m = L.map(box.current, { scrollWheelZoom: false });
        // Satellite pictures show the actual houses; the street map shows names and roads.
        const esri = (name) => `https://server.arcgisonline.com/ArcGIS/rest/services/${name}/MapServer/tile/{z}/{y}/{x}`;
        const satellite = L.layerGroup([
            L.tileLayer(esri('World_Imagery'), { maxZoom: 19, maxNativeZoom: 18, attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics' }),
            L.tileLayer(esri('Reference/World_Transportation'), { maxZoom: 19, maxNativeZoom: 18 }),
            L.tileLayer(esri('Reference/World_Boundaries_and_Places'), { maxZoom: 19, maxNativeZoom: 18 }),
        ]).addTo(m);
        const streets = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' });
        L.control.layers({ Satellite: satellite, 'Street map': streets }, null, { collapsed: false }).addTo(m);
        const outline = L.polygon(ring, { color: '#ffd21f', weight: 3, fillOpacity: 0, interactive: false }).addTo(m);
        m.fitBounds(outline.getBounds());
        m.on('click', (e) => change.current?.([e.latlng.lat, e.latlng.lng]));
        map.current = m;
        return () => {
            m.remove();
            pin.current = null;
        };
    }, []);

    useEffect(() => {
        if (!value) return;
        if (!pin.current) {
            pin.current = L.circleMarker(value, { radius: 10, color: '#fff', weight: 3, fillColor: '#c1481f', fillOpacity: 1 }).addTo(map.current);
            if (!change.current) map.current.setView(value, 17);
        } else pin.current.setLatLng(value);
    }, [value?.[0], value?.[1]]);

    // Zoom to a place found by the device, close enough to see the houses.
    useEffect(() => {
        if (focus) map.current.setView(focus, 18);
    }, [focus]);

    // Several shops, each opening its own page from the pin.
    useEffect(() => {
        if (!points) return;
        const layer = L.layerGroup(points.map(({ position, label, href }) => {
            const link = document.createElement('a');
            link.href = href;
            link.textContent = label;
            return L.circleMarker(position, { radius: 9, color: '#fff', weight: 3, fillColor: '#c1481f', fillOpacity: 1 }).bindTooltip(label).bindPopup(link);
        })).addTo(map.current);
        return () => { layer.remove(); };
    }, [JSON.stringify(points)]);

    return <div ref={box} className={`isolate w-full rounded-md border border-line ${className}`} />;
}
