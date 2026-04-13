/**
 * apiClient.js — Internal HTTP client for bot → Terminated.lol API calls.
 * Uses native fetch (Node 18+). Falls back to node-fetch if needed.
 * All methods throw { status, message } on non-2xx responses.
 */

const BASE = (process.env.API_URL || 'http://localhost:3000').replace(/\/$/, '');
const KEY  = process.env.API_KEY  || '';

async function request(method, path, body) {
    const headers = { 
        'Content-Type': 'application/json', 
        'Authorization': `Bearer ${KEY}` 
    };
    const opts = { method, headers };
    if (body !== undefined) opts.body = JSON.stringify(body);

    const res  = await fetch(`${BASE}/v1${path}`, opts);
    const json = await res.json().catch(() => ({ success: false, message: res.statusText }));

    if (!res.ok) {
        const err = new Error(json.message || `API error ${res.status}`);
        err.status = res.status;
        err.data   = json;
        throw err;
    }
    return json;
}

const get    = (path)        => request('GET',    path);
const post   = (path, body)  => request('POST',   path, body);
const patch  = (path, body)  => request('PATCH',  path, body);
const del    = (path)        => request('DELETE', path);

// ── Licenses ────────────────────────────────────────────────────────────────
const licenses = {
    list:       ()              => get('/licenses'),
    info:       (key)           => get(`/licenses/${encodeURIComponent(key)}`),
    generate:   (body)          => post('/licenses', body),
    update:     (id, body)      => patch(`/licenses/${id}`, body),
    revoke:     (id)            => post(`/licenses/${id}/revoke`),
    ban:        (id, reason)    => post(`/licenses/${id}/ban`, { reason }),
    resetHwid:  (id)            => post(`/licenses/${id}/reset-hwid`),
};

// ── Users ───────────────────────────────────────────────────────────────────
const users = {
    list:       ()              => get('/users'),
    info:       (id)            => get(`/users/${id}`),
    update:     (id, body)      => patch(`/users/${id}`, body),
    ban:        (id, reason)    => post(`/users/${id}/ban`, { reason }),
    unban:      (id)            => post(`/users/${id}/unban`),
    banInfo:    (id)            => get(`/users/${id}/ban-info`),
    resetHwid:  (id)            => post(`/users/${id}/reset-hwid`),
};

// ── Products ─────────────────────────────────────────────────────────────────
const products = {
    list:       ()              => get('/products'),
    info:       (id)            => get(`/products/${id}`),
    create:     (body)          => post('/products', body),
    update:     (id, body)      => patch(`/products/${id}`, body),
    delete:     (id)            => del(`/products/${id}`),
    freeze:     (id)            => post(`/products/${id}/freeze`),
    unfreeze:   (id)            => post(`/products/${id}/unfreeze`),
    compensate: (id, days)      => post(`/products/${id}/compensate`, { days }),
    toggle:     (id)            => post(`/products/${id}/toggle`),
};

// ── Subscription Types ───────────────────────────────────────────────────────
const types = {
    list:       (productId)     => get(`/types?product_id=${productId}`),
    info:       (id)            => get(`/types/${id}`),
    create:     (body)          => post('/types', body),
    update:     (id, body)      => patch(`/types/${id}`, body),
    delete:     (id)            => del(`/types/${id}`),
};

// ── Subscriptions ────────────────────────────────────────────────────────────
const subscriptions = {
    list:       ()              => get('/subscriptions'),
    info:       (id)            => get(`/subscriptions/${id}`),
    freeze:     (id)            => post(`/subscriptions/${id}/freeze`),
    unfreeze:   (id)            => post(`/subscriptions/${id}/unfreeze`),
    compensate: (id, days)      => post(`/subscriptions/${id}/compensate`, { days }),
    revoke:     (id)            => post(`/subscriptions/${id}/revoke`),
};

// ── Sessions ─────────────────────────────────────────────────────────────────
const sessions = {
    list:       ()              => get('/sessions'),
    terminate:  (id)            => post(`/sessions/terminate/${id}`),
};

// ── Files ────────────────────────────────────────────────────────────────────
const files = {
    list:       ()              => get('/files'),
    info:       (id)            => get(`/files/${id}`),
};

// ── Brands ───────────────────────────────────────────────────────────────────
const brands = {
    list:       ()              => get('/brands'),
    info:       (id)            => get(`/brands/${id}`),
    create:     (body)          => post('/brands', body),
    update:     (id, body)      => patch(`/brands/${id}`, body),
    delete:     (id)            => del(`/brands/${id}`),
};

// ── Guilds ───────────────────────────────────────────────────────────────────
const guilds = {
    list:       ()              => get('/guilds'),
    info:       (id)            => get(`/guilds/${id}`),
    setup:      (body)          => post('/guilds/setup', body),
    update:     (id, body)      => patch(`/guilds/${id}`, body),
    delete:     (id)            => del(`/guilds/${id}`),
};

// ── Bots ─────────────────────────────────────────────────────────────────────
const bots = {
    list:       ()              => get('/bots'),
    create:     (body)          => post('/bots', body),
    update:     (id, body)      => patch(`/bots/${id}`, body),
    delete:     (id)            => del(`/bots/${id}`),
};

// ── Invites ───────────────────────────────────────────────────────────────────
const invites = {
    info:       (code)          => get(`/invites/${encodeURIComponent(code)}`),
    create:     (body)          => post('/invites', body),
    revoke:     (code)          => post(`/invites/${encodeURIComponent(code)}/revoke`),
};

// ── Steams ────────────────────────────────────────────────────────────────────
const steams = {
    list:       ()              => get('/steams'),
    recentBans: ()              => get('/steams/recent-bans'),
    allTimeBans:()              => get('/steams/all-time-bans'),
    reset:      ()              => post('/steams/reset'),
};

// ── Access ────────────────────────────────────────────────────────────────────
const access = {
    add:        (userId, productId) => post(`/access/${userId}/${productId}`),
    remove:     (userId, productId) => del(`/access/${userId}/${productId}`),
};

// ── Admin ─────────────────────────────────────────────────────────────────────
const admin = {
    stats:      ()              => get('/admin/stats'),
    audit:      (limit)         => get(`/admin/audit?limit=${limit || 25}`),
};

module.exports = {
    licenses, users, products, types, subscriptions,
    sessions, files, brands, guilds, bots, invites,
    steams, access, admin,
};
