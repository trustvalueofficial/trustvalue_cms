import { cookies } from "next/headers";
import { ACCESS_COOKIE, callBackend } from "./backend-client";
import type {
  AuditEvent,
  BlogCategory,
  BlogPageContent,
  BlogPost,
  CategoryNode,
  ContentStatus,
  GlobalSeoConfig,
  HomePageContent,
  Offering,
  Provider,
  ResolvedCategory,
  Role,
  SEOMetadata,
  SectorConfig,
} from "./types";

interface SqlSectorRow {
  slug: string;
  name: string;
  icon: string;
  description: string;
  status: ContentStatus;
  config?: Record<string, unknown>;
  seo?: Partial<SEOMetadata>;
  updated_at?: string;
  published_at?: string | null;
}

interface SqlBlogRow {
  slug: string;
  title: string;
  sector_slug?: string | null;
  category_slug?: string | null;
  summary: string;
  body: string;
  status: ContentStatus;
  author_name?: string;
  read_time?: string;
  metadata?: Record<string, unknown>;
  seo?: Partial<SEOMetadata>;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

interface SqlProviderRow {
  slug: string;
  name: string;
  primary_sector_slug?: string | null;
  profile?: Record<string, unknown>;
}

interface SqlOfferingRow {
  slug: string;
  name: string;
  provider_slug: string;
  sector_slug: string;
  category_slug: string;
  status: ContentStatus;
  attributes?: Record<string, unknown>;
}

interface SqlBlogCategoryRow {
  id: string;
  slug: string;
  name: string;
  sector_slug?: string | null;
  description?: string;
  hero_title?: string;
  badge?: string;
  seo_title?: string;
  seo_description?: string;
  updated_at?: string;
}

interface SqlAuditRow {
  id: string;
  actor_email?: string | null;
  action: string;
  resource_type: string;
  resource_id?: string | null;
  status: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

async function getAccessToken(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(ACCESS_COOKIE)?.value;
}

async function requireAccessToken(): Promise<string> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error("Authentication required. Please sign in to the CMS.");
  }
  return token;
}

function normalizeSeo(raw?: Partial<SEOMetadata>): SEOMetadata {
  return {
    title: raw?.title ?? "",
    description: raw?.description ?? "",
    keywords: Array.isArray(raw?.keywords) ? raw.keywords : [],
    canonicalUrl: raw?.canonicalUrl,
    focusKeyword: raw?.focusKeyword,
    ogImage: raw?.ogImage,
    noIndex: raw?.noIndex,
    schemaType: raw?.schemaType,
  };
}

