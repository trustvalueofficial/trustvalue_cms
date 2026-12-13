import { listAuditLogs } from "../../../lib/backend-cms";
import { ChainClient } from "./ChainClient";

export default async function GovernanceChainPage() {
  const auditLogs = await listAuditLogs();
  return <ChainClient auditLogs={auditLogs} />;
}
