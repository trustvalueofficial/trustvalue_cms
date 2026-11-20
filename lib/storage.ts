import fs from "node:fs";
import path from "node:path";
import { SectorConfig, BlogPost, AuditEvent, Provider, Offering, ResolvedCategory, GlobalSeoConfig, HomePageContent, BlogPageContent, BlogCategory } from "./types";

interface ContentDirs {
  primary: string;
  mirrors: string[];
}

// Robust canonical content directory detection across both root and cms runtimes
function findContentDirs(): ContentDirs {
  if (process.env.CONTENT_DIR && fs.existsSync(process.env.CONTENT_DIR)) {
    return { primary: process.env.CONTENT_DIR, mirrors: [] };
  }

  const cwd = process.cwd();
  const parentContent = path.resolve(cwd, "..", "content");
  const localContent = path.resolve(cwd, "content");
  const nestedCmsContent = path.resolve(cwd, "cms", "content");

  const dirs: string[] = [];

  // When running inside cms/ folder
  if (fs.existsSync(parentContent) && fs.existsSync(path.resolve(cwd, "..", "src"))) {
    dirs.push(parentContent);
    if (fs.existsSync(localContent)) dirs.push(localContent);
  } else if (fs.existsSync(localContent)) {
    // When running at repo root
    dirs.push(localContent);
    if (fs.existsSync(nestedCmsContent)) dirs.push(nestedCmsContent);
  } else {
    fs.mkdirSync(localContent, { recursive: true });
    dirs.push(localContent);
  }

  const [primary, ...mirrors] = dirs;
  return { primary, mirrors };
}

// Atomic write helper to prevent partial writes during high concurrency
function writeJsonAtomic(filePath: string, data: any): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  try {
    fs.renameSync(tempPath, filePath);
  } catch {
    // Windows fallback if destination is momentarily locked
    fs.copyFileSync(tempPath, filePath);
    try {
      fs.unlinkSync(tempPath);
    } catch {}
  }
}

// Atomic text write helper
function writeTextAtomic(filePath: string, text: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  fs.writeFileSync(tempPath, text, "utf8");
  try {
    fs.renameSync(tempPath, filePath);
  } catch {
    fs.copyFileSync(tempPath, filePath);
    try {
      fs.unlinkSync(tempPath);
    } catch {}
  }
}

const DIRS = findContentDirs();
const CONTENT_DIR = DIRS.primary;
const SECTORS_DIR = path.join(CONTENT_DIR, "sectors");
const BLOGS_FILE = path.join(CONTENT_DIR, "blogs", "articles.json");
const BLOGS_CATEGORIES_FILE = path.join(CONTENT_DIR, "blogs", "categories.json");
const BLOGS_POSTS_DIR = path.join(CONTENT_DIR, "blogs", "posts");
const BLOGS_MANIFEST_FILE = path.join(CONTENT_DIR, "blogs", "manifest.json");
const AUDIT_FILE = path.join(CONTENT_DIR, "audit-log.json");
const PROVIDERS_FILE = path.join(CONTENT_DIR, "providers.json");
const OFFERINGS_DIR = path.join(CONTENT_DIR, "offerings");

/* ----------------------------- SECTORS ----------------------------- */

export function listSectors(): SectorConfig[] {
  if (!fs.existsSync(SECTORS_DIR)) return [];
  const files = fs.readdirSync(SECTORS_DIR).filter((f) => f.endsWith(".json"));
  const sectors: SectorConfig[] = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(SECTORS_DIR, file), "utf8");
      const parsed = JSON.parse(raw);
      sectors.push({
        ...parsed,
        status: parsed.status || "published",
      });
    } catch (e) {
      console.error(`Error loading sector file ${file}:`, e);
    }
  }

  return sectors.sort((a, b) => a.name.localeCompare(b.name));
}

export function getSectorBySlug(slug: string): SectorConfig | null {
  const filePath = path.join(SECTORS_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) return null;
  try {
    const raw = fs.readFileSync(filePath, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSector(sector: SectorConfig, editorName = "Admin"): boolean {
  if (!fs.existsSync(SECTORS_DIR)) {
    fs.mkdirSync(SECTORS_DIR, { recursive: true });
  }
  const filePath = path.join(SECTORS_DIR, `${sector.slug}.json`);
  const payload: SectorConfig = {
    ...sector,
    lastEditedBy: editorName,
    lastEditedAt: new Date().toISOString(),
  };

  writeJsonAtomic(filePath, payload);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "sectors", `${sector.slug}.json`), payload);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "update",
    entityType: "sector",
    entityId: sector.slug,
    details: `Updated sector ${sector.name} (${sector.slug}) attributes & SEO`,
  });

  return true;
}

export function deleteSector(slug: string, editorName = "Admin"): boolean {
  const filePath = path.join(SECTORS_DIR, `${slug}.json`);
  if (!fs.existsSync(filePath)) return false;

  try {
    fs.unlinkSync(filePath);
  } catch {
    return false;
  }

  // Also remove from mirrors
  for (const mirror of DIRS.mirrors) {
    const mirrorPath = path.join(mirror, "sectors", `${slug}.json`);
    if (fs.existsSync(mirrorPath)) {
      try { fs.unlinkSync(mirrorPath); } catch {}
    }
  }

  // Remove related offerings file if it exists
  const offeringsFile = path.join(OFFERINGS_DIR, `${slug}.json`);
  if (fs.existsSync(offeringsFile)) {
    try { fs.unlinkSync(offeringsFile); } catch {}
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "delete",
    entityType: "sector",
    entityId: slug,
    details: `Deleted sector ${slug} and its associated data`,
  });

  return true;
}

