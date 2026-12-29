// Talks to a WooCommerce store straight from the browser, through WordPress's own REST API.

export interface Money { currency: string }
export interface Order { id: number; number: string; status: string; currency: string; date_created: string; total: string; customer_note: string; billing: { first_name: string; last_name: string; email: string; phone: string; city: string; country: string }; line_items: { id: number; name: string; quantity: number; total: string; sku: string }[] }
export interface Product { id: number; name: string; type: string; status: string; sku: string; price: string; regular_price: string; sale_price: string; manage_stock: boolean; stock_quantity: number | null; stock_status: string; permalink: string; images: { src: string }[] }
export interface Page<T> { items: T[]; total: number; pages: number }

export class WooError extends Error {}

export const STATUSES = [['pending', 'Waiting for payment'], ['processing', 'Processing'], ['on-hold', 'On hold'], ['completed', 'Completed'], ['cancelled', 'Cancelled'], ['refunded', 'Refunded'], ['failed', 'Failed']] as const;

export function storeAddress(text: string): string {
    let url: URL;
    try { url = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : `https://${text.trim()}`); } catch { throw new WooError('That isn’t a web address. Enter your store like this: https://your-store.com'); }
    const local = /^(?:localhost|127\.0\.0\.1)$/.test(url.hostname);
    if (url.protocol !== 'https:' && !local) throw new WooError('Your store has to use https://, otherwise your keys would travel in the open.');
    return url.origin + url.pathname.replace(/\/(?:wp-admin|wp-json|shop|wp-login\.php).*$/, '').replace(/\/+$/, '');
}

export class Store {
    constructor(readonly address: string, private readonly key: string, private readonly secret: string) {}

    async ask<T>(path: string, change?: object): Promise<{ data: T; headers: Headers }> {
        let response: Response;
        try {
            response = await fetch(`${this.address}/wp-json/wc/v3/${path}`, { method: change ? 'PUT' : 'GET', credentials: 'omit', cache: 'no-store', headers: { Authorization: `Basic ${btoa(`${this.key.trim()}:${this.secret.trim()}`)}`, ...(change ? { 'Content-Type': 'application/json' } : {}) }, body: change && JSON.stringify(change) });
        } catch {
            const there = await fetch(this.address, { mode: 'no-cors', credentials: 'omit' }).then(() => true, () => false);
            throw new WooError(there ? 'Your store is there, but it doesn’t let this page read from it. A security plugin, a firewall or a cache often blocks the REST API for other websites.' : 'No website answered at this address. Check the spelling.');
        }
        const text = await response.text();
        let data: unknown;
        try { data = JSON.parse(text); } catch {
            throw new WooError(response.status === 404 || response.ok ? 'This website has no WooCommerce REST API at this address. If the store is there, open Settings, Permalinks in WordPress and choose anything but “Plain”.' : `Your store answered with an error (${response.status}).`);
        }
        if (response.ok) return { data: data as T, headers: response.headers };
        const { code = '', message = '' } = data as { code?: string; message?: string };
        if (code === 'rest_no_route') throw new WooError('WordPress is there, but WooCommerce isn’t active on it.');
        if (response.status === 401) throw new WooError(/cannot_edit|cannot_update|write/.test(code + message) ? 'This key may only read. To change things, create one with “Read/Write”.' : 'Your store doesn’t accept these keys. Copy both again. Some servers also drop the Authorization header, which your host can switch on.');
        if (response.status === 403) throw new WooError('Your store refused this. The user behind the key may not be allowed to do it, or a security plugin stepped in.');
        throw new WooError(message.replace(/<[^>]+>/g, '') || `Your store answered with an error (${response.status}).`);
    }

    private async list<T>(path: string, query: Record<string, string | number | undefined>): Promise<Page<T>> {
        const search = new URLSearchParams(Object.entries(query).filter(([, value]) => value !== undefined && value !== '').map(([name, value]) => [name, String(value)]));
        const { data, headers } = await this.ask<T[]>(`${path}?${search}`);
        return { items: data, total: Number(headers.get('x-wp-total') ?? data.length), pages: Number(headers.get('x-wp-totalpages') ?? 1) };
    }

    orders(page: number, search: string, status: string) { return this.list<Order>('orders', { page, per_page: 20, search, status }); }
    products(page: number, search: string, stock: string) { return this.list<Product>('products', { page, per_page: 20, search, stock_status: stock, orderby: search ? 'relevance' : 'date' }); }
    setStatus(id: number, status: string) { return this.ask<Order>(`orders/${id}`, { status }).then(({ data }) => data); }
    saveProduct(id: number, change: Partial<Pick<Product, 'regular_price' | 'sale_price' | 'stock_quantity' | 'manage_stock' | 'stock_status'>>) { return this.ask<Product>(`products/${id}`, change).then(({ data }) => data); }

    /** Every order that fits, page by page. */
    async allOrders(search: string, status: string, onProgress: (done: number, total: number) => void): Promise<Order[]> {
        const all: Order[] = [];
        for (let page = 1; page <= 50; page++) {
            const { items, pages, total } = await this.list<Order>('orders', { page, per_page: 100, search, status });
            all.push(...items);
            onProgress(all.length, total);
            if (page >= pages) break;
        }
        return all;
    }
}

export function money(amount: string, currency: string) {
    const value = Number(amount);
    if (amount === '' || Number.isNaN(value)) return '';
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(value); } catch { return `${amount} ${currency}`; }
}

/** Excel runs a cell that starts with = + - or @ as a formula, and customers can type anything into a form. */
const cell = (value: string | number) => { const text = typeof value === 'string' && /^[=+\-@\t]/.test(value) ? `'${value}` : String(value); return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text; };
export const ordersCsv = (orders: Order[]) => [['Order', 'Date', 'Status', 'Customer', 'Email', 'City', 'Country', 'Items', 'Total', 'Currency'], ...orders.map((order) => [order.number, order.date_created.replace('T', ' '), order.status, `${order.billing.first_name} ${order.billing.last_name}`.trim(), order.billing.email, order.billing.city, order.billing.country, order.line_items.map(({ quantity, name }) => `${quantity} x ${name}`).join('; '), order.total, order.currency])].map((row) => row.map(cell).join(',')).join('\r\n');
