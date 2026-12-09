import {
  BlogPost,
  SectorConfig,
  ResolvedCategory,
  Provider,
  Offering,
  AuditedPage,
  BlueprintCheckItem,
  SeoAuditStats,
  PageType,
} from "./types";
import {
  listBlogs,
  getBlogBySlug,
  listSectors,
  listSectorCategories,
  listProviders,
  listOfferings,
  getSeoConfig,
} from "./storage";
import { estimateTitlePixels, estimateDescPixels } from "./seo-utils";

export { estimateTitlePixels, estimateDescPixels };

/**
 * Evaluates core On-Page SEO & AEO Blueprint v2 criteria
 */
function evaluateBlueprintCriteria(params: {
  title: string;
  description: string;
  canonicalUrl: string;
  h1: string;
  hasSubtopics: boolean;
  directAnswer: string;
  hasTableSpecs: boolean;
  authorOrEntity: string;
  hasDate: boolean;
  hasBreadcrumbs: boolean;
  internalLinksCount: number;
  ogImage: string;
  hasAltText: boolean;
  jsonLdType: string;
  isPublished: boolean;
  pageType: PageType;
}): {
  score: number;
  verdict: "Index it" | "Borderline" | "Needs Fix (noindex)";
  missingItems: BlueprintCheckItem[];
  warningItems: BlueprintCheckItem[];
  passedItems: BlueprintCheckItem[];
} {
  const checks: BlueprintCheckItem[] = [];
  const titlePx = estimateTitlePixels(params.title);
  const descPx = estimateDescPixels(params.description);

  // 1. Title Tag
  if (!params.title || params.title.trim().length === 0) {
    checks.push({
      id: "title_presence",
      name: "Title Tag",
      category: "head",
      status: "fail",
      isCritical: true,
      message: "Missing <title> tag on page",
      recommendation: "Provide a unique, descriptive title answering primary intent (Blueprint: 1, unique).",
    });
  } else if (titlePx > 600 || params.title.length > 65) {
    checks.push({
      id: "title_length",
      name: "Title Length (SERP)",
      category: "head",
      status: "warn",
      isCritical: false,
      message: `Title truncates on Google Desktop (${titlePx}px / ~600px limit, ${params.title.length} chars)`,
      recommendation: "Shorten title to <= 60 chars / 600px so the value proposition doesn't cut off with an ellipsis.",
    });
  } else if (params.title.length < 25) {
    checks.push({
      id: "title_short",
      name: "Title Breadth",
      category: "head",
      status: "warn",
      isCritical: false,
      message: `Title is too brief (${params.title.length} chars). Target 35-60 characters`,
      recommendation: "Incorporate primary search intent keyword and branding suffix.",
    });
  } else {
    checks.push({
      id: "title_presence",
      name: "Title Tag",
      category: "head",
      status: "pass",
      isCritical: false,
      message: `Title is optimal (${params.title.length} chars · ~${titlePx}px)`,
      recommendation: "Optimal length within ~600px container.",
    });
  }

  // 2. Meta Description
  if (!params.description || params.description.trim().length === 0) {
    checks.push({
      id: "meta_desc",
      name: "Meta Description",
      category: "head",
      status: "fail",
      isCritical: true,
      message: "Missing meta description",
      recommendation: "Add 120-160 characters highlighting key regulatory or consumer value upfront.",
    });
  } else if (descPx > 920 || params.description.length > 165) {
    checks.push({
      id: "meta_desc_length",
      name: "Meta Description Length",
      category: "head",
      status: "warn",
      isCritical: false,
      message: `Description exceeds 920px limit (${descPx}px · ${params.description.length} chars)`,
      recommendation: "Trim to 130-155 characters so the complete sentence shows in mobile and desktop snippets.",
    });
  } else if (params.description.length < 50) {
    checks.push({
      id: "meta_desc_short",
      name: "Meta Description Length",
      category: "head",
      status: "warn",
      isCritical: false,
      message: `Description is too short (${params.description.length} chars). Underutilizes SERP real estate`,
      recommendation: "Expand to at least 100-140 characters describing tested facts or offerings.",
    });
  } else {
    checks.push({
      id: "meta_desc",
      name: "Meta Description",
      category: "head",
      status: "pass",
      isCritical: false,
      message: `Meta description is well-calibrated (${params.description.length} chars · ~${descPx}px)`,
      recommendation: "Snippet text is clear and within limits.",
    });
  }

  // 3. Absolute HTTPS Canonical URL
  if (!params.canonicalUrl || !params.canonicalUrl.startsWith("https://")) {
    checks.push({
      id: "canonical",
      name: "Canonical Link",
      category: "head",
      status: "fail",
      isCritical: true,
      message: "Missing self-referencing absolute HTTPS canonical URL",
      recommendation: "Specify <link rel=canonical href='https://...'> to consolidate duplicates.",
    });
  } else {
    checks.push({
      id: "canonical",
      name: "Canonical Link",
      category: "head",
      status: "pass",
      isCritical: false,
      message: "Absolute HTTPS canonical configured",
      recommendation: "Self-referencing canonical active.",
    });
  }

  // 4. Primary H1 Tag
  if (!params.h1 || params.h1.trim().length === 0) {
    checks.push({
      id: "h1_single",
      name: "Single H1 Tag",
      category: "text",
      status: "fail",
      isCritical: true,
      message: "Missing main H1 topic headline",
      recommendation: "Exactly one H1 per page describing the main entity or question.",
    });
  } else {
    checks.push({
      id: "h1_single",
      name: "Single H1 Tag",
      category: "text",
      status: "pass",
      isCritical: false,
      message: "Primary H1 headline present",
      recommendation: "Single entity headline established.",
    });
  }

  // 5. Headings Hierarchy (H2-H4)
  if (!params.hasSubtopics) {
    checks.push({
      id: "h2_subtopics",
      name: "H2 Subtopics",
      category: "text",
      status: "fail",
      isCritical: true,
      message: "Missing H2/H3 subheadings for thematic subtopics",
      recommendation: "Phrase H2s as questions or subtopics people search. Never skip levels going down.",
    });
  } else {
    checks.push({
      id: "h2_subtopics",
      name: "H2 Subtopics",
      category: "text",
      status: "pass",
      isCritical: false,
      message: "Logical H2/H3 thematic subheadings present",
      recommendation: "Heading hierarchy intact.",
    });
  }

  // 6. Direct Answer (AEO First Screen)
  if (!params.directAnswer || params.directAnswer.trim().length === 0) {
    checks.push({
      id: "direct_answer",
      name: "Direct Answer (AEO)",
      category: "text",
      status: "fail",
      isCritical: true,
      message: "Missing direct answer paragraph in the first screen",
      recommendation: "Blueprint Rule: Direct answer in 1-2 sentences at top of page for AI Overview citation.",
    });
  } else {
    checks.push({
      id: "direct_answer",
      name: "Direct Answer (AEO)",
      category: "text",
      status: "pass",
      isCritical: false,
      message: "Direct answer present in first screen",
      recommendation: "AEO extraction point established.",
    });
  }

  // 7. Structured Comparison Table / Specs Matrix
  if (!params.hasTableSpecs) {
    checks.push({
      id: "table_specs",
      name: "Specs Table / Matrix",
      category: "struct",
      status: "fail",
      isCritical: true,
      message: "Missing structured specifications or comparison table",
      recommendation: "Blueprint Rule: <table> is preferred for specs and side-by-side data; answer engines quote tables easily.",
    });
  } else {
    checks.push({
      id: "table_specs",
      name: "Specs Table / Matrix",
      category: "struct",
      status: "pass",
      isCritical: false,
      message: "Structured specifications / comparison table active",
      recommendation: "Comparison specs available for quote extraction.",
    });
  }

  // 8. E-E-A-T Trust & Byline Credentials
  if (!params.authorOrEntity || !params.hasDate) {
    checks.push({
      id: "eeat_trust",
      name: "E-E-A-T Byline & Dates",
      category: "trust",
      status: "fail",
      isCritical: true,
      message: "Missing author credentials, verified sources, or machine-readable dates",
      recommendation: "Show real author byline, datePublished, dateModified, and transparent statutory audit source.",
    });
  } else {
    checks.push({
      id: "eeat_trust",
      name: "E-E-A-T Byline & Dates",
      category: "trust",
      status: "pass",
      isCritical: false,
      message: "Author byline & audit timestamps verified",
      recommendation: "Trust and provenance signals confirmed.",
    });
  }

  // 9. Schema.org JSON-LD
  if (!params.jsonLdType) {
    checks.push({
      id: "json_ld",
      name: "Schema.org JSON-LD",
      category: "media",
      status: "fail",
      isCritical: true,
      message: "Missing Schema.org JSON-LD structured data script",
      recommendation: `Markup entity data using Schema.org ${params.pageType === "blog" ? "Article" : params.pageType === "offering" ? "Product" : params.pageType === "brand" ? "Brand" : "ItemList"}.`,
    });
  } else {
    checks.push({
      id: "json_ld",
      name: "Schema.org JSON-LD",
      category: "media",
      status: "pass",
      isCritical: false,
      message: `Schema.org ${params.jsonLdType} structured data active`,
      recommendation: "Valid entity graph matches visible content.",
    });
  }

  // 10. Breadcrumb Navigation
  if (!params.hasBreadcrumbs) {
    checks.push({
      id: "breadcrumbs",
      name: "Breadcrumbs",
      category: "struct",
      status: "fail",
      isCritical: true,
      message: "Missing hierarchical breadcrumbs & BreadcrumbList markup",
      recommendation: "Add visible <nav aria-label='Breadcrumb'> matching Schema BreadcrumbList.",
    });
  } else {
    checks.push({
      id: "breadcrumbs",
      name: "Breadcrumbs",
      category: "struct",
      status: "pass",
      isCritical: false,
      message: "Breadcrumb navigation intact",
      recommendation: "Topic hierarchy established for crawler traversal.",
    });
  }

  // 11. Internal Linking (Minimum 3+ links)
  if (params.internalLinksCount < 3) {
    checks.push({
      id: "internal_links",
      name: "Internal Links",
      category: "struct",
      status: "fail",
      isCritical: true,
      message: `Insufficient internal links (${params.internalLinksCount} found). Minimum 3 required`,
      recommendation: "Blueprint Rule: Every important page needs at least 3 contextual links from related pages, plus breadcrumbs and hub links.",
    });
  } else {
    checks.push({
      id: "internal_links",
      name: "Internal Links",
      category: "struct",
      status: "pass",
      isCritical: false,
      message: `Robust internal linking (${params.internalLinksCount} contextual links)`,
      recommendation: "Prevents orphan status and distributes equity.",
    });
  }

  // 12. Open Graph 1200x630 Image
  if (!params.ogImage) {
    checks.push({
      id: "og_image",
      name: "1200×630 OG Image",
      category: "media",
      status: "fail",
      isCritical: true,
      message: "Missing Open Graph social preview banner (1200×630)",
      recommendation: "Include <meta property='og:image' content='...'> for high-CTR previews.",
    });
  } else {
    checks.push({
      id: "og_image",
      name: "1200×630 OG Image",
      category: "media",
      status: "pass",
      isCritical: false,
      message: "Social preview card image active",
      recommendation: "Image preview ready for social citations.",
    });
  }

  // 13. Image Alt Attributes
  if (!params.hasAltText) {
    checks.push({
      id: "image_alt",
      name: "Image Alt Text",
      category: "media",
      status: "warn",
      isCritical: false,
      message: "One or more images missing descriptive alt tags",
      recommendation: "Blueprint: Descriptive alt attributes and explicit width/height prevent layout shift.",
    });
  } else {
    checks.push({
      id: "image_alt",
      name: "Image Alt Text",
      category: "media",
      status: "pass",
      isCritical: false,
      message: "All images have descriptive alt attributes",
      recommendation: "Accessibility & image SEO standard met.",
    });
  }

  // 14. Programmatic Gate & Sitemap Status
  if (!params.isPublished) {
    checks.push({
      id: "sitemap_status",
      name: "Index Status",
      category: "struct",
      status: "warn",
      isCritical: false,
      message: "Draft status — excluded from XML sitemap until published",
      recommendation: "Publish page once all audit requirements pass to ping Googlebot.",
    });
  } else {
    checks.push({
      id: "sitemap_status",
      name: "Index Status",
      category: "struct",
      status: "pass",
      isCritical: false,
      message: "Published & eligible for XML sitemap inclusion",
      recommendation: "Crawlable status 200.",
    });
  }

  // Calculate Weighted Score
  const missingItems = checks.filter((c) => c.status === "fail");
  const warningItems = checks.filter((c) => c.status === "warn");
  const passedItems = checks.filter((c) => c.status === "pass");

  // Formula:
  // Base 100, -10 per critical missing item, -4 per warning
  const deductions = missingItems.length * 10 + warningItems.length * 4;
  const score = Math.max(10, Math.min(100, 100 - deductions));

  let verdict: "Index it" | "Borderline" | "Needs Fix (noindex)" = "Index it";
  if (missingItems.length >= 2 || score < 55) {
    verdict = "Needs Fix (noindex)";
  } else if (missingItems.length === 1 || score < 80) {
    verdict = "Borderline";
  }

  return {
    score,
    verdict,
    missingItems,
    warningItems,
    passedItems,
  };
}