export function deleteCategoryFromSector(
  sectorSlug: string,
  categorySlug: string,
  editorName = "Admin"
): boolean {
  const sector = getSectorBySlug(sectorSlug);
  if (!sector || !sector.categories) return false;

  let found = false;
  const removeFromTree = (nodes: any[]): any[] => {
    return nodes.filter((n) => {
      if (n.slug === categorySlug) {
        found = true;
        return false;
      }
      if (n.children && Array.isArray(n.children)) {
        n.children = removeFromTree(n.children);
      }
      return true;
    });
  };

  sector.categories = removeFromTree(sector.categories);

  if (!found) return false;

  saveSector(sector, editorName);

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "delete",
    entityType: "category",
    entityId: `${sectorSlug}/${categorySlug}`,
    details: `Deleted category "${categorySlug}" from sector ${sectorSlug}`,
  });

  return true;
}

export function updateCategoryInSector(
  sectorSlug: string,
  categorySlug: string,
  updates: { name?: string; intro?: string },
  editorName = "Admin"
): boolean {
  const sector = getSectorBySlug(sectorSlug);
  if (!sector || !sector.categories) return false;

  let found = false;
  const updateInTree = (nodes: any[]): void => {
    for (const n of nodes) {
      if (n.slug === categorySlug) {
        if (updates.name) n.name = updates.name;
        if (updates.intro !== undefined) n.intro = updates.intro;
        found = true;
        return;
      }
      if (n.children && Array.isArray(n.children)) {
        updateInTree(n.children);
        if (found) return;
      }
    }
  };

  updateInTree(sector.categories);
  if (!found) return false;

  saveSector(sector, editorName);

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "update",
    entityType: "category",
    entityId: `${sectorSlug}/${categorySlug}`,
    details: `Updated category "${categorySlug}" in sector ${sectorSlug}`,
  });

  return true;
}

/* ----------------------------- BLOGS (High-Scale Architecture) ----------------------------- */

export function listBlogs(): BlogPost[] {
  // 1. Fast path: load lightweight manifest (ideal for 10K+ articles)
  if (fs.existsSync(BLOGS_MANIFEST_FILE)) {
    try {
      const raw = fs.readFileSync(BLOGS_MANIFEST_FILE, "utf8");
      return JSON.parse(raw);
    } catch {}
  }

  // 2. Fallback to monolithic articles.json
  if (!fs.existsSync(BLOGS_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(BLOGS_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function getBlogBySlug(slug: string): BlogPost | null {
  // 1. O(1) Fast path: Direct single-file lookup
  const postFile = path.join(BLOGS_POSTS_DIR, `${slug}.json`);
  if (fs.existsSync(postFile)) {
    try {
      const raw = fs.readFileSync(postFile, "utf8");
      return JSON.parse(raw);
    } catch (e) {
      console.error(`Failed to read post file ${postFile}:`, e);
    }
  }

  // 2. Check mirror directories
  for (const mirror of DIRS.mirrors) {
    const mirrorPostFile = path.join(mirror, "blogs", "posts", `${slug}.json`);
    if (fs.existsSync(mirrorPostFile)) {
      try {
        const raw = fs.readFileSync(mirrorPostFile, "utf8");
        return JSON.parse(raw);
      } catch {}
    }
  }

  // 3. Fallback to full articles.json
  if (fs.existsSync(BLOGS_FILE)) {
    try {
      const raw = fs.readFileSync(BLOGS_FILE, "utf8");
      const articles: BlogPost[] = JSON.parse(raw);
      const found = articles.find((b) => b.slug === slug);
      if (found) return found;
    } catch {}
  }

  // 4. Fallback to list search
  const blogs = listBlogs();
  return blogs.find((b) => b.slug === slug) || null;
}

export function listBlogCategories(): BlogCategory[] {
  // 1. Load sectors to ensure every live sector is represented as a blog category
  const sectors = listSectors();
  const blogs = listBlogs();

  // 2. Load custom category overrides from categories.json
  let savedCategories: BlogCategory[] = [];
  if (fs.existsSync(BLOGS_CATEGORIES_FILE)) {
    try {
      savedCategories = JSON.parse(fs.readFileSync(BLOGS_CATEGORIES_FILE, "utf8"));
    } catch {}
  }

  const categoryMap = new Map<string, BlogCategory>();
  for (const c of savedCategories) {
    categoryMap.set(c.slug, c);
  }

  // 3. Merge: for every sector, ensure category exists
  const result: BlogCategory[] = [];
  for (const s of sectors) {
    const existing = categoryMap.get(s.slug);
    const count = blogs.filter(
      (b) => b.sector?.toLowerCase() === s.slug.toLowerCase() || b.categorySlug?.toLowerCase() === s.slug.toLowerCase()
    ).length;

    if (existing) {
      result.push({
        ...existing,
        sectorSlug: s.slug,
        articleCount: count,
      });
      categoryMap.delete(s.slug);
    } else {
      result.push({
        id: s.slug,
        slug: s.slug,
        sectorSlug: s.slug,
        name: s.name,
        description: s.description || `Independent regulatory audit and research guides for the ${s.name} sector.`,
        heroTitle: `${s.name} Research & Regulatory Audits`,
        badge: "Regulatory Silo",
        seoTitle: `${s.name} Research & Consumer Guides | TrustValue`,
        seoDescription: `In-depth consumer research, statutory circulars, and regulatory audits across the ${s.name} sector.`,
        articleCount: count,
      });
    }
  }

  // Also include any custom editorial categories not directly named after a sector
  for (const extra of categoryMap.values()) {
    const count = blogs.filter(
      (b) => b.categorySlug?.toLowerCase() === extra.slug.toLowerCase() || b.sector?.toLowerCase() === extra.slug.toLowerCase()
    ).length;
    result.push({
      ...extra,
      articleCount: count,
    });
  }

  return result;
}

export function getBlogCategory(slug: string): BlogCategory | null {
  const categories = listBlogCategories();
  return categories.find((c) => c.slug === slug) || null;
}

export function saveBlogCategory(cat: BlogCategory, editorName = "Editor"): boolean {
  const categories = listBlogCategories();
  const existingIdx = categories.findIndex((c) => c.slug === cat.slug || c.id === cat.id);

  const updatedCat: BlogCategory = {
    ...cat,
    id: cat.id || cat.slug,
    updatedAt: new Date().toISOString(),
  };

  let toSave: BlogCategory[];
  if (existingIdx >= 0) {
    toSave = categories.map((c, i) => (i === existingIdx ? updatedCat : c));
  } else {
    toSave = [...categories, updatedCat];
  }

  writeJsonAtomic(BLOGS_CATEGORIES_FILE, toSave);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "blogs", "categories.json"), toSave);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: existingIdx >= 0 ? "update" : "create",
    entityType: "category",
    entityId: cat.slug,
    details: `${existingIdx >= 0 ? "Updated" : "Created"} blog category "${cat.name}" (${cat.slug})`,
  });

  return true;
}