function sanitizeSlug(slug: string): string {
  return slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mapSectorFromSql(row: SqlSectorRow): SectorConfig {
  const cfg = row.config ?? {};
  return {
    ...(cfg as Partial<SectorConfig>),
    slug: row.slug,
    name: row.name,
    icon: row.icon || (cfg.icon as string) || "Layers",
    description: row.description || "",
    status: row.status || "published",
    seo: normalizeSeo(row.seo),
    lastEditedAt: row.updated_at,
  };
}

function mapBlogFromSql(row: SqlBlogRow): BlogPost {
  const meta = row.metadata ?? {};
  const sectorRaw =
    typeof meta.sectorRaw === "string"
      ? meta.sectorRaw
      : row.sector_slug || "general";
  return {
    slug: row.slug,
    title: row.title,
    sector: sectorRaw,
    readTime: row.read_time || "5 min read",
    summary: row.summary || "",
    directAnswer:
      typeof meta.directAnswer === "string" ? meta.directAnswer : undefined,
    body: row.body || "",
    content: row.body || "",
    status: row.status || "draft",
    author: row.author_name || "",
    authors: Array.isArray(meta.authors) ? (meta.authors as string[]) : undefined,
    categoryName:
      typeof meta.categoryName === "string" ? meta.categoryName : undefined,
    categorySlug: row.category_slug || undefined,
    featuredImage:
      typeof meta.featuredImage === "string" ? meta.featuredImage : undefined,
    faqData: Array.isArray(meta.faqData)
      ? (meta.faqData as BlogPost["faqData"])
      : undefined,
    views: typeof meta.views === "number" ? meta.views : 0,
    commentsCount:
      typeof meta.commentsCount === "number" ? meta.commentsCount : 0,
    relatedSlugs: Array.isArray(meta.relatedSlugs)
      ? (meta.relatedSlugs as string[])
      : undefined,
    relatedArticles:
      typeof meta.relatedArticles === "string" ? meta.relatedArticles : undefined,
    createdAt:
      (typeof meta.createdAt === "string" ? meta.createdAt : row.created_at) ||
      new Date().toISOString(),
    updatedAt: row.updated_at || new Date().toISOString(),
    publishedAt: row.published_at || undefined,
    seo: normalizeSeo(row.seo),
    lastEditedBy:
      typeof meta.lastEditedBy === "string" ? meta.lastEditedBy : undefined,
  };
}

function mapProviderFromSql(row: SqlProviderRow): Provider {
  const prof = row.profile ?? {};
  return {
    slug: row.slug,
    name: row.name,
    type: typeof prof.type === "string" ? prof.type : "Brand",
    parentGroup:
      typeof prof.parentGroup === "string" ? prof.parentGroup : undefined,
    website: typeof prof.website === "string" ? prof.website : undefined,
    sectors:
      prof.sectors && typeof prof.sectors === "object"
        ? (prof.sectors as Provider["sectors"])
        : {},
  };
}

function mapOfferingFromSql(row: SqlOfferingRow): Offering {
  const wrapper = row.attributes ?? {};
  const nestedAttrs =
    wrapper.attributes && typeof wrapper.attributes === "object"
      ? (wrapper.attributes as Record<string, unknown>)
      : wrapper;
  return {
    slug: row.slug,
    name: row.name,
    provider: row.provider_slug,
    sector: row.sector_slug,
    primaryCategory: row.category_slug,
    extraCategories: Array.isArray(wrapper.extraCategories)
      ? (wrapper.extraCategories as string[])
      : undefined,
    status: row.status === "published" ? "published" : "draft",
    lastVerified:
      typeof wrapper.lastVerified === "string"
        ? wrapper.lastVerified
        : new Date().toISOString().split("T")[0],
    summary: typeof wrapper.summary === "string" ? wrapper.summary : undefined,
    aboutContent: Array.isArray(wrapper.aboutContent)
      ? (wrapper.aboutContent as string[])
      : undefined,
    attributes: nestedAttrs,
    variants: Array.isArray(wrapper.variants)
      ? (wrapper.variants as Offering["variants"])
      : undefined,
    cities: Array.isArray(wrapper.cities)
      ? (wrapper.cities as string[])
      : undefined,
    pros: Array.isArray(wrapper.pros) ? (wrapper.pros as string[]) : undefined,
    cons: Array.isArray(wrapper.cons) ? (wrapper.cons as string[]) : undefined,
    faqs: Array.isArray(wrapper.faqs)
      ? (wrapper.faqs as Offering["faqs"])
      : undefined,
    sources: Array.isArray(wrapper.sources)
      ? (wrapper.sources as Offering["sources"])
      : undefined,
  };
}

/* ----------------------------- SECTORS ----------------------------- */

export async function listSectors(): Promise<SectorConfig[]> {
  const token = await getAccessToken();
  const endpoint = token
    ? "/api/v1/cms/sectors?limit=500"
    : "/api/v1/public/sectors?limit=500";
  const res = await callBackend<SqlSectorRow[]>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !Array.isArray(res.body.data)) return [];
  return res.body.data
    .map(mapSectorFromSql)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getSectorBySlug(slug: string): Promise<SectorConfig | null> {
  const token = await getAccessToken();
  const clean = sanitizeSlug(slug);
  const endpoint = token
    ? `/api/v1/cms/sectors/${clean}`
    : `/api/v1/public/sectors/${clean}`;
  const res = await callBackend<SqlSectorRow>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !res.body.data) return null;
  return mapSectorFromSql(res.body.data);
}

