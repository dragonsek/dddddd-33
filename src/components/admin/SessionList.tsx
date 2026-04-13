"use client";

import { useState } from "react";
import { LogOut, Monitor, Activity, ShieldAlert } from "lucide-react";
import { api, Session } from "@/lib/api";
import { formatDateShort } from "@/lib/utils";
import { toast } from "@/components/ui/Toaster";

export default function SessionList({ initialSessions }: { initialSessions: Session[] }) {
  const [sessions, setSessions] = useState(initialSessions);

  const handleTerminate = async (id: number) => {
    if (!confirm("Terminate this session? The user will be instantly logged out.")) return;
    try {
      await api.sessions.terminate(id);
      setSessions(prev => prev.filter(s => s.id !== id));
      toast("success", "Active session terminated");
    } catch (err) { toast("error", "Termination failed"); }
  };

  return (
    <div className="space-y-8 animate-fade-in relative z-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Live Matrix</h2>
          <p className="text-[10px] font-bold text-[var(--color-muted)] uppercase tracking-widest mt-1">Real-time session monitoring and kill-switches</p>
        </div>
        <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/10 px-4 py-2 rounded-2xl">
           <Activity size={14} className="text-emerald-400 animate-pulse" />
           <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">{sessions.length} Active Links</span>
        </div>
      </div>

      <div className="rounded-[2.5rem] overflow-hidden border border-white/5 bg-[var(--color-surface)] shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/[0.02] text-[var(--color-muted)] border-b border-white/5 text-[10px] uppercase font-black tracking-widest">
              <tr>
                <th className="px-8 py-6">Linked Operator</th>
                <th className="px-8 py-6">Identity Token</th>
                <th className="px-8 py-6">Vector (IP)</th>
                <th className="px-8 py-6">TTL / Expiry</th>
                <th className="px-8 py-6 text-right">Emergency Stop</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {sessions.map((s) => (
                <tr key={s.id} className="transition-colors hover:bg-white/[0.01] group">
                  <td className="px-8 py-6">
                     <div className="flex items-center gap-3">
                       <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center border border-white/5 shadow-inner">
                         <Monitor size={18} className="text-[var(--color-accent)]" />
                       </div>
                       <div className="flex flex-col">
                          <span className="font-black text-white uppercase tracking-tight text-xs leading-tight">{s.discord_username || "Anonymous Unit"}</span>
                          <span className="text-[10px] text-[var(--color-muted)] font-black uppercase tracking-widest flex items-center gap-1 mt-1">
                             <div className="w-1 h-1 rounded-full bg-emerald-500" /> Live Connection
                          </span>
                       </div>
                     </div>
                  </td>
                  <td className="px-8 py-6 italic">
                    <span className="font-mono text-xs text-[var(--color-muted)]/60 bg-black/40 px-3 py-1.5 rounded-xl border border-white/5">
                      {s.license_key || "Web Interface Auth"}
                    </span>
                  </td>
                  <td className="px-8 py-6 font-mono text-white text-xs">{s.ip || "0.0.0.0"}</td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                       <span className="text-white font-bold text-xs">{formatDateShort(s.expires_at)}</span>
                       <span className="text-[9px] text-[var(--color-muted)] uppercase tracking-widest">Calculated Lifetime</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <button 
                      onClick={() => handleTerminate(s.id)}
                      className="p-3.5 rounded-2xl bg-red-500/5 text-red-400 hover:bg-red-500/20 transition-all border border-red-500/10 shadow-lg opacity-0 group-hover:opacity-100"
                      title="Terminate Session"
                    >
                      <LogOut size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sessions.length === 0 && (
             <div className="px-8 py-32 text-center">
                <ShieldAlert size={48} className="mx-auto text-[var(--color-muted)] opacity-20 mb-4" />
                <p className="text-[var(--color-muted)] font-black uppercase tracking-widest text-xs">No Active Data-Streams Discovered</p>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