export function saveBlog(post: BlogPost, editorName = "Editor"): boolean {
  const now = new Date().toISOString();

  // Normalize FAQs to { question, answer }
  const normalizedFaqs = Array.isArray(post.faqData)
    ? post.faqData.map((f) => ({
        question: f.question || f.q || "",
        answer: f.answer || f.a || "",
      }))
    : [];

  // Auto-calculate read time if missing
  const wordCount = (post.body || "").trim().split(/\s+/).filter(Boolean).length;
  const autoReadTime = post.readTime || `${Math.max(1, Math.ceil(wordCount / 200))} min read`;

  const blogToSave: BlogPost = {
    ...post,
    readTime: autoReadTime,
    faqData: normalizedFaqs,
    author: post.author || "TrustValue Research Desk",
    updatedAt: now,
    lastEditedBy: editorName,
    publishedAt: post.status === "published" ? (post.publishedAt || now) : post.publishedAt,
  };

  // 1. Atomic write to individual post file: content/blogs/posts/{slug}.json
  const targetPostFile = path.join(BLOGS_POSTS_DIR, `${blogToSave.slug}.json`);
  writeJsonAtomic(targetPostFile, blogToSave);

  // Mirror to secondary directories
  for (const mirror of DIRS.mirrors) {
    const mirrorPostFile = path.join(mirror, "blogs", "posts", `${blogToSave.slug}.json`);
    writeJsonAtomic(mirrorPostFile, blogToSave);
  }

  // 2. Update Manifest (lightweight catalog for high performance)
  let manifest: any[] = [];
  if (fs.existsSync(BLOGS_MANIFEST_FILE)) {
    try {
      manifest = JSON.parse(fs.readFileSync(BLOGS_MANIFEST_FILE, "utf8"));
    } catch {}
  }
  const mIndex = manifest.findIndex((m) => m.slug === blogToSave.slug);
  const manifestEntry = {
    slug: blogToSave.slug,
    title: blogToSave.title,
    sector: blogToSave.sector,
    readTime: blogToSave.readTime,
    summary: blogToSave.summary,
    directAnswer: blogToSave.directAnswer,
    featuredImage: blogToSave.featuredImage,
    author: blogToSave.author,
    publishedAt: blogToSave.publishedAt,
    views: blogToSave.views || 0,
    commentsCount: blogToSave.commentsCount || 0,
    status: blogToSave.status,
  };

  if (mIndex >= 0) {
    manifest[mIndex] = manifestEntry;
  } else {
    manifest.unshift(manifestEntry);
  }
  writeJsonAtomic(BLOGS_MANIFEST_FILE, manifest);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "blogs", "manifest.json"), manifest);
  }

  // 3. Keep articles.json updated (capped at latest 500 for memory safety)
  let articles: BlogPost[] = [];
  if (fs.existsSync(BLOGS_FILE)) {
    try {
      articles = JSON.parse(fs.readFileSync(BLOGS_FILE, "utf8"));
    } catch {}
  }
  const aIndex = articles.findIndex((a) => a.slug === blogToSave.slug);
  if (aIndex >= 0) {
    articles[aIndex] = blogToSave;
  } else {
    articles.unshift(blogToSave);
  }
  if (articles.length > 500) {
    articles = articles.slice(0, 500);
  }
  writeJsonAtomic(BLOGS_FILE, articles);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "blogs", "articles.json"), articles);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: now,
    userId: "active_user",
    userName: editorName,
    role: "editor",
    action: aIndex >= 0 ? "update" : "create",
    entityType: "blog",
    entityId: post.slug,
    details: `${aIndex >= 0 ? "Updated" : "Created"} blog article "${post.title}" [Status: ${post.status}]`,
  });

  return true;
}

