import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCart } from '../store/cartState';
import { api, errorMessage } from '../api';
import { EmailInput, ErrorText, Field, NativeSelect, NewPasswordFields, PhoneInput, useAuth, useFetch } from '../ui';
import AuthCard from './AuthCard';

export default function Register() {
    const { setUser } = useAuth();
    const navigate = useNavigate();
    const cart = useCart();
    const [role, setRole] = useState('buyer');
    const [error, setError] = useState('');
    const cooperatives = useFetch('/cooperatives');

    async function submit(e) {
        e.preventDefault();
        try {
            const { data } = await api.post('/register', Object.fromEntries(new FormData(e.target)));
            setUser(data.user);
            navigate(data.user.role === 'buyer' && cart.count > 0 ? '/checkout' : '/');
        } catch (err) {
            setError(errorMessage(err));
        }
    }

    return (
        <AuthCard title="Create an account" description="Join as a buyer or farmer." footer={{ text: 'Already registered?', to: '/login', action: 'Log in' }}>
        <form onSubmit={submit} className="space-y-3">
            <Field label="I am a">
                <NativeSelect name="role" value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="buyer">Buyer</option>
                    <option value="farmer">Farmer</option>
                </NativeSelect>
            </Field>
            {role === 'farmer' && (
                <Field label="Your shop">
                    <NativeSelect name="cooperative_id" required defaultValue="">
                        <option value="" disabled>Choose a shop</option>
                        {cooperatives.data?.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.district})</option>)}
                    </NativeSelect>
                </Field>
            )}
            <Field label="Full name"><Input name="name" required /></Field>
            <Field label="Email"><EmailInput required /></Field>
            <Field label="Phone"><PhoneInput required /></Field>
            <NewPasswordFields />
            <ErrorText>{error}</ErrorText>
            <Button className="w-full">Register</Button>
            <p className="text-center text-sm text-muted">Registering a shop? <Link to="/join" className="link">Use the application form</Link></p>
        </form>
        </AuthCard>
    );
}
