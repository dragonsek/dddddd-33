/**
 * Typed API client for the Terminated.lol backend.
 */

const IS_SERVER = typeof window === "undefined";
const BASE = IS_SERVER
  ? (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "")
  : "/api/proxy";

const KEY = process.env.API_KEY ?? "";

export async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  // Only add the API Key if we are on the server. 
  // Browser calls go through the /api/proxy which adds the key securely.
  if (IS_SERVER && KEY) {
    headers["x-api-key"] = KEY;
    headers["Authorization"] = `Bearer ${KEY}`;
  }

  const opts: RequestInit = { method, headers, cache: "no-store" };
  if (body !== undefined) opts.body = JSON.stringify(body);

  const res = await fetch(`${BASE}/v1${path}`, opts);
  const json = await res.json().catch(() => ({ success: false, message: res.statusText }));

  if (!res.ok) {
    throw Object.assign(new Error(json.message ?? `API error ${res.status}`), {
      status: res.status,
      data: json,
    });
  }
  return json as T;
}

function get<T>(path: string)               { return request<T>("GET",    path); }
function post<T>(path: string, body?: unknown){ return request<T>("POST",   path, body); }
function patch<T>(path: string, body: unknown){ return request<T>("PATCH",  path, body); }
function del<T>(path: string)               { return request<T>("DELETE", path); }

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> { success: boolean; data: T; message?: string; }
export interface PaginatedResponse<T> extends ApiResponse<T[]> { total?: number; }

export interface License {
  id: number; key: string; product_id: number; subscription_type_id: number;
  owner_id?: number; hwid_lock?: string; note?: string;
  created_at: string; expires_at?: string;
  is_active: boolean; is_banned: boolean; ban_reason?: string;
  uses_count: number;
}
export interface User {
  id: number; discord_id?: string; discord_username?: string; discord_avatar?: string;
  email?: string; hwid?: string; ip_last?: string;
  is_banned: boolean; ban_reason?: string;
  steam_linked?: boolean;
  created_at: string; last_login?: string;
}
export interface Product {
  id: number; brand_id?: number; name: string; slug: string;
  description?: string; type: "exe" | "dll" | "other";
  file_id?: number; version?: string; changelog?: string;
  is_active: boolean; detection_status: "undetected" | "detected" | "updating" | "unknown";
  created_at: string;
  subscription_types?: SubscriptionType[];
}
export interface SubscriptionType {
  id: number; product_id: number; name: string; duration_days?: number; price: number; created_at: string;
}
export interface Subscription {
  id: number; user_id: number; product_id: number; license_id?: number;
  starts_at: string; expires_at?: string;
  is_active: boolean; is_frozen: boolean; frozen_at?: string;
  frozen_balance_days?: number; freeze_allowed: boolean; created_at: string;
  product: {
    name: string;
    slug: string;
    detection_status: "undetected" | "detected" | "updating" | "unknown";
    version?: string;
    type: "exe" | "dll" | "other";
  };
}
export interface Session {
  id: number; user_id: number; license_id: number;
  token_hash: string; hwid?: string; ip?: string;
  created_at: string; expires_at: string; is_revoked: boolean;
  discord_username?: string; license_key?: string;
}
export interface FileMeta {
  id: number; brand_id?: number; name: string; original_name?: string;
  path: string; sha256?: string; size_bytes: number; created_at: string; updated_at: string;
}
export interface Brand {
  id: number; name: string; slug: string; logo_url?: string;
  discord_guild_id?: string; created_at: string;
}
export interface Guild {
  id: number; guild_id: string; brand_id?: number;
  owner_discord_id?: string; setup_at: string; config: Record<string, unknown>;
}
export interface Bot {
  id: number; brand_id?: number; client_id?: string;
  guild_id?: string; status: "online" | "offline" | "error"; created_at: string;
}
export interface Invite {
  id: number; code: string; created_by?: number;
  product_id?: number; subscription_type_id?: number;
  used_by?: number; used_at?: string; expires_at?: string;
  is_revoked: boolean; created_at: string;
  creator_name?: string;
  used_by_name?: string;
  product_name?: string;
  sub_type_name?: string;
}
export interface SteamAccount {
  id: number; user_id: number; steam_id: string;
  vac_bans: number; game_bans: number; last_ban_days?: number;
  last_check?: string; created_at: string;
}
export interface AuditEntry {
  id: number; action: string; performed_by?: string;
  target_type?: string; target_id?: string;
  detail: Record<string, unknown>; ip?: string; created_at: string;
}
export interface AdminStats {
  licenses: number; active_licenses: number; users: number;
  products: number; subscriptions: number; sessions: number;
  banned_users: number; frozen_subs: number; invites: number;
}

// ── Endpoints ────────────────────────────────────────────────────────────────

