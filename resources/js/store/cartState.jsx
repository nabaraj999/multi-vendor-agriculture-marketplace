import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);

const load = () => {
    try {
        return JSON.parse(localStorage.getItem('kb-cart')) ?? {};
    } catch {
        return {};
    }
};

/** The basket is { productId: quantity }, kept in the browser. Prices always come from the server. */
export function CartProvider({ children }) {
    const [items, setItems] = useState(load);

    useEffect(() => localStorage.setItem('kb-cart', JSON.stringify(items)), [items]);

    const value = {
        items,
        count: Object.keys(items).length,
        set: (id, quantity) => setItems((all) => ({ ...all, [id]: quantity })),
        add: (product, quantity = 1) => setItems((all) => ({
            ...all,
            [product.id]: Math.min(product.quantity, Math.round(((all[product.id] ?? 0) + quantity) * 100) / 100),
        })),
        remove: (id) => setItems(({ [id]: _, ...rest }) => rest),
        clear: () => setItems({}),
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
