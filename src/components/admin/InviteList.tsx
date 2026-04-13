"use client";

import { useState } from "react";
import { Ticket, Trash2, Plus, CheckCircle2, Copy, ShieldCheck } from "lucide-react";
import { api, Invite, Product } from "@/lib/api";
import { formatDateShort, cn } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";

export default function InviteList({ initialInvites, allProducts }: { initialInvites: Invite[], allProducts: Product[] }) {
  const [invites, setInvites] = useState(initialInvites);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    product_id: allProducts[0]?.id || 0,
    amount: 1, // How many uses? Or multiple codes?
  });

  const handleRevoke = async (code: string) => {
    if (!confirm("Are you sure you want to revoke this invite?")) return;
    try {
      await api.invites.revoke(code);
      setInvites(prev => prev.map(i => i.code === code ? { ...i, is_revoked: true } : i));
      toast("info", "Authentication code revoked");
    } catch (err) { toast("error", "Action failed"); }
  };

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const res = await api.invites.create({ product_id: formData.product_id });
      const newInvite = res.data as Invite;
      setInvites(prev => [newInvite, ...prev]);
      setGeneratedCode(newInvite.code);
      toast("success", "Authentication code generated");
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in relative z-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Auth Provisioning</h2>
          <p className="text-[10px] font-bold text-[var(--color-muted)] uppercase tracking-widest mt-1">Manage single-use authentication tokens</p>
        </div>
        <button
          onClick={() => {
            setGeneratedCode(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-3 px-8 py-3.5 rounded-2xl text-sm font-black transition-all hover:scale-[1.02] active:scale-[0.98] shadow-2xl shadow-[var(--color-accent)]/20 text-white"
          style={{ background: "linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-2) 100%)" }}>
          <Plus size={18} />
          Forge Access Token
        </button>
      </div>

      <div className="rounded-[2.5rem] overflow-hidden border border-white/5 bg-[var(--color-surface)] shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/[0.02] text-[var(--color-muted)] border-b border-white/5 text-[10px] uppercase font-black tracking-widest">
              <tr>
                <th className="px-8 py-6">Unique Token</th>
                <th className="px-8 py-6">Identity Origin</th>
                <th className="px-8 py-6">Security Target</th>
                <th className="px-8 py-6 text-right">Provisioning Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {invites.map((i) => (
                <tr key={i.id} className="transition-colors hover:bg-white/[0.01] group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                       <span className="font-mono font-black text-[var(--color-accent-2)] text-base tracking-tighter select-all">
                        {i.code}
                       </span>
                       <button onClick={() => { navigator.clipboard.writeText(i.code); toast("info", "Copied to clipboard"); }} className="p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                         <Copy size={12} className="text-[var(--color-muted)]" />
                       </button>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-white font-bold text-xs uppercase tracking-tight">
                    {i.creator_name || "Nexus Core"}
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col">
                      <span className="font-black text-white tracking-tighter uppercase text-xs">{i.product_name || "Omni-Access"}</span>
                      <span className="text-[9px] text-[var(--color-muted)] font-black uppercase tracking-[0.15em] mt-0.5">{i.sub_type_name || "Default Provision"}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-4">
                      {i.is_revoked ? (
                        <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase bg-red-500/10 text-red-500 border border-red-500/20">Voided</span>
                      ) : i.used_at ? (
                        <div className="flex flex-col items-end">
                           <span className="text-emerald-400 font-black text-[10px] uppercase">Redeemed</span>
                           <span className="text-[9px] text-[var(--color-muted)]">{formatDateShort(i.used_at)}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-4">
                           <span className="px-3 py-1 rounded-lg text-[9px] font-black uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">Active</span>
                           <button 
                            onClick={() => handleRevoke(i.code)}
                            className="p-3 rounded-2xl bg-red-500/5 text-red-400 hover:bg-red-500/20 transition-all border border-red-500/10 shadow-sm opacity-0 group-hover:opacity-100"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {invites.length === 0 && (
            <div className="px-8 py-32 text-center">
               <Ticket size={48} className="mx-auto text-[var(--color-muted)] opacity-20 mb-4" />
               <p className="text-[var(--color-muted)] font-black uppercase tracking-widest text-xs">No Provisions Registered</p>
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Access Provisioning"
        icon={Ticket}
        footer={
           generatedCode ? (
             <button onClick={() => { navigator.clipboard.writeText(generatedCode); toast("success", "Provision Copied"); }} className="px-10 py-3.5 rounded-2xl bg-white/5 text-white text-sm font-black flex items-center gap-3 hover:bg-white/10 transition-all">
                <Copy size={18} /> Copy Provision Token
             </button>
           ) : (
             <>
               <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-sm font-medium text-[var(--color-muted)]">Cancel</button>
                <button onClick={handleCreate} disabled={isSubmitting} className="px-10 py-3.5 rounded-2xl bg-[var(--color-accent)] text-white text-sm font-black shadow-2xl shadow-[var(--color-accent)]/20 hover:scale-[1.02] active:scale-95 transition-all">
                  Initialize Token
                </button>
             </>
           )
        }
      >
        <div className="space-y-8">
           {generatedCode ? (
             <div className="p-8 rounded-[2rem] bg-emerald-500/5 border border-emerald-500/10 text-center animate-in zoom-in-95 duration-500">
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
                   <ShieldCheck size={32} className="text-emerald-400" />
                </div>
                <h3 className="text-xl font-black text-white mb-2">Token Securely Minted</h3>
                <p className="text-xs text-[var(--color-muted)] mb-6">Distribute this token to the end user for system entitlement.</p>
                <div className="bg-black/60 rounded-2xl p-6 border border-white/5 font-mono text-xl text-emerald-400 font-black tracking-widest select-all uppercase">
                   {generatedCode}
                </div>
             </div>
           ) : (
             <div className="space-y-6">
                <div>
                  <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-4">Entitled Resource</label>
                  <div className="grid grid-cols-1 gap-3">
                     {allProducts.map(p => (
                       <button
                          key={p.id}
                          onClick={() => setFormData({...formData, product_id: p.id})}
                          className={cn(
                            "flex items-center justify-between px-6 py-4 rounded-2xl border transition-all text-left",
                            formData.product_id === p.id ? "bg-[var(--color-accent)]/10 border-[var(--color-accent)] shadow-[0_0_20px_var(--color-accent-transparent)]" : "bg-white/5 border-white/5 hover:bg-white/10"
                          )}
                       >
                          <div className="flex flex-col">
                             <span className={cn("text-xs font-black uppercase italic tracking-tight", formData.product_id === p.id ? "text-white" : "text-[var(--color-muted)]")}>{p.name}</span>
                             <span className="text-[9px] font-black uppercase text-[var(--color-muted)]/60 tracking-widest mt-0.5">{p.slug}</span>
                          </div>
                          {formData.product_id === p.id && <CheckCircle2 size={16} className="text-[var(--color-accent)]" />}
                       </button>
                     ))}
                  </div>
                </div>
             </div>
           )}
        </div>
      </Modal>
    </div>
  );
}
