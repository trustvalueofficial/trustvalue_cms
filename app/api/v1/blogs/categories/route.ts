import { NextRequest, NextResponse } from "next/server";
import { listBlogCategories, saveBlogCategory } from "../../../../../lib/backend-cms";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";
import type { BlogCategory } from "../../../../../lib/types";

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
  try {
    const categories = await listBlogCategories();
    return NextResponse.json({
      ok: true,
      data: categories,
      meta: {
        total: categories.length,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to load blog categories" },
      { status: 500 },
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body: BlogCategory = await req.json();
    if (!body || !body.slug || !body.name) {
      return NextResponse.json(
        { ok: false, error: "Missing required category fields (name, slug)." },
        { status: 400 },
      );
    }

    await saveBlogCategory(body);

    try {
      await triggerFrontendRevalidation({
        entityType: "blog",
        slug: body.slug,
        action: "update",
      });
    } catch {}

    const updated = await listBlogCategories();
    return NextResponse.json({
      ok: true,
      message: `Category "${body.name}" updated in SQL successfully.`,
      data: updated,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Failed to update category" },
      { status: 500 },
    );
  }
}