export async function saveSector(sector: SectorConfig): Promise<SectorConfig> {
  const token = await requireAccessToken();
  const { slug, name, icon, description, status, seo, ...rest } = sector;
  const cleanSlug = sanitizeSlug(slug);
  const res = await callBackend<SqlSectorRow>(
    `/api/v1/cms/sectors/${cleanSlug}`,
    {
      method: "PUT",
      body: JSON.stringify({
        slug: cleanSlug,
        name,
        icon: icon || "",
        description: description || "",
        status: status || "published",
        config: rest,
        seo: seo || {},
      }),
    },
    token,
  );
  if (!res.body.success || !res.body.data) {
    throw new Error(res.body.message || "Failed to save sector to SQL");
  }
  return mapSectorFromSql(res.body.data);
}

export async function deleteSector(slug: string): Promise<boolean> {
  const token = await requireAccessToken();
  const res = await callBackend(
    `/api/v1/cms/sectors/${sanitizeSlug(slug)}`,
    { method: "DELETE" },
    token,
  );
  return res.status === 200;
}

/* ----------------------------- BLOGS ----------------------------- */

export async function listBlogs(): Promise<BlogPost[]> {
  const token = await getAccessToken();
  const endpoint = token
    ? "/api/v1/cms/blogs?limit=1000"
    : "/api/v1/public/blogs?limit=1000";
  const res = await callBackend<SqlBlogRow[]>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !Array.isArray(res.body.data)) return [];
  return res.body.data.map(mapBlogFromSql);
}

export async function getBlogBySlug(slug: string): Promise<BlogPost | null> {
  const token = await getAccessToken();
  const clean = sanitizeSlug(slug);
  const endpoint = token
    ? `/api/v1/cms/blogs/${clean}`
    : `/api/v1/public/blogs/${clean}`;
  const res = await callBackend<SqlBlogRow>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !res.body.data) return null;
  return mapBlogFromSql(res.body.data);
}

export async function saveBlog(post: BlogPost): Promise<BlogPost> {
  const token = await requireAccessToken();
  const cleanSlug = sanitizeSlug(post.slug);
  const sectors = await listSectors();
  const sectorExists = post.sector && sectors.some((s) => s.slug === post.sector);

  const payload = {
    slug: cleanSlug,
    title: post.title,
    sectorSlug: sectorExists ? post.sector : null,
    categorySlug: post.categorySlug ?? null,
    summary: post.summary || "",
    body: post.body || post.content || "",
    status: post.status || "draft",
    authorName: post.author || (post.authors?.join(", ") ?? ""),
    readTime: post.readTime || "5 min read",
    metadata: {
      sectorRaw: post.sector,
      authors: post.authors ?? [],
      categoryName: post.categoryName ?? null,
      featuredImage: post.featuredImage ?? null,
      directAnswer: post.directAnswer ?? null,
      faqData: post.faqData ?? [],
      relatedSlugs: post.relatedSlugs ?? [],
      relatedArticles: post.relatedArticles ?? null,
      views: post.views ?? 0,
      commentsCount: post.commentsCount ?? 0,
      createdAt: post.createdAt || new Date().toISOString(),
      lastEditedBy: post.lastEditedBy ?? null,
    },
    seo: post.seo || {},
  };

  const res = await callBackend<SqlBlogRow>(
    `/api/v1/cms/blogs/${cleanSlug}`,
    { method: "PUT", body: JSON.stringify(payload) },
    token,
  );
  if (!res.body.success || !res.body.data) {
    throw new Error(res.body.message || "Failed to save blog to SQL");
  }
  return mapBlogFromSql(res.body.data);
}

export async function saveBlogsBatch(
  posts: BlogPost[],
): Promise<{ successCount: number; errors: string[] }> {
  let successCount = 0;
  const errors: string[] = [];
  for (const post of posts) {
    try {
      await saveBlog(post);
      successCount++;
    } catch (err) {
      errors.push(`${post.slug}: ${err instanceof Error ? err.message : "Failed"}`);
    }
  }
  return { successCount, errors };
}

