"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, XCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

let toastFn: (type: ToastType, message: string) => void;

/**
 * Global function to trigger a toast from anywhere.
 */
export const toast = (type: ToastType, message: string) => {
  if (toastFn) toastFn(type, message);
};

export default function Toaster() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    toastFn = (type, message) => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, type, message }]);
      
      // Auto-remove after 5 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    };
  }, []);

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const icons = {
    success: <CheckCircle2 className="text-emerald-400" size={18} />,
    error: <XCircle className="text-red-400" size={18} />,
    info: <Info className="text-blue-400" size={18} />,
    warning: <AlertCircle className="text-amber-400" size={18} />,
  };

  return (
    <div className="fixed bottom-6 right-6 z-[200] flex flex-col gap-3 pointer-events-none">
      {toasts.map((t) => (
        <div 
          key={t.id}
          className={cn(
            "pointer-events-auto flex items-center gap-4 px-6 py-4 rounded-2xl border backdrop-blur-xl shadow-2xl animate-in slide-in-from-right-10 duration-500",
            t.type === "success" && "bg-emerald-500/10 border-emerald-500/20",
            t.type === "error" && "bg-red-500/10 border-red-500/20",
            t.type === "info" && "bg-blue-500/10 border-blue-500/20",
            t.type === "warning" && "bg-amber-500/10 border-amber-500/20"
          )}
        >
          {icons[t.type]}
          <p className="text-sm font-bold text-white tracking-tight">{t.message}</p>
          <button 
            onClick={() => removeToast(t.id)}
            className="p-1 hover:bg-white/10 rounded-lg transition-colors text-[var(--color-muted)] hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
