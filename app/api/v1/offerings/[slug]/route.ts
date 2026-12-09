import { NextRequest, NextResponse } from "next/server";
import { deleteOffering, getOfferingBySlug, saveOffering } from "../../../../../lib/backend-cms";
import { Offering } from "../../../../../lib/types";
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
  const { searchParams } = new URL(req.url);
  const sector = searchParams.get("sector") || undefined;

  const offering = await getOfferingBySlug(slug, sector);

  if (!offering) {
    return NextResponse.json(
      { error: `Offering plan "${slug}" ${sector ? `in sector ${sector}` : ""} not found.` },
      { status: 404, headers: { "Access-Control-Allow-Origin": "*" } },
    );
  }

  return NextResponse.json(
    { data: offering },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
      },
    },
  );
}

export async function PUT(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  try {
    const body: Offering = await req.json();

    if (!body.name || !body.sector || !body.provider) {
      return NextResponse.json(
        { error: "Plan name, sector, and provider are required fields." },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } },
      );
    }

    const updated: Offering = {
      ...body,
      slug,
      name: body.name.trim(),
      sector: body.sector.trim(),
      provider: body.provider.trim(),
      primaryCategory: body.primaryCategory?.trim() || "general",
      status: body.status || "published",
      lastVerified: body.lastVerified || new Date().toISOString().split("T")[0],
      summary: body.summary?.trim() || `Audited plan offering by ${body.provider}.`,
      aboutContent: body.aboutContent || [],
      attributes: body.attributes || {},
      variants: body.variants || [],
      pros: body.pros || [],
      cons: body.cons || [],
      faqs: body.faqs || [],
      sources: body.sources || [],
    };

    const saved = await saveOffering(updated);

    await triggerFrontendRevalidation({
      entityType: "offering",
      slug: `${saved.sector}/${slug}`,
      action: "update",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Plan offering "${saved.name}" updated in SQL successfully.`,
        data: saved,
      },
      { headers: { "Access-Control-Allow-Origin": "*" } },
    );
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to update plan offering." },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*" } },
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const existing = await getOfferingBySlug(slug);
  if (!existing) {
    return NextResponse.json(
      { error: `Offering plan "${slug}" not found.` },
      { status: 404, headers: { "Access-Control-Allow-Origin": "*" } },
    );
  }

  const deleted = await deleteOffering(slug);
  if (!deleted) {
    return NextResponse.json(
      { error: `Failed to delete offering "${slug}".` },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*" } },
    );
  }

  await triggerFrontendRevalidation({
    entityType: "offering",
    slug: `${existing.sector}/${slug}`,
    action: "delete",
  });

  return NextResponse.json(
    { success: true, message: `Plan offering "${slug}" deleted from SQL.` },
    { headers: { "Access-Control-Allow-Origin": "*" } },
  );
}
