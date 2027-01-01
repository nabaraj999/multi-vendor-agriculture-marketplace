import { useState } from 'react';

/** Straight-line distance in kilometres between two [lat, lng] points. */
function distance([lat1, lng1], [lat2, lng2]) {
    const rad = (d) => (d * Math.PI) / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(a));
}

/** Sorts shops by distance once the shopper shares a location. The location stays in the browser. */
export function useNearest(shops) {
    const [here, setHere] = useState(null);
    const [message, setMessage] = useState('');

    function find() {
        if (!navigator.geolocation) return setMessage('This device cannot share its location.');
        setMessage('Finding your location…');
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => { setHere([coords.latitude, coords.longitude]); setMessage('Nearest shops first. Distances are in a straight line.'); },
            () => setMessage('Could not get your location. Allow location access and try again.'),
            { timeout: 10000 },
        );
    }

    let sorted = shops;
    if (here && shops) {
        sorted = shops
            .map((s) => ({ ...s, km: s.latitude === null ? null : distance(here, [s.latitude, s.longitude]) }))
            .sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
    }

    return { sorted, message, find };
}
