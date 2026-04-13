"use client";

import { useState } from "react";
import { Server, Edit, Save, X, Loader2, Shield } from "lucide-react";
import { api, Guild } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";

export default function GuildList({ initialGuilds }: { initialGuilds: Guild[] }) {
  const [guilds, setGuilds] = useState(initialGuilds);
  const [editingGuild, setEditingGuild] = useState<Guild | null>(null);
  const [configText, setConfigText] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const openEdit = (g: Guild) => {
    setEditingGuild(g);
    setConfigText(JSON.stringify(g.config, null, 2));
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingGuild) return;
    setIsSaving(true);
    try {
      const parsed = JSON.parse(configText);
      await api.guilds.update(editingGuild.id, { config: parsed });
      setGuilds(prev => prev.map(g => g.id === editingGuild.id ? { ...g, config: parsed } : g));
      toast("success", `Configuration for ${editingGuild.guild_id} synced`);
      setIsModalOpen(false);
    } catch (err) {
      toast("error", "Save failed: " + (err as Error).message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 animate-fade-in relative z-10">
      {guilds.map((g) => (
        <div key={g.id} className="p-8 rounded-[2.5rem] border border-white/5 bg-[var(--color-surface)] flex flex-col gap-6 shadow-2xl transition-all hover:translate-y-[-4px]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-3xl bg-[var(--color-accent)]/10 flex items-center justify-center text-[var(--color-accent)] border border-[var(--color-accent)]/20 shadow-[0_0_20px_var(--color-accent-transparent)]">
              <Server size={32} />
            </div>
            <div>
              <div className="font-black text-white tracking-tighter uppercase text-lg">Nexus #{g.id}</div>
              <div className="text-[10px] text-[var(--color-muted)] font-black uppercase tracking-[0.2em] mt-1">
                Linked: {formatDateShort(g.setup_at)}
              </div>
            </div>
          </div>
          
          <div className="flex-1 space-y-4">
             <div className="flex items-center justify-between">
                <span className="text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest">Bot Parameters</span>
                <span className="text-[9px] font-mono text-[var(--color-muted)]/40 bg-white/5 px-2 py-0.5 rounded-lg border border-white/5">{g.guild_id}</span>
             </div>
             <div className="relative group">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-black/20 pointer-events-none rounded-2xl" />
                <pre className="text-[10px] p-6 rounded-2xl bg-black/40 overflow-x-auto text-white/50 font-mono border border-white/5 max-h-40 custom-scrollbar whitespace-pre-wrap">
                  {JSON.stringify(g.config, null, 4)}
                </pre>
             </div>
          </div>

          <button 
            onClick={() => openEdit(g)}
            className="w-full py-4 rounded-2xl bg-white/5 hover:bg-white/10 text-white font-black text-[10px] uppercase tracking-[0.2em] transition-all active:scale-[0.98] flex items-center justify-center gap-3 border border-white/5"
          >
            <Edit size={14} className="text-[var(--color-accent)]" />
            Forge Registry
          </button>
        </div>
      ))}

      {guilds.length === 0 && (
        <div className="col-span-full py-32 text-center rounded-[3rem] border-2 border-dashed border-white/5 text-[var(--color-muted)] font-black uppercase tracking-[0.3em] text-xs">
          No Discord Nexus Links Located
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Guild Integration Sync"
        icon={Server}
        size="lg"
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-sm font-bold text-[var(--color-muted)]">Cancel</button>
            <button 
              onClick={handleSave} 
              disabled={isSaving}
              className="px-10 py-3.5 rounded-2xl bg-[var(--color-accent)] text-white text-sm font-black shadow-2xl shadow-[var(--color-accent)]/20 disabled:opacity-50 flex items-center gap-3 hover:scale-[1.02] active:scale-95 transition-all"
            >
              {isSaving && <Loader2 size={18} className="animate-spin" />}
              Commit Logic Sync
            </button>
          </>
        }
      >
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/10 text-[10px] font-black text-red-400 uppercase tracking-widest flex items-center gap-3">
            <Shield size={16} />
            Direct Logic Override - Schema Validation Required
          </div>
          <textarea
            value={configText}
            onChange={(e) => setConfigText(e.target.value)}
            className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-5 text-[11px] font-mono min-h-[350px] text-white outline-none focus:border-[var(--color-accent)] transition-all custom-scrollbar"
            spellCheck={false}
          />
        </div>
      </Modal>
    </div>
  );
}
