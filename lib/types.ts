export type Role = "superadmin" | "admin" | "editor";

export type ContentStatus = "draft" | "in_review" | "approved" | "published" | "scheduled" | "archived";

export interface CMSUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  lastLogin?: string;
}

export interface SEOMetadata {
  title: string;
  description: string;
  canonicalUrl?: string;
  focusKeyword?: string;
  keywords: string[];
  ogImage?: string;
  noIndex?: boolean;
  schemaType?: "Article" | "WebPage" | "GovernmentService" | "FAQPage" | "Product";
}

export interface SEOCheckResult {
  score: number; // 0 - 100
  titleLength: { score: number; text: string; status: "good" | "warn" | "bad" };
  descLength: { score: number; text: string; status: "good" | "warn" | "bad" };
  keywordInTitle: boolean;
  keywordInDesc: boolean;
  keywordDensity: number;
  suggestions: string[];
}

export interface CategoryNode {
  slug: string;
  name: string;
  intro?: string;
  children?: CategoryNode[];
}

export interface FAQItem {
  question?: string;
  answer?: string;
  q?: string;
  a?: string;
}

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  sectorSlug?: string;
  description?: string;
  heroTitle?: string;
  badge?: string;
  seoTitle?: string;
  seoDescription?: string;
  articleCount?: number;
  updatedAt?: string;
}

export interface AttributeDef {
  key: string;
  label: string;
  type: "currency" | "percent" | "number" | "text" | "rating" | "boolean";
  comparable?: boolean;
  filterable?: boolean;
  unit?: string;
}

export interface SectorConfig {
  slug: string;
  name: string;
  icon: string;
  description: string;
  watch?: string;
  nav?: {
    providers: string;
    categories: string;
  };
  labels?: {
    provider: string;
    providers: string;
    offering: string;
    offerings: string;
    variant: string;
    levels: string[];
  };
  maxCategoryDepth?: number;
  defaultTemplate?: string;
  location?: "none" | "optional" | "required";
  status?: ContentStatus;
  attributes?: AttributeDef[];
  categories?: CategoryNode[];
  seo?: SEOMetadata;
  lastEditedBy?: string;
  lastEditedAt?: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  sector: string;
  readTime: string;
  summary: string;
  directAnswer?: string;
  body: string;
  content?: string;
  status: ContentStatus;
  author: string;
  authors?: string[];
  categoryName?: string;
  categorySlug?: string;
  featuredImage?: string;
  faqData?: FAQItem[];
  views?: number;
  commentsCount?: number;
  relatedSlugs?: string[];
  relatedArticles?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  seo: SEOMetadata;
  lastEditedBy?: string;
}

export interface Comment {
  id: string;
  articleSlug: string;
  articleTitle?: string;
  name: string;
  email?: string;
  comment: string;
  approved: boolean;
  parentId?: string;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  role: Role;
  action: "create" | "update" | "publish" | "delete" | "status_change" | "auth";
  entityType: "sector" | "blog" | "seo" | "user" | "system" | "provider" | "offering" | "category";
  entityId: string;
  details: string;
}

export interface WebhookConfig {
  frontendRevalidateUrl: string;
  secretToken: string;
  lastPingStatus?: "success" | "error" | "pending";
  lastPingAt?: string;
}

export interface FactItem {
  key: string;
  val: string;
  citation?: string;
}

export interface WarningItem {
  text: string;
  citation?: string;
}

export interface NewsItem {
  date: string;
  title: string;
  desc: string;
  citation?: string;
}

export interface SourceRef {
  title: string;
  url: string;
  accessedOn: string;
}

export interface ProviderProfile {
  description: string;
  registration?: string;
  trust?: Record<string, string>;
  facts?: FactItem[];
  warnings?: WarningItem[];
  newsList?: NewsItem[];
  aboutContent?: string[];
  faqs?: FAQItem[];
}

