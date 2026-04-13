import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "danger" | "outline";
}

export function Badge({ children, variant = "default", className, ...props }: BadgeProps) {
  const base = "inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border";
  
  const variants = {
    default: "bg-[var(--color-surface-2)] text-[var(--color-text)] border-[var(--color-border-2)]",
    success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    warning: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    danger: "bg-red-500/10 text-red-400 border-red-500/20",
    outline: "bg-transparent text-[var(--color-muted)] border-[var(--color-border)]",
  };

  return (
    <span className={cn(base, variants[variant], className)} {...props}>
      {children}
    </span>
  );
}
