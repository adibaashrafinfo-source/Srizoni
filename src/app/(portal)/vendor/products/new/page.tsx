import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSessionVendor } from "@/lib/vendor";
import VendorPreview from "@/components/vendor/VendorPreview";
import { isDemoMode } from "@/lib/demo";
import VendorShell from "@/components/vendor/VendorShell";
import VendorAccessNotice from "@/components/vendor/VendorAccessNotice";
import ProductForm from "@/components/vendor/ProductForm";

/**
 * Add product. Lives off the Products page, not the Overview — layout-spec.md
 * section 7 keeps dense forms out of the overview.
 */

export const dynamic = "force-dynamic";

export default async function NewProduct() {
  if (isDemoMode) return <VendorPreview section="new-product" />;
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) return <VendorAccessNotice reason={reason} />;

  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return (
    <VendorShell
      storeName={vendor.storeName}
      active="products"
      title="Add product"
      actions={
        <Link className="btn btn--text" href="/vendor/products">
          Back to products
        </Link>
      }
    >
      <section className="portal-panel">
        <ProductForm categories={categories} />
      </section>
    </VendorShell>
  );
}
