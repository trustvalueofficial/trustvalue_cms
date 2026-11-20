import { NextRequest, NextResponse } from "next/server";
import { listBlogCategories, saveBlogCategory } from "../../../../../lib/storage";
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
    const categories = listBlogCategories();
    return NextResponse.json({
      ok: true,
      data: categories,
      meta: {
        total: categories.length,
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error.message || "Failed to load blog categories" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body: BlogCategory = await req.json();

    if (!body || !body.slug || !body.name) {
      return NextResponse.json(
        { ok: false, error: "Missing required category fields (name, slug)." },
        { status: 400 }
      );
    }

    const success = saveBlogCategory(body, "Admin");
    if (!success) {
      return NextResponse.json(
        { ok: false, error: "Failed to persist category to storage." },
        { status: 500 }
      );
    }

    // Trigger frontend revalidation
    try {
      await triggerFrontendRevalidation({
        entityType: "blog",
        slug: body.slug,
        action: "update",
      });
    } catch {}

    const updated = listBlogCategories();
    return NextResponse.json({
      ok: true,
      message: `Category "${body.name}" updated successfully.`,
      data: updated,
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error.message || "Failed to update category" },
      { status: 500 }
    );
  }
}
