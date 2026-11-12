import { NextRequest, NextResponse } from "next/server";
import { listBlogs, saveBlog } from "../../../../lib/storage";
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

  let blogs = listBlogs();

  // 1. Status Filter (default all if status omitted, or filter by specific status)
  if (status && status !== "all") {
    blogs = blogs.filter((b) => b.status === status);
  }

  // 2. Sector Filter
  if (sector && sector !== "all") {
    blogs = blogs.filter((b) => b.sector?.toLowerCase() === sector.toLowerCase());
  }

  // 3. Search Filter
  if (search) {
    blogs = blogs.filter(
      (b) =>
        b.title?.toLowerCase().includes(search) ||
        b.summary?.toLowerCase().includes(search) ||
        b.slug?.toLowerCase().includes(search)
    );
  }

  const total = blogs.length;

  // 4. High-Volume Pagination for 10K+ articles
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
      }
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
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    const body: BlogPost = await req.json();
    if (!body.slug || !body.title) {
      return NextResponse.json({ error: "Slug and title are required" }, { status: 400 });
    }

    saveBlog(body, "API_Client");

    if (body.status === "published") {
      await triggerFrontendRevalidation({
        entityType: "blog",
        slug: body.slug,
        action: "publish",
      });
    }

    return NextResponse.json(
      {
        success: true,
        data: body,
      },
      {
        status: 201,
        headers: {
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
