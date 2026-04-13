import { api } from "@/lib/api";
import { AlertCircle, CheckCircle, Info, XCircle } from "lucide-react";

export default async function Announcement() {
  try {
    const { data: settings } = await api.settings.get();
    
    if (settings.announcement_active !== 'true') return null;

    const type = settings.announcement_type || 'info';
    const text = settings.announcement_text || '';

    const styles = {
      info:    'bg-blue-500/10 border-blue-500/20 text-blue-400',
      success: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      warning: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
      error:   'bg-red-500/20 border-red-500/30 text-red-400'
    }[type as keyof typeof styles] || styles.info;

    const Icon = {
      info:    Info,
      success: CheckCircle,
      warning: AlertCircle,
      error:   XCircle
    }[type as keyof typeof Icon] || Info;

    return (
      <div className={`w-full border-b backdrop-blur-md sticky top-0 z-[60] transition-all ${styles}`}>
        <div className="max-w-7xl mx-auto px-6 py-2.5 flex items-center justify-center gap-3">
          <Icon size={16} className="shrink-0" />
          <span className="text-xs font-black uppercase tracking-wider text-center">{text}</span>
        </div>
      </div>
    );
  } catch (e) {
    return null;
  }
}
