import { NextRequest, NextResponse } from "next/server";
import { getServerSessionUser } from "../../../../../lib/backend-client";
import type {
  ContributorRole,
  ContributorSummary,
  MasterAgentBlog,
  MasterAgentFAQ,
} from "../../../../../components/intakecomponent/types";

const MASTERAGENTS_API_URL = (
  process.env.MASTERAGENTS_API_URL || "https://masteragents.cloud.run"
).replace(/\/+$/, "");

function isSuperAdmin(role?: string): boolean {
  return role === "super_admin" || role === "superadmin";
}

function extractWorkspaceId(input?: string): string {
  const trimmed = (input || "").trim();
  if (!trimmed) return "";
  try {
    if (trimmed.includes("://") || trimmed.includes("workspace_id=")) {
      const normalized = trimmed.startsWith("http")
        ? trimmed
        : `https://dummy.local/${trimmed.replace(/^\/+/, "")}`;
      const fromQuery = new URL(normalized).searchParams.get("workspace_id");
      if (fromQuery) return fromQuery.trim();
    }
  } catch {
    // fallback to raw
  }
  return trimmed;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

function normalizeRole(raw: unknown): ContributorRole {
  const s = String(raw ?? "").trim().toLowerCase();
  if (
    s === "admin" ||
    s === "super_admin" ||
    s === "superadmin" ||
    s === "content_manager"
  ) {
    return "admin";
  }
  return "user";
}

function normalizeFaqs(raw: unknown): MasterAgentFAQ[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const question = String(obj.question ?? obj.q ?? "").trim();
      const answer = String(obj.answer ?? obj.a ?? "").trim();
      if (!question && !answer) return null;
      return { question, answer };
    })
    .filter((x): x is MasterAgentFAQ => x !== null);
}

function countWords(text: string): number {
  const plain = text.replace(/<[^>]+>/g, " ").trim();
  if (!plain) return 0;
  return plain.split(/\s+/).filter(Boolean).length;
}

