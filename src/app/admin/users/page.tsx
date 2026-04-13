import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import UserList from "@/components/admin/UserList";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  const { data: users } = await api.users.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="User Management" subtitle="Review and control registered accounts" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <UserList initialUsers={users || []} />
      </div>
    </div>
  );
}