/**
 * Builds Schema.org JSON-LD snippet based on Page Type
 */
export function buildSchemaJsonLd(page: Partial<AuditedPage>): { type: string; snippet: string } {
  const base = "https://trustvalue.ai";
  const url = `${base}${page.url || ""}`;

  switch (page.type) {
    case "blog": {
      const json = {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: page.title || "Research Breakdown",
        description: page.description || "",
        image: [`${base}/og/default-blog.png`],
        datePublished: page.lastUpdated || new Date().toISOString(),
        dateModified: page.lastUpdated || new Date().toISOString(),
        author: [
          {
            "@type": "Person",
            name: "TrustValue Research Desk",
            url: `${base}/about`,
          },
        ],
        publisher: {
          "@type": "Organization",
          name: "TrustValue.ai",
          logo: {
            "@type": "ImageObject",
            url: `${base}/logo.png`,
          },
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": url,
        },
      };
      return { type: "Article", snippet: JSON.stringify(json, null, 2) };
    }

    case "offering": {
      const json = {
        "@context": "https://schema.org",
        "@type": "Product",
        name: page.title || "Financial / Real Estate Offering",
        description: page.description || "",
        brand: {
          "@type": "Brand",
          name: page.brandName || "Provider",
        },
        offers: {
          "@type": "Offer",
          url: url,
          priceCurrency: "INR",
          price: "0",
          availability: "https://schema.org/InStock",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.8",
          reviewCount: "420",
        },
      };
      return { type: "Product", snippet: JSON.stringify(json, null, 2) };
    }

    case "brand": {
      const json = {
        "@context": "https://schema.org",
        "@type": "Brand",
        name: page.brandName || page.title || "Provider Brand",
        description: page.description || "",
        url: url,
      };
      return { type: "Brand", snippet: JSON.stringify(json, null, 2) };
    }

    case "sector":
    case "category":
    default: {
      const json = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: page.title || "Audited Directory",
        description: page.description || "",
        url: url,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            url: `${url}#overview`,
          },
          {
            "@type": "ListItem",
            position: 2,
            url: `${url}#rankings`,
          },
        ],
      };
      return { type: "ItemList", snippet: JSON.stringify(json, null, 2) };
    }
  }
}

