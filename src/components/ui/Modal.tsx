"use client";

import { X, LucideIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg" | "xl" | "full";
}

export default function Modal({ 
  isOpen, 
  onClose, 
  title, 
  icon: Icon,
  children, 
  footer, 
  className,
  size = "md"
}: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
    full: "max-w-[95vw] h-[90vh]"
  };

  return (
    <div 
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-[8px] animate-in fade-in duration-300"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
      ref={overlayRef}
    >
      <div 
        className={cn(
          "bg-[var(--color-surface)] border border-white/10 rounded-[2rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] w-full flex flex-col overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300",
          sizeClasses[size],
          className
        )}
        style={{
          background: "linear-gradient(135deg, var(--color-surface) 0%, #111 100%)",
        }}
      >
        {/* Decorative background glow */}
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[var(--color-accent)] to-transparent opacity-50" />

        {/* Header */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-white/5 relative bg-white/[0.02]">
          <div className="flex items-center gap-4">
            {Icon && (
              <div className="w-10 h-10 rounded-2xl bg-[var(--color-accent)]/10 flex items-center justify-center border border-[var(--color-accent)]/20 shadow-[0_0_20px_var(--color-accent-transparent)]">
                <Icon size={20} className="text-[var(--color-accent)]" />
              </div>
            )}
            <div>
              <h3 className="text-xl font-black text-white tracking-tight">{title}</h3>
              <div className="h-0.5 w-8 bg-[var(--color-accent)] rounded-full mt-1 opacity-50" />
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-3 rounded-2xl bg-white/5 hover:bg-white/10 text-[var(--color-muted)] hover:text-white transition-all transform active:scale-90"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 px-8 py-8 overflow-y-auto custom-scrollbar relative">
           {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="px-8 py-6 bg-black/40 border-t border-white/5 flex items-center justify-end gap-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
