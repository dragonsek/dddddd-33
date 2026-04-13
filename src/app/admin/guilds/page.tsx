import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import GuildList from "@/components/admin/GuildList";

export const dynamic = "force-dynamic";

export default async function GuildsPage() {
  const { data: guilds } = await api.guilds.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Infrastructure Nodes" subtitle="Manage Discord linked guilds and bot configurations" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <GuildList initialGuilds={guilds || []} />
      </div>
    </div>
  );
}
