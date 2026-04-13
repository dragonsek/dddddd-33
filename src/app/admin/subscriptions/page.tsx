import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import { CreditCard, Snowflake } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const { data: subs } = await api.subscriptions.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Subscriptions" subtitle="Active user entitlements" />

      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>All Subscriptions</h2>
        </div>

        <div className="rounded-xl overflow-hidden"
          style={{ border: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase"
                style={{ background: "var(--color-surface-2)", color: "var(--color-muted)", borderBottom: "1px solid var(--color-border)" }}>
                <tr>
                  <th className="px-6 py-4 font-medium">ID</th>
                  <th className="px-6 py-4 font-medium">User ID</th>
                  <th className="px-6 py-4 font-medium">Product ID</th>
                  <th className="px-6 py-4 font-medium">Starts</th>
                  <th className="px-6 py-4 font-medium">Expires</th>
                  <th className="px-6 py-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {subs?.map((s) => (
                  <tr key={s.id} className="transition-colors hover:bg-white/5">
                    <td className="px-6 py-4 font-mono text-xs">#{s.id}</td>
                    <td className="px-6 py-4">User #{s.user_id}</td>
                    <td className="px-6 py-4">Product #{s.product_id}</td>
                    <td className="px-6 py-4" style={{ color: "var(--color-muted)" }}>
                      {formatDateShort(s.starts_at)}
                    </td>
                    <td className="px-6 py-4" style={{ color: "var(--color-muted)" }}>
                      {s.expires_at ? formatDateShort(s.expires_at) : "Lifetime"}
                    </td>
                    <td className="px-6 py-4">
                      {s.is_frozen ? (
                        <span className="flex items-center gap-1.5 font-medium text-blue-400">
                          <Snowflake size={14} /> Frozen
                        </span>
                      ) : s.is_active ? (
                        <span className="font-medium text-emerald-400">Active</span>
                      ) : (
                        <span className="font-medium text-zinc-500">Inactive</span>
                      )}
                    </td>
                  </tr>
                ))}
                {(!subs || subs.length === 0) && (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center" style={{ color: "var(--color-muted)" }}>
                      No subscriptions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
