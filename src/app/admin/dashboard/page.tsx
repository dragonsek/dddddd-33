import TopBar from "@/components/layout/TopBar";
import StatCard from "@/components/ui/StatCard";
import { api } from "@/lib/api";
import { Users, Key, Package, CreditCard, Ticket, ShieldAlert } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { data: stats } = await api.admin.stats();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Dashboard" subtitle="Overview of your Terminated.lol operations" />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 animate-fade-in stagger-1">
          <StatCard
            label="Total Licenses"
            value={stats.licenses}
            icon={Key}
            color="var(--color-info)"
            delta={`${stats.active_licenses} active`}
          />
          <StatCard
            label="Registered Users"
            value={stats.users}
            icon={Users}
            color="var(--color-accent-2)"
            delta={`${stats.banned_users} banned`}
          />
          <StatCard
            label="Active Subscriptions"
            value={stats.subscriptions}
            icon={CreditCard}
            color="var(--color-success)"
            delta={`${stats.frozen_subs} frozen`}
          />
          <StatCard
            label="Products"
            value={stats.products}
            icon={Package}
            color="var(--color-warning)"
          />
          <StatCard
            label="Active Sessions"
            value={stats.sessions}
            icon={Monitor}
            color="var(--color-info)"
          />
          <StatCard
            label="Unused Invites"
            value={stats.invites}
            icon={Ticket}
            color="var(--color-muted)"
          />
        </div>

        {/* Charts/Activity section can go here in the future */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in stagger-2">
          {/* Recent Activity placeholder */}
          <div className="p-6 rounded-xl border" style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <h3 className="font-semibold mb-4" style={{ color: "var(--color-text)" }}>Recent Activity</h3>
            <div className="flex items-center justify-center p-12 text-sm" style={{ color: "var(--color-muted)" }}>
              No recent activity found.
            </div>
          </div>
          
          {/* Quick Actions placeholder */}
          <div className="p-6 rounded-xl border" style={{ background: "var(--color-surface)", borderColor: "var(--color-border)" }}>
            <h3 className="font-semibold mb-4" style={{ color: "var(--color-text)" }}>Quick Actions</h3>
            <div className="flex items-center justify-center p-12 text-sm" style={{ color: "var(--color-muted)" }}>
              <ShieldAlert className="mr-2" size={16} /> Secure environment active
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Ensure Monitor icon is imported
import { Monitor } from "lucide-react";
