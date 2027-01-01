import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { api, errorMessage } from '../api';
import { EmailInput, ErrorText, Field, PasswordInput, useAuth } from '../ui';
import AuthCard from './AuthCard';

export default function Login() {
    const { setUser } = useAuth();
    const navigate = useNavigate();
    const { state } = useLocation();
    const [error, setError] = useState('');

    async function submit(e) {
        e.preventDefault();
        try {
            const { data } = await api.post('/login', Object.fromEntries(new FormData(e.target)));
            setUser(data.user);
            navigate(state?.from ?? '/');
        } catch (err) {
            setError(errorMessage(err));
        }
    }

    return (
        <AuthCard title="Log in" description="Use your email and password." footer={{ text: 'New here?', to: '/register', action: 'Create an account' }}>
            <form onSubmit={submit} className="space-y-3">
                <Field label="Email"><EmailInput required pattern={undefined} /></Field>
                <Field label="Password"><PasswordInput name="password" autoComplete="current-password" required /></Field>
                <ErrorText>{error}</ErrorText>
                <Button className="w-full">Log in</Button>
            </form>
        </AuthCard>
    );
}
