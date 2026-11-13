import { NextRequest, NextResponse } from "next/server";
import { saveProvidersBatch } from "../../../../../lib/storage";
import { Provider } from "../../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawProviders: Provider[] = Array.isArray(body)
      ? body
      : Array.isArray(body?.providers)
      ? body.providers
      : [];

    if (!rawProviders.length) {
      return NextResponse.json(
        { error: "No providers array provided in request body." },
        { status: 400 }
      );
    }

    const { successCount, errors } = saveProvidersBatch(rawProviders, "Bulk_Import_API");

    try {
      await triggerFrontendRevalidation({
        entityType: "provider",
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
      totalSubmitted: rawProviders.length,
      message: `Successfully imported ${successCount} provider brand(s).`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

