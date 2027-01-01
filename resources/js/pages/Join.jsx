import { Suspense, lazy, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api, errorMessage } from '../api';
import { EmailInput, ErrorText, Field, NativeSelect, NewPasswordFields, PhoneInput, useAuth } from '../ui';

// Loaded on demand, so the map library is not sent to shoppers.
const LocationPicker = lazy(() => import('../components/LocationPicker'));

const documents = [
    ['registration_certificate', 'Business registration certificate (व्यवसाय दर्ता प्रमाणपत्र)', true],
    ['pan_certificate', 'PAN certificate (स्थायी लेखा नम्बर)', true],
    ['contact_citizenship', 'Citizenship of the contact person (नागरिकता)', true],
    ['office_photo', 'Photo of your office with its signboard', true],
];

const wards = Array.from({ length: 14 }, (_, i) => i + 1);

/** Public application form for cooperatives in Godawari Municipality. */
export default function Join() {
    const { user, setUser } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    async function submit(e) {
        e.preventDefault();
        setBusy(true);
        try {
            const body = new FormData(e.target);
            body.append('role', 'cooperative');
            // A file input left empty still sends an empty file.
            for (const [type] of documents) {
                if (body.get(`documents[${type}]`).size === 0) body.delete(`documents[${type}]`);
            }
            const { data } = await api.post('/register', body);
            setUser(data.user);
            navigate('/dashboard');
        } catch (err) {
            setError(errorMessage(err));
            setBusy(false);
        }
    }

    return (
        <div className="mx-auto max-w-2xl space-y-4">
            <div>
                <h1 className="text-2xl font-bold">Register your shop</h1>
                <p className="text-muted">For vegetable shops in Godawari Municipality. Sell your farmers' fresh vegetables online and manage farmers and listings in one place.</p>
            </div>
            <ol className="list-decimal space-y-1 pl-5 text-sm">
                <li>Send this application.</li>
                <li>The administrator checks your registration details.</li>
                <li>Once approved, add your farmers and list their produce.</li>
            </ol>
            {user ? (
                <Card className="px-4 text-sm">You are logged in. Log out first to register a new shop.</Card>
            ) : (
                <Card className="px-4 sm:px-6">
                    <form onSubmit={submit} className="space-y-5">
                        <fieldset className="grid gap-3 sm:grid-cols-2">
                            <legend className="mb-3 font-bold">Shop</legend>
                            <Field label="Shop name"><Input name="cooperative_name" maxLength={150} required /></Field>
                            <Field label="Registration number"><Input name="registration_number" maxLength={50} pattern="(?=.*\p{N})[\p{L}\p{M}\p{N}\/\-. ]+" title="Must include a digit. Letters, spaces, / - and . are allowed" required /></Field>
                            <Field label="Ward">
                                <NativeSelect name="ward" required defaultValue="">
                                    <option value="" disabled>Choose a ward</option>
                                    {wards.map((w) => <option key={w} value={w}>Ward {w}</option>)}
                                </NativeSelect>
                            </Field>
                            <Field label="Tole or street"><Input name="address" maxLength={150} required /></Field>
                            <Field label="PAN number (9 digits)"><Input name="pan_number" inputMode="numeric" pattern="[0-9]{9}" maxLength={9} title="The 9 digit number on your PAN certificate" required /></Field>
                        </fieldset>
                        <fieldset className="space-y-3">
                            <legend className="mb-3 font-bold">Documents</legend>
                            <p className="text-sm">PDF, JPG, PNG or WebP, up to 2 MB each. Only the administrator can see them.</p>
                            {documents.map(([type, label, required]) => (
                                <Field key={type} label={required ? label : `${label}, optional`}>
                                    <Input type="file" name={`documents[${type}]`} required={required}
                                        accept={type === 'office_photo' ? 'image/jpeg,image/png,image/webp' : 'application/pdf,image/jpeg,image/png,image/webp'} />
                                </Field>
                            ))}
                        </fieldset>
                        <fieldset className="space-y-3">
                            <legend className="mb-3 font-bold">Location</legend>
                            <Suspense fallback={<p role="status">Loading map…</p>}><LocationPicker /></Suspense>
                            <Field label="Google Maps link of your business (optional)"><Input type="url" name="map_url" maxLength={500} placeholder="https://maps.app.goo.gl/…" /></Field>
                        </fieldset>
                        <fieldset className="grid gap-3 sm:grid-cols-2">
                            <legend className="mb-3 font-bold">Contact person</legend>
                            <Field label="Full name"><Input name="name" required /></Field>
                            <Field label="Phone"><PhoneInput required /></Field>
                            <Field label="Email"><EmailInput required /></Field>
                            <NewPasswordFields />
                        </fieldset>
                        <ErrorText>{error}</ErrorText>
                        <Button className="w-full" disabled={busy}>Send application</Button>
                    </form>
                </Card>
            )}
            <p className="text-sm text-muted">Already applied? <Link to="/login" className="link">Log in</Link> to see the status.</p>
        </div>
    );
}
