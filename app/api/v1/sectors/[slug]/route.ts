import { NextRequest, NextResponse } from "next/server";
import { deleteSector, getSectorBySlug, listOfferings, saveSector } from "../../../../../lib/backend-cms";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

type Context = { params: Promise<{ slug: string }> };

export async function GET(_req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const sector = await getSectorBySlug(slug);
  if (!sector) {
    return NextResponse.json({ error: `Sector ${slug} not found` }, { status: 404 });
  }
  return NextResponse.json({ data: sector });
}

export async function PUT(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  try {
    const body = await req.json();
    const saved = await saveSector({ ...body, slug });

    await triggerFrontendRevalidation({
      entityType: "sector",
      slug,
      action: "update",
    });

    return NextResponse.json({
      success: true,
      message: `Sector ${slug} updated in SQL and revalidation dispatched.`,
      data: saved,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to update sector" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const { slug } = await params;
  const { searchParams } = new URL(req.url);
  const force = searchParams.get("force") === "true";

  const offerings = await listOfferings(slug);
  if (offerings.length > 0 && !force) {
    return NextResponse.json(
      {
        error: `Cannot delete sector "${slug}" — it has ${offerings.length} active offering(s). Pass ?force=true to override.`,
        offeringsCount: offerings.length,
      },
      { status: 409 },
    );
  }

  const deleted = await deleteSector(slug);
  if (!deleted) {
    return NextResponse.json(
      { error: `Sector "${slug}" not found or already deleted.` },
      { status: 404 },
    );
  }

  await triggerFrontendRevalidation({
    entityType: "sector",
    slug,
    action: "delete",
  });

  return NextResponse.json({
    success: true,
    message: `Sector "${slug}" permanently deleted from SQL.`,
  });
}
