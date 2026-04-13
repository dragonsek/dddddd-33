import TopBar from "@/components/layout/TopBar";
import { api } from "@/lib/api";
import ProductList from "@/components/admin/ProductList";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const { data: products } = await api.products.list();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <TopBar title="Products" subtitle="Manage software products and cheats" />
      <div className="flex-1 overflow-y-auto p-6 animate-fade-in stagger-1">
        <ProductList initialProducts={products || []} />
      </div>
    </div>
  );
}
