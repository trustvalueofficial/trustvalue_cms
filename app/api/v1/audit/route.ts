import { NextResponse } from "next/server";
import { listAuditLogs } from "../../../../lib/backend-cms";

export async function GET() {
  const logs = await listAuditLogs();
  return NextResponse.json({
    data: logs,
    meta: {
      total: logs.length,
      timestamp: new Date().toISOString(),
    },
  });
}
