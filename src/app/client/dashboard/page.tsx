import { clientApi } from "@/lib/api-server";
import { Snowflake, CheckCircle2, XCircle, ShieldCheck, Gamepad2, Download, RefreshCw } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [{ data: profile }, { data: subs }] = await Promise.all([
    clientApi.profile.get(),
    clientApi.subscriptions.list(),
  ]);

  return (
    <div className="space-y-8 animate-slide-up">
      
      {/* Welcome Banner */}
      <div className="glass-panel p-8">
        <h1 className="text-3xl font-bold mb-2">Welcome back.</h1>
        <p className="text-[var(--text-muted)] max-w-2xl">
          Manage your active subscriptions, control your hardware binding, and track your account security from your centralized client portal.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Subscriptions & Loader */}
        <div className="lg:col-span-2 space-y-8">
          
          <h2 className="text-xl font-bold flex items-center gap-2">
            <ShieldCheck className="text-[var(--accent)]" /> Your Subscriptions
          </h2>

          <div className="space-y-4">
            {subs?.map((s) => {
              const isDetected = s.product.detection_status === "detected";
              return (
                <div key={s.id} className="glass-panel p-6 relative overflow-hidden group">
                  {/* Background accent based on status */}
                  <div className={`absolute top-0 right-0 w-32 h-32 rounded-full blur-[80px] -z-10
                    ${s.is_frozen ? "bg-blue-500/30" : isDetected ? "bg-red-500/30" : "bg-emerald-500/20"}`} />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div>
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="text-xl font-bold">{s.product.name}</h3>
                        <span className="text-xs font-mono bg-[var(--surface-2)] px-2 py-0.5 rounded-md border border-[var(--border-2)] text-[var(--text-muted)] text-nowrap">
                          v{s.product.version}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm text-[var(--text-muted)]">
                        <span className="flex items-center gap-1.5">
                          {isDetected ? <XCircle size={14} className="text-red-400"/> : <CheckCircle2 size={14} className="text-emerald-400"/>}
                          <span className={isDetected ? "text-red-400" : "text-emerald-400"}>
                            {s.product.detection_status.toUpperCase()}
                          </span>
                        </span>
                        <span>•</span>
                        <span>
                          {s.expires_at ? `Exp: ${new Date(s.expires_at).toLocaleDateString()}` : "Lifetime"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
                      {s.is_frozen ? (
                        <button className="sub-panel px-4 py-2 text-sm font-medium flex items-center gap-2 hover:bg-white/5 transition-colors text-blue-400">
                          <Snowflake size={16} /> Unfreeze Time
                        </button>
                      ) : (
                        <button className="sub-panel px-4 py-2 text-sm font-medium flex items-center gap-2 hover:bg-white/5 transition-colors disabled:opacity-50"
                                disabled={!s.freeze_allowed}>
                          <Snowflake size={16} /> Freeze Time
                        </button>
                      )}
                      
                      <button className="bg-[var(--accent)] hover:bg-[var(--accent-2)] text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 shadow-[0_0_15px_var(--accent-2)_inset] disabled:opacity-50"
                              disabled={s.is_frozen || isDetected}>
                        <Download size={16} /> Download
                      </button>
                    </div>
                  </div>

                  {s.is_frozen && (
                    <div className="mt-4 pt-3 border-t border-[var(--border-1)] text-xs text-blue-400 flex items-center gap-1.5">
                      <Snowflake size={12} fill="currentColor" /> Subscription is currently frozen. Time is paused.
                    </div>
                  )}
                  {isDetected && !s.is_frozen && (
                    <div className="mt-4 pt-3 border-t border-[var(--border-1)] text-xs text-red-400 flex items-center gap-1.5">
                      <XCircle size={12} /> Product is detected. Use at your own risk, or freeze your subscription.
                    </div>
                  )}
                </div>
              );
            })}

            {(!subs || subs.length === 0) && (
              <div className="glass-panel p-12 text-center border-dashed">
                <p className="text-[var(--text-muted)]">You don't have any active subscriptions.</p>
                <Link href="http://localhost:3002/#products" className="inline-block mt-4 text-[var(--accent)] hover:underline">
                  Browse Store
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Profile & Security */}
        <div className="space-y-8">
          
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Gamepad2 className="text-[var(--accent)]" /> Account Security
          </h2>

          <div className="glass-panel p-6">
            <h3 className="font-semibold mb-4 text-sm text-[var(--text-muted)] uppercase tracking-wider">Hardware Identity (HWID)</h3>
            <div className="sub-panel p-4 mb-4">
              <div className="font-mono text-xs text-[var(--text-muted)] break-all">
                {profile?.hwid || "Not bound yet. Will bind on first loader launch."}
              </div>
            </div>
            <button className="w-full text-sm font-medium text-[var(--text-main)] sub-panel px-4 py-2.5 flex items-center justify-center gap-2 hover:border-[var(--text-muted)] transition-colors disabled:opacity-50"
                    disabled={!profile?.hwid}>
              <RefreshCw size={14} /> Request HWID Reset
            </button>
            <p className="text-xs text-[var(--text-muted)] mt-4 text-center">
              HWID resets are manually reviewed by staff.
            </p>
          </div>

          <div className="glass-panel p-6">
             <h3 className="font-semibold mb-4 text-sm text-[var(--text-muted)] uppercase tracking-wider">Steam Protection</h3>
             <div className="flex items-center gap-3 mb-4">
                <div className={`w-3 h-3 rounded-full ${profile?.steam_linked ? "bg-emerald-400" : "bg-red-400"} shadow-[0_0_8px_currentColor]`} />
                <span className="text-sm font-medium">{profile?.steam_linked ? "Steam Account Linked" : "Not Linked"}</span>
             </div>
             <p className="text-xs text-[var(--text-muted)] mb-4">
               Link your Steam account to automatically freeze your subscriptions if a VAC ban is detected on your profile.
             </p>
             <button className="w-full text-sm font-medium text-[var(--text-main)] sub-panel px-4 py-2.5 hover:border-[var(--text-muted)] transition-colors">
               Manage Steam Link
             </button>
          </div>

        </div>
      </div>
    </div>
  );
}
