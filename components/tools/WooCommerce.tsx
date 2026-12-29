'use client';

import { useCallback, useEffect, useState } from 'react';
import { money, ordersCsv, STATUSES, Store, storeAddress, type Order, type Page, type Product } from '@/lib/woo';
import { saveFile } from '@/lib/browser';
import { Choice, TextField } from '@/components/bench/controls';
import { Problem } from '@/components/bench/panes';

const words = (error: unknown) => (error instanceof Error ? error.message : 'Something went wrong. Try again.');

export default function WooCommerce() {
    const [address, setAddress] = useState('');
    const [key, setKey] = useState('');
    const [secret, setSecret] = useState('');
    const [store, setStore] = useState<Store | null>(null);
    const [part, setPart] = useState<'orders' | 'products'>('orders');
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState('');

    const connect = async () => {
        setProblem('');
        setBusy(true);
        try {
            const next = new Store(storeAddress(address), key, secret);
            await next.orders(1, '', '');
            setStore(next);
            setSecret('');
        } catch (error) { setProblem(words(error)); }
        setBusy(false);
    };

    if (!store) return (
        <div className="wup-bench">
            <form onSubmit={(event) => { event.preventDefault(); connect(); }} className="space-y-4 p-5 md:p-6">
                <h2 className="font-display text-xl font-bold">Your store</h2>
                <TextField label="Address" onSheet mono value={address} onChange={setAddress} hint="For example https://your-store.com" />
                <TextField label="Consumer key" onSheet mono value={key} onChange={setKey} hint="Starts with ck_" />
                <label className="block"><span className="field-label">Consumer secret</span><input type="password" autoComplete="off" value={secret} onChange={(event) => setSecret(event.target.value)} className="input-field font-mono" /><span className="mt-1 block text-sm text-muted">Starts with cs_</span></label>
                <button type="submit" disabled={busy || !address.trim() || !key.trim() || !secret.trim()} className="btn-primary w-full sm:w-auto">{busy ? 'Connecting…' : 'Connect'}</button>
                <div aria-live="polite">{problem && <div className="-mx-5"><Problem>{problem}</Problem></div>}</div>
            </form>
            <div className="p-5 md:p-6">
                <h2 className="font-display text-xl font-bold">Where to get the keys</h2>
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-[0.9375rem] leading-6 marker:font-bold">
                    <li>In WordPress, open WooCommerce, Settings, Advanced, REST API.</li>
                    <li>Press Add key. Choose Read to look around, or Read/Write to change prices, stock and order status.</li>
                    <li>Copy both values. WordPress shows the secret only once.</li>
                </ol>
                <h3 className="mt-5 font-bold">What happens to them</h3>
                <p className="mt-1.5 text-[0.9375rem] leading-6 text-muted">Your browser talks to your store directly. The keys, orders and customers never pass through our server, and nothing is kept once you close this page. Delete the key in WordPress when you no longer need it.</p>
            </div>
        </div>
    );

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <Choice label="What to show" value={part} onChange={setPart} options={[['orders', 'Orders'], ['products', 'Products']]} />
                <div className="flex flex-wrap items-center gap-3 text-[0.9375rem] text-white"><span className="break-all font-mono">{store.address.replace(/^https?:\/\//, '')}</span><button type="button" onClick={() => { setStore(null); setKey(''); }} className="min-h-11 font-bold underline underline-offset-4">Disconnect</button></div>
            </div>
            {part === 'orders' ? <Orders store={store} /> : <Products store={store} />}
        </div>
    );
}

/** One page of a list, loaded again whenever the question changes. */
function usePage<T>(load: (page: number) => Promise<Page<T>>) {
    const [page, setPage] = useState(1);
    const [data, setData] = useState<Page<T> | null>(null);
    const [problem, setProblem] = useState('');
    const [busy, setBusy] = useState(true);
    useEffect(() => { setPage(1); }, [load]);
    useEffect(() => {
        let live = true;
        setBusy(true);
        setProblem('');
        const timer = setTimeout(() => load(page).then((result) => { if (live) { setData(result); setBusy(false); } }, (error) => { if (live) { setProblem(words(error)); setBusy(false); } }), 300);
        return () => { live = false; clearTimeout(timer); };
    }, [load, page]);
    const change = (item: T, same: (other: T) => boolean) => setData((old) => old && { ...old, items: old.items.map((other) => (same(other) ? item : other)) });
    return { page, setPage, data, problem, setProblem, busy, change };
}

function Pager({ page, pages, total, onPage, word }: { page: number; pages: number; total: number; onPage: (page: number) => void; word: string }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-[0.9375rem]">
            <span className="text-muted">{total.toLocaleString()} {word}</span>
            {pages > 1 && <div className="flex items-center gap-2"><button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} className="btn-small">Back</button><span className="tabular-nums">Page {page} of {pages}</span><button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} className="btn-small">Next</button></div>}
        </div>
    );
}

