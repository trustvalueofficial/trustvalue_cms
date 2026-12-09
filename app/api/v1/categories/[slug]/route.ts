import { NextRequest, NextResponse } from "next/server";
import { deleteCategoryFromSector, updateCategoryInSector } from "../../../../../lib/backend-cms";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

type Context = { params: Promise<{ slug: string }> };

export async function PUT(req: NextRequest, { params }: Context) {
  const { slug: categorySlug } = await params;
  try {
    const body = await req.json();
    const { sectorSlug, name, intro } = body;

    if (!sectorSlug) {
      return NextResponse.json({ error: "sectorSlug is required." }, { status: 400 });
    }

    const updated = await updateCategoryInSector(sectorSlug, categorySlug, { name, intro });

    if (!updated) {
      return NextResponse.json(
        { error: `Category "${categorySlug}" not found in sector "${sectorSlug}".` },
        { status: 404 },
      );
    }

    await triggerFrontendRevalidation({
      entityType: "category",
      slug: `${sectorSlug}/${categorySlug}`,
      action: "update",
    });

    return NextResponse.json({
      success: true,
      message: `Category "${categorySlug}" updated in sector "${sectorSlug}".`,
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to update category" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const { slug: categorySlug } = await params;
  const { searchParams } = new URL(req.url);
  const sectorSlug = searchParams.get("sectorSlug");

  if (!sectorSlug) {
    return NextResponse.json({ error: "sectorSlug query param is required." }, { status: 400 });
  }

  const deleted = await deleteCategoryFromSector(sectorSlug, categorySlug);

  if (!deleted) {
    return NextResponse.json(
      { error: `Category "${categorySlug}" not found in sector "${sectorSlug}".` },
      { status: 404 },
    );
  }

  await triggerFrontendRevalidation({
    entityType: "category",
    slug: `${sectorSlug}/${categorySlug}`,
    action: "delete",
  });

  return NextResponse.json({
    success: true,
    message: `Category "${categorySlug}" deleted from sector "${sectorSlug}".`,
  });
}
