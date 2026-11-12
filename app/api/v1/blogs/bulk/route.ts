import { NextRequest, NextResponse } from "next/server";
import { saveBlogsBatch } from "../../../../../lib/storage";
import { BlogPost } from "../../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";

export const maxDuration = 60; // Allow sufficient execution window for large batches

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawArticles: BlogPost[] = Array.isArray(body)
      ? body
      : Array.isArray(body?.articles)
      ? body.articles
      : [];

    if (!rawArticles.length) {
      return NextResponse.json(
        { error: "No articles array provided in request body" },
        { status: 400 }
      );
    }

    const errors: string[] = [];
    const validArticles: BlogPost[] = [];

    rawArticles.forEach((article, index) => {
      const idx = index + 1;
      if (!article.title) {
        errors.push(`Item #${idx}: Missing required 'title' field`);
        return;
      }

      // Auto-generate slug if missing
      const slug = (
        article.slug ||
        article.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)+/g, "")
      ).trim();

      if (!slug) {
        errors.push(`Item #${idx}: Unable to derive valid slug`);
        return;
      }

      validArticles.push({
        ...article,
        slug,
      });
    });

    if (validArticles.length === 0) {
      return NextResponse.json(
        {
          success: false,
          count: 0,
          errors,
          message: "All items failed validation",
        },
        { status: 422 }
      );
    }

    const count = saveBlogsBatch(validArticles, "Bulk_Import_API");

    // Trigger frontend revalidation for the batch
    try {
      await triggerFrontendRevalidation({
        entityType: "blog",
        slug: "",
        action: "publish",
      });
    } catch {
      // Revalidation webhook failure is non-fatal to save
    }

    return NextResponse.json(
      {
        success: true,
        count,
        errors,
        totalSubmitted: rawArticles.length,
      },
      { status: 200 }
    );
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