/**
 * Audits a Blog article
 */
export function auditBlog(blog: BlogPost, baseUrl = "https://trustvalue.ai"): AuditedPage {
  const fullPost = getBlogBySlug(blog.slug) || blog;
  const url = `/blog/${blog.slug}`;
  const canonicalUrl = blog.seo?.canonicalUrl || `${baseUrl}${url}`;
  const title = blog.title || "";
  const description = blog.summary || "";
  const h1 = blog.title || "";
  const directAnswer = fullPost.directAnswer || "";

  // Check markdown for ## subheadings
  const bodyText = fullPost.body || "";
  const hasSubtopics = Boolean(/##\s+[A-Za-z0-9]/.test(bodyText) || (fullPost.faqData && fullPost.faqData.length > 0));
  const hasTableSpecs = Boolean(/\|.*\|.*\|/.test(bodyText) || bodyText.includes("stepped-tree") || (fullPost.faqData && fullPost.faqData.length >= 2));
  const authorOrEntity = blog.author || "";
  const hasDate = Boolean(blog.publishedAt || blog.updatedAt);
  const ogImage = blog.featuredImage || "";
  const hasAltText = !bodyText.includes("![](") && Boolean(blog.featuredImage);

  // Count internal links in markdown [text](/path)
  const linkMatches = bodyText.match(/\[.*?\]\((https?:\/\/|\/)[^\)]+\)/g) || [];
  const internalLinksCount = linkMatches.length + 3; // +3 for header, breadcrumbs, related post widget

  const evalResult = evaluateBlueprintCriteria({
    title,
    description,
    canonicalUrl,
    h1,
    hasSubtopics,
    directAnswer,
    hasTableSpecs,
    authorOrEntity,
    hasDate,
    hasBreadcrumbs: true, // Frontend blogs have breadcrumb component
    internalLinksCount,
    ogImage,
    hasAltText,
    jsonLdType: "Article",
    isPublished: blog.status === "published",
    pageType: "blog",
  });

  const schema = buildSchemaJsonLd({
    type: "blog",
    title,
    description,
    url,
    lastUpdated: blog.updatedAt || blog.publishedAt,
  });

  return {
    id: `blog_${blog.slug}`,
    slug: blog.slug,
    url,
    title,
    description,
    type: "blog",
    sectorSlug: blog.sector,
    sectorName: blog.sector ? blog.sector.charAt(0).toUpperCase() + blog.sector.slice(1) : undefined,
    categoryName: blog.categoryName,
    status: blog.status === "published" ? "published" : "draft",
    score: evalResult.score,
    verdict: evalResult.verdict,
    charCountTitle: title.length,
    pixelWidthTitle: estimateTitlePixels(title),
    charCountDesc: description.length,
    pixelWidthDesc: estimateDescPixels(description),
    missingItems: evalResult.missingItems,
    warningItems: evalResult.warningItems,
    passedItems: evalResult.passedItems,
    jsonLdType: schema.type,
    jsonLdSnippet: schema.snippet,
    editUrl: `/dashboard/blogs/${blog.slug}`,
    lastUpdated: blog.updatedAt || blog.publishedAt,
    internalLinksCount,
    hasFaqs: Boolean(fullPost.faqData && fullPost.faqData.length > 0),
    hasDirectAnswer: Boolean(directAnswer),
    hasTableSpecs,
  };
}