export function saveBlogsBatch(
  posts: BlogPost[],
  editorName = "Bulk_Ingestion"
): { successCount: number; errors: string[] } {
  const errors: string[] = [];
  let successCount = 0;
  const now = new Date().toISOString();

  // Load existing manifest
  let manifest: any[] = [];
  if (fs.existsSync(BLOGS_MANIFEST_FILE)) {
    try {
      manifest = JSON.parse(fs.readFileSync(BLOGS_MANIFEST_FILE, "utf8"));
    } catch {}
  }
  const manifestMap = new Map(manifest.map((m) => [m.slug, m]));

  // Load existing articles (up to 500)
  let articles: BlogPost[] = [];
  if (fs.existsSync(BLOGS_FILE)) {
    try {
      articles = JSON.parse(fs.readFileSync(BLOGS_FILE, "utf8"));
    } catch {}
  }
  const articlesMap = new Map(articles.map((a) => [a.slug, a]));

  for (let i = 0; i < posts.length; i++) {
    const rawPost = posts[i];
    if (!rawPost.slug || !rawPost.title) {
      errors.push(`Row ${i + 1}: Missing slug or title`);
      continue;
    }

    try {
      const wordCount = (rawPost.body || "").trim().split(/\s+/).filter(Boolean).length;
      const autoReadTime = rawPost.readTime || `${Math.max(1, Math.ceil(wordCount / 200))} min read`;

      const normalizedFaqs = Array.isArray(rawPost.faqData)
        ? rawPost.faqData.map((f) => ({
            question: f.question || f.q || "",
            answer: f.answer || f.a || "",
          }))
        : [];

      const blogToSave: BlogPost = {
        ...rawPost,
        readTime: autoReadTime,
        faqData: normalizedFaqs,
        author: rawPost.author || "TrustValue Research Desk",
        sector: rawPost.sector || "general",
        status: rawPost.status || "published",
        updatedAt: now,
        lastEditedBy: editorName,
        publishedAt: rawPost.publishedAt || now,
      };

      // Write individual post file
      const postFile = path.join(BLOGS_POSTS_DIR, `${blogToSave.slug}.json`);
      writeJsonAtomic(postFile, blogToSave);
      for (const mirror of DIRS.mirrors) {
        writeJsonAtomic(path.join(mirror, "blogs", "posts", `${blogToSave.slug}.json`), blogToSave);
      }

      // Add to manifest map
      manifestMap.set(blogToSave.slug, {
        slug: blogToSave.slug,
        title: blogToSave.title,
        sector: blogToSave.sector,
        readTime: blogToSave.readTime,
        summary: blogToSave.summary,
        directAnswer: blogToSave.directAnswer,
        featuredImage: blogToSave.featuredImage,
        author: blogToSave.author,
        publishedAt: blogToSave.publishedAt,
        views: blogToSave.views || 0,
        commentsCount: blogToSave.commentsCount || 0,
        status: blogToSave.status,
      });

      // Update articles map
      articlesMap.set(blogToSave.slug, blogToSave);
      successCount++;
    } catch (err: any) {
      errors.push(`Row ${i + 1} (${rawPost.slug}): ${err?.message || "Unknown error"}`);
    }
  }

  // Save updated manifest
  const newManifest = Array.from(manifestMap.values());
  writeJsonAtomic(BLOGS_MANIFEST_FILE, newManifest);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "blogs", "manifest.json"), newManifest);
  }

  // Save updated articles.json (capped at 500)
  const newArticles = Array.from(articlesMap.values()).slice(0, 500);
  writeJsonAtomic(BLOGS_FILE, newArticles);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "blogs", "articles.json"), newArticles);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: now,
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "create",
    entityType: "blog",
    entityId: "bulk_batch",
    details: `Batch ingested ${successCount} blog articles into high-scale partition store`,
  });

  return { successCount, errors };
}

export function deleteBlog(slug: string, editorName = "Admin"): boolean {
  // 1. Remove individual post file
  const postFile = path.join(BLOGS_POSTS_DIR, `${slug}.json`);
  if (fs.existsSync(postFile)) {
    try {
      fs.unlinkSync(postFile);
    } catch {}
  }
  for (const mirror of DIRS.mirrors) {
    const mFile = path.join(mirror, "blogs", "posts", `${slug}.json`);
    if (fs.existsSync(mFile)) {
      try {
        fs.unlinkSync(mFile);
      } catch {}
    }
  }

  // 2. Remove from manifest
  if (fs.existsSync(BLOGS_MANIFEST_FILE)) {
    try {
      const manifest: any[] = JSON.parse(fs.readFileSync(BLOGS_MANIFEST_FILE, "utf8"));
      const filtered = manifest.filter((m) => m.slug !== slug);
      writeJsonAtomic(BLOGS_MANIFEST_FILE, filtered);
      for (const mirror of DIRS.mirrors) {
        writeJsonAtomic(path.join(mirror, "blogs", "manifest.json"), filtered);
      }
    } catch {}
  }

  // 3. Remove from articles.json
  const blogs = listBlogs();
  const filtered = blogs.filter((b) => b.slug !== slug);
  writeJsonAtomic(BLOGS_FILE, filtered);
  for (const mirror of DIRS.mirrors) {
    writeJsonAtomic(path.join(mirror, "blogs", "articles.json"), filtered);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "delete",
    entityType: "blog",
    entityId: slug,
    details: `Deleted blog article ${slug}`,
  });
  return true;
}

