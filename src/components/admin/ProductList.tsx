"use client";

import { useState } from "react";
import { Package, Plus, Edit2, Trash2, Archive, RotateCcw, Loader2, Link as LinkIcon, ShieldCheck, Gamepad2 } from "lucide-react";
import { api, Product } from "@/lib/api";
import { detectionColor, formatDateShort, cn } from "@/lib/utils";
import Modal from "@/components/ui/Modal";
import { toast } from "@/components/ui/Toaster";
import { useRouter } from "next/navigation";

export default function ProductList({ initialProducts }: { initialProducts: Product[] }) {
  const router = useRouter(); 
  const [products, setProducts] = useState(initialProducts);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showArchived, setShowArchived] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    version: "1.0.0",
    description: "",
    detection_status: "undetected",
    is_active: true,
    type: "exe" as const,
  });

  const openEdit = (p: Product) => {
    setEditingProduct(p);
    setFormData({
      name: p.name,
      slug: p.slug,
      version: p.version || "1.0.0",
      description: p.description || "",
      detection_status: p.detection_status,
      is_active: p.is_active,
      type: p.type || "exe",
    });
    setIsModalOpen(true);
  };

  const openCreate = () => {
    setEditingProduct(null);
    setFormData({
      name: "",
      slug: "",
      version: "1.0.0",
      description: "",
      detection_status: "undetected",
      is_active: true,
      type: "exe",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.slug) {
      toast("error", "Name and Slug are required");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingProduct) {
        await api.products.update(editingProduct.id, formData);
        toast("success", "Product updated successfully");
        setProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...p, ...formData } as Product : p));
      } else {
        const res = await api.products.create(formData);
        toast("success", "Product created successfully");
        setProducts(prev => [...prev, res.data as Product]);
      }
      setIsModalOpen(false);
    } catch (err) {
      toast("error", "Failed to save product: " + (err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleArchive = async (id: number) => {
    if (!confirm("Move this product to archive?")) return;
    try {
      await api.products.update(id, { archived_at: new Date().toISOString(), is_active: false });
      setProducts(prev => prev.map(p => p.id === id ? { ...p, is_active: false, archived_at: new Date().toISOString() } as any : p));
      toast("info", "Product archived successfully");
    } catch (err) { toast("error", "Archive failed"); }
  };

  const filteredProducts = products.filter(p => showArchived ? !!(p as any).archived_at : !(p as any).archived_at);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <h2 className="text-2xl font-black text-white tracking-tighter">
            {showArchived ? "Archived Assets" : "Core Products"}
          </h2>
          <button 
            onClick={() => setShowArchived(!showArchived)}
            className="text-[10px] font-black uppercase tracking-[0.2em] px-5 py-2 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 transition-all text-[var(--color-muted)]"
          >
            {showArchived ? "Active Fleet" : "Access Trash"}
          </button>
        </div>
        {!showArchived && (
          <button
            onClick={openCreate}
            className="flex items-center gap-3 px-8 py-3.5 rounded-2xl text-sm font-black tracking-tight transition-all hover:scale-[1.02] active:scale-[0.98] shadow-2xl shadow-[var(--color-accent)]/20"
            style={{ background: "linear-gradient(135deg, var(--color-accent) 0%, var(--color-accent-2) 100%)", color: "white" }}>
            <Plus size={18} />
            Initialize Product
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredProducts.map((p) => (
          <div key={p.id} className="group relative rounded-[2.5rem] p-8 transition-all hover:translate-y-[-4px] border border-white/5 bg-[var(--color-surface)] shadow-2xl overflow-hidden">
            {/* Background Glow */}
            <div className={`absolute top-0 right-0 w-32 h-32 blur-[80px] opacity-20 -z-10 transition-colors ${p.detection_status === 'detected' ? 'bg-red-500' : 'bg-[var(--color-accent)]'}`} />

            <div className="flex items-start justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border border-white/5 shadow-inner bg-white/5">
                  <Package size={28} className="text-[var(--color-accent)]" />
                </div>
                <div>
                  <h3 className="font-black text-lg text-white leading-tight tracking-tight uppercase">{p.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                     <span className="text-[10px] font-black uppercase tracking-widest text-[var(--color-muted)]">{p.slug}</span>
                     <span className="w-1 h-1 rounded-full bg-white/20" />
                     <span className="text-[10px] font-black uppercase tracking-widest text-[var(--color-accent)]">v{p.version}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-8">
               <div className="flex items-center justify-between p-4 rounded-2xl bg-black/20 border border-white/5">
                  <span className="text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest flex items-center gap-2">
                    <ShieldCheck size={12}/> Security Status
                  </span>
                  <span className={cn("text-xs font-black uppercase tracking-tight", detectionColor(p.detection_status))}>
                    {p.detection_status}
                  </span>
               </div>
               <div className="flex items-center justify-between p-4 rounded-2xl bg-black/20 border border-white/5">
                  <span className="text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest flex items-center gap-2">
                    <Gamepad2 size={12}/> Integration
                  </span>
                  <span className="text-xs font-black text-white uppercase tracking-tight">
                    {p.type.toUpperCase()}
                  </span>
               </div>
            </div>

            <div className="flex gap-3 pt-6 border-t border-white/5">
              {(p as any).archived_at ? (
                <button onClick={() => toast("info", "Feature coming soon")} className="flex-1 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 transition-all">
                  <RotateCcw size={14} /> Restore Unit
                </button>
              ) : (
                <>
                  <button onClick={() => openEdit(p)} className="flex-1 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 transition-all border border-white/5">
                    <Edit2 size={14} /> Configure
                  </button>
                  <button onClick={() => handleArchive(p.id)} className="p-3.5 rounded-2xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all border border-red-500/10">
                    <Trash2 size={18} />
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {filteredProducts.length === 0 && (
          <div className="col-span-full py-32 text-center border-2 border-dashed border-white/5 rounded-[3rem]">
            <p className="text-[var(--color-muted)] font-black uppercase tracking-[0.3em] text-xs">No Deployment Units Found</p>
          </div>
        )}
      </div>

      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingProduct ? "Product Configuration" : "Initialize New Unit"}
        icon={Package}
        size="lg"
        footer={
          <>
            <button onClick={() => setIsModalOpen(false)} className="px-6 py-2 text-sm font-medium text-[var(--color-muted)] hover:text-white">Cancel</button>
            <button 
              onClick={handleSubmit} 
              disabled={isSubmitting}
              className="px-10 py-3.5 rounded-2xl bg-[var(--color-accent)] text-white text-sm font-black shadow-2xl shadow-[var(--color-accent)]/30 hover:scale-[1.02] active:scale-0.95 transition-all disabled:opacity-50 flex items-center gap-3"
            >
              {isSubmitting && <Loader2 size={18} className="animate-spin" />}
              {editingProduct ? "Commit Sync" : "Launch Product"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
           <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Unit Name</label>
                <input 
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white outline-none focus:border-[var(--color-accent)] transition-all"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g. Call of Duty: Warzone"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Unique Slug</label>
                  <input 
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white font-mono"
                    value={formData.slug}
                    onChange={e => setFormData({...formData, slug: e.target.value})}
                    placeholder="cod-warzone"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Version</label>
                  <input 
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white font-mono"
                    value={formData.version}
                    onChange={e => setFormData({...formData, version: e.target.value})}
                    placeholder="1.0.0"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Integration Mode</label>
                <div className="grid grid-cols-3 gap-3">
                   {["exe", "dll", "other"].map((t) => (
                     <button
                        key={t}
                        onClick={() => setFormData({...formData, type: t as any})}
                        className={cn(
                          "py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all",
                          formData.type === t ? "bg-[var(--color-accent)]/20 border-[var(--color-accent)] text-[var(--color-accent)]" : "bg-white/5 border-white/5 text-[var(--color-muted)]"
                        )}
                     >
                       {t}
                     </button>
                   ))}
                </div>
              </div>
           </div>

           <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Security status</label>
                <select 
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white appearance-none outline-none focus:border-[var(--color-accent)]"
                  value={formData.detection_status}
                  onChange={e => setFormData({...formData, detection_status: e.target.value as any})}
                >
                  <option value="undetected">Undetected</option>
                  <option value="detected">Detected</option>
                  <option value="updating">Updating</option>
                  <option value="unknown">Unknown</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest mb-3">Unit Summary / Changelog</label>
                <textarea 
                  className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-sm text-white min-h-[120px] outline-none focus:border-[var(--color-accent)] transition-all"
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  placeholder="Describe the product and its current state..."
                />
              </div>
              <div className="p-5 rounded-2xl bg-white/5 border border-white/5 flex items-center justify-between">
                <span className="text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest">Publically Visible</span>
                <button 
                  type="button"
                  onClick={() => setFormData({...formData, is_active: !formData.is_active})}
                  className={`w-12 h-6 rounded-full transition-all relative border border-white/5 ${formData.is_active ? 'bg-[var(--color-accent)]' : 'bg-white/5'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-md ${formData.is_active ? 'left-[calc(100%-1.25rem)]' : 'left-1'}`} />
                </button>
              </div>
           </div>
        </div>
      </Modal>
    </div>
  );
}
