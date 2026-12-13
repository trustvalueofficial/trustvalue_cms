import { NextRequest, NextResponse } from "next/server";
import { getServerSessionUser } from "../../../../../lib/backend-client";
import { getBlogBySlug, saveBlog } from "../../../../../lib/backend-cms";
import type { BlogPost, ContentStatus } from "../../../../../lib/types";
import { triggerFrontendRevalidation } from "../../../../../lib/webhook";
import type { MasterAgentBlog } from "../../../../../components/intakecomponent/types";

function isSuperAdmin(role?: string): boolean {
  return role === "super_admin" || role === "superadmin";
}

function cleanSlug(raw: string): string {
  const s = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
  return s.length >= 2 ? s : `article-${Date.now()}`;
}

async function resolveUniqueSlug(baseRaw: string, overwrite?: boolean): Promise<string> {
  const base = cleanSlug(baseRaw);
  if (overwrite) return base;

  const first = await getBlogBySlug(base);
  if (!first) return base;

  for (let i = 2; i <= 50; i++) {
    const candidate = `${base.slice(0, 175)}-${i}`;
    const exists = await getBlogBySlug(candidate);
    if (!exists) return candidate;
  }
  return `${base.slice(0, 165)}-${Date.now()}`;
}

export async function POST(req: NextRequest) {
  const user = await getServerSessionUser();
  if (!user) {
    return NextResponse.json(
      { success: false, message: "Authentication required" },
      { status: 401 },
    );
  }
  if (!isSuperAdmin(user.role)) {
    return NextResponse.json(
      { success: false, message: "Super Admin access required" },
      { status: 403 },
    );
  }

  try {
    const body = (await req.json()) as {
      blogs?: MasterAgentBlog[];
      status?: ContentStatus;
      overwrite?: boolean;
    };

    const incoming = Array.isArray(body.blogs) ? body.blogs : [];
    if (incoming.length === 0) {
      return NextResponse.json(
        { success: false, message: "At least one blog is required." },
        { status: 400 },
      );
    }

    const targetStatus: ContentStatus = body.status || "published";
    const imported: Array<{ sourceId: string; slug: string; sector: string; title: string }> = [];
    const errors: string[] = [];

    for (const item of incoming) {
      try {
        const finalTitle = (item.title || "").trim().slice(0, 300);
        if (finalTitle.length < 3) {
          errors.push(`${item.slug || item.id}: Title must be at least 3 characters.`);
          continue;
        }

        const uniqueSlug = await resolveUniqueSlug(item.slug || finalTitle, body.overwrite);
        const nowIso = new Date().toISOString();

        const blogToSave: BlogPost = {
          slug: uniqueSlug,
          title: finalTitle,
          sector: cleanSlug(item.sector || "general"),
          categorySlug: cleanSlug(item.categorySlug || item.sector || "general"),
          readTime: (item.readTime || "5 min read").slice(0, 48),
          summary: (item.summary || "").slice(0, 2000),
          directAnswer: item.directAnswer || "",
          body: (item.body || item.summary || finalTitle).slice(0, 200000),
          status: targetStatus,
          author: (item.authorName || user.fullName).slice(0, 150),
          authors: item.authorName ? [item.authorName] : [user.fullName],
          featuredImage: item.featuredImage,
          faqData: (item.faqData || []).map((f) => ({
            question: f.question,
            answer: f.answer,
            q: f.question,
            a: f.answer,
          })),
          createdAt: item.createdAt || nowIso,
          updatedAt: nowIso,
          publishedAt: targetStatus === "published" ? nowIso : undefined,
          lastEditedBy: user.email,
          seo: {
            title: (item.seo?.title || finalTitle).slice(0, 200),
            description: (item.seo?.description || item.summary || "").slice(0, 500),
            focusKeyword: item.seo?.focusKeyword?.slice(0, 120),
            keywords: (item.seo?.keywords || []).slice(0, 30),
            schemaType: item.seo?.schemaType || "Article",
          },
        };

        const saved = await saveBlog(blogToSave);

        if (targetStatus === "published") {
          await triggerFrontendRevalidation({
            entityType: "blog",
            slug: saved.slug,
            action: "publish",
          });
        }

        imported.push({
          sourceId: item.id,
          slug: saved.slug,
          sector: saved.sector || blogToSave.sector,
          title: saved.title,
        });
      } catch (err) {
        errors.push(
          `${item.title || item.slug}: ${err instanceof Error ? err.message : "Save failed"}`,
        );
      }
    }

    if (imported.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: errors[0] || "Failed to import selected blog(s)",
          errors,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: `Saved ${imported.length} blog(s) to TrustValue SQL and synced frontend.`,
        data: { imported, errors },
      },
      { status: 201 },
    );
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Failed to take up blog(s)",
      },
      { status: 500 },
    );
  }
}
