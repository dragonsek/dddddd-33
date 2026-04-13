import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import InviteList from "@/components/admin/InviteList";

export const dynamic = "force-dynamic";

export default async function InvitesPage() {
  const [{ data: invites }, { data: products }] = await Promise.all([
    api.invites.list(),
    api.products.list()
  ]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Invite Management" subtitle="Review and control system authentication codes" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <InviteList initialInvites={invites || []} allProducts={products || []} />
      </div>
    </div>
  );
}
