import { auth } from "@/lib/auth";
import Image from "next/image";
import { Bell } from "lucide-react";

interface TopBarProps {
  title: string;
  subtitle?: string;
}

export default async function TopBar({ title, subtitle }: TopBarProps) {
  const session = await auth();
  const user = session?.user;

  return (
    <header
      className="h-16 flex items-center justify-between px-6 shrink-0"
      style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
      <div>
        <h1 className="font-semibold text-base" style={{ color: "var(--color-text)" }}>{title}</h1>
        {subtitle && <p className="text-xs" style={{ color: "var(--color-muted)" }}>{subtitle}</p>}
      </div>
      <div className="flex items-center gap-3">
        <button className="w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
          style={{ color: "var(--color-muted)", background: "var(--color-surface-2)" }}>
          <Bell size={15} />
        </button>
        <div className="flex items-center gap-2 pl-3"
          style={{ borderLeft: "1px solid var(--color-border)" }}>
          {user?.image ? (
            <Image src={user.image} alt={user.name ?? "User"} width={32} height={32}
              className="rounded-full ring-2" style={{ ringColor: "var(--color-border-2)" } as React.CSSProperties} />
          ) : (
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
              style={{ background: "var(--color-accent)", color: "white" }}>
              {user?.name?.charAt(0).toUpperCase() ?? "A"}
            </div>
          )}
          <div className="hidden sm:block">
            <div className="text-xs font-medium" style={{ color: "var(--color-text)" }}>
              {user?.name ?? "Admin"}
            </div>
            <div className="text-xs" style={{ color: "var(--color-muted)" }}>Administrator</div>
          </div>
        </div>
      </div>
    </header>
  );
}
