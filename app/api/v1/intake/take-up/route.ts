import { NextRequest, NextResponse } from "next/server";
import { getServerSessionUser } from "../../../../../lib/backend-client";
import { listBlogs, saveBlog } from "../../../../../lib/backend-cms";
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

function allocateUniqueSlug(
  baseRaw: string,
  usedSlugs: Set<string>,
  overwrite?: boolean,
): string {
  const base = cleanSlug(baseRaw);
  if (overwrite) {
    usedSlugs.add(base);
    return base;
  }

  if (!usedSlugs.has(base)) {
    usedSlugs.add(base);
    return base;
  }

  for (let i = 2; i <= 200; i++) {
    const candidate = `${base.slice(0, 174)}-${i}`;
    if (!usedSlugs.has(candidate)) {
      usedSlugs.add(candidate);
      return candidate;
    }
  }
  const fallback = `${base.slice(0, 165)}-${Date.now()}`;
  usedSlugs.add(fallback);
  return fallback;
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

    const existingBlogs = await listBlogs().catch(() => []);
    const usedSlugs = new Set(existingBlogs.map((b) => b.slug));

    const targetStatus: ContentStatus = body.status || "published";
    const prepared: Array<{ item: MasterAgentBlog; blogToSave: BlogPost }> = [];
    const errors: string[] = [];

    for (const item of incoming) {
      const finalTitle = (item.title || "").trim().slice(0, 300);
      if (finalTitle.length < 3) {
        errors.push(`${item.slug || item.id}: Title must be at least 3 characters.`);
        continue;
      }

      const uniqueSlug = allocateUniqueSlug(item.slug || finalTitle, usedSlugs, body.overwrite);
      const nowIso = new Date().toISOString();

      prepared.push({
        item,
        blogToSave: {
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
        },
      });
    }

    const imported: Array<{ sourceId: string; slug: string; sector: string; title: string }> = [];
    const BATCH_SIZE = 4;

    for (let i = 0; i < prepared.length; i += BATCH_SIZE) {
      const batch = prepared.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map(async ({ item, blogToSave }) => {
          const saved = await saveBlog(blogToSave);
          return { item, blogToSave, saved };
        }),
      );

      for (const r of results) {
        if (r.status === "fulfilled") {
          imported.push({
            sourceId: r.value.item.id,
            slug: r.value.saved.slug,
            sector: r.value.saved.sector || r.value.blogToSave.sector,
            title: r.value.saved.title,
          });
        } else {
          errors.push(r.reason instanceof Error ? r.reason.message : "Save failed");
        }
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

    if (targetStatus === "published") {
      await Promise.allSettled(
        imported.map((imp) =>
          triggerFrontendRevalidation({
            entityType: "blog",
            slug: imp.slug,
            action: "publish",
          }),
        ),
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
