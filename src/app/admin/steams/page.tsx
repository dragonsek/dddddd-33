import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import { Gamepad2, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SteamsPage() {
  const { data: accounts } = await api.steams.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Steam Tracker" subtitle="Monitor linked Steam accounts for bans" />

      <div className="flex-1 overflow-y-auto p-6 animate-fade-in">
        <div className="rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-[var(--color-surface-2)] text-[var(--color-muted)] border-b border-[var(--color-border)] text-xs uppercase">
                <tr>
                  <th className="px-6 py-4 font-medium">Steam ID</th>
                  <th className="px-6 py-4 font-medium">VAC Bans</th>
                  <th className="px-6 py-4 font-medium">Game Bans</th>
                  <th className="px-6 py-4 font-medium">Last Ban (Days)</th>
                  <th className="px-6 py-4 font-medium">Last Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {accounts?.map((a) => (
                  <tr key={a.id} className="transition-colors hover:bg-white/5">
                    <td className="px-6 py-4 font-mono">{a.steam_id}</td>
                    <td className="px-6 py-4">
                       <span className={a.vac_bans > 0 ? "text-red-400 font-bold" : "text-emerald-400"}>
                        {a.vac_bans}
                       </span>
                    </td>
                    <td className="px-6 py-4">
                       <span className={a.game_bans > 0 ? "text-red-400 font-bold" : "text-emerald-400"}>
                        {a.game_bans}
                       </span>
                    </td>
                    <td className="px-6 py-4 font-medium">{a.last_ban_days ?? "—"}</td>
                    <td className="px-6 py-4 text-[var(--color-muted)]">{formatDateShort(a.last_check)}</td>
                  </tr>
                ))}
                {(!accounts || accounts.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-[var(--color-muted)]">No Steam accounts tracked.</td>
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
