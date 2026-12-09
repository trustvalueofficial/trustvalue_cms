import { NextRequest, NextResponse } from "next/server";
import { listOfferings, saveOffering } from "../../../../lib/backend-cms";
import { Offering } from "../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../lib/webhook";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sector = searchParams.get("sector") || undefined;
  const offerings = await listOfferings(sector);

  return NextResponse.json({
    data: offerings,
    meta: {
      total: offerings.length,
      sector: sector || "all",
      timestamp: new Date().toISOString(),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body: Offering = await req.json();

    if (!body.name || !body.slug || !body.sector || !body.provider) {
      return NextResponse.json(
        { error: "Name, slug, sector, and provider are required fields." },
        { status: 400 },
      );
    }

    const cleanSlug = body.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

    const normalized: Offering = {
      slug: cleanSlug,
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
    };

    const saved = await saveOffering(normalized);

    await triggerFrontendRevalidation({
      entityType: "offering",
      slug: `${saved.sector}/${cleanSlug}`,
      action: "create",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Plan offering "${saved.name}" saved to SQL under ${saved.sector}.`,
        data: saved,
      },
      { status: 201 },
    );
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to save offering" },
      { status: 500 },
    );
  }
}