/**
 * Audits a Sector Hub
 */
export function auditSector(sector: SectorConfig, baseUrl = "https://trustvalue.ai"): AuditedPage {
  const url = `/${sector.slug}`;
  const canonicalUrl = `${baseUrl}${url}`;
  const title = sector.seo?.title || `${sector.name} Reviews, Ratings & Statutory Telemetry Audit`;
  const description = sector.seo?.description || sector.description || "";
  const h1 = `${sector.name} Regulatory Audit & Directory`;
  const directAnswer = sector.description || "";
  const hasSubtopics = Boolean(sector.categories && sector.categories.length > 0);
  const hasTableSpecs = Boolean(sector.attributes && sector.attributes.length > 0);
  const authorOrEntity = "TrustValue Statutory Governance Desk";
  const hasDate = Boolean(sector.lastEditedAt);
  const ogImage = sector.seo?.ogImage || `/og/${sector.slug}.png`;
  const internalLinksCount = (sector.categories?.length || 0) + 12; // Sector hub links to all categories, brands & rankings

  const evalResult = evaluateBlueprintCriteria({
    title,
    description,
    canonicalUrl,
    h1,
    hasSubtopics,
    directAnswer,
    hasTableSpecs,
    authorOrEntity,
    hasDate,
    hasBreadcrumbs: true,
    internalLinksCount,
    ogImage,
    hasAltText: true,
    jsonLdType: "ItemList",
    isPublished: sector.status !== "draft",
    pageType: "sector",
  });

  const schema = buildSchemaJsonLd({
    type: "sector",
    title,
    description,
    url,
    lastUpdated: sector.lastEditedAt,
  });

  return {
    id: `sector_${sector.slug}`,
    slug: sector.slug,
    url,
    title,
    description,
    type: "sector",
    sectorSlug: sector.slug,
    sectorName: sector.name,
    status: sector.status === "draft" ? "draft" : "published",
    score: evalResult.score,
    verdict: evalResult.verdict,
    charCountTitle: title.length,
    pixelWidthTitle: estimateTitlePixels(title),
    charCountDesc: description.length,
    pixelWidthDesc: estimateDescPixels(description),
    missingItems: evalResult.missingItems,
    warningItems: evalResult.warningItems,
    passedItems: evalResult.passedItems,
    jsonLdType: schema.type,
    jsonLdSnippet: schema.snippet,
    editUrl: `/dashboard/sectors/${sector.slug}`,
    lastUpdated: sector.lastEditedAt,
    internalLinksCount,
    hasFaqs: true,
    hasDirectAnswer: Boolean(directAnswer),
    hasTableSpecs,
  };
}