/* ----------------------------- AUDIT LOG ----------------------------- */

export function listAuditLogs(): AuditEvent[] {
  if (!fs.existsSync(AUDIT_FILE)) {
    return [
      {
        id: "aud_seed_1",
        timestamp: new Date(Date.now() - 3600000 * 4).toISOString(),
        userId: "usr_sa_001",
        userName: "Vikram Malhotra",
        role: "superadmin",
        action: "auth",
        entityType: "system",
        entityId: "cms_core",
        details: "CMS Initialized on Subdomain Architecture",
      },
      {
        id: "aud_seed_2",
        timestamp: new Date(Date.now() - 3600000 * 2).toISOString(),
        userId: "usr_ad_002",
        userName: "Ananya Deshmukh",
        role: "admin",
        action: "publish",
        entityType: "blog",
        entityId: "irdai-3-year-incontestability-rule-explained",
        details: "Approved & Published legal circular breakdown",
      },
    ];
  }
  try {
    const raw = fs.readFileSync(AUDIT_FILE, "utf8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export function recordAudit(event: AuditEvent): void {
  try {
    const logs = listAuditLogs();
    logs.unshift(event);
    fs.writeFileSync(AUDIT_FILE, JSON.stringify(logs.slice(0, 200), null, 2), "utf8");
  } catch (e) {
    console.error("Failed to write audit event:", e);
  }
}

/* ----------------------------- PROVIDERS & BRANDS ----------------------------- */

export function listProviders(): Provider[] {
  if (!fs.existsSync(PROVIDERS_FILE)) return [];
  try {
    const raw = fs.readFileSync(PROVIDERS_FILE, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading providers.json:", e);
    return [];
  }
}

export function getProviderBySlug(slug: string): Provider | null {
  const all = listProviders();
  return all.find((p) => p.slug === slug) || null;
}

export function saveProvider(provider: Provider, editorName = "Admin"): boolean {
  const providers = listProviders();
  const existingIndex = providers.findIndex((p) => p.slug === provider.slug);
  const now = new Date().toISOString();

  if (existingIndex >= 0) {
    providers[existingIndex] = provider;
  } else {
    providers.unshift(provider);
  }

  const pDir = path.dirname(PROVIDERS_FILE);
  if (!fs.existsSync(pDir)) {
    fs.mkdirSync(pDir, { recursive: true });
  }

  fs.writeFileSync(PROVIDERS_FILE, JSON.stringify(providers, null, 2), "utf8");

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: now,
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: existingIndex >= 0 ? "update" : "create",
    entityType: "provider",
    entityId: provider.slug,
    details: `${existingIndex >= 0 ? "Updated" : "Created"} provider brand "${provider.name}" (${provider.slug})`,
  });

  return true;
}

export function deleteProvider(slug: string, editorName = "Admin"): boolean {
  const providers = listProviders();
  const filtered = providers.filter((p) => p.slug !== slug);
  if (filtered.length === providers.length) return false;

  fs.writeFileSync(PROVIDERS_FILE, JSON.stringify(filtered, null, 2), "utf8");
  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "delete",
    entityType: "provider",
    entityId: slug,
    details: `Deleted provider brand ${slug}`,
  });
  return true;
}

export function saveProvidersBatch(
  providers: Provider[],
  editorName = "Bulk_Ingestion"
): { successCount: number; errors: string[] } {
  const existing = listProviders();
  const map = new Map<string, Provider>(existing.map((p) => [p.slug, p]));
  let successCount = 0;
  const errors: string[] = [];

  for (const prov of providers) {
    if (!prov.slug || !prov.name) {
      errors.push(`Invalid provider entry missing name or slug`);
      continue;
    }
    const current = map.get(prov.slug) || {
      slug: prov.slug,
      name: prov.name,
      type: prov.type || "Brand",
      sectors: {},
    };
    map.set(prov.slug, {
      ...current,
      ...prov,
      sectors: {
        ...(current.sectors || {}),
        ...(prov.sectors || {}),
      },
    });
    successCount++;
  }

  const updatedList = Array.from(map.values());
  const pDir = path.dirname(PROVIDERS_FILE);
  if (!fs.existsSync(pDir)) fs.mkdirSync(pDir, { recursive: true });
  fs.writeFileSync(PROVIDERS_FILE, JSON.stringify(updatedList, null, 2), "utf8");

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "create",
    entityType: "provider",
    entityId: "bulk_batch",
    details: `Bulk imported ${successCount} provider brands`,
  });

  return { successCount, errors };
}

/* ----------------------------- PRODUCTS & PLANS (OFFERINGS) ----------------------------- */

export function listOfferings(sector?: string): Offering[] {
  if (!fs.existsSync(OFFERINGS_DIR)) return [];
  const files = sector ? [`${sector}.json`] : fs.readdirSync(OFFERINGS_DIR).filter((f) => f.endsWith(".json"));
  const all: Offering[] = [];

  for (const f of files) {
    const sName = f.replace(/\.json$/, "");
    const full = path.join(OFFERINGS_DIR, f);
    if (!fs.existsSync(full)) continue;
    try {
      const raw = fs.readFileSync(full, "utf8");
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        for (const item of list) {
          all.push({ ...item, sector: sName });
        }
      }
    } catch (e) {
      console.error(`Error reading offerings/${f}:`, e);
    }
  }

  return all;
}

