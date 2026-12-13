import { NextRequest, NextResponse } from "next/server";
import { getSeoConfig, saveSeoConfig } from "../../../../lib/backend-cms";
import { triggerFrontendRevalidation } from "../../../../lib/webhook";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function GET() {
  const config = await getSeoConfig();
  return NextResponse.json(
    { success: true, data: config },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    }
  );
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const updated = await saveSeoConfig(body);

    await triggerFrontendRevalidation({
      entityType: "seo",
      slug: "directives",
      action: "update",
    });

    return NextResponse.json(
      { success: true, data: updated },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  return PUT(req);
}
