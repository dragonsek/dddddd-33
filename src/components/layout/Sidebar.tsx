"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, Key, Users, CreditCard, Package, FileBox,
  Flag, Server, Bot, Ticket, Monitor, Gamepad2, FileText,
  Settings, LogOut, ChevronDown,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin/dashboard",     label: "Dashboard",     icon: LayoutDashboard },
  { href: "/admin/licenses",      label: "Licenses",      icon: Key },
  { href: "/admin/users",         label: "Users",         icon: Users },
  { href: "/admin/subscriptions", label: "Subscriptions", icon: CreditCard },
  { href: "/admin/products",      label: "Products",      icon: Package },
  { href: "/admin/files",         label: "Files",         icon: FileBox },
  { href: "/admin/brands",        label: "Brands",        icon: Flag },
  { href: "/admin/guilds",        label: "Guilds",        icon: Server },
  { href: "/admin/bots",          label: "Bots",          icon: Bot },
  { href: "/admin/invites",       label: "Invites",       icon: Ticket },
  { href: "/admin/sessions",      label: "Sessions",      icon: Monitor },
  { href: "/admin/steams",        label: "Steam Tracker", icon: Gamepad2 },
  { href: "/admin/audit",         label: "Audit Log",     icon: FileText },
  { href: "/admin/settings",      label: "Settings",      icon: Settings },
] as const;

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="fixed top-0 left-0 h-screen w-60 flex flex-col z-40 select-none"
      style={{ background: "var(--color-surface)", borderRight: "1px solid var(--color-border)" }}>

      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-5"
        style={{ borderBottom: "1px solid var(--color-border)" }}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
          style={{ background: "linear-gradient(135deg, var(--color-accent), var(--color-accent-2))" }}>
          T
        </div>
        <div>
          <span className="font-bold text-sm" style={{ color: "var(--color-text)" }}>
            Terminated<span style={{ color: "var(--color-accent-2)" }}>.lol</span>
          </span>
          <div className="text-xs" style={{ color: "var(--color-muted)" }}>Admin Panel</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150",
                active
                  ? "text-white"
                  : "hover:text-white"
              )}
              style={active
                ? { background: "color-mix(in srgb, var(--color-accent) 15%, transparent)", color: "var(--color-accent-2)", borderLeft: "2px solid var(--color-accent)" }
                : { color: "var(--color-muted)", borderLeft: "2px solid transparent" }
              }>
              <Icon size={16} className="shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Sign out */}
      <div className="p-3" style={{ borderTop: "1px solid var(--color-border)" }}>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium w-full transition-all duration-150 hover:text-white"
          style={{ color: "var(--color-muted)" }}>
          <LogOut size={16} className="shrink-0" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