export async function deleteBlog(slug: string): Promise<boolean> {
  const token = await requireAccessToken();
  const res = await callBackend(
    `/api/v1/cms/blogs/${sanitizeSlug(slug)}`,
    { method: "DELETE" },
    token,
  );
  return res.status === 200;
}

/* ----------------------------- BLOG CATEGORIES ----------------------------- */

export async function listBlogCategories(): Promise<BlogCategory[]> {
  const token = await getAccessToken();
  const endpoint = token
    ? "/api/v1/cms/blog-categories"
    : "/api/v1/public/blog-categories";
  const [res, blogs] = await Promise.all([
    callBackend<SqlBlogCategoryRow[]>(endpoint, { method: "GET" }, token),
    listBlogs(),
  ]);
  if (!res.body.success || !Array.isArray(res.body.data)) return [];
  return res.body.data.map((c) => ({
    id: c.id || c.slug,
    slug: c.slug,
    name: c.name,
    sectorSlug: c.sector_slug || undefined,
    description: c.description || "",
    heroTitle: c.hero_title || "",
    badge: c.badge || "",
    seoTitle: c.seo_title || "",
    seoDescription: c.seo_description || "",
    articleCount: blogs.filter(
      (b) => b.categorySlug === c.slug || b.sector === c.sector_slug || b.sector === c.slug,
    ).length,
    updatedAt: c.updated_at,
  }));
}

export async function saveBlogCategory(cat: BlogCategory): Promise<BlogCategory> {
  const token = await requireAccessToken();
  const res = await callBackend<SqlBlogCategoryRow>(
    "/api/v1/cms/blog-categories",
    {
      method: "PUT",
      body: JSON.stringify({
        slug: sanitizeSlug(cat.slug),
        name: cat.name,
        sectorSlug: cat.sectorSlug ?? null,
        description: cat.description ?? "",
        heroTitle: cat.heroTitle ?? "",
        badge: cat.badge ?? "",
        seoTitle: cat.seoTitle ?? "",
        seoDescription: cat.seoDescription ?? "",
      }),
    },
    token,
  );
  if (!res.body.success || !res.body.data) {
    throw new Error(res.body.message || "Failed to save blog category");
  }
  return { ...cat, id: res.body.data.id };
}

/* ----------------------------- PROVIDERS ----------------------------- */

export async function listProviders(): Promise<Provider[]> {
  const token = await getAccessToken();
  const endpoint = token
    ? "/api/v1/cms/providers?limit=1000"
    : "/api/v1/public/providers?limit=1000";
  const res = await callBackend<SqlProviderRow[]>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !Array.isArray(res.body.data)) return [];
  return res.body.data
    .map(mapProviderFromSql)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function getProviderBySlug(slug: string): Promise<Provider | null> {
  const token = await getAccessToken();
  const clean = sanitizeSlug(slug);
  const endpoint = token
    ? `/api/v1/cms/providers/${clean}`
    : `/api/v1/public/providers/${clean}`;
  const res = await callBackend<SqlProviderRow>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !res.body.data) return null;
  return mapProviderFromSql(res.body.data);
}

export async function saveProvider(provider: Provider): Promise<Provider> {
  const token = await requireAccessToken();
  const cleanSlug = sanitizeSlug(provider.slug);
  const sectors = await listSectors();
  const validSectorSlugs = new Set(sectors.map((s) => s.slug));
  const primarySector =
    Object.keys(provider.sectors || {}).find((s) => validSectorSlugs.has(s)) ?? null;

  const res = await callBackend<SqlProviderRow>(
    `/api/v1/cms/providers/${cleanSlug}`,
    {
      method: "PUT",
      body: JSON.stringify({
        slug: cleanSlug,
        name: provider.name,
        primarySectorSlug: primarySector,
        status: "published",
        profile: {
          type: provider.type,
          parentGroup: provider.parentGroup ?? null,
          website: provider.website ?? null,
          sectors: provider.sectors ?? {},
        },
        seo: {},
      }),
    },
    token,
  );
  if (!res.body.success || !res.body.data) {
    throw new Error(res.body.message || "Failed to save provider to SQL");
  }
  return mapProviderFromSql(res.body.data);
}

