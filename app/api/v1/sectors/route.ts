import { NextRequest, NextResponse } from "next/server";
import { listSectors, saveSector } from "../../../../lib/backend-cms";
import { SectorConfig } from "../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../lib/webhook";

export async function GET() {
  const sectors = await listSectors();
  return NextResponse.json({
    data: sectors,
    meta: {
      total: sectors.length,
      timestamp: new Date().toISOString(),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body: SectorConfig = await req.json();
    if (!body.slug || !body.name) {
      return NextResponse.json({ error: "Slug and name are required" }, { status: 400 });
    }

    const normalized: SectorConfig = {
      nav: { providers: "Providers", categories: "Categories" },
      labels: {
        provider: "Provider",
        providers: "Providers",
        offering: "Plan",
        offerings: "Plans",
        variant: "Variant",
        levels: ["Segment", "Category"],
      },
      maxCategoryDepth: 2,
      attributes: [],
      categories: [{ slug: "general", name: "General Services" }],
      ...body,
      status: body.status || "published",
    };

    const saved = await saveSector(normalized);

    await triggerFrontendRevalidation({
      entityType: "sector",
      slug: saved.slug,
      action: "create",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Sector ${saved.name} (${saved.slug}) saved to SQL successfully.`,
        data: saved,
      },
      { status: 201 },
    );
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to save sector" },
      { status: 500 },
    );
  }
}