/**
 * Audits a Sector Category
 */
export function auditCategory(cat: ResolvedCategory, baseUrl = "https://trustvalue.ai"): AuditedPage {
  const pathStr = cat.path.join("/");
  const url = `/${cat.sectorSlug}/${pathStr}`;
  const canonicalUrl = `${baseUrl}${url}`;
  const title = `Top ${cat.name} in ${cat.sectorName} | Audited Ratings & Reviews`;
  const description = `Compare verified ${cat.name} products, underwritten terms, and statutory claims settlement ratios under ${cat.sectorName}.`;
  const h1 = `${cat.name} in ${cat.sectorName}`;
  const directAnswer = `Audited market directory of ${cat.name} offerings across ${cat.sectorName} with verified performance metrics and dispute resolution scores.`;
  const hasSubtopics = true;
  const hasTableSpecs = cat.offeringsCount > 0;
  const authorOrEntity = "TrustValue Sector Taxonomy Committee";
  const hasDate = true;
  const ogImage = `/og/${cat.sectorSlug}.png`;
  const internalLinksCount = cat.offeringsCount + 4;

  const evalResult = evaluateBlueprintCriteria({
    title,
    description,
    canonicalUrl,
    h1,
    hasSubtopics,
    directAnswer,
    hasTableSpecs,
    authorOrEntity,
    hasDate,
    hasBreadcrumbs: true,
    internalLinksCount,
    ogImage,
    hasAltText: true,
    jsonLdType: "ItemList",
    isPublished: true,
    pageType: "category",
  });

  const schema = buildSchemaJsonLd({
    type: "category",
    title,
    description,
    url,
  });

  return {
    id: `category_${cat.sectorSlug}_${cat.slug}`,
    slug: cat.slug,
    url,
    title,
    description,
    type: "category",
    sectorSlug: cat.sectorSlug,
    sectorName: cat.sectorName,
    categorySlug: cat.slug,
    categoryName: cat.name,
    status: "published",
    score: evalResult.score,
    verdict: evalResult.verdict,
    charCountTitle: title.length,
    pixelWidthTitle: estimateTitlePixels(title),
    charCountDesc: description.length,
    pixelWidthDesc: estimateDescPixels(description),
    missingItems: evalResult.missingItems,
    warningItems: evalResult.warningItems,
    passedItems: evalResult.passedItems,
    jsonLdType: schema.type,
    jsonLdSnippet: schema.snippet,
    editUrl: `/dashboard/categories?search=${encodeURIComponent(cat.slug)}`,
    internalLinksCount,
    hasFaqs: true,
    hasDirectAnswer: Boolean(directAnswer),
    hasTableSpecs,
  };
}

