import { NextRequest, NextResponse } from "next/server";
import { getBlogBySlug, listBlogs, saveBlog } from "../../../../lib/backend-cms";
import { BlogPost } from "../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../lib/webhook";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sector = searchParams.get("sector");
  const status = searchParams.get("status");
  const search = searchParams.get("search")?.toLowerCase();
  const pageParam = searchParams.get("page");
  const limitParam = searchParams.get("limit");

  let blogs = await listBlogs();

  if (status && status !== "all") {
    blogs = blogs.filter((b) => b.status === status);
  }
  if (sector && sector !== "all") {
    blogs = blogs.filter((b) => b.sector?.toLowerCase() === sector.toLowerCase());
  }
  if (search) {
    blogs = blogs.filter(
      (b) =>
        b.title?.toLowerCase().includes(search) ||
        b.summary?.toLowerCase().includes(search) ||
        b.slug?.toLowerCase().includes(search),
    );
  }

  const total = blogs.length;

  if (pageParam || limitParam) {
    const page = Math.max(1, parseInt(pageParam || "1", 10));
    const limit = Math.min(1000, Math.max(1, parseInt(limitParam || "50", 10)));
    const offset = (page - 1) * limit;
    const paginated = blogs.slice(offset, offset + limit);

    return NextResponse.json(
      {
        data: paginated,
        meta: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
          timestamp: new Date().toISOString(),
        },
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      },
    );
  }

  return NextResponse.json(
    {
      data: blogs,
      meta: {
        total,
        page: 1,
        limit: total,
        totalPages: 1,
        timestamp: new Date().toISOString(),
      },
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}

export async function POST(req: NextRequest) {
  try {
    const body: BlogPost = await req.json();
    if (!body.slug || !body.title) {
      return NextResponse.json({ error: "Slug and title are required" }, { status: 400 });
    }

    const existing = await getBlogBySlug(body.slug);
    if (existing) {
      return NextResponse.json(
        {
          error: `An article with URL slug "${existing.slug}" already exists. Choose a unique slug instead of overwriting it.`,
        },
        { status: 409 },
      );
    }

    const saved = await saveBlog(body);

    if (saved.status === "published") {
      await triggerFrontendRevalidation({
        entityType: "blog",
        slug: saved.slug,
        action: "publish",
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: saved,
      },
      {
        status: 201,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      },
    );
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "Failed to save blog";
    const status = msg.toLowerCase().includes("authentication") ? 401 : msg.toLowerCase().includes("permission") ? 403 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
