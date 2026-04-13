"use client";

import { useState } from "react";
import { Save, Loader2, Globe, Shield, MessageCircle, Megaphone } from "lucide-react";

import { api } from "@/lib/api";

export default function SettingsManager({ initialSettings }: { initialSettings: Record<string, string> }) {
  const [settings, setSettings] = useState(initialSettings);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);
    try {
      await api.settings.update(settings);
      setMessage({ type: 'success', text: 'Settings saved successfully.' });
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setMessage({ type: 'error', text: (err as Error).message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-4xl space-y-8 animate-fade-in pb-20">
      {message && (
        <div className={`p-4 rounded-xl border animate-in slide-in-from-top-4 duration-300 ${message.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-500'} text-sm font-medium`}>
          {message.text}
        </div>
      )}

      {/* General Settings */}
      <div className="p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-[var(--color-text)]">
          <Globe size={24} className="text-[var(--color-accent-2)]" />
          General Configuration
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-black text-[var(--color-muted)] uppercase tracking-wider">Site Name</label>
            <input 
              value={settings.site_name || ""} 
              onChange={e => setSettings({...settings, site_name: e.target.value})}
              className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm focus:border-[var(--color-accent)] outline-none transition-all text-[var(--color-text)]"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-black text-[var(--color-muted)] uppercase tracking-wider">Contact Email</label>
            <input 
              value={settings.contact_email || ""} 
              onChange={e => setSettings({...settings, contact_email: e.target.value})}
              className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm focus:border-[var(--color-accent)] outline-none transition-all text-[var(--color-text)]"
            />
          </div>
          <div className="col-span-full space-y-2">
            <label className="text-xs font-black text-[var(--color-muted)] uppercase tracking-wider">Site Description</label>
            <textarea 
              value={settings.site_description || ""} 
              onChange={e => setSettings({...settings, site_description: e.target.value})}
              className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm focus:border-[var(--color-accent)] outline-none transition-all min-h-[100px] text-[var(--color-text)]"
            />
          </div>
        </div>
      </div>

      {/* Security & Access */}
      <div className="p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-[var(--color-text)]">
          <Shield size={24} className="text-[var(--color-accent-2)]" />
          Security & Access
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[var(--color-text)]">Maintenance Mode</span>
              <span className="text-xs text-[var(--color-muted)]">Block access to the client panel</span>
            </div>
            <button 
              type="button"
              onClick={() => setSettings({...settings, maintenance_mode: settings.maintenance_mode === 'true' ? 'false' : 'true'})}
              className={`w-12 h-6 rounded-full transition-colors relative border border-white/5 ${settings.maintenance_mode === 'true' ? 'bg-red-500' : 'bg-white/5'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${settings.maintenance_mode === 'true' ? 'left-[calc(100%-1.25rem)]' : 'left-1'}`} />
            </button>
          </div>
          <div className="p-4 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[var(--color-text)]">New Registrations</span>
              <span className="text-xs text-[var(--color-muted)]">Allow users to sign up via Discord</span>
            </div>
            <button 
              type="button"
              onClick={() => setSettings({...settings, allow_new_registrations: settings.allow_new_registrations === 'true' ? 'false' : 'true'})}
              className={`w-12 h-6 rounded-full transition-colors relative border border-white/5 ${settings.allow_new_registrations === 'true' ? 'bg-emerald-500' : 'bg-white/5'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${settings.allow_new_registrations === 'true' ? 'left-[calc(100%-1.25rem)]' : 'left-1'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Socials */}
      <div className="p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-[var(--color-text)]">
          <MessageCircle size={24} className="text-[var(--color-accent-2)]" />
          External Links
        </h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-black text-[var(--color-muted)] uppercase tracking-wider">Discord Invite URL</label>
            <input 
              value={settings.discord_invite || ""} 
              onChange={e => setSettings({...settings, discord_invite: e.target.value})}
              className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm focus:border-[var(--color-accent)] outline-none transition-all text-[var(--color-text)]"
              placeholder="https://discord.gg/..."
            />
          </div>
        </div>
      </div>

      {/* Global Announcements */}
      <div className="p-8 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
        <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-[var(--color-text)]">
          <Megaphone size={24} className="text-[var(--color-accent-2)]" />
          Global Announcements
        </h3>
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-[var(--color-bg)] border border-[var(--color-border)] flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-sm font-bold text-[var(--color-text)]">Active Announcement</span>
              <span className="text-xs text-[var(--color-muted)]">Display a banner to all users</span>
            </div>
            <button 
              type="button"
              onClick={() => setSettings({...settings, announcement_active: settings.announcement_active === 'true' ? 'false' : 'true'})}
              className={`w-12 h-6 rounded-full transition-colors relative border border-white/5 ${settings.announcement_active === 'true' ? 'bg-amber-500' : 'bg-white/5'}`}
            >
              <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all shadow-sm ${settings.announcement_active === 'true' ? 'left-[calc(100%-1.25rem)]' : 'left-1'}`} />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest">Message Text</label>
              <input 
                value={settings.announcement_text || ""} 
                onChange={e => setSettings({...settings, announcement_text: e.target.value})}
                className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm text-[var(--color-text)]"
                placeholder="Maintenance starting at 10 PM..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-[var(--color-muted)] uppercase tracking-widest">Type / Color</label>
              <select 
                value={settings.announcement_type || "info"} 
                onChange={e => setSettings({...settings, announcement_type: e.target.value})}
                className="w-full bg-[var(--color-bg)] border border-[var(--color-border)] rounded-xl px-4 py-3 text-sm text-[var(--color-text)]"
              >
                <option value="info">Information (Blue)</option>
                <option value="success">Success (Green)</option>
                <option value="warning">Warning (Ambar)</option>
                <option value="error">Critical Alert (Red)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end sticky bottom-6 z-10">
        <button 
          type="submit"
          disabled={isSaving}
          className="flex items-center gap-3 px-10 py-4 rounded-2xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-2)] text-white font-black shadow-2xl shadow-[var(--color-accent)]/40 active:scale-95 transition-all disabled:opacity-50"
        >
          {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
          Save Implementation Configuration
        </button>
      </div>
    </form>
  );
}
