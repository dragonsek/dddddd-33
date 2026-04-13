"use client";

import { useState } from "react";
import { Users as UsersIcon, ShieldAlert, ShieldCheck, Cpu, Edit, User as UserIcon, Trash2, ShieldX } from "lucide-react";
import Image from "next/image";
import { api, User } from "@/lib/api";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";

export default function UserList({ initialUsers }: { initialUsers: User[] }) {
  const [users, setUsers] = useState(initialUsers);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    role: "user",
    is_banned: false,
    ban_reason: "",
  });

  const openEdit = (u: User) => {
    setEditingUser(u);
    setFormData({
      role: (u as any).role || "user",
      is_banned: u.is_banned,
      ban_reason: u.ban_reason || "",
    });
    setIsModalOpen(true);
  };

  const handleSave = async () => {
    if (!editingUser) return;
    setIsSubmitting(true);
    try {
      await api.users.update(editingUser.id, { role: formData.role });
      if (formData.is_banned && !editingUser.is_banned) {
        await api.users.ban(editingUser.id, formData.ban_reason);
      } else if (!formData.is_banned && editingUser.is_banned) {
        await api.users.unban(editingUser.id);
      }
      
      setUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...formData } : u));
      toast("success", `User ${editingUser.discord_username} updated`);
      setIsModalOpen(false);
    } catch (err) {
      toast("error", "Action failed: " + (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetHwid = async (id: number) => {
    try {
      await api.users.resetHwid(id);
      toast("success", "User HWID cleared");
    } catch (err) { toast("error", "HWID reset failed"); }
  };

  return (
    <div className="space-y-8 animate-fade-in relative z-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tighter uppercase">Identity Registry</h2>
          <p className="text-[10px] font-bold text-[var(--color-muted)] uppercase tracking-widest mt-1">Manage global user accounts and privileges</p>
        </div>
      </div>

      <div className="rounded-[2.5rem] overflow-hidden border border-white/5 bg-[var(--color-surface)] shadow-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-white/[0.02] text-[var(--color-muted)] border-b border-white/5 text-[10px] uppercase font-black tracking-widest">
              <tr>
                <th className="px-8 py-6">Operator</th>
                <th className="px-8 py-6">Access Role</th>
                <th className="px-8 py-6">Security State</th>
                <th className="px-8 py-6 text-right">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id} className="transition-colors hover:bg-white/[0.01] group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      {u.discord_avatar ? (
                        <div className="relative">
                           <Image src={`https://cdn.discordapp.com/avatars/${u.discord_id}/${u.discord_avatar}.png`} 
                               alt={u.discord_username || "Avatar"} width={40} height={40} className="rounded-2xl border border-white/5 shadow-2xl" />
                           <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-[var(--color-surface)] ${u.is_banned ? 'bg-red-500' : 'bg-emerald-500'}`} />
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-2xl flex items-center justify-center bg-white/5 border border-white/5">
                          <UserIcon size={18} className="text-[var(--color-muted)]" />
                        </div>
                      )}
                      <div className="flex flex-col">
                        <span className="font-black text-white uppercase tracking-tight text-sm leading-tight">{u.discord_username || "Unknown Unit"}</span>
                        <span className="text-[10px] font-mono text-[var(--color-muted)] tracking-tighter">{u.discord_id || "No Discord Link"}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`px-3 py-1.5 rounded-xl text-[9px] font-black uppercase border tracking-widest
                      ${(u as any).role === 'admin' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20 shadow-[0_0_15px_rgba(168,85,247,0.15)]' : 'bg-blue-500/10 text-blue-400 border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.15)]'}`}>
                      {(u as any).role || 'user'}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    {u.is_banned ? (
                      <span className="text-red-400 font-black uppercase text-[10px] flex items-center gap-2">
                        <ShieldX size={14}/> Terminal Restriction
                      </span>
                    ) : (
                      <span className="text-emerald-400 font-black uppercase text-[10px] flex items-center gap-2">
                        <ShieldCheck size={14}/> Active / Cleared
                      </span>
                    )}
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleResetHwid(u.id)} className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-[var(--color-muted)] hover:text-white transition-all shadow-sm border border-white/5" title="Reset HWID">
                        <Cpu size={16} />
                      </button>
                      <button onClick={() => openEdit(u)} className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-[var(--color-muted)] hover:text-white transition-all shadow-sm border border-white/5" title="Edit User">
                        <Edit size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {users.length === 0 && (
             <div className="px-8 py-32 text-center">
                <UsersIcon size={48} className="mx-auto text-[var(--color-muted)] opacity-20 mb-4" />
                <p className="text-[var(--color-muted)] font-black uppercase tracking-widest text-xs">No Identities Found</p>
             </div>
          )}
        </div>
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Administrative Controls"
        icon={ShieldAlert}
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-sm font-medium text-[var(--color-muted)]">Cancel</button>
            <button onClick={handleSave} disabled={isSubmitting} className="px-10 py-3.5 rounded-2xl bg-[var(--color-accent)] text-white text-sm font-black shadow-2xl shadow-[var(--color-accent)]/20 hover:scale-[1.02] active:scale-95 transition-all">
              Commit Changes
            </button>
          </>
        }
      >
        <div className="space-y-8">
          <div>
            <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-4">Clearence Role Authority</label>
            <div className="grid grid-cols-2 gap-4">
               {["user", "staff", "admin", "reseller"].map((r) => (
                 <button
                    key={r}
                    onClick={() => setFormData({...formData, role: r})}
                    className={`px-6 py-4 rounded-2xl border transition-all text-[10px] font-black uppercase tracking-widest ${formData.role === r ? 'bg-[var(--color-accent)]/10 border-[var(--color-accent)] text-white' : 'bg-white/5 border-white/5 text-[var(--color-muted)] hover:bg-white/10'}`}
                 >
                   {r}
                 </button>
               ))}
            </div>
          </div>

          <div className="p-6 rounded-[2rem] bg-red-500/5 border border-red-500/10 flex items-center justify-between group hover:bg-red-500/10 transition-all">
            <div className="flex flex-col">
              <span className="text-sm font-black text-red-500 uppercase tracking-tight flex items-center gap-2">
                 <ShieldAlert size={14} /> Critical: Access Ban
              </span>
              <span className="text-[10px] text-red-400/60 font-medium tracking-tight">Revoke all system entitlements immediately.</span>
            </div>
            <button 
              type="button"
              onClick={() => setFormData({...formData, is_banned: !formData.is_banned})}
              className={`w-14 h-7 rounded-full transition-all relative border border-white/5 shadow-inner ${formData.is_banned ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.4)]' : 'bg-white/5'}`}
            >
              <div className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all shadow-md ${formData.is_banned ? 'left-[calc(100%-1.5rem)]' : 'left-1'}`} />
            </button>
          </div>

          {formData.is_banned && (
            <div className="animate-in slide-in-from-top-4 duration-300">
              <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Ban Reason / Historical Context</label>
              <textarea 
                value={formData.ban_reason} 
                onChange={e => setFormData({...formData, ban_reason: e.target.value})}
                className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm min-h-[120px] text-white outline-none focus:border-red-500 transition-all"
                placeholder="Violation details..."
              />
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