export function getOfferingBySlug(slug: string, sector?: string): Offering | null {
  const all = listOfferings(sector);
  return all.find((o) => o.slug === slug && (!sector || o.sector === sector)) || null;
}

export function saveOffering(offering: Offering, editorName = "Admin"): boolean {
  if (!offering.sector) return false;
  if (!fs.existsSync(OFFERINGS_DIR)) {
    fs.mkdirSync(OFFERINGS_DIR, { recursive: true });
  }

  const sectorFile = path.join(OFFERINGS_DIR, `${offering.sector}.json`);
  let list: Offering[] = [];
  if (fs.existsSync(sectorFile)) {
    try {
      const raw = fs.readFileSync(sectorFile, "utf8");
      list = JSON.parse(raw);
    } catch {
      list = [];
    }
  }

  const existingIndex = list.findIndex((o) => o.slug === offering.slug);
  const now = new Date().toISOString();
  const cleanOffering = {
    ...offering,
    lastVerified: offering.lastVerified || now.split("T")[0],
  };

  if (existingIndex >= 0) {
    list[existingIndex] = cleanOffering;
  } else {
    list.unshift(cleanOffering);
  }

  fs.writeFileSync(sectorFile, JSON.stringify(list, null, 2), "utf8");

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: now,
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: existingIndex >= 0 ? "update" : "create",
    entityType: "offering",
    entityId: offering.slug,
    details: `${existingIndex >= 0 ? "Updated" : "Created"} plan/offering "${offering.name}" (${offering.slug}) under ${offering.sector}`,
  });

  return true;
}

export function deleteOffering(sector: string, slug: string, editorName = "Admin"): boolean {
  const sectorFile = path.join(OFFERINGS_DIR, `${sector}.json`);
  if (!fs.existsSync(sectorFile)) return false;

  try {
    const raw = fs.readFileSync(sectorFile, "utf8");
    const list: Offering[] = JSON.parse(raw);
    const filtered = list.filter((o) => o.slug !== slug);
    if (filtered.length === list.length) return false;

    fs.writeFileSync(sectorFile, JSON.stringify(filtered, null, 2), "utf8");
    recordAudit({
      id: `aud_${Date.now()}`,
      timestamp: new Date().toISOString(),
      userId: "active_user",
      userName: editorName,
      role: "admin",
      action: "delete",
      entityType: "offering",
      entityId: slug,
      details: `Deleted plan/offering ${slug} from ${sector}`,
    });
    return true;
  } catch {
    return false;
  }
}

export function saveOfferingsBatch(
  offerings: Offering[],
  editorName = "Bulk_Ingestion"
): { successCount: number; errors: string[] } {
  const errors: string[] = [];
  let successCount = 0;
  if (!fs.existsSync(OFFERINGS_DIR)) fs.mkdirSync(OFFERINGS_DIR, { recursive: true });

  // Group by sector
  const bySector = new Map<string, Offering[]>();
  for (const o of offerings) {
    if (!o.slug || !o.name || !o.sector || !o.provider) {
      errors.push(`Invalid offering missing slug, name, sector, or provider: ${o.name || "unnamed"}`);
      continue;
    }
    const sec = o.sector.toLowerCase().trim();
    if (!bySector.has(sec)) bySector.set(sec, []);
    bySector.get(sec)!.push({
      ...o,
      sector: sec,
      lastVerified: o.lastVerified || new Date().toISOString().split("T")[0],
    });
  }

  for (const [sec, items] of bySector.entries()) {
    const sectorFile = path.join(OFFERINGS_DIR, `${sec}.json`);
    let currentList: Offering[] = [];
    if (fs.existsSync(sectorFile)) {
      try {
        currentList = JSON.parse(fs.readFileSync(sectorFile, "utf8"));
      } catch {
        currentList = [];
      }
    }

    const map = new Map<string, Offering>(currentList.map((c) => [c.slug, c]));
    for (const item of items) {
      map.set(item.slug, { ...map.get(item.slug), ...item });
      successCount++;
    }

    fs.writeFileSync(sectorFile, JSON.stringify(Array.from(map.values()), null, 2), "utf8");
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "create",
    entityType: "offering",
    entityId: "bulk_batch",
    details: `Bulk imported ${successCount} plan offerings across ${bySector.size} sectors`,
  });

  return { successCount, errors };
}

/* ----------------------------- SECTOR CATEGORIES (RELATIONAL TAXONOMY) ----------------------------- */

export function listSectorCategories(): ResolvedCategory[] {
  const sectors = listSectors();
  const offerings = listOfferings();
  const out: ResolvedCategory[] = [];

  const walk = (nodes: any[], parentPath: string[], level: number, sSlug: string, sName: string) => {
    for (const n of nodes) {
      const curPath = [...parentPath, n.slug];
      const pStr = curPath.join("/");

      // Count offerings under this category path
      const count = offerings.filter(
        (o) => o.sector === sSlug && (o.primaryCategory === pStr || o.primaryCategory.startsWith(pStr + "/"))
      ).length;

      out.push({
        sectorSlug: sSlug,
        sectorName: sName,
        slug: n.slug,
        name: n.name,
        path: curPath,
        level,
        offeringsCount: count,
      });

      if (n.children && Array.isArray(n.children)) {
        walk(n.children, curPath, level + 1, sSlug, sName);
      }
    }
  };

  for (const s of sectors) {
    if (s.categories && Array.isArray(s.categories)) {
      walk(s.categories, [], 1, s.slug, s.name);
    }
  }

  return out;
}

