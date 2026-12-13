import { NextResponse } from "next/server";
import { auditAllSitePagesFromData } from "../../../../../lib/seo-blueprint-engine";
import {
  getSeoConfig,
  listBlogs,
  listOfferings,
  listProviders,
  listSectorCategories,
  listSectors,
} from "../../../../../lib/backend-cms";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const [config, blogs, sectors, categories, providers, offerings] = await Promise.all([
      getSeoConfig(),
      listBlogs(),
      listSectors(),
      listSectorCategories(),
      listProviders(),
      listOfferings(),
    ]);
    const baseUrl = config.canonicalBase || "https://trustvalue.ai";

    const { pages, stats } = auditAllSitePagesFromData(
      { blogs, sectors, categories, providers, offerings },
      baseUrl,
    );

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
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to generate SEO audit report",
      },
      { status: 500 },
    );
  }
}