function normalizeBlog(raw: Record<string, unknown>, index: number): MasterAgentBlog {
  const title =
    String(raw.title ?? raw.topic ?? raw.headline ?? "").trim() ||
    `MasterAgents Article ${index + 1}`;
  const rawSlug = String(raw.slug ?? "").trim();
  const id = String(raw.id ?? raw._id ?? raw.blog_id ?? rawSlug ?? `ma-${index + 1}`);
  const slug = slugify(rawSlug || title) || `masteragents-article-${index + 1}`;

  const body = String(
    raw.body ??
      raw.content ??
      raw.html ??
      raw.article_html ??
      raw.markdown ??
      raw.article ??
      "",
  );
  const summary = String(raw.summary ?? raw.excerpt ?? raw.description ?? "").trim();
  const directAnswer = String(
    raw.directAnswer ?? raw.direct_answer ?? raw.quick_answer ?? "",
  ).trim();

  const wordCount =
    typeof raw.word_count === "number" && raw.word_count > 0
      ? raw.word_count
      : typeof raw.wordCount === "number" && raw.wordCount > 0
        ? raw.wordCount
        : countWords(body || summary);

  const readMinutes = Math.max(1, Math.ceil(wordCount / 180));
  const readTime = String(raw.readTime ?? raw.read_time ?? `${readMinutes} min read`);

  const authorObj =
    raw.author && typeof raw.author === "object"
      ? (raw.author as Record<string, unknown>)
      : null;
  const userObj =
    raw.user && typeof raw.user === "object"
      ? (raw.user as Record<string, unknown>)
      : null;

  const authorName =
    String(
      raw.user_name ??
        raw.author_name ??
        (typeof raw.author === "string" ? raw.author : authorObj?.name ?? authorObj?.full_name) ??
        userObj?.name ??
        userObj?.full_name ??
        raw.user_email ??
        raw.email ??
        "Unknown Contributor",
    ).trim() || "Unknown Contributor";

  const authorRole = normalizeRole(
    raw.user_role ??
      raw.author_role ??
      raw.role ??
      authorObj?.role ??
      userObj?.role ??
      (raw.is_admin ? "admin" : "user"),
  );

  const sector =
    slugify(
      String(raw.sector ?? raw.sector_slug ?? raw.category ?? raw.domain ?? "general"),
    ) || "general";
  const categorySlug =
    slugify(String(raw.categorySlug ?? raw.category_slug ?? sector)) || sector;

  const rawSeo =
    raw.seo && typeof raw.seo === "object" ? (raw.seo as Record<string, unknown>) : {};
  const validSchemas = new Set([
    "Article",
    "WebPage",
    "GovernmentService",
    "FAQPage",
    "Product",
  ]);
  const rawSchema = String(rawSeo.schemaType ?? raw.schema_type ?? "Article");

  return {
    id,
    slug,
    title,
    sector,
    categorySlug,
    summary,
    directAnswer,
    body,
    readTime,
    authorName,
    authorRole,
    wordCount,
    createdAt: String(raw.created_at ?? raw.createdAt ?? new Date().toISOString()),
    updatedAt: String(raw.updated_at ?? raw.updatedAt ?? raw.created_at ?? new Date().toISOString()),
    featuredImage:
      typeof raw.featuredImage === "string"
        ? raw.featuredImage
        : typeof raw.featured_image === "string"
          ? raw.featured_image
          : undefined,
    faqData: normalizeFaqs(raw.faqData ?? raw.faq_data ?? raw.faqs),
    seo: {
      title: String(rawSeo.title ?? raw.seo_title ?? title).slice(0, 200),
      description: String(rawSeo.description ?? raw.seo_description ?? summary).slice(0, 500),
      focusKeyword: String(rawSeo.focusKeyword ?? raw.focus_keyword ?? "").slice(0, 120) || undefined,
      keywords: Array.isArray(rawSeo.keywords)
        ? rawSeo.keywords.map((k) => String(k).slice(0, 80)).slice(0, 30)
        : Array.isArray(raw.keywords)
          ? raw.keywords.map((k) => String(k).slice(0, 80)).slice(0, 30)
          : undefined,
      schemaType: validSchemas.has(rawSchema)
        ? (rawSchema as MasterAgentBlog["seo"]["schemaType"])
        : "Article",
    },
  };
}

function buildContributorsSummary(
  blogs: MasterAgentBlog[],
  rawSummary: unknown,
): ContributorSummary[] {
  if (Array.isArray(rawSummary) && rawSummary.length > 0) {
    return rawSummary
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const row = item as Record<string, unknown>;
        return {
          userName: String(row.user_name ?? row.userName ?? row.name ?? "Unknown"),
          userRole: normalizeRole(row.user_role ?? row.userRole ?? row.role),
          blogCount: Number(row.blog_count ?? row.blogCount ?? row.count ?? 0),
        };
      })
      .filter((x): x is ContributorSummary => x !== null)
      .sort((a, b) => b.blogCount - a.blogCount || a.userName.localeCompare(b.userName));
  }

  const map = new Map<string, ContributorSummary>();
  for (const blog of blogs) {
    const key = `${blog.authorRole}::${blog.authorName.toLowerCase()}`;
    const existing = map.get(key);
    if (existing) {
      existing.blogCount += 1;
    } else {
      map.set(key, {
        userName: blog.authorName,
        userRole: blog.authorRole,
        blogCount: 1,
      });
    }
  }
  return [...map.values()].sort(
    (a, b) => b.blogCount - a.blogCount || a.userName.localeCompare(b.userName),
  );
}