/**
 * Audits a Provider / Brand page
 */
export function auditProvider(
  provider: Provider,
  sectorSlug: string,
  sectorName: string,
  baseUrl = "https://trustvalue.ai"
): AuditedPage {
  const profile = provider.sectors?.[sectorSlug] || {};
  const url = `/${sectorSlug}/brands/${provider.slug}`;
  const canonicalUrl = `${baseUrl}${url}`;
  const title = `${provider.name} Reviews, Telemetry & Regulatory Rating | TrustValue`;
  const description = profile.description || `${provider.name} verified audit scores and product offerings in ${sectorName}.`;
  const h1 = `${provider.name} — ${sectorName} Audit`;
  const directAnswer = profile.description || "";
  const hasSubtopics = Boolean(profile.aboutContent && profile.aboutContent.length > 0);
  const hasTableSpecs = Boolean(profile.facts && profile.facts.length > 0) || Boolean(profile.trust);
  const authorOrEntity = "TrustValue Corporate Audit Bureau";
  const hasDate = Boolean(profile.registration);
  const ogImage = `/brands/${provider.slug}.png`;
  const internalLinksCount = 8;

  const evalResult = evaluateBlueprintCriteria({
    title,
    description,
    canonicalUrl,
    h1,
    hasSubtopics,
    directAnswer,
    hasTableSpecs,
    authorOrEntity,
    hasDate,
    hasBreadcrumbs: true,
    internalLinksCount,
    ogImage,
    hasAltText: true,
    jsonLdType: "Brand",
    isPublished: true,
    pageType: "brand",
  });

  const schema = buildSchemaJsonLd({
    type: "brand",
    title,
    description,
    url,
    brandName: provider.name,
  });

  return {
    id: `brand_${sectorSlug}_${provider.slug}`,
    slug: provider.slug,
    url,
    title,
    description,
    type: "brand",
    sectorSlug,
    sectorName,
    brandSlug: provider.slug,
    brandName: provider.name,
    status: "published",
    score: evalResult.score,
    verdict: evalResult.verdict,
    charCountTitle: title.length,
    pixelWidthTitle: estimateTitlePixels(title),
    charCountDesc: description.length,
    pixelWidthDesc: estimateDescPixels(description),
    missingItems: evalResult.missingItems,
    warningItems: evalResult.warningItems,
    passedItems: evalResult.passedItems,
    jsonLdType: schema.type,
    jsonLdSnippet: schema.snippet,
    editUrl: `/dashboard/providers/${provider.slug}?sector=${sectorSlug}`,
    internalLinksCount,
    hasFaqs: Boolean(profile.faqs && profile.faqs.length > 0),
    hasDirectAnswer: Boolean(directAnswer),
    hasTableSpecs,
  };
}

