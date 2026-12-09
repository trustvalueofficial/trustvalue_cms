import { NextRequest, NextResponse } from "next/server";
import { getBlogPageContent, saveBlogPageContent } from "../../../../../lib/backend-cms";
import { BlogPageContent } from "../../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

export async function GET() {
  const content = await getBlogPageContent();
  return NextResponse.json({
    data: content,
    meta: {
      timestamp: new Date().toISOString(),
    },
  });
}

export async function PUT(req: NextRequest) {
  try {
    const body: BlogPageContent = await req.json();

    if (!body || !body.title) {
      return NextResponse.json(
        { error: "Blog title is required" },
        { status: 400 }
      );
    }

    const saved = await saveBlogPageContent(body);
    if (!saved) {
      return NextResponse.json(
        { error: "Failed to persist blog page content" },
        { status: 500 }
      );
    }

    await triggerFrontendRevalidation({
      entityType: "static" as any,
      slug: "blog",
      action: "update",
    });

    return NextResponse.json({
      success: true,
      message: "Blog page static content saved and storefront cache revalidated.",
      data: body,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Failed to update blog content" }, { status: 500 });
  }
}
