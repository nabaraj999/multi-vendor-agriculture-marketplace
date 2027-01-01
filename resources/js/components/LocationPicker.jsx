import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import LocationMap, { insideGodawari } from './LocationMap';

/** Form field: the chosen place is submitted as latitude and longitude. */
export default function LocationPicker() {
    const [place, setPlace] = useState(null);
    const [message, setMessage] = useState('');
    const [focus, setFocus] = useState(null);

    function locate() {
        if (!navigator.geolocation) return setMessage('This device cannot share its location. Tap the map instead.');
        setMessage('Finding your location…');
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => { const found = [coords.latitude, coords.longitude]; setPlace(found); setFocus(found); setMessage(''); },
            () => setMessage('Could not get your location. Tap the map instead.'),
            { enableHighAccuracy: true, timeout: 10000 },
        );
    }

    return (
        <div className="space-y-2">
            <p className="text-sm">Zoom in until you can see your building, then tap it. The yellow line is the Godawari Municipality boundary.</p>
            <LocationMap value={place} onChange={setPlace} focus={focus} className="h-96" />
            <div className="flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" onClick={locate}><LocateFixed aria-hidden="true" /> Use my current location</Button>
                <p role="status" className="text-sm text-muted">
                    {message || (!place ? 'No place marked yet.' : insideGodawari(place) && 'Marked inside Godawari Municipality.')}
                </p>
            </div>
            {place && !insideGodawari(place) && (
                <p role="alert" className="rounded-lg border border-marigold bg-warning-bg p-4 text-sm font-medium text-warning">
                    This service is not available in your area yet. It covers Godawari Municipality only.
                </p>
            )}
            <input type="hidden" name="latitude" value={place?.[0].toFixed(7) ?? ''} />
            <input type="hidden" name="longitude" value={place?.[1].toFixed(7) ?? ''} />
        </div>
    );
}
