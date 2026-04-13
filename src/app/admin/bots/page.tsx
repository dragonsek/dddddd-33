import TopBar from "@/components/layout/TopBar";
import { Badge } from "@/components/ui/Badge";
import { api } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import { BotIcon, Plus, Server } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BotsPage() {
  const { data: bots } = await api.bots.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Discord Bots" subtitle="Manage deployed white-label Discord bots" />

      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Deployment Nodes</h2>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-transform hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "var(--color-accent)", color: "white" }}>
            <Plus size={16} />
            Register Bot
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {bots?.map((b) => (
            <div key={b.id} className="rounded-xl p-6 transition-transform hover:scale-[1.01]"
                 style={{ border: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                       style={{ background: "color-mix(in srgb, var(--color-accent) 15%, transparent)" }}>
                    <BotIcon size={24} style={{ color: "var(--color-accent)" }} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg leading-tight" style={{ color: "var(--color-text)" }}>
                      {b.client_id ? `App ${b.client_id.substring(0, 8)}...` : "Unconfigured Bot"}
                    </h3>
                    <p className="text-xs flex items-center gap-1.5 mt-1" style={{ color: "var(--color-muted)" }}>
                      <Server size={12} /> {b.guild_id ? `Guild ${b.guild_id}` : "No Guild Bound"}
                    </p>
                  </div>
                </div>
                <Badge variant={b.status === "online" ? "success" : b.status === "error" ? "danger" : "outline"}>
                  <span className="capitalize">{b.status}</span>
                </Badge>
              </div>

              <div className="space-y-3 mb-6 bg-black/20 p-4 rounded-lg font-mono text-xs" style={{ border: "1px solid var(--color-border-2)" }}>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--color-muted)" }}>Client ID</span>
                  <span style={{ color: "var(--color-text)" }}>{b.client_id ?? "—"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--color-muted)" }}>Brand Binding</span>
                  <span style={{ color: "var(--color-info)" }}>Brand #{b.brand_id ?? "None"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--color-muted)" }}>Registered</span>
                  <span style={{ color: "var(--color-text)" }}>{formatDateShort(b.created_at)}</span>
                </div>
              </div>

              <div className="pt-4 flex gap-3" style={{ borderTop: "1px solid var(--color-border)" }}>
                <button className="flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors hover:text-white"
                        style={{ background: "var(--color-surface-2)", color: "var(--color-muted)" }}>
                  Config
                </button>
                <button className="flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors hover:text-white"
                        style={{ background: "var(--color-surface-2)", color: "var(--color-muted)" }}>
                  Restart
                </button>
                <button className="flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors text-red-400 hover:text-red-300"
                        style={{ background: "color-mix(in srgb, var(--color-danger) 10%, transparent)" }}>
                  Delete
                </button>
              </div>
            </div>
          ))}

          {(!bots || bots.length === 0) && (
            <div className="col-span-full p-12 text-center rounded-xl"
                 style={{ border: "1px dashed var(--color-border)", color: "var(--color-muted)" }}>
              <BotIcon size={32} className="mx-auto mb-3 opacity-50" />
              <p>No bots registered yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
