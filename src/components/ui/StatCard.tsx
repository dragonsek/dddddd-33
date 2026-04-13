import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: LucideIcon;
  color?: string;
  delta?: string;
  className?: string;
}

export default function StatCard({ label, value, icon: Icon, color = "var(--color-accent)", delta, className }: StatCardProps) {
  return (
    <div
      className={cn("rounded-xl p-5 flex items-start gap-4 group transition-all duration-200 hover:scale-[1.02]", className)}
      style={{
        background: "var(--color-surface)",
        border: "1px solid var(--color-border)",
        boxShadow: "0 2px 12px rgba(0,0,0,0.3)",
      }}>
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200"
        style={{ background: `color-mix(in srgb, ${color} 15%, transparent)` }}>
        <Icon size={20} style={{ color }} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium mb-1 truncate" style={{ color: "var(--color-muted)" }}>{label}</p>
        <p className="text-2xl font-bold tabular-nums" style={{ color: "var(--color-text)" }}>
          {value?.toLocaleString() ?? "0"}
        </p>
        {delta && (
          <p className="text-xs mt-0.5" style={{ color: "var(--color-success)" }}>{delta}</p>
        )}
      </div>
    </div>
  );
}
