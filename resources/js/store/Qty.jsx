/** Quantity stepper that never goes above the stock. */
export default function Qty({ value, max, onChange, label }) {
    const clamp = (n) => Math.round(Math.min(max, Math.max(Math.min(0.5, max), n || 1)) * 100) / 100;

    return (
        <div className="qty-box">
            <button type="button" aria-label={`Less ${label}`} onClick={() => onChange(clamp(value - 1))}>−</button>
            <input type="number" step="any" aria-label={`Quantity of ${label}`} key={value} defaultValue={value}
                onBlur={(e) => { const next = clamp(Number(e.target.value)); e.target.value = next; onChange(next); }}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
            <button type="button" aria-label={`More ${label}`} onClick={() => onChange(clamp(value + 1))}>+</button>
        </div>
    );
}
