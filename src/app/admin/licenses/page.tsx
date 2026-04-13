import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import LicenseList from "@/components/admin/LicenseList";

export const dynamic = "force-dynamic";

export default async function LicensesPage() {
  const [{ data: licenses }, { data: products }] = await Promise.all([
    api.licenses.list(),
    api.products.list()
  ]);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="License Management" subtitle="Review and control generated license keys" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <LicenseList initialLicenses={licenses || []} allProducts={products || []} />
      </div>
    </div>
  );
}
