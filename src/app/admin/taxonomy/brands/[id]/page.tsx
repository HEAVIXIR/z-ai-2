import BrandControlCenter from "./BrandControlCenter";
import { getCurrentUser } from "@/lib/auth";
import { canAll } from "@/lib/rbac";

export const dynamic = "force-dynamic";

export default async function BrandEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sessionUser = await getCurrentUser();
  const canManageBrandLogos = sessionUser
    ? await canAll(sessionUser.id, ["brand.read", "brand.update"])
    : false;
  return <BrandControlCenter brandId={id} canManageBrandLogos={canManageBrandLogos} />;
}
