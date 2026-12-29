import { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
