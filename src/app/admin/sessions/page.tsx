import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import SessionList from "@/components/admin/SessionList";

export const dynamic = "force-dynamic";

export default async function SessionsPage() {
  const { data: sessions } = await api.sessions.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Active Session Monitoring" subtitle="Review currently authenticated loader and dashboard tokens" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in">
        <SessionList initialSessions={sessions || []} />
      </div>
    </div>
  );
}