export async function saveProvidersBatch(
  providers: Provider[],
): Promise<{ successCount: number; errors: string[] }> {
  let successCount = 0;
  const errors: string[] = [];
  for (const p of providers) {
    try {
      await saveProvider(p);
      successCount++;
    } catch (err) {
      errors.push(`${p.slug}: ${err instanceof Error ? err.message : "Failed"}`);
    }
  }
  return { successCount, errors };
}

export async function deleteProvider(slug: string): Promise<boolean> {
  const token = await requireAccessToken();
  const res = await callBackend(
    `/api/v1/cms/providers/${sanitizeSlug(slug)}`,
    { method: "DELETE" },
    token,
  );
  return res.status === 200;
}

/* ----------------------------- OFFERINGS ----------------------------- */

export async function listOfferings(sector?: string): Promise<Offering[]> {
  const token = await getAccessToken();
  const query = new URLSearchParams({ limit: "1000" });
  if (sector) query.set("sectorSlug", sanitizeSlug(sector));
  const endpoint = token
    ? `/api/v1/cms/offerings?${query.toString()}`
    : `/api/v1/public/offerings?${query.toString()}`;
  const res = await callBackend<SqlOfferingRow[]>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !Array.isArray(res.body.data)) return [];
  return res.body.data.map(mapOfferingFromSql);
}

export async function getOfferingBySlug(
  slug: string,
  sector?: string,
): Promise<Offering | null> {
  const token = await getAccessToken();
  const clean = sanitizeSlug(slug);
  const endpoint = token
    ? `/api/v1/cms/offerings/${clean}`
    : `/api/v1/public/offerings/${clean}`;
  const res = await callBackend<SqlOfferingRow>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !res.body.data) return null;
  const mapped = mapOfferingFromSql(res.body.data);
  if (sector && mapped.sector !== sector) return null;
  return mapped;
}

export async function saveOffering(offering: Offering): Promise<Offering> {
  const token = await requireAccessToken();
  const cleanSlug = sanitizeSlug(offering.slug);
  const res = await callBackend<SqlOfferingRow>(
    `/api/v1/cms/offerings/${cleanSlug}`,
    {
      method: "PUT",
      body: JSON.stringify({
        slug: cleanSlug,
        name: offering.name,
        providerSlug: sanitizeSlug(offering.provider),
        sectorSlug: sanitizeSlug(offering.sector),
        categorySlug: offering.primaryCategory || "general",
        status: offering.status || "published",
        attributes: {
          attributes: offering.attributes ?? {},
          variants: offering.variants ?? [],
          summary: offering.summary ?? "",
          aboutContent: offering.aboutContent ?? [],
          extraCategories: offering.extraCategories ?? [],
          cities: offering.cities ?? [],
          pros: offering.pros ?? [],
          cons: offering.cons ?? [],
          faqs: offering.faqs ?? [],
          sources: offering.sources ?? [],
          lastVerified:
            offering.lastVerified || new Date().toISOString().split("T")[0],
        },
        seo: {},
      }),
    },
    token,
  );
  if (!res.body.success || !res.body.data) {
    throw new Error(res.body.message || "Failed to save offering to SQL");
  }
  return mapOfferingFromSql(res.body.data);
}

export async function saveOfferingsBatch(
  offerings: Offering[],
): Promise<{ successCount: number; errors: string[] }> {
  let successCount = 0;
  const errors: string[] = [];
  for (const off of offerings) {
    try {
      await saveOffering(off);
      successCount++;
    } catch (err) {
      errors.push(`${off.slug}: ${err instanceof Error ? err.message : "Failed"}`);
    }
  }
  return { successCount, errors };
}

export async function deleteOffering(slug: string): Promise<boolean> {
  const token = await requireAccessToken();
  const res = await callBackend(
    `/api/v1/cms/offerings/${sanitizeSlug(slug)}`,
    { method: "DELETE" },
    token,
  );
  return res.status === 200;
}

