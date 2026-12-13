import { redirect } from "next/navigation";
import { IntakeClient } from "../../../components/intakecomponent";
import { getServerSessionUser } from "../../../lib/backend-client";
import { listBlogs } from "../../../lib/backend-cms";
import { FRONTEND_URL } from "../../../lib/config";

export const metadata = {
  title: "MasterAgents Blog Intake — TrustValue CMS",
};

export default async function MasterAgentsIntakePage() {
  const user = await getServerSessionUser();
  if (!user || (user.role !== "super_admin" && user.role !== "superadmin")) {
    redirect("/dashboard");
  }

  const existingBlogs = await listBlogs().catch(() => []);
  const existingSlugs = existingBlogs.map((b) => b.slug);

  return (
    <IntakeClient
      existingSlugs={existingSlugs}
      frontendUrl={FRONTEND_URL}
      defaultWorkspaceId={process.env.MASTERAGENTS_WORKSPACE_ID || ""}
    />
  );
}
