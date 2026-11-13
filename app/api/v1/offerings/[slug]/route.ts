import { NextRequest, NextResponse } from "next/server";
import { getOfferingBySlug, saveOffering, deleteOffering } from "../../../../../lib/storage";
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

  const offering = getOfferingBySlug(slug, sector);

  if (!offering) {
    return NextResponse.json(
      { error: `Offering plan "${slug}" ${sector ? `in sector ${sector}` : ""} not found.` },
      { status: 404, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }

  return NextResponse.json(
    { data: offering },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
      },
    }
  );
}

export async function PUT(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  try {
    const body: Offering = await req.json();

    if (!body.name || !body.sector || !body.provider) {
      return NextResponse.json(
        { error: "Plan name, sector, and provider are required fields." },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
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

    saveOffering(updated, "Admin");

    await triggerFrontendRevalidation({
      entityType: "offering",
      slug: `${updated.sector}/${slug}`,
      action: "update",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Plan offering "${updated.name}" updated successfully.`,
        data: updated,
      },
      { headers: { "Access-Control-Allow-Origin": "*" } }
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Failed to update plan offering." },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const sector = searchParams.get("sector");

  if (!sector) {
    // If sector not passed in query, try finding it
    const existing = getOfferingBySlug(slug);
    if (!existing) {
      return NextResponse.json(
        { error: `Offering plan "${slug}" not found.` },
        { status: 404, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }
    const deleted = deleteOffering(existing.sector, slug, "Admin");
    if (!deleted) {
      return NextResponse.json(
        { error: `Failed to delete offering "${slug}".` },
        { status: 500, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }
    await triggerFrontendRevalidation({
      entityType: "offering",
      slug: `${existing.sector}/${slug}`,
      action: "delete",
    });
    return NextResponse.json(
      { success: true, message: `Plan offering "${slug}" deleted successfully.` },
      { headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }

  const deleted = deleteOffering(sector, slug, "Admin");
  if (!deleted) {
    return NextResponse.json(
      { error: `Offering "${slug}" under sector "${sector}" not found or failed to delete.` },
      { status: 404, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }

  await triggerFrontendRevalidation({
    entityType: "offering",
    slug: `${sector}/${slug}`,
    action: "delete",
  });

  return NextResponse.json(
    { success: true, message: `Plan offering "${slug}" deleted from ${sector}.` },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}

