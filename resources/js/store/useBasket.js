import { useFetch } from '../ui';
import { useCart } from './cartState';

/** The basket joined with current prices and stock. Use only when the basket has items. */
export function useBasket() {
    const cart = useCart();
    const request = useFetch('/products', { ids: Object.keys(cart.items) });
    const found = new Map(request.data?.data.map((p) => [String(p.id), p]));
    const lines = Object.entries(cart.items).map(([id, quantity]) => ({ id, quantity, product: found.get(id) }));
    const ready = Boolean(request.data) && lines.every((l) => l.product && l.quantity <= l.product.quantity);
    const total = lines.reduce((sum, l) => sum + (l.product ? Math.round(l.product.price * l.quantity * 100) / 100 : 0), 0);

    return { request, lines, ready, total };
}
