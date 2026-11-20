import { NextResponse } from "next/server";
import { auditAllSitePages } from "../../../../../lib/seo-blueprint-engine";
import { getSeoConfig } from "../../../../../lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const config = getSeoConfig();
    const baseUrl = config.canonicalBase || "https://trustvalue.ai";

    const { pages, stats } = auditAllSitePages(baseUrl);

    // Optional query filtering
    const type = searchParams.get("type");
    const sector = searchParams.get("sector");

    let filteredPages = pages;
    if (type && type !== "all") {
      filteredPages = filteredPages.filter((p) => p.type === type);
    }
    if (sector && sector !== "all") {
      filteredPages = filteredPages.filter((p) => p.sectorSlug === sector);
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      stats,
      data: filteredPages,
    });
  } catch (error: any) {
    console.error("Error generating SEO audit:", error);
    return NextResponse.json(
      {
        success: false,
        error: error?.message || "Failed to generate SEO audit report",
      },
      { status: 500 }
    );
  }
}
