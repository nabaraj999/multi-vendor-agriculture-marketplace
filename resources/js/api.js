import axios from 'axios';

// Same origin as Laravel: the session cookie and XSRF token are sent automatically.
export const api = axios.create({
    baseURL: '/api',
    headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
});

export function errorMessage(error) {
    const errors = error.response?.data?.errors;
    if (errors) return Object.values(errors).flat().join(' ');
    return error.response?.data?.message || 'Something went wrong. Please try again.';
}