function Orders({ store }: { store: Store }) {
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [progress, setProgress] = useState('');
    const { page, setPage, data, problem, setProblem, busy, change } = usePage<Order>(useCallback((number) => store.orders(number, search, status), [store, search, status]));

    const save = async () => {
        setProgress('Loading…');
        try { saveFile('orders.csv', `\ufeff${ordersCsv(await store.allOrders(search, status, (done, total) => setProgress(`${done} of ${total}`)))}`, 'text/csv;charset=utf-8'); } catch (error) { setProblem(words(error)); }
        setProgress('');
    };
    const move = async (order: Order, next: string) => {
        setProblem('');
        try { change(await store.setStatus(order.id, next), ({ id }) => id === order.id); } catch (error) { setProblem(words(error)); }
    };

    return (
        <div className="wup-sheet">
            <div className="flex flex-wrap gap-3 p-4">
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name, email or order number" aria-label="Search orders" className="input-field min-w-0 flex-1 basis-56" />
                <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Status" className="input-field w-full sm:w-52"><option value="">Every status</option>{STATUSES.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
                <button type="button" onClick={save} disabled={Boolean(progress) || !data?.total} className="btn-secondary">{progress || 'Save as CSV'}</button>
            </div>
            <div aria-live="polite" aria-busy={busy}>
                {problem && <Problem>{problem}</Problem>}
                {data && (
                    <ul className={`divide-y divide-line border-t border-line ${busy ? 'opacity-50' : ''}`}>
                        {data.items.map((order) => <OrderRow key={order.id} order={order} onMove={(next) => move(order, next)} />)}
                    </ul>
                )}
                {data && !data.items.length && <p className="px-5 pb-5 text-[0.9375rem] text-muted">No orders fit.</p>}
                {!data && busy && <p className="px-5 pb-5 text-[0.9375rem] text-muted">Loading orders…</p>}
            </div>
            {data && <Pager page={page} pages={data.pages} total={data.total} onPage={setPage} word={data.total === 1 ? 'order' : 'orders'} />}
        </div>
    );
}

