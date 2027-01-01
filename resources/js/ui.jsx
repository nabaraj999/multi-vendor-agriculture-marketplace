import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { api, errorMessage } from './api';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** GET a URL and re-fetch on demand or when the parameters change. */
export function useFetch(url, params) {
    const [state, setState] = useState({ data: null, error: '' });
    const [version, setVersion] = useState(0);
    const key = JSON.stringify(params ?? {});

    useEffect(() => {
        const controller = new AbortController();
        api.get(url, { params: JSON.parse(key), signal: controller.signal })
            .then(({ data }) => setState({ data, error: '' }))
            .catch((error) => {
                if (!controller.signal.aborted) setState({ data: null, error: errorMessage(error) });
            });
        return () => controller.abort();
    }, [url, key, version]);

    return { ...state, reload: useCallback(() => setVersion((v) => v + 1), []) };
}

export function Field({ label, children }) {
    return (
        <label className="block text-sm font-medium">
            <span className="mb-1 block">{label}</span>
            {children}
        </label>
    );
}

export function NativeSelect({ className = '', ...props }) {
    return <select className={`h-11 w-full rounded-md border border-line bg-surface px-3 text-base font-normal ${className}`} {...props} />;
}

export function ErrorText({ children }) {
    return children ? <p role="alert" className="text-sm text-danger">{children}</p> : null;
}

// The same rules as app/Support/Rules.php, so mistakes show before the form is sent.
export function PhoneInput(props) {
    return <Input type="tel" name="phone" inputMode="numeric" maxLength={10} pattern="9[678][0-9]{8}|01[0-9]{7}" placeholder="98XXXXXXXX"
        title="A 10 digit mobile number starting with 96, 97 or 98, or a landline starting with 01" {...props} />;
}

export function EmailInput(props) {
    return <Input type="email" name="email" autoComplete="email" maxLength={150} pattern="[^@\s]+@[^@\s]+\.[^@\s]{2,}" title="An email address such as name@example.com" {...props} />;
}

export function PasswordInput(props) {
    const [shown, setShown] = useState(false);

    return (
        <span className="relative block">
            <Input {...props} type={shown ? 'text' : 'password'} className="pr-12" />
            <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} aria-label="Show password"
                className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted">
                {shown ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
        </span>
    );
}

/** For choosing a password: says what is still missing as you type. */
export function NewPasswordFields() {
    const [value, setValue] = useState('');
    const needs = [['8 characters', value.length >= 8], ['a capital letter', /\p{Lu}/u.test(value)], ['a small letter', /\p{Ll}/u.test(value)], ['a number', /\p{N}/u.test(value)]];
    const missing = needs.filter(([, met]) => !met).map(([label]) => label);

    return (
        <>
            <div>
                <Field label="Password">
                    <PasswordInput name="password" autoComplete="new-password" minLength={8} required value={value}
                        onChange={(e) => { setValue(e.target.value); e.target.setCustomValidity(''); }}
                        pattern="(?=.*\p{Lu})(?=.*\p{Ll})(?=.*\p{N}).{8,}" title="At least 8 characters with a capital letter, a small letter and a number" />
                </Field>
                <p className={`mt-1 text-sm ${value && missing.length === 0 ? 'text-leaf' : 'text-muted'}`} aria-live="polite">
                    {value && missing.length === 0 ? 'Password is strong enough.' : `Needs ${missing.join(', ')}.`}
                </p>
            </div>
            <Field label="Confirm password"><PasswordInput name="password_confirmation" autoComplete="new-password" required /></Field>
        </>
    );
}