export const api = {
  licenses: {
    list:      ()                    => get<ApiResponse<License[]>>("/licenses"),
    info:      (key: string)         => get<ApiResponse<License>>(`/licenses/${encodeURIComponent(key)}`),
    generate:  (b: unknown)          => post<ApiResponse<License[]>>("/licenses", b),
    update:    (id: number, b: unknown) => patch<ApiResponse<License>>(`/licenses/${id}`, b),
    revoke:    (id: number)          => post<ApiResponse<null>>(`/licenses/${id}/revoke`),
    ban:       (id: number, reason: string) => post<ApiResponse<null>>(`/licenses/${id}/ban`, { reason }),
    resetHwid: (id: number)          => post<ApiResponse<null>>(`/licenses/${id}/reset-hwid`),
  },
  users: {
    list:      ()                    => get<ApiResponse<User[]>>("/users"),
    info:      (id: number)          => get<ApiResponse<User>>(`/users/${id}`),
    update:    (id: number, b: unknown) => patch<ApiResponse<User>>(`/users/${id}`, b),
    ban:       (id: number, reason: string) => post<ApiResponse<null>>(`/users/${id}/ban`, { reason }),
    unban:     (id: number)          => post<ApiResponse<null>>(`/users/${id}/unban`),
    resetHwid: (id: number)          => post<ApiResponse<null>>(`/users/${id}/reset-hwid`),
  },
  products: {
    list:      ()                    => get<ApiResponse<Product[]>>("/products"),
    info:      (id: number)          => get<ApiResponse<Product>>(`/products/${id}`),
    create:    (b: unknown)          => post<ApiResponse<Product>>("/products", b),
    update:    (id: number, b: unknown) => patch<ApiResponse<Product>>(`/products/${id}`, b),
    delete:    (id: number)          => del<ApiResponse<null>>(`/products/${id}`),
    freeze:    (id: number)          => post<ApiResponse<null>>(`/products/${id}/freeze`),
    unfreeze:  (id: number)          => post<ApiResponse<null>>(`/products/${id}/unfreeze`),
    compensate:(id: number, days: number) => post<ApiResponse<null>>(`/products/${id}/compensate`, { days }),
    toggle:    (id: number)          => post<ApiResponse<null>>(`/products/${id}/toggle`),
  },
  subscriptions: {
    list:      ()                    => get<ApiResponse<Subscription[]>>("/subscriptions"),
    info:      (id: number)          => get<ApiResponse<Subscription>>(`/subscriptions/${id}`),
    freeze:    (id: number)          => post<ApiResponse<null>>(`/subscriptions/${id}/freeze`),
    unfreeze:  (id: number)          => post<ApiResponse<null>>(`/subscriptions/${id}/unfreeze`),
    compensate:(id: number, days: number) => post<ApiResponse<null>>(`/subscriptions/${id}/compensate`, { days }),
    revoke:    (id: number)          => post<ApiResponse<null>>(`/subscriptions/${id}/revoke`),
  },
  types: {
    list:      (productId: number)   => get<ApiResponse<SubscriptionType[]>>(`/types?product_id=${productId}`),
    create:    (b: unknown)          => post<ApiResponse<SubscriptionType>>("/types", b),
    update:    (id: number, b: unknown) => patch<ApiResponse<SubscriptionType>>(`/types/${id}`, b),
    delete:    (id: number)          => del<ApiResponse<null>>(`/types/${id}`),
  },
  sessions: {
    list:      ()                    => get<ApiResponse<Session[]>>("/sessions"),
    terminate: (id: number)          => post<ApiResponse<null>>(`/sessions/terminate/${id}`),
  },
  files: {
    list:      ()                    => get<ApiResponse<FileMeta[]>>("/files"),
  },
  brands: {
    list:      ()                    => get<ApiResponse<Brand[]>>("/brands"),
    create:    (b: unknown)          => post<ApiResponse<Brand>>("/brands", b),
    update:    (id: number, b: unknown) => patch<ApiResponse<Brand>>(`/brands/${id}`, b),
    delete:    (id: number)          => del<ApiResponse<null>>(`/brands/${id}`),
  },
  guilds: {
    list:      ()                    => get<ApiResponse<Guild[]>>("/guilds"),
    setup:     (b: unknown)          => post<ApiResponse<Guild>>("/guilds/setup", b),
    update:    (id: number, b: unknown) => patch<ApiResponse<Guild>>(`/guilds/${id}`, b),
    delete:    (id: number)          => del<ApiResponse<null>>(`/guilds/${id}`),
  },
  bots: {
    list:      ()                    => get<ApiResponse<Bot[]>>("/bots"),
    create:    (b: unknown)          => post<ApiResponse<Bot>>("/bots", b),
    update:    (id: number, b: unknown) => patch<ApiResponse<Bot>>(`/bots/${id}`, b),
    delete:    (id: number)          => del<ApiResponse<null>>(`/bots/${id}`),
  },
  invites: {
    list:      ()                    => get<ApiResponse<Invite[]>>("/invites"),
    info:      (code: string)        => get<ApiResponse<Invite>>(`/invites/${encodeURIComponent(code)}`),
    create:    (b: unknown)          => post<ApiResponse<Invite>>("/invites", b),
    revoke:    (code: string)        => post<ApiResponse<null>>(`/invites/${encodeURIComponent(code)}/revoke`),
  },
  steams: {
    list:      ()                    => get<ApiResponse<SteamAccount[]>>("/steams"),
    recentBans:()                    => get<ApiResponse<SteamAccount[]>>("/steams/recent-bans"),
    allTimeBans:()                   => get<ApiResponse<{ total: number; vac: number; game: number }>>("/steams/all-time-bans"),
  },
  admin: {
    stats:     ()                    => get<ApiResponse<AdminStats>>("/admin/stats"),
    audit:     (limit = 25)          => get<ApiResponse<AuditEntry[]>>(`/admin/audit?limit=${limit}`),
  },
  settings: {
    get:       ()                    => get<ApiResponse<Record<string, string>>>("/settings"),
    update:    (b: Record<string, string>) => patch<ApiResponse<null>>("/settings", b),
  },
};


// clientApi has been moved to api-server.ts to prevent DB leakage in browser bundles.
