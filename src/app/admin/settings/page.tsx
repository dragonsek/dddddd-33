import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import SettingsManager from "@/components/admin/SettingsManager";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { data: settings } = await api.settings.get();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="System Settings" subtitle="Global configuration and security policies" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in">
        <SettingsManager initialSettings={settings || {}} />
      </div>
    </div>
  );
}