export function addCategoryToSector(
  sectorSlug: string,
  category: { slug: string; name: string; parentCategorySlug?: string; intro?: string },
  editorName = "Admin"
): boolean {
  const sector = getSectorBySlug(sectorSlug);
  if (!sector) return false;

  if (!sector.categories) {
    sector.categories = [];
  }

  const newNode = {
    slug: category.slug,
    name: category.name,
    ...(category.intro ? { intro: category.intro } : {}),
    children: [],
  };

  if (!category.parentCategorySlug) {
    // Top-level category in sector
    const existing = sector.categories.findIndex((c) => c.slug === category.slug);
    if (existing >= 0) {
      sector.categories[existing] = { ...sector.categories[existing], ...newNode };
    } else {
      sector.categories.push(newNode);
    }
  } else {
    // Nested child category under parentCategorySlug
    let added = false;
    const insertIntoParent = (nodes: any[]): boolean => {
      for (const node of nodes) {
        if (node.slug === category.parentCategorySlug) {
          if (!node.children) node.children = [];
          const exChild = node.children.findIndex((c: any) => c.slug === category.slug);
          if (exChild >= 0) {
            node.children[exChild] = { ...node.children[exChild], ...newNode };
          } else {
            node.children.push(newNode);
          }
          return true;
        }
        if (node.children && Array.isArray(node.children)) {
          if (insertIntoParent(node.children)) return true;
        }
      }
      return false;
    };

    added = insertIntoParent(sector.categories);
    if (!added) {
      // Fallback: append to root if parent wasn't found
      sector.categories.push(newNode);
    }
  }

  saveSector(sector, editorName);

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: new Date().toISOString(),
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "create",
    entityType: "category",
    entityId: `${sectorSlug}/${category.slug}`,
    details: `Added category "${category.name}" to sector ${sector.name}`,
  });

  return true;
}

/* ----------------------------- SEO & Crawl Directives ----------------------------- */

export const DEFAULT_SEO_CONFIG: GlobalSeoConfig = {
  canonicalBase: "https://trustvalue.ai",
  siteTitleTemplate: "%s | TrustValue Legal & Regulatory Audit",
  allowAiBots: true,
  robotsTxt: `# Default TrustValue Production robots.txt
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: CCBot
Disallow: /

Sitemap: https://trustvalue.ai/sitemap.xml`,
  llmsTxt: `# TrustValue.ai - Statutory Audit & Telemetry Knowledge Base

> TrustValue is an independent regulatory compliance and telemetry audit engine covering Insurance, Real Estate, Banking, and Healthcare sectors in India.

## Knowledge Graph & Primary Archives
- [Insurance & Claims SLA](/category/insurance): IRDAI Master Circular, 30-Day SLA, Section 45 Incontestability Precedence.
- [Real Estate & Escrow](/category/real-estate): MahaRERA Usable Carpet Area guidelines, builder delay compensation, Section 18 penalty norms.
- [Banking & Lending](/category/banking): RBI floating rate home loan reset directives, ombudsman escalation tiers.

## Verified Telemetry & Data Sources
- Empirical Benchmark Matrix: ISO/IEC 25010 Evaluated, IS 19000:2022 Statutory Standard.
- Independent Audit Ledger: Cryptographically verified telemetry logs.

## API & Feeds
- JSON Data: Available via /api/v1/ endpoints.
- Sitemap: /sitemap.xml`,
  updatedAt: new Date().toISOString(),
};

export function getSeoConfig(): GlobalSeoConfig {
  const { primary, mirrors } = findContentDirs();
  const primaryFile = path.join(primary, "seo", "seo-config.json");
  if (fs.existsSync(primaryFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(primaryFile, "utf8"));
      return { ...DEFAULT_SEO_CONFIG, ...data };
    } catch {}
  }

  for (const m of mirrors) {
    const f = path.join(m, "seo", "seo-config.json");
    if (fs.existsSync(f)) {
      try {
        const data = JSON.parse(fs.readFileSync(f, "utf8"));
        return { ...DEFAULT_SEO_CONFIG, ...data };
      } catch {}
    }
  }

  return DEFAULT_SEO_CONFIG;
}

export function saveSeoConfig(patch: Partial<GlobalSeoConfig>, editorName = "Admin"): GlobalSeoConfig {
  const current = getSeoConfig();
  const updated: GlobalSeoConfig = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
    lastEditedBy: editorName,
  };

  const { primary, mirrors } = findContentDirs();
  const allDirs = [primary, ...mirrors];

  for (const d of allDirs) {
    const dir = path.join(d, "seo");
    writeJsonAtomic(path.join(dir, "seo-config.json"), updated);
    if (updated.robotsTxt !== undefined) {
      writeTextAtomic(path.join(dir, "robots.txt"), updated.robotsTxt);
    }
    if (updated.llmsTxt !== undefined) {
      writeTextAtomic(path.join(dir, "llms.txt"), updated.llmsTxt);
    }
  }

  return updated;
}

