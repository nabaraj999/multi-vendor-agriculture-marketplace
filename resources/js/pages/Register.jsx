import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api, errorMessage } from '../api';
import { ErrorText, Field, NativeSelect, useAuth, useFetch } from '../ui';
import AuthCard from './AuthCard';

export default function Register() {
    const { setUser } = useAuth();
    const navigate = useNavigate();
    const [role, setRole] = useState('buyer');
    const [error, setError] = useState('');
    const cooperatives = useFetch('/cooperatives');

    async function submit(e) {
        e.preventDefault();
        try {
            const { data } = await api.post('/register', Object.fromEntries(new FormData(e.target)));
            setUser(data.user);
            navigate('/');
        } catch (err) {
            setError(errorMessage(err));
        }
    }

    return (
        <AuthCard title="Create an account" description="Join as a buyer, farmer or cooperative." footer={{ text: 'Already registered?', to: '/login', action: 'Log in' }}>
        <form onSubmit={submit} className="space-y-3">
            <Field label="I am a">
                <NativeSelect name="role" value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="buyer">Buyer</option>
                    <option value="farmer">Farmer</option>
                    <option value="cooperative">Cooperative staff</option>
                </NativeSelect>
            </Field>
            {role === 'farmer' && (
                <Field label="Your cooperative">
                    <NativeSelect name="cooperative_id" required defaultValue="">
                        <option value="" disabled>Choose a cooperative</option>
                        {cooperatives.data?.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.district})</option>)}
                    </NativeSelect>
                </Field>
            )}
            {role === 'cooperative' && (
                <>
                    <Field label="Cooperative name"><Input name="cooperative_name" required /></Field>
                    <Field label="District"><Input name="district" required /></Field>
                </>
            )}
            <Field label="Full name"><Input name="name" required /></Field>
            <Field label="Email"><Input type="email" name="email" required /></Field>
            <Field label="Phone"><Input type="tel" name="phone" required /></Field>
            <Field label="Password (at least 8 characters)"><Input type="password" name="password" minLength={8} required /></Field>
            <Field label="Confirm password"><Input type="password" name="password_confirmation" required /></Field>
            <ErrorText>{error}</ErrorText>
            <Button className="w-full">Register</Button>
        </form>
        </AuthCard>
    );
}
