import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import { Globe, Plus, Link, Trash2, Edit3 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BrandsPage() {
  const { data: brands } = await api.brands.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Brands" subtitle="Manage white-label brands and resellers" />

      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>All Brands</h2>
          <button
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-transform hover:scale-[1.02] active:scale-[0.98]"
            style={{ background: "var(--color-accent)", color: "white" }}>
            <Plus size={16} />
            Add Brand
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {brands?.map((b) => (
            <div key={b.id} className="rounded-xl p-6 transition-all duration-200 hover:scale-[1.01] hover:shadow-lg"
                 style={{ border: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 overflow-hidden"
                     style={{ background: "var(--color-surface-2)", border: "1px solid var(--color-border)" }}>
                  {b.logo_url ? (
                    <img src={b.logo_url} alt={b.name} className="w-full h-full object-cover" />
                  ) : (
                    <Globe size={24} style={{ color: "var(--color-muted)" }} />
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-lg leading-tight truncate" style={{ color: "var(--color-text)" }}>{b.name}</h3>
                  <p className="text-xs font-mono" style={{ color: "var(--color-muted)" }}>/{b.slug}</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--color-muted)" }}>Guild ID</span>
                  <span className="font-mono" style={{ color: "var(--color-text)" }}>{b.discord_guild_id || "Not Linked"}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--color-muted)" }}>Created</span>
                  <span style={{ color: "var(--color-text)" }}>{formatDateShort(b.created_at)}</span>
                </div>
              </div>

              <div className="pt-4 flex gap-2" style={{ borderTop: "1px solid var(--color-border)" }}>
                <button className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-white/5"
                        style={{ background: "var(--color-surface-2)", color: "var(--color-muted)" }}>
                  <Edit3 size={14} />
                  Edit
                </button>
                <button className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-medium transition-colors hover:bg-red-500/10 hover:text-red-500"
                        style={{ background: "var(--color-surface-2)", color: "var(--color-muted)" }}>
                  <Trash2 size={14} />
                  Delete
                </button>
                <button className="px-3 flex items-center justify-center py-2 rounded-lg text-xs font-medium transition-colors hover:bg-white/5"
                        style={{ background: "var(--color-surface-2)", color: "var(--color-muted)" }}
                        title="View Brand Portal">
                  <Link size={14} />
                </button>
              </div>
            </div>
          ))}

          {(!brands || brands.length === 0) && (
            <div className="col-span-full p-12 text-center rounded-xl"
                 style={{ border: "1px dashed var(--color-border)", color: "var(--color-muted)" }}>
              <Globe size={32} className="mx-auto mb-3 opacity-50" />
              <p>No white-label brands created yet.</p>
              <button className="mt-4 text-sm font-medium" style={{ color: "var(--color-accent)" }}>
                Initialize first brand
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