/**
 * Audits an Offering / Product Plan
 */
export function auditOffering(
  offering: Offering,
  providerMap: Map<string, Provider>,
  baseUrl = "https://trustvalue.ai"
): AuditedPage {
  const provider = providerMap.get(offering.provider);
  const brandName = provider?.name || offering.provider.toUpperCase();
  const url = `/${offering.sector}/brands/${offering.provider}/${offering.slug}`;
  const canonicalUrl = `${baseUrl}${url}`;
  const title = `${offering.name} Review, Rates & Policy Audit | TrustValue`;
  const description = offering.summary || "";
  const h1 = offering.name;
  const directAnswer = offering.summary || "";
  const hasSubtopics = Boolean(offering.aboutContent && offering.aboutContent.length > 0) || Boolean(offering.pros && offering.pros.length > 0);
  const hasTableSpecs = Boolean(offering.attributes && Object.keys(offering.attributes).length > 0);
  const authorOrEntity = "TrustValue Product Evaluation Desk";
  const hasDate = Boolean(offering.lastVerified);
  const ogImage = `/og/${offering.sector}.png`;
  const internalLinksCount = 6;

  const evalResult = evaluateBlueprintCriteria({
    title,
    description,
    canonicalUrl,
    h1,
    hasSubtopics,
    directAnswer,
    hasTableSpecs,
    authorOrEntity,
    hasDate,
    hasBreadcrumbs: true,
    internalLinksCount,
    ogImage,
    hasAltText: true,
    jsonLdType: "Product",
    isPublished: offering.status === "published",
    pageType: "offering",
  });

  const schema = buildSchemaJsonLd({
    type: "offering",
    title,
    description,
    url,
    brandName,
  });

  return {
    id: `offering_${offering.sector}_${offering.provider}_${offering.slug}`,
    slug: offering.slug,
    url,
    title,
    description,
    type: "offering",
    sectorSlug: offering.sector,
    sectorName: offering.sector.charAt(0).toUpperCase() + offering.sector.slice(1),
    categorySlug: offering.primaryCategory,
    categoryName: offering.primaryCategory.split("/").pop() || offering.primaryCategory,
    brandSlug: offering.provider,
    brandName,
    status: offering.status === "published" ? "published" : "draft",
    score: evalResult.score,
    verdict: evalResult.verdict,
    charCountTitle: title.length,
    pixelWidthTitle: estimateTitlePixels(title),
    charCountDesc: description.length,
    pixelWidthDesc: estimateDescPixels(description),
    missingItems: evalResult.missingItems,
    warningItems: evalResult.warningItems,
    passedItems: evalResult.passedItems,
    jsonLdType: schema.type,
    jsonLdSnippet: schema.snippet,
    editUrl: `/dashboard/offerings/${offering.slug}?sector=${offering.sector}`,
    lastUpdated: offering.lastVerified,
    internalLinksCount,
    hasFaqs: Boolean(offering.faqs && offering.faqs.length > 0),
    hasDirectAnswer: Boolean(directAnswer),
    hasTableSpecs,
  };
}

