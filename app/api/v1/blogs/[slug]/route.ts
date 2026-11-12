import { NextRequest, NextResponse } from "next/server";
import { getBlogBySlug, saveBlog, deleteBlog } from "../../../../../lib/storage";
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

export async function GET(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const blog = getBlogBySlug(slug);
  if (!blog) {
    return NextResponse.json(
      { error: `Blog ${slug} not found` },
      {
        status: 404,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
  return NextResponse.json(
    { data: blog },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    }
  );
}

export async function PUT(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  try {
    const body = await req.json();
    const updated = { ...body, slug };
    saveBlog(updated, "API_Client");

    await triggerFrontendRevalidation({
      entityType: "blog",
      slug,
      action: "update",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Blog ${slug} updated and synchronized.`,
        data: updated,
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message },
      {
        status: 500,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const deleted = deleteBlog(slug, "API_Client");
  if (!deleted) {
    return NextResponse.json(
      { error: `Blog ${slug} not found` },
      {
        status: 404,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }

  await triggerFrontendRevalidation({
    entityType: "blog",
    slug,
    action: "delete",
  });

  return NextResponse.json(
    {
      success: true,
      message: `Blog ${slug} deleted.`,
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}
