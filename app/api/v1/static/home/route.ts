import { NextRequest, NextResponse } from "next/server";
import { getHomePageContent, saveHomePageContent } from "../../../../../lib/backend-cms";
import { HomePageContent } from "../../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

export async function GET() {
  const content = await getHomePageContent();
  return NextResponse.json(
    {
      data: content,
      meta: {
        timestamp: new Date().toISOString(),
      },
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}

export async function PUT(req: NextRequest) {
  try {
    const body: HomePageContent = await req.json();

    if (!body.hero || !body.hero.titlePrimary) {
      return NextResponse.json(
        { error: "Hero titlePrimary is required" },
        { status: 400 }
      );
    }

    const saved = await saveHomePageContent(body);
    if (!saved) {
      return NextResponse.json(
        { error: "Failed to persist homepage content" },
        { status: 500 }
      );
    }

    // Trigger on-demand cache revalidation on the frontend
    await triggerFrontendRevalidation({
      entityType: "static" as any,
      slug: "home",
      action: "update",
    });

    return NextResponse.json({
      success: true,
      message: "Home page static content saved and storefront cache revalidated.",
      data: body,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to update home content" }, { status: 500 });
  }
}