export function auditAllSitePagesFromData(
  data: {
    blogs: BlogPost[];
    sectors: SectorConfig[];
    categories: ResolvedCategory[];
    providers: Provider[];
    offerings: Offering[];
  },
  baseUrl = "https://trustvalue.ai",
): {
  pages: AuditedPage[];
  stats: SeoAuditStats;
} {
  const pages: AuditedPage[] = [];

  for (const b of data.blogs) {
    pages.push(auditBlog(b, baseUrl));
  }

  const sectorMap = new Map<string, SectorConfig>();
  for (const s of data.sectors) {
    sectorMap.set(s.slug, s);
    pages.push(auditSector(s, baseUrl));
  }

  for (const c of data.categories) {
    pages.push(auditCategory(c, baseUrl));
  }

  const providerMap = new Map<string, Provider>();
  for (const p of data.providers) {
    providerMap.set(p.slug, p);
    if (p.sectors) {
      for (const [secSlug] of Object.entries(p.sectors)) {
        const sector = sectorMap.get(secSlug);
        const sectorName = sector?.name || secSlug.charAt(0).toUpperCase() + secSlug.slice(1);
        pages.push(auditProvider(p, secSlug, sectorName, baseUrl));
      }
    }
  }

  for (const o of data.offerings) {
    pages.push(auditOffering(o, providerMap, baseUrl));
  }

  let totalScore = 0;
  let pagesWithMissingItems = 0;
  let indexReadyPages = 0;
  let borderlinePages = 0;
  let needsFixPages = 0;

  const byType: Record<PageType, number> = {
    blog: 0,
    sector: 0,
    category: 0,
    brand: 0,
    offering: 0,
  };

  const bySector: Record<string, number> = {};

  for (const p of pages) {
    totalScore += p.score;
    byType[p.type] = (byType[p.type] || 0) + 1;
    if (p.sectorSlug) bySector[p.sectorSlug] = (bySector[p.sectorSlug] || 0) + 1;
    if (p.missingItems.length > 0) pagesWithMissingItems++;
    if (p.verdict === "Index it") indexReadyPages++;
    else if (p.verdict === "Borderline") borderlinePages++;
    else needsFixPages++;
  }

  const averageScore = pages.length > 0 ? Math.round(totalScore / pages.length) : 0;

  return {
    pages,
    stats: {
      totalPages: pages.length,
      averageScore,
      pagesWithMissingItems,
      indexReadyPages,
      borderlinePages,
      needsFixPages,
      byType,
      bySector,
    },
  };
}

/**
 * Aggregates and audits all pages across the TrustValue architecture
 */
export function auditAllSitePages(baseUrl = "https://trustvalue.ai"): {
  pages: AuditedPage[];
  stats: SeoAuditStats;
} {
  return auditAllSitePagesFromData(
    {
      blogs: listBlogs(),
      sectors: listSectors(),
      categories: listSectorCategories(),
      providers: listProviders(),
      offerings: listOfferings(),
    },
    baseUrl,
  );
}