function extractBlogsPayload(payload: unknown): {
  blogs: MasterAgentBlog[];
  usersSummary: ContributorSummary[];
  total: number;
  workspaceId?: string;
} {
  let rawBlogs: unknown[] = [];
  let rawSummary: unknown = undefined;
  let workspaceId: string | undefined;

  if (Array.isArray(payload)) {
    rawBlogs = payload;
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    workspaceId = typeof obj.workspace_id === "string" ? obj.workspace_id : undefined;
    rawSummary = obj.users_summary ?? obj.usersSummary ?? obj.contributors;
    if (Array.isArray(obj.blogs)) rawBlogs = obj.blogs;
    else if (Array.isArray(obj.data)) rawBlogs = obj.data;
    else if (Array.isArray(obj.items)) rawBlogs = obj.items;
    else if (obj.data && typeof obj.data === "object") {
      const nested = obj.data as Record<string, unknown>;
      if (Array.isArray(nested.blogs)) rawBlogs = nested.blogs;
      else if (Array.isArray(nested.items)) rawBlogs = nested.items;
      rawSummary = rawSummary ?? nested.users_summary ?? nested.usersSummary;
    }
  }

  const blogs = rawBlogs
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map(normalizeBlog);

  return {
    blogs,
    usersSummary: buildContributorsSummary(blogs, rawSummary),
    total: blogs.length,
    workspaceId,
  };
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
      action?: "fetch_admin_blogs" | "request_passcode" | "verify_passcode";
      passcode?: string;
      workspaceId?: string;
      requestId?: string;
    };

    const action = body.action || "fetch_admin_blogs";

    if (action === "request_passcode") {
      const workspaceId = extractWorkspaceId(body.workspaceId);
      if (!workspaceId) {
        return NextResponse.json(
          { success: false, message: "Workspace ID is required to request a 4-digit passcode." },
          { status: 400 },
        );
      }
      const upstream = await fetch(
        `${MASTERAGENTS_API_URL}/api/workspace/blogs/passcode/${encodeURIComponent(workspaceId)}`,
        { method: "GET", cache: "no-store", signal: AbortSignal.timeout(15000) },
      );
      const json = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return NextResponse.json(
          {
            success: false,
            message: json.detail || json.message || `MasterAgents returned ${upstream.status}`,
          },
          { status: upstream.status },
        );
      }
      return NextResponse.json({
        success: true,
        data: {
          requestId: json.request_id,
          expiresInSeconds: json.expires_in_seconds,
          workspaceName: json.workspace_name,
        },
      });
    }

    if (action === "verify_passcode") {
      const passcode = (body.passcode || "").trim();
      const requestId = (body.requestId || "").trim();
      const workspaceId = extractWorkspaceId(body.workspaceId);
      if (!requestId || !passcode) {
        return NextResponse.json(
          { success: false, message: "Request ID and 4-digit passcode are required." },
          { status: 400 },
        );
      }
      const upstream = await fetch(`${MASTERAGENTS_API_URL}/api/workspace/blogs/passcode/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          request_id: requestId,
          passcode,
          workspace_id: workspaceId || null,
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
      const json = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        return NextResponse.json(
          {
            success: false,
            message: json.detail || json.message || "Invalid or expired 4-digit passcode",
          },
          { status: upstream.status },
        );
      }
      return NextResponse.json({
        success: true,
        data: extractBlogsPayload(json),
      });
    }

    // Default: direct call to https://masteragents.cloud.run/api/admin/blogs
    const passcodeOrToken = (
      body.passcode ||
      process.env.MASTERAGENTS_API_TOKEN ||
      ""
    ).trim();

    if (!passcodeOrToken) {
      return NextResponse.json(
        { success: false, message: "Please enter the passcode or access token." },
        { status: 400 },
      );
    }

    const upstream = await fetch(`${MASTERAGENTS_API_URL}/api/admin/blogs`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${passcodeOrToken}`,
        "X-Admin-Passcode": passcodeOrToken,
        "X-Passcode": passcodeOrToken,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    const json = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = json.detail || json.message || `MasterAgents returned status ${upstream.status}`;
      return NextResponse.json(
        {
          success: false,
          message:
            upstream.status === 401 || upstream.status === 403
              ? `${detail} (If you are using a 4-digit workspace code, switch to the "4-Digit Workspace Passcode" tab in this modal.)`
              : detail,
        },
        { status: upstream.status },
      );
    }

    return NextResponse.json({
      success: true,
      data: extractBlogsPayload(json),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message:
          err instanceof Error ? err.message : "Failed to connect to MasterAgents API",
      },
      { status: 502 },
    );
  }
}