/* ----------------------------- SECTOR CATEGORIES ----------------------------- */

export async function listSectorCategories(): Promise<ResolvedCategory[]> {
  const [sectors, allOfferings] = await Promise.all([listSectors(), listOfferings()]);
  const result: ResolvedCategory[] = [];

  for (const sec of sectors) {
    const sectorOfferings = allOfferings.filter((o) => o.sector === sec.slug);
    const walk = (nodes: CategoryNode[] | undefined, parentPath: string[], level: number) => {
      if (!nodes) return;
      for (const n of nodes) {
        const currentPath = [...parentPath, n.slug];
        const pathStr = currentPath.join("/");
        const offeringsCount = sectorOfferings.filter(
          (o) =>
            o.primaryCategory === pathStr ||
            o.primaryCategory === n.slug ||
            o.extraCategories?.includes(pathStr) ||
            o.extraCategories?.includes(n.slug),
        ).length;
        result.push({
          sectorSlug: sec.slug,
          sectorName: sec.name,
          slug: n.slug,
          name: n.name,
          path: currentPath,
          level,
          offeringsCount,
        });
        if (n.children) walk(n.children, currentPath, level + 1);
      }
    };
    walk(sec.categories, [], 1);
  }
  return result;
}

export async function addCategoryToSector(
  sectorSlug: string,
  newCat: { slug: string; name: string; parentCategorySlug?: string; intro?: string },
): Promise<boolean> {
  const sector = await getSectorBySlug(sectorSlug);
  if (!sector) return false;
  const categories = [...(sector.categories ?? [])];
  const node: CategoryNode = {
    slug: sanitizeSlug(newCat.slug),
    name: newCat.name,
    intro: newCat.intro,
  };

  if (!newCat.parentCategorySlug) {
    if (!categories.some((c) => c.slug === node.slug)) {
      categories.push(node);
    }
  } else {
    const insertChild = (nodes: CategoryNode[]): boolean => {
      for (const n of nodes) {
        if (n.slug === newCat.parentCategorySlug) {
          n.children = n.children ?? [];
          if (!n.children.some((c) => c.slug === node.slug)) {
            n.children.push(node);
          }
          return true;
        }
        if (n.children && insertChild(n.children)) return true;
      }
      return false;
    };
    if (!insertChild(categories)) categories.push(node);
  }

  await saveSector({ ...sector, categories });
  return true;
}

export async function updateCategoryInSector(
  sectorSlug: string,
  categorySlug: string,
  updates: { name?: string; intro?: string },
): Promise<boolean> {
  const sector = await getSectorBySlug(sectorSlug);
  if (!sector?.categories) return false;

  const updateNode = (nodes: CategoryNode[]): boolean => {
    for (const n of nodes) {
      if (n.slug === categorySlug) {
        if (updates.name !== undefined) n.name = updates.name;
        if (updates.intro !== undefined) n.intro = updates.intro;
        return true;
      }
      if (n.children && updateNode(n.children)) return true;
    }
    return false;
  };
  if (!updateNode(sector.categories)) return false;
  await saveSector(sector);
  return true;
}

export async function deleteCategoryFromSector(
  sectorSlug: string,
  categorySlug: string,
): Promise<boolean> {
  const sector = await getSectorBySlug(sectorSlug);
  if (!sector?.categories) return false;

  const removeNode = (nodes: CategoryNode[]): CategoryNode[] =>
    nodes
      .filter((n) => n.slug !== categorySlug)
      .map((n) => (n.children ? { ...n, children: removeNode(n.children) } : n));

  await saveSector({ ...sector, categories: removeNode(sector.categories) });
  return true;
}

/* ----------------------------- CONFIGS & AUDIT ----------------------------- */

