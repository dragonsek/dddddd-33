import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import { FileText } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const { data: logs } = await api.admin.audit(50);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Audit Logs" subtitle="Track administrative actions and system events" />

      <div className="flex-1 overflow-y-auto p-6 animate-fade-in">
        <div className="rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--color-surface-2)] text-[var(--color-muted)] border-b border-[var(--color-border)] text-xs uppercase">
                <tr>
                  <th className="px-6 py-4 font-medium">Action</th>
                  <th className="px-6 py-4 font-medium">Performed By</th>
                  <th className="px-6 py-4 font-medium">Target</th>
                  <th className="px-6 py-4 font-medium">IP Address</th>
                  <th className="px-6 py-4 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {logs?.map((l) => (
                  <tr key={l.id} className="transition-colors hover:bg-white/5 text-xs">
                    <td className="px-6 py-4">
                      <span className="font-mono text-[10px] px-2 py-1 rounded bg-[var(--color-surface-2)] border border-[var(--color-border)] text-[var(--color-accent-2)]">
                        {l.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium">{l.performed_by || "System"}</td>
                    <td className="px-6 py-4 text-[var(--color-muted)]">
                      {l.target_type && l.target_id ? `${l.target_type}: ${l.target_id}` : "—"}
                    </td>
                    <td className="px-6 py-4 font-mono">{l.ip || "—"}</td>
                    <td className="px-6 py-4 text-[var(--color-muted)]">{formatDateShort(l.created_at)}</td>
                  </tr>
                ))}
                {(!logs || logs.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-[var(--color-muted)]">No audit logs found.</td>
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
