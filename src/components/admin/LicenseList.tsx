"use client";

import { useState } from "react";
import { Key, ShieldAlert, Cpu, Edit, Archive, RotateCcw, Plus, Trash2, CheckCircle, Copy } from "lucide-react";
import { api, License, Product } from "@/lib/api";
import { formatDateShort, statusColor, statusLabel } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";

export default function LicenseList({ initialLicenses, allProducts }: { initialLicenses: License[], allProducts: Product[] }) {
  const [licenses, setLicenses] = useState(initialLicenses);
  const [editingLicense, setEditingLicense] = useState<License | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  // Edit Form
  const [editForm, setEditForm] = useState({
    note: "",
    is_banned: false,
    ban_reason: "",
    expires_at: "",
  });

  // Create Form
  const [createForm, setCreateForm] = useState({
    product_id: allProducts[0]?.id || 0,
    amount: 1,
    note: "Admin Generated",
    duration_days: 30, // Default to 30 days
  });

  const [generatedKeys, setGeneratedKeys] = useState<string[]>([]);

  const openEdit = (l: License) => {
    setEditingLicense(l);
    setEditForm({
      note: l.note || "",
      is_banned: l.is_banned,
      ban_reason: l.ban_reason || "",
      expires_at: l.expires_at ? new Date(l.expires_at).toISOString().slice(0, 16) : "",
    });
    setIsEditModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingLicense) return;
    setIsSubmitting(true);
    try {
      await api.licenses.update(editingLicense.id, { 
        note: editForm.note,
        expires_at: editForm.expires_at || null,
        is_banned: editForm.is_banned,
        ban_reason: editForm.ban_reason
      });
      toast("success", "License updated successfully");
      setIsEditModalOpen(false);
      // Update local state instead of reload
      setLicenses(prev => prev.map(l => l.id === editingLicense.id ? { ...l, ...editForm } as any : l));
    } catch (err) {
      toast("error", (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGenerate = async () => {
    if (!createForm.product_id) {
      toast("error", "Please select a product");
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.licenses.generate({
        product_id: createForm.product_id,
        quantity: createForm.amount,
        note: createForm.note,
        duration_days: createForm.duration_days,
      });
      
      // Normalize response: backend returns object for 1 key, array for >1
      const rawData = res.data;
      const keyObjects = Array.isArray(rawData) ? rawData : [rawData];
      const newKeys = keyObjects.map((l: any) => l.key);
      
      setGeneratedKeys(newKeys);
      setLicenses(prev => [...keyObjects, ...prev]);
      toast("success", `${newKeys.length} license(s) forged`);
      // Don't close modal yet if we want to show keys
    } catch (err) {
      toast("error", "Generation failed: " + (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetHwid = async (id: number) => {
    try {
      await api.users.resetHwid(id); // Usually resetHwid is on user or license
      toast("success", "HWID reset successfully");
    } catch (err) { toast("error", "Reset failed"); }
  };

  const handleArchive = async (id: number) => {
    if (!confirm("Archive this license?")) return;
    try {
      await api.licenses.update(id, { archived_at: new Date().toISOString(), is_active: false });
      setLicenses(prev => prev.map(l => l.id === id ? { ...l, is_active: false, archived_at: new Date().toISOString() } as any : l));
      toast("info", "License moved to archive");
    } catch (err) { toast("error", "Archive failed"); }
  };

  const handleRestore = async (id: number) => {
    try {
      await api.licenses.update(id, { archived_at: null, is_active: true });
      setLicenses(prev => prev.map(l => l.id === id ? { ...l, is_active: true, archived_at: null } as any : l));
      toast("success", "License restored from graveyard");
    } catch (err) { toast("error", "Restore failed"); }
  };

  const copyKeys = () => {
    navigator.clipboard.writeText(generatedKeys.join("\n"));
    toast("info", "Keys copied to clipboard");
  };

  const filteredLicenses = licenses.filter(l => showArchived ? !!(l as any).archived_at : !(l as any).archived_at);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-black text-white tracking-tight">
             {showArchived ? "License Graveyard" : "Security Entitlements"}
          </h2>
          <button 
            onClick={() => setShowArchived(!showArchived)}
            className="text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-xl border border-white/10 hover:bg-white/5 transition-all active:scale-95 text-[var(--color-muted)]"
          >
            {showArchived ? "Return to Active" : "View Trash"}
          </button>
        </div>
        {!showArchived && (
          <button
            onClick={() => {
              setGeneratedKeys([]);
              setIsCreateModalOpen(true);
            }}
            className="flex items-center gap-3 px-8 py-3 rounded-2xl text-sm font-black tracking-tight transition-all hover:scale-[1.02] active:scale-[0.98] shadow-2xl shadow-[var(--color-accent)]/30 group"
            style={{ background: "linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-2) 100%)", color: "white" }}>
            <div className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center group-hover:rotate-90 transition-transform">
              <Plus size={16} />
            </div>
            Bulk Generate Keys
          </button>
        )}
      </div>

      <div className="rounded-[2rem] overflow-hidden border border-white/5 bg-[var(--color-surface)] shadow-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-white/[0.02] text-[var(--color-muted)] border-b border-white/5 text-[10px] uppercase font-black tracking-widest">
            <tr>
              <th className="px-8 py-6">Key Mapping</th>
              <th className="px-8 py-6">Entitled Product</th>
              <th className="px-8 py-6">Status / Reach</th>
              <th className="px-8 py-6 text-right">Operations</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredLicenses.map((l) => (
              <tr key={l.id} className="transition-colors hover:bg-white/[0.01] group">
                <td className="px-8 py-6">
                  <div className="flex flex-col">
                    <span className="font-mono text-white text-sm select-all tracking-tight">{l.key}</span>
                    <span className="text-[10px] text-[var(--color-muted)] uppercase font-bold mt-1">ID: #{l.id}</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center border border-white/5">
                      <Key size={14} className="text-[var(--color-accent)]" />
                    </div>
                    <div className="flex flex-col">
                       <span className="font-bold text-white">Product #{l.product_id}</span>
                       <span className="text-[10px] text-[var(--color-muted)] italic max-w-[150px] truncate">{l.note || "No notes"}</span>
                    </div>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase border ${statusColor(l)} bg-current/5 border-current/10 shadow-[0_0_15px_rgba(0,0,0,0.2)]`}>
                    {statusLabel(l)}
                  </span>
                </td>
                <td className="px-8 py-6 text-right">
                  <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                     {showArchived ? (
                       <button onClick={() => handleRestore(l.id)} className="p-3 rounded-2xl bg-white/5 hover:bg-[var(--color-accent)]/20 text-[var(--color-muted)] hover:text-[var(--color-accent)] transition-all shadow-sm">
                          <RotateCcw size={16} />
                       </button>
                     ) : (
                       <>
                         <button onClick={() => handleResetHwid(l.id)} className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-[var(--color-muted)] hover:text-white transition-all shadow-sm">
                          <Cpu size={16} />
                        </button>
                        <button onClick={() => openEdit(l)} className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-[var(--color-muted)] hover:text-white transition-all shadow-sm">
                          <Edit size={16} />
                        </button>
                        <button onClick={() => handleArchive(l.id)} className="p-3 rounded-2xl bg-red-500/5 text-red-400 hover:bg-red-500/20 transition-all shadow-sm">
                          <Trash2 size={16} />
                        </button>
                       </>
                     )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredLicenses.length === 0 && (
          <div className="px-8 py-24 text-center">
            <div className="inline-flex w-16 h-16 rounded-full bg-white/5 items-center justify-center mb-4">
              <Key size={32} className="text-[var(--color-muted)] opacity-20" />
            </div>
            <p className="text-[var(--color-muted)] text-sm font-medium tracking-tight">No cryptographic assets found in this segment.</p>
          </div>
        )}
      </div>

      {/* GENERATE MODAL */}
      <Modal 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)} 
        title="License Minting Factory"
        icon={Plus}
        size="lg"
        footer={
          generatedKeys.length > 0 ? (
            <button onClick={copyKeys} className="px-8 py-3 rounded-2xl bg-white/5 text-white text-sm font-black flex items-center gap-2 hover:bg-white/10 transition-all">
               <Copy size={16} /> Copy All Keys
            </button>
          ) : (
            <>
              <button onClick={() => setIsCreateModalOpen(false)} className="px-6 py-2 text-sm font-medium text-[var(--color-muted)]">Abord</button>
              <button onClick={handleGenerate} disabled={isSubmitting} className="px-10 py-3 rounded-2xl bg-[var(--color-accent)] text-white text-sm font-black shadow-2xl shadow-[var(--color-accent)]/40 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50">
                {isSubmitting ? "Minting..." : "Forge Keys"}
              </button>
            </>
          )
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Target Application</label>
                <select 
                  value={createForm.product_id}
                  onChange={e => setCreateForm({...createForm, product_id: parseInt(e.target.value)})}
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-[var(--color-text)] outline-none focus:border-[var(--color-accent)] transition-all appearance-none"
                >
                  <option value={0}>Select a Product</option>
                  {allProducts.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Batch Volume</label>
                    <input 
                      type="number"
                      min={1} max={100}
                      value={createForm.amount}
                      onChange={e => setCreateForm({...createForm, amount: parseInt(e.target.value)})}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-[var(--color-accent)] transition-all font-mono"
                    />
                 </div>
                 <div>
                    <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Time Entitlement (Days)</label>
                    <input 
                      type="number"
                      min={1}
                      value={createForm.duration_days}
                      onChange={e => setCreateForm({...createForm, duration_days: parseInt(e.target.value)})}
                      className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-[var(--color-accent)] transition-all font-mono"
                      placeholder="30"
                    />
                 </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Internal Identifier / Note</label>
                <input 
                  value={createForm.note}
                  onChange={e => setCreateForm({...createForm, note: e.target.value})}
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-[var(--color-accent)] transition-all"
                  placeholder="e.g. Easter Event Batch"
                />
              </div>
           </div>

           <div className="rounded-3xl bg-black/60 border border-white/5 p-6 flex flex-col items-center justify-center text-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--color-accent)]/10 to-transparent pointer-events-none" />
              
              {generatedKeys.length > 0 ? (
                <div className="w-full h-full flex flex-col">
                   <div className="flex items-center justify-between mb-4">
                      <span className="text-[10px] font-black uppercase text-emerald-400 flex items-center gap-2">
                        <CheckCircle size={12}/> Success
                      </span>
                      <span className="text-[10px] font-black uppercase text-[var(--color-muted)]">{generatedKeys.length} Keys Forge-Generated</span>
                   </div>
                   <div className="flex-1 bg-black/40 rounded-2xl p-4 overflow-y-auto font-mono text-xs text-emerald-400 select-all border border-emerald-500/10 custom-scrollbar">
                      {generatedKeys.map((k, i) => (
                        <div key={i} className="mb-1">{k}</div>
                      ))}
                   </div>
                </div>
              ) : (
                <>
                  <Key size={48} className="text-[var(--color-accent)] mb-6 opacity-30 animate-pulse" />
                  <h4 className="text-white font-bold mb-2">Ready for Minting</h4>
                  <p className="text-xs text-[var(--color-muted)] max-w-[200px]">Adjust parameters and click forge to generate cryptographic license tokens.</p>
                </>
              )}
           </div>
        </div>
      </Modal>

      {/* EDIT MODAL */}
      <Modal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        title="Override Authentication Data"
        icon={Edit}
        footer={
          <>
            <button onClick={() => setIsEditModalOpen(false)} className="px-6 py-2 text-sm font-medium text-[var(--color-muted)]">Cancel</button>
            <button onClick={handleSave} disabled={isSubmitting} className="px-10 py-3 rounded-2xl bg-[var(--color-accent)] text-white text-sm font-black shadow-2xl shadow-[var(--color-accent)]/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50">
              Commit Changes
            </button>
          </>
        }
      >
        <div className="space-y-6">
           <div>
            <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Internal Audit Note</label>
            <textarea 
              value={editForm.note} 
              onChange={e => setEditForm({...editForm, note: e.target.value})}
              className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm min-h-[100px] text-white outline-none focus:border-[var(--color-accent)] transition-all"
              placeholder="Record reason for modification..."
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Hard Expiry Timestamp</label>
            <input 
              type="datetime-local"
              value={editForm.expires_at} 
              onChange={e => setEditForm({...editForm, expires_at: e.target.value})}
              className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-[var(--color-accent)] transition-all font-mono"
            />
          </div>
          <div className="p-6 rounded-[2rem] bg-red-500/5 border border-red-500/10 flex items-center justify-between group hover:bg-red-500/10 transition-all">
            <div className="flex flex-col">
              <span className="text-sm font-black text-red-500 uppercase tracking-tight flex items-center gap-2">
                 <ShieldAlert size={14} /> Critical: Access Ban
              </span>
              <span className="text-[10px] text-red-400/60 font-medium">Banning will void the license immediately.</span>
            </div>
            <button 
              type="button"
              onClick={() => setEditForm({...editForm, is_banned: !editForm.is_banned})}
              className={`w-14 h-7 rounded-full transition-all relative border border-white/5 shadow-inner ${editForm.is_banned ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]' : 'bg-white/5'}`}
            >
              <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow-md ${editForm.is_banned ? 'left-[calc(100%-1.5rem)]' : 'left-1'}`} />
            </button>
          </div>
          {editForm.is_banned && (
            <div className="animate-in slide-in-from-top-4 duration-300">
              <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Ban Reason / Public Context</label>
              <input 
                value={editForm.ban_reason} 
                onChange={e => setEditForm({...editForm, ban_reason: e.target.value})}
                className="w-full bg-black/40 border border-red-500/20 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-red-500 transition-all"
                placeholder="Violation of terms, chargeback, etc..."
              />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