function OrderRow({ order, onMove }: { order: Order; onMove: (status: string) => Promise<void> }) {
    const [open, setOpen] = useState(false);
    // A new status goes to the live store and can send an email, so it waits for a second click.
    const [next, setNext] = useState('');
    const [busy, setBusy] = useState(false);
    const name = (status: string) => STATUSES.find(([id]) => id === status)?.[1] ?? status;
    const save = async () => { setBusy(true); await onMove(next); setBusy(false); setNext(''); };

    return (
        <li className="px-5 py-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="min-h-11 font-bold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">#{order.number}</button>
                <span className="min-w-0 flex-1 basis-40 truncate">{`${order.billing.first_name} ${order.billing.last_name}`.trim() || order.billing.email || 'Guest'}</span>
                <span className="text-[0.9375rem] text-muted">{new Date(order.date_created).toLocaleDateString()}</span>
                <span className="w-28 text-right font-bold tabular-nums">{money(order.total, order.currency)}</span>
                <select value={next || order.status} disabled={busy} onChange={(event) => setNext(event.target.value === order.status ? '' : event.target.value)} aria-label={`Status of order ${order.number}`} className="input-field w-full !py-1.5 sm:w-56">{!STATUSES.some(([id]) => id === order.status) && <option>{order.status}</option>}{STATUSES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
            </div>
            {next && (
                <div className="mb-1 mt-2 flex flex-wrap items-center justify-between gap-3 rounded-md bg-rule-soft px-4 py-2.5 text-[0.9375rem]">
                    <span>Change order #{order.number} from {name(order.status)} to <b>{name(next)}</b>? Your store may email the customer about it.</span>
                    <span className="flex gap-2"><button type="button" onClick={save} disabled={busy} className="btn-primary !px-4 !py-2">{busy ? 'Changing…' : 'Change it'}</button><button type="button" onClick={() => setNext('')} disabled={busy} className="btn-small">Keep it</button></span>
                </div>
            )}
            {open && (
                <div className="mb-2 mt-2 grid gap-4 rounded-md bg-canvas p-4 text-[0.9375rem] leading-6 sm:grid-cols-2">
                    <ul>{order.line_items.map((item) => <li key={item.id} className="flex justify-between gap-3"><span>{item.quantity} × {item.name}</span><span className="tabular-nums">{money(item.total, order.currency)}</span></li>)}</ul>
                    <address className="break-words not-italic">{[order.billing.email, order.billing.phone, [order.billing.city, order.billing.country].filter(Boolean).join(', ')].filter(Boolean).map((line) => <span key={line} className="block">{line}</span>)}{order.customer_note && <span className="mt-2 block border-l-4 border-rule pl-3">{order.customer_note}</span>}</address>
                </div>
            )}
        </li>
    );
}

function Products({ store }: { store: Store }) {
    const [search, setSearch] = useState('');
    const [stock, setStock] = useState('');
    const { page, setPage, data, problem, busy, change } = usePage<Product>(useCallback((number) => store.products(number, search, stock), [store, search, stock]));

    return (
        <div className="wup-sheet">
            <div className="flex flex-wrap gap-3 p-4">
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Product name or SKU" aria-label="Search products" className="input-field min-w-0 flex-1 basis-56" />
                <select value={stock} onChange={(event) => setStock(event.target.value)} aria-label="Stock" className="input-field w-full sm:w-52"><option value="">Any stock</option><option value="instock">In stock</option><option value="outofstock">Out of stock</option><option value="onbackorder">On backorder</option></select>
            </div>
            <div aria-live="polite" aria-busy={busy}>
                {problem && <Problem>{problem}</Problem>}
                {data && <ul className={`divide-y divide-line border-t border-line ${busy ? 'opacity-50' : ''}`}>{data.items.map((product) => <ProductRow key={product.id} product={product} onSave={async (part) => change(await store.saveProduct(product.id, part), ({ id }) => id === product.id)} />)}</ul>}
                {data && !data.items.length && <p className="px-5 pb-5 text-[0.9375rem] text-muted">No products fit.</p>}
                {!data && busy && <p className="px-5 pb-5 text-[0.9375rem] text-muted">Loading products…</p>}
            </div>
            {data && <Pager page={page} pages={data.pages} total={data.total} onPage={setPage} word={data.total === 1 ? 'product' : 'products'} />}
        </div>
    );
}

function ProductRow({ product, onSave }: { product: Product; onSave: (part: Parameters<Store['saveProduct']>[1]) => Promise<void> }) {
    const start = { price: product.regular_price, sale: product.sale_price, stock: product.manage_stock ? String(product.stock_quantity ?? 0) : '' };
    const [form, setForm] = useState(start);
    const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle');
    const [problem, setProblem] = useState('');
    // A product with variations takes its prices from them.
    const simple = product.type === 'simple' || product.type === 'external';
    const changed = form.price !== start.price || form.sale !== start.sale || form.stock !== start.stock;
    const wrong = [form.price, form.sale].some((value) => value !== '' && !/^\d+(?:\.\d+)?$/.test(value)) ? 'Write prices with a point, such as 12.50.' : form.sale !== '' && Number(form.sale) >= Number(form.price) ? 'The sale price has to be lower than the normal price.' : form.stock !== '' && !/^-?\d+$/.test(form.stock) ? 'Stock is a whole number.' : '';

    const save = async () => {
        setProblem('');
        setState('busy');
        try {
            await onSave({ ...(form.price !== start.price ? { regular_price: form.price } : {}), ...(form.sale !== start.sale ? { sale_price: form.sale } : {}), ...(form.stock !== start.stock ? (form.stock === '' ? { manage_stock: false } : { manage_stock: true, stock_quantity: Number(form.stock) }) : {}) });
            setState('saved');
        } catch (error) { setProblem(words(error)); setState('idle'); }
    };
    const field = (name: 'price' | 'sale' | 'stock', label: string, width: string) => <label className={width}><span className="block text-sm text-muted">{label}</span><input value={form[name]} disabled={!simple && name !== 'stock'} onChange={(event) => { setForm({ ...form, [name]: event.target.value }); setState('idle'); }} inputMode="decimal" className="input-field !px-2.5 !py-1.5 tabular-nums disabled:bg-canvas" /></label>;

    return (
        <li className="px-5 py-3.5">
            <div role="group" aria-label={product.name} className="flex flex-wrap items-end gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-56"><a href={product.permalink} target="_blank" rel="noopener noreferrer" className="break-words font-bold underline decoration-line decoration-2 underline-offset-4 hover:decoration-accent">{product.name}</a><p className="text-sm text-muted">{[product.sku && `SKU ${product.sku}`, product.stock_status === 'outofstock' ? 'out of stock' : product.stock_status === 'onbackorder' ? 'on backorder' : 'in stock', product.status !== 'publish' && product.status, !simple && `${product.type} product, priced by its variations`].filter(Boolean).join(', ')}</p></div>
                {field('price', 'Price', 'w-24')}{field('sale', 'Sale price', 'w-24')}{field('stock', 'Stock', 'w-20')}
                <button type="button" onClick={save} disabled={!changed || Boolean(wrong) || state === 'busy'} className="btn-secondary w-24 !px-3">{state === 'busy' ? 'Saving…' : state === 'saved' && !changed ? 'Saved' : 'Save'}</button>
            </div>
            {(changed && wrong) || problem ? <p className="mt-2 text-sm text-[#7a1f16]" role="alert">{problem || wrong}</p> : null}
        </li>
    );
}