async function getConfigPayload<T>(key: string, fallback: T): Promise<T> {
  const token = await getAccessToken();
  const endpoint = token
    ? `/api/v1/cms/configs/${key}`
    : `/api/v1/public/configs/${key}`;
  const res = await callBackend<{ payload?: T } | T>(endpoint, { method: "GET" }, token);
  if (!res.body.success || !res.body.data) return fallback;
  const raw = res.body.data as Record<string, unknown>;
  const payload = ("payload" in raw ? raw.payload : raw) as T | undefined;
  if (!payload || (typeof payload === "object" && Object.keys(payload).length === 0)) {
    return fallback;
  }
  return payload;
}

async function saveConfigPayload<T extends object>(key: string, payload: T): Promise<T> {
  const token = await requireAccessToken();
  const res = await callBackend<{ payload: T }>(
    `/api/v1/cms/configs/${key}`,
    { method: "PUT", body: JSON.stringify({ payload }) },
    token,
  );
  if (!res.body.success || !res.body.data) {
    throw new Error(res.body.message || `Failed to save ${key}`);
  }
  return res.body.data.payload;
}

export async function getSeoConfig(): Promise<GlobalSeoConfig> {
  return getConfigPayload<GlobalSeoConfig>("seo_config", {
    canonicalBase: "https://trustvalue.ai",
    siteTitleTemplate: "%s | TrustValue Verified Research",
    allowAiBots: true,
    robotsTxt: "User-agent: *\nAllow: /\n",
    llmsTxt: "# TrustValue\n",
    updatedAt: new Date().toISOString(),
  });
}

export async function saveSeoConfig(
  patch: Partial<GlobalSeoConfig>,
): Promise<GlobalSeoConfig> {
  const current = await getSeoConfig();
  return saveConfigPayload<GlobalSeoConfig>("seo_config", {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function getHomePageContent(): Promise<HomePageContent> {
  return getConfigPayload<HomePageContent>("static_home", {
    hero: {
      descriptor: "Consumer Intelligence Network",
      titlePrimary: "Verify Before You Trust",
      titleAccent: "Every Brand & Policy",
      lead: "",
      searchPlaceholder: "Search brands, plans, sectors...",
      tryChips: [],
      promises: [],
    },
    ticker: { stateLabel: "Live Telemetry", highlightNote: "" },
    statusCard: {
      tagLabel: "Audit Index",
      title: "",
      description: "",
      targetReviews: 1000,
      lockedReviews: 0,
      counts: {
        articlesPublished: 0,
        brandsListed: 0,
        productsListed: 0,
        sectorsMapped: 0,
      },
    },
    simulator: { title: "", lead: "", tag: "", question: "", hint: "" },
    seo: { title: "TrustValue", description: "", focusKeyword: "TrustValue" },
  });
}

export async function saveHomePageContent(data: HomePageContent): Promise<HomePageContent> {
  return saveConfigPayload<HomePageContent>("static_home", {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}

export async function getBlogPageContent(): Promise<BlogPageContent> {
  return getConfigPayload<BlogPageContent>("static_blog", {
    badge: "TrustValue Knowledge Hub",
    title: "Articles, Insights & Regulatory Guides",
    description: "",
    searchPlaceholder: "Search articles...",
  });
}

export async function saveBlogPageContent(data: BlogPageContent): Promise<BlogPageContent> {
  return saveConfigPayload<BlogPageContent>("static_blog", {
    ...data,
    updatedAt: new Date().toISOString(),
  });
}

export async function listAuditLogs(): Promise<AuditEvent[]> {
  const token = await getAccessToken();
  if (!token) return [];
  const res = await callBackend<SqlAuditRow[]>(
    "/api/v1/cms/audit-logs?limit=100",
    { method: "GET" },
    token,
  );
  if (!res.body.success || !Array.isArray(res.body.data)) return [];
  return res.body.data.map((row) => ({
    id: String(row.id),
    timestamp: row.created_at,
    userId: row.actor_email || "system",
    userName: row.actor_email || "System",
    role: "superadmin" as Role,
    action: "update",
    entityType:
      (row.resource_type as AuditEvent["entityType"]) || "system",
    entityId: row.resource_id || "-",
    details: `${row.action} (${row.status})`,
  }));
}
