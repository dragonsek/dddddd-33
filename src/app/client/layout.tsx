import { auth } from "@/lib/auth";
import { LogOut, User as UserIcon, Shield } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import Announcement from "@/components/layout/Announcement";


export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  const { user } = session;

  return (
    <div className="flex flex-col min-h-screen">
      <Announcement />
      <header className="h-20 border-b border-[var(--border-1)] bg-[var(--surface-1)]/50 backdrop-blur-md sticky top-0 z-50">

        <div className="container mx-auto px-6 h-full flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] flex items-center justify-center text-white font-bold text-lg">
              T
            </div>
            <div>
              <div className="font-bold text-lg leading-tight">Terminated<span className="text-[var(--accent-2)]">.lol</span></div>
              <div className="text-xs text-[var(--text-muted)]">Client Portal</div>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            {(user as any).role === 'admin' && (
              <Link href="/admin/dashboard" className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)]/10 text-[var(--accent-2)] border border-[var(--accent)]/20 hover:bg-[var(--accent)]/20 transition-all text-sm font-medium">
                <Shield size={16} />
                Admin Panel
              </Link>
            )}
            <div className="flex items-center gap-3 pl-4 border-l border-[var(--border-2)]">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-medium">{user.name}</div>
                <div className="text-xs text-[var(--text-muted)]">User ID: {user.id}</div>
              </div>
              {user.image ? (
                <Image src={user.image} alt={user.name || "Avatar"} width={40} height={40} className="rounded-full ring-2 ring-[var(--surface-2)]" />
              ) : (
                <div className="w-10 h-10 bg-[var(--surface-2)] rounded-full flex items-center justify-center">
                  <UserIcon size={18} className="text-[var(--text-muted)]" />
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
}
