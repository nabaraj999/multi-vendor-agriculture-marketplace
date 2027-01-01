import { Link } from 'react-router-dom';
import { count, number } from '../shared';
import { useCart } from './cartState';
import { imageOf } from './ProductCard';
import Qty from './Qty';
import { useBasket } from './useBasket';

export default function Cart() {
    const cart = useCart();

    return (
        <>
            <p className="breadcrumb wrap"><Link to="/">Home</Link><span>/</span>Your basket</p>
            {cart.count === 0
                ? <div className="empty"><h1>Your basket is empty</h1><p>Add vegetables from the stalls.</p><Link to="/shop" className="btn btn-solid">Browse produce</Link></div>
                : <Basket />}
        </>
    );
}

function Basket() {
    const cart = useCart();
    const { request, lines, ready, total } = useBasket();
    const shops = new Set(lines.map((l) => l.product?.farmer.cooperative?.id).filter(Boolean)).size;

    if (request.error) return <p className="empty error" role="alert">{request.error}</p>;
    if (!request.data) return <p className="empty" role="status">Loading your basket…</p>;

    return (
        <div className="cart-layout">
            <div className="overflow-x-auto">
                <h1>Your basket</h1>
                <table className="cart-table">
                    <thead><tr><th>Item</th><th>Quantity</th><th>Subtotal</th><th><span className="visually-hidden">Remove</span></th></tr></thead>
                    <tbody>
                        {lines.map(({ id, quantity, product }) => (
                            <tr key={id}>
                                <td>
                                    {product ? (
                                        <div className="cart-product">
                                            <div className="cart-thumb"><img className="photo" src={imageOf(product)} alt="" /></div>
                                            <div>
                                                <p className="cart-product-name"><Link to={`/product/${id}`}>{product.name}</Link></p>
                                                <p className="cart-product-vendor">{product.farmer.cooperative?.name}<br />Rs. {number.format(product.price)} per {product.unit}</p>
                                                {quantity > product.quantity && <p className="error">Only {number.format(product.quantity)} {product.unit} left. Lower the quantity.</p>}
                                            </div>
                                        </div>
                                    ) : <p className="error">This item is no longer on sale. Remove it to continue.</p>}
                                </td>
                                <td>{product && <Qty value={quantity} max={product.quantity} onChange={(n) => cart.set(id, n)} label={product.name} />}</td>
                                <td className="cart-row-price">{product && `Rs. ${number.format(product.price * quantity)}`}</td>
                                <td><button type="button" className="cart-remove cursor-pointer" aria-label={`Remove ${product?.name ?? 'item'}`} onClick={() => cart.remove(id)}>Remove</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <p className="mt-4"><Link to="/shop" className="btn btn-outline">← Keep browsing</Link></p>
            </div>
            <aside className="order-summary">
                <h3>Order summary</h3>
                <div className="summary-line"><span>{count(lines.length, 'item')}</span><span>Rs. {number.format(total)}</span></div>
                <div className="summary-line total"><span>Total</span><span>Rs. {number.format(total)}</span></div>
                {shops > 1 && <p className="text-sm">Your items come from {shops} shops. You will get {shops} separate deliveries and pay each one.</p>}
                {ready
                    ? <Link to="/checkout" className="btn btn-solid btn-block">Proceed to checkout</Link>
                    : <button type="button" className="btn btn-solid btn-block" disabled>Fix the items above first</button>}
            </aside>
        </div>
    );
}