/* ----------------------------- STATIC CONTENT (HOME PAGE & PAGES) ----------------------------- */

export const DEFAULT_HOME_PAGE: HomePageContent = {
  hero: {
    descriptor: "The Global Trust Index",
    titlePrimary: "Know before you",
    titleAccent: "trust.",
    lead: "TrustValue is where people rate and review brands, in public. Real experiences become a Trust Index for every brand and product. See what people actually lived through before you choose, whether it is a policy, a loan, a phone plan, a car or a hospital.",
    searchPlaceholder: "Search a brand, product or category",
    tryChips: [
      "Insurance",
      "Banking & loans",
      "Telecom",
      "Automobiles",
      "All 18 sectors",
    ],
    promises: [
      "No paid influence",
      "No rating ownership by businesses",
      "No rewritten history",
    ],
  },
  ticker: {
    stateLabel: "Every-Sector Index",
    highlightNote: "Insurance opens first, then banking, telecom and automobiles · 183 brands listed",
  },
  statusCard: {
    tagLabel: "Trust Index, pre-live",
    title: "Goes live at 1,000 reviews.",
    description: "An index has to earn its first number. Ours opens at a base of 1,000 the day the thousandth experience is locked.",
    targetReviews: 1000,
    lockedReviews: 0,
    counts: {
      articlesPublished: 0,
      brandsListed: 183,
      productsListed: 84,
      sectorsMapped: 18,
    },
  },
  simulator: {
    title: "One gesture. One truth. Then move on.",
    lead: "Rating here takes about seven seconds. Drag once, fine-tune if you care to, lock it. Try it now. This is a demo and nothing is submitted.",
    tag: "Demo. Nothing is submitted.",
    question: "How did it feel?",
    hint: "Don't overthink it. Your first instinct is the signal.",
  },
  seo: {
    title: "TrustValue | The Global Consumer Regulatory & Trust Index",
    description: "Independent regulatory audit, consumer trust scores, and statutory telemetries across India's core sectors.",
    focusKeyword: "Global Trust Index",
  },
};

export function getHomePageContent(): HomePageContent {
  const { primary, mirrors } = findContentDirs();
  const primaryFile = path.join(primary, "static", "home.json");
  if (fs.existsSync(primaryFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(primaryFile, "utf8"));
      return { ...DEFAULT_HOME_PAGE, ...data };
    } catch {}
  }

  for (const m of mirrors) {
    const f = path.join(m, "static", "home.json");
    if (fs.existsSync(f)) {
      try {
        const data = JSON.parse(fs.readFileSync(f, "utf8"));
        return { ...DEFAULT_HOME_PAGE, ...data };
      } catch {}
    }
  }

  return DEFAULT_HOME_PAGE;
}

export function saveHomePageContent(data: HomePageContent, editorName = "Admin"): boolean {
  const now = new Date().toISOString();
  const updated: HomePageContent = {
    ...data,
    updatedAt: now,
    lastEditedBy: editorName,
  };

  const { primary, mirrors } = findContentDirs();
  const allDirs = [primary, ...mirrors];

  for (const d of allDirs) {
    const dir = path.join(d, "static");
    writeJsonAtomic(path.join(dir, "home.json"), updated);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: now,
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "update",
    entityType: "system",
    entityId: "static_home",
    details: `Updated Home Page static content and trust metrics`,
  });

  return true;
}

export const DEFAULT_BLOG_PAGE: BlogPageContent = {
  badge: "TrustValue Knowledge Hub",
  title: "Articles, Insights & Regulatory Guides",
  description: "Evidence-backed consumer guides, statutory explainers, and regulatory circular breakdowns audited by our research desk.",
  searchPlaceholder: "Search all research guides, statutory circulars, laws, or keywords...",
  seo: {
    title: "TrustValue | Articles, Insights & Regulatory Guides",
    description: "Evidence-backed consumer guides, statutory explainers, and regulatory circular breakdowns audited by our research desk."
  }
};

export function getBlogPageContent(): BlogPageContent {
  const { primary, mirrors } = findContentDirs();
  const primaryFile = path.join(primary, "static", "blog.json");
  if (fs.existsSync(primaryFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(primaryFile, "utf8"));
      return { ...DEFAULT_BLOG_PAGE, ...data };
    } catch {}
  }

  for (const m of mirrors) {
    const f = path.join(m, "static", "blog.json");
    if (fs.existsSync(f)) {
      try {
        const data = JSON.parse(fs.readFileSync(f, "utf8"));
        return { ...DEFAULT_BLOG_PAGE, ...data };
      } catch {}
    }
  }

  return DEFAULT_BLOG_PAGE;
}

export function saveBlogPageContent(data: BlogPageContent, editorName = "Admin"): boolean {
  const now = new Date().toISOString();
  const updated: BlogPageContent = {
    ...data,
    updatedAt: now,
    lastEditedBy: editorName,
  };

  const { primary, mirrors } = findContentDirs();
  const allDirs = [primary, ...mirrors];

  for (const d of allDirs) {
    const dir = path.join(d, "static");
    writeJsonAtomic(path.join(dir, "blog.json"), updated);
  }

  recordAudit({
    id: `aud_${Date.now()}`,
    timestamp: now,
    userId: "active_user",
    userName: editorName,
    role: "admin",
    action: "update",
    entityType: "system",
    entityId: "static_blog",
    details: `Updated Blog Page static content and hero copy`,
  });

  return true;
}

