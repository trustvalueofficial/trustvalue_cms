import { NextRequest, NextResponse } from "next/server";
import { getProviderBySlug, saveProvider, deleteProvider, listOfferings } from "../../../../../lib/storage";
import { Provider } from "../../../../../lib/types";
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
  const provider = getProviderBySlug(slug);

  if (!provider) {
    return NextResponse.json(
      { error: `Provider brand "${slug}" not found.` },
      {
        status: 404,
        headers: { "Access-Control-Allow-Origin": "*" },
      }
    );
  }

  // Count active offerings linked to this provider
  const allOfferings = listOfferings();
  const linkedOfferings = allOfferings.filter((o) => o.provider === slug);

  return NextResponse.json(
    {
      data: {
        ...provider,
        offeringsCount: linkedOfferings.length,
        linkedOfferings: linkedOfferings.map((o) => ({
          slug: o.slug,
          name: o.name,
          sector: o.sector,
          primaryCategory: o.primaryCategory,
          status: o.status,
        })),
      },
    },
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
    const body: Provider = await req.json();

    if (!body.name) {
      return NextResponse.json(
        { error: "Provider brand name is required." },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    const updated: Provider = {
      ...body,
      slug,
      name: body.name.trim(),
      type: body.type?.trim() || "Brand",
      parentGroup: body.parentGroup?.trim() || undefined,
      website: body.website?.trim() || undefined,
      sectors: body.sectors && Object.keys(body.sectors).length > 0 ? body.sectors : {
        insurance: {
          description: `Audited institutional profile for ${body.name}.`,
        },
      },
    };

    saveProvider(updated, "Admin");

    await triggerFrontendRevalidation({
      entityType: "provider",
      slug,
      action: "update",
    });

    return NextResponse.json(
      {
        success: true,
        message: `Provider brand "${updated.name}" updated successfully.`,
        data: updated,
      },
      { headers: { "Access-Control-Allow-Origin": "*" } }
    );
  } catch (e: any) {
    return NextResponse.json(
      { error: e.message || "Failed to update provider brand." },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: Context) {
  const { slug } = await params;

  // Check if provider has active offerings
  const allOfferings = listOfferings();
  const linkedOfferings = allOfferings.filter((o) => o.provider === slug);
  const { searchParams } = new URL(req.url);
  const force = searchParams.get("force") === "true";

  if (linkedOfferings.length > 0 && !force) {
    return NextResponse.json(
      {
        error: `Cannot delete provider "${slug}" because it has ${linkedOfferings.length} linked active offering(s). Pass ?force=true to override or delete the offerings first.`,
        linkedOfferingsCount: linkedOfferings.length,
      },
      { status: 409, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }

  const deleted = deleteProvider(slug, "Admin");

  if (!deleted) {
    return NextResponse.json(
      { error: `Provider brand "${slug}" not found or already deleted.` },
      { status: 404, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }

  await triggerFrontendRevalidation({
    entityType: "provider",
    slug,
    action: "delete",
  });

  return NextResponse.json(
    {
      success: true,
      message: `Provider brand "${slug}" permanently deleted from registry.`,
    },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}

