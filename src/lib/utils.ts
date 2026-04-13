import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date?: string | null, fallback = "Never") {
  if (!date) return fallback;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  }).format(new Date(date));
}

export function formatDateShort(date?: string | null, fallback = "—") {
  if (!date) return fallback;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  }).format(new Date(date));
}

export function isExpired(date?: string | null) {
  if (!date) return false;
  return new Date(date) < new Date();
}

export function bytesToMB(bytes: number) {
  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

export function statusColor(
  row: { is_active?: boolean; is_banned?: boolean; is_frozen?: boolean; expires_at?: string | null }
) {
  if (row.is_banned)  return "text-red-400";
  if (!row.is_active) return "text-zinc-500";
  if (row.is_frozen)  return "text-blue-400";
  if (row.expires_at && isExpired(row.expires_at)) return "text-yellow-400";
  return "text-emerald-400";
}

export function statusLabel(
  row: { is_active?: boolean; is_banned?: boolean; is_frozen?: boolean; expires_at?: string | null }
) {
  if (row.is_banned)  return "Banned";
  if (!row.is_active) return "Inactive";
  if (row.is_frozen)  return "Frozen";
  if (row.expires_at && isExpired(row.expires_at)) return "Expired";
  return "Active";
}

export function detectionColor(status: string) {
  switch (status) {
    case "undetected": return "text-emerald-400";
    case "detected":   return "text-red-400";
    case "updating":   return "text-yellow-400";
    default:           return "text-zinc-500";
  }
}

export function truncate(str?: string | null, max = 40) {
  if (!str) return "—";
  return str.length > max ? str.slice(0, max - 1) + "…" : str;
}
