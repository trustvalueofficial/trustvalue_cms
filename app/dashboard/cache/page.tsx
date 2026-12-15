import { redirect } from "next/navigation";
import { CacheInvalidationClient } from "../../../components/cachecomponent";
import { getServerSessionUser } from "../../../lib/backend-client";
import { FRONTEND_URL } from "../../../lib/config";

export const metadata = {
  title: "Cache & Invalidation — TrustValue CMS",
};

const ALLOWED_ROLES = new Set(["super_admin", "superadmin", "admin", "content_manager"]);

export default async function CacheInvalidationPage() {
  const user = await getServerSessionUser();
  if (!user || !ALLOWED_ROLES.has(user.role)) {
    redirect("/dashboard");
  }

  return <CacheInvalidationClient frontendUrl={FRONTEND_URL} />;
}
