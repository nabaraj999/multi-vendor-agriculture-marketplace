import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, errorMessage } from '../api';
import { ErrorText, Field, useAuth } from '../ui';
import AuthCard from './AuthCard';

export default function Login() {
    const { setUser } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    async function submit(e) {
        e.preventDefault();
        try {
            const { data } = await api.post('/login', Object.fromEntries(new FormData(e.target)));
            setUser(data.user);
            navigate('/');
        } catch (err) {
            setError(errorMessage(err));
        }
    }

    return (
        <AuthCard title="Log in" description="Use your email and password." footer={{ text: 'New here?', to: '/register', action: 'Create an account' }}>
            <form onSubmit={submit} className="space-y-3">
                <Field label="Email"><Input type="email" name="email" autoComplete="email" required /></Field>
                <Field label="Password"><Input type="password" name="password" autoComplete="current-password" required /></Field>
                <ErrorText>{error}</ErrorText>
                <Button className="w-full">Log in</Button>
            </form>
        </AuthCard>
    );
}
