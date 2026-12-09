import { NextRequest, NextResponse } from "next/server";
import { deleteBlog, getBlogBySlug, saveBlog } from "../../../../../lib/backend-cms";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

type Context = { params: Promise<{ slug: string }> };

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function GET(_req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);
  if (!blog) {
    return NextResponse.json(
      { error: `Blog ${slug} not found` },
      { status: 404, headers: { "Access-Control-Allow-Origin": "*" } },
    );
  }
  return NextResponse.json(
    { data: blog },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    },
  );
}

export async function PUT(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  try {
    const body = await req.json();
    const saved = await saveBlog({ ...body, slug });

    await triggerFrontendRevalidation({
      entityType: "blog",
      slug,
      action: "update",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Blog ${slug} saved to SQL and synchronized.`,
        data: saved,
      },
      { headers: { "Access-Control-Allow-Origin": "*" } },
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to update blog";
    const status = msg.toLowerCase().includes("authentication") ? 401 : msg.toLowerCase().includes("permission") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const { slug } = await params;
  try {
    const deleted = await deleteBlog(slug);
    if (!deleted) {
      return NextResponse.json({ error: `Blog ${slug} not found` }, { status: 404 });
    }
    await triggerFrontendRevalidation({
      entityType: "blog",
      slug,
      action: "delete",
    });
    return NextResponse.json({
      success: true,
      message: `Blog ${slug} deleted from SQL.`,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to delete blog" },
      { status: 500 },
    );
  }
}
