import { NextRequest, NextResponse } from "next/server";
import { saveOfferingsBatch } from "../../../../../lib/storage";
import { Offering } from "../../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawOfferings: Offering[] = Array.isArray(body)
      ? body
      : Array.isArray(body?.offerings)
      ? body.offerings
      : [];

    if (!rawOfferings.length) {
      return NextResponse.json(
        { error: "No offerings array provided in request body." },
        { status: 400 }
      );
    }

    const { successCount, errors } = saveOfferingsBatch(rawOfferings, "Bulk_Import_API");

    try {
      await triggerFrontendRevalidation({
        entityType: "offering",
        slug: "",
        action: "publish",
      });
    } catch {
      // Revalidation webhook non-fatal
    }

    return NextResponse.json({
      success: true,
      count: successCount,
      errors,
      totalSubmitted: rawOfferings.length,
      message: `Successfully imported ${successCount} plan offering(s).`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