export interface Provider {
  slug: string;
  name: string;
  type: string;
  parentGroup?: string;
  website?: string;
  sectors: Record<string, ProviderProfile>;
}

export interface OfferingVariant {
  slug: string;
  name: string;
  attributes: Record<string, any>;
}

export interface Offering {
  slug: string;
  provider: string;
  sector: string;
  name: string;
  primaryCategory: string;
  extraCategories?: string[];
  status: "published" | "draft";
  lastVerified: string;
  summary?: string;
  aboutContent?: string[];
  attributes: Record<string, any>;
  variants?: OfferingVariant[];
  cities?: string[];
  pros?: string[];
  cons?: string[];
  faqs?: FAQItem[];
  sources?: SourceRef[];
}

export interface ResolvedCategory {
  sectorSlug: string;
  sectorName: string;
  slug: string;
  name: string;
  path: string[];
  level: number;
  offeringsCount: number;
}

export interface GlobalSeoConfig {
  canonicalBase: string;
  siteTitleTemplate: string;
  allowAiBots: boolean;
  robotsTxt: string;
  llmsTxt: string;
  updatedAt: string;
  lastEditedBy?: string;
}

/* ----------------------------- ON-PAGE SEO & AEO BLUEPRINT V2 ----------------------------- */

export type PageType = "blog" | "sector" | "category" | "brand" | "offering";

export interface BlueprintCheckItem {
  id: string;
  name: string;
  category: "head" | "text" | "struct" | "trust" | "media";
  status: "pass" | "warn" | "fail";
  message: string;
  recommendation: string;
  isCritical: boolean;
}

export interface AuditedPage {
  id: string;
  slug: string;
  url: string;
  title: string;
  description: string;
  type: PageType;
  sectorSlug?: string;
  sectorName?: string;
  categorySlug?: string;
  categoryName?: string;
  brandSlug?: string;
  brandName?: string;
  status: "published" | "draft";
  score: number; // 0 - 100
  verdict: "Index it" | "Borderline" | "Needs Fix (noindex)";
  charCountTitle: number;
  pixelWidthTitle: number;
  charCountDesc: number;
  pixelWidthDesc: number;
  missingItems: BlueprintCheckItem[];
  warningItems: BlueprintCheckItem[];
  passedItems: BlueprintCheckItem[];
  jsonLdType: string;
  jsonLdSnippet: string;
  editUrl: string;
  lastUpdated?: string;
  internalLinksCount: number;
  hasFaqs: boolean;
  hasDirectAnswer: boolean;
  hasTableSpecs: boolean;
}

export interface SeoAuditStats {
  totalPages: number;
  averageScore: number;
  pagesWithMissingItems: number;
  indexReadyPages: number;
  borderlinePages: number;
  needsFixPages: number;
  byType: Record<PageType, number>;
  bySector: Record<string, number>;
}

export interface HomePageContent {
  hero: {
    descriptor: string;
    titlePrimary: string;
    titleAccent: string;
    lead: string;
    searchPlaceholder: string;
    tryChips: string[];
    promises: string[];
  };
  ticker: {
    stateLabel: string;
    highlightNote: string;
  };
  statusCard: {
    tagLabel: string;
    title: string;
    description: string;
    targetReviews: number;
    lockedReviews: number;
    counts: {
      articlesPublished: number;
      brandsListed: number;
      productsListed: number;
      sectorsMapped: number;
    };
  };
  simulator: {
    title: string;
    lead: string;
    tag: string;
    question: string;
    hint: string;
  };
  seo: {
    title: string;
    description: string;
    focusKeyword: string;
  };
  updatedAt?: string;
  lastEditedBy?: string;
}

export interface BlogPageContent {
  badge: string;
  title: string;
  description: string;
  searchPlaceholder: string;
  seo?: {
    title: string;
    description: string;
  };
  updatedAt?: string;
  lastEditedBy?: string;
}



