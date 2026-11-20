"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  ExternalLink,
  Code2,
  Globe,
  Layers,
  FileText,
  Shield,
  Activity,
  Link2,
  Eye,
  Sliders,
  HelpCircle,
  ListFilter,
  Zap,
  Bot,
} from "lucide-react";
import { estimateTitlePixels, estimateDescPixels } from "../../lib/seo-utils";

// --- DATA STRUCTURES FROM BLUEPRINT V2 ---

interface TagItem {
  tag: string;
  category: "head" | "text" | "struct" | "media";
  count: string;
  purpose: string;
  snippet: string;
}

const TAG_INVENTORY: TagItem[] = [
  {
    tag: "<!DOCTYPE html><html lang>",
    category: "head",
    count: "1",
    purpose: "Standards mode and accessibility. Google detects language from visible text.",
    snippet: '<!DOCTYPE html>\n<html lang="en">',
  },
  {
    tag: "<meta charset>",
    category: "head",
    count: "1, first",
    purpose: "Prevents encoding errors. Place within the first 1024 bytes of the HTML head.",
    snippet: '<meta charset="UTF-8">',
  },
  {
    tag: "<meta viewport>",
    category: "head",
    count: "1",
    purpose: "Required for mobile-first rendering and viewport calculation.",
    snippet: '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
  },
  {
    tag: "<title>",
    category: "head",
    count: "1, unique",
    purpose: "Primary SERP headline and strong relevance signal. Keep within ~600px desktop width.",
    snippet: "<title>Primary Topic | Brand</title>",
  },
  {
    tag: "<meta description>",
    category: "head",
    count: "1, unique",
    purpose: "Candidate snippet text. Influences CTR, not rank directly. Keep ~120-160 characters.",
    snippet: '<meta name="description" content="Concise summary highlighting regulatory or consumer value upfront.">',
  },
  {
    tag: "<link rel=canonical>",
    category: "head",
    count: "1, absolute HTTPS",
    purpose: "Consolidates duplicate content signals. Self-reference on unique and paginated URLs.",
    snippet: '<link rel="canonical" href="https://trustvalue.ai/page/">',
  },
  {
    tag: "<meta robots>",
    category: "head",
    count: "Optional",
    purpose: "Only needed for noindex, nofollow, or snippet and image controls.",
    snippet: '<meta name="robots" content="max-image-preview:large, max-snippet:-1">',
  },
  {
    tag: "hreflang links",
    category: "head",
    count: "Per language/region",
    purpose: "Serves the right regional version. Must be fully reciprocal across regional variants.",
    snippet: '<link rel="alternate" hreflang="en-in" href="https://trustvalue.ai/en-in/">\n<link rel="alternate" hreflang="x-default" href="https://trustvalue.ai/">',
  },
  {
    tag: "Open Graph / X card",
    category: "head",
    count: "4–6",
    purpose: "Rich social and messaging previews, with standard 1200×630 landscape image.",
    snippet: '<meta property="og:title" content="Page Title">\n<meta property="og:description" content="Executive Summary">\n<meta property="og:image" content="https://trustvalue.ai/og-banner.jpg">\n<meta name="twitter:card" content="summary_large_image">',
  },
  {
    tag: "<h1>",
    category: "text",
    count: "1",
    purpose: "Main topic of the page. Describes the primary entity, circular, or consumer question.",
    snippet: "<h1>Primary Entity, Question, or Regulatory Benchmark</h1>",
  },
  {
    tag: "<h2>–<h4>",
    category: "text",
    count: "As needed",
    purpose: "Subtopics and questions. Excellent extraction points for AI Overviews and answer engines. Never skip heading levels.",
    snippet: "<h2>Subtopic Question People Search</h2>\n<h3>Specific Statutory Attribute</h3>",
  },
  {
    tag: "<p>, <ul>, <ol>",
    category: "text",
    count: "As needed",
    purpose: "Short direct answers in first 1-2 sentences and ordered lists that are easy for LLMs to cite.",
    snippet: "<p>Direct answer in 1–2 sentences upfront answering intent.</p>\n<ol>\n  <li>Statutory intake verification</li>\n  <li>30-Day SLA compliance</li>\n</ol>",
  },
  {
    tag: "<main>",
    category: "struct",
    count: "1 visible",
    purpose: "Separates primary unique page content from boilerplate headers, sidebars, and footers.",
    snippet: "<main id=\"main-content\">\n  <!-- Unique page content here -->\n</main>",
  },
  {
    tag: "<article>, <section>",
    category: "struct",
    count: "1 + N",
    purpose: "Self-contained content units and thematic blocks with associated heading hierarchies.",
    snippet: "<article>\n  <section>\n    <h2>Regulatory Scope</h2>\n    <p>Details...</p>\n  </section>\n</article>",
  },
  {
    tag: "<nav> breadcrumb",
    category: "struct",
    count: "1",
    purpose: "Visible breadcrumbs in semantic nav that matches BreadcrumbList JSON-LD schema.",
    snippet: '<nav aria-label="Breadcrumb">\n  <ol>\n    <li><a href="/">Home</a></li>\n    <li><a href="/insurance">Insurance</a></li>\n    <li aria-current="page">IRDAI SLA</li>\n  </ol>\n</nav>',
  },
  {
    tag: "<table>",
    category: "struct",
    count: "For comparisons",
    purpose: "Preferred structured format for benchmark specs, fees, SLA turnarounds, and side-by-side data.",
    snippet: '<table className="table">\n  <thead>\n    <tr><th>Statutory Stage</th><th>SLA Cap</th><th>Statutory Recourse</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Pre-Auth</td><td>60 Mins</td><td>Grievance Cell</td></tr>\n  </tbody>\n</table>',
  },
  {
    tag: "<time datetime>",
    category: "struct",
    count: "Published & updated",
    purpose: "Machine-readable ISO-8601 timestamps that match JSON-LD datePublished and dateModified.",
    snippet: '<time dateTime="2026-11-20T09:00:00+05:30">20 November 2026</time>',
  },
  {
    tag: "<details><summary>",
    category: "struct",
    count: "Optional",
    purpose: "Crawlable HTML accordion for FAQs and extended statutory circular text.",
    snippet: "<details>\n  <summary>What is the 30-day settlement SLA?</summary>\n  <p>Insurers must disburse or convey rejection within 30 days of last document submission.</p>\n</details>",
  },
  {
    tag: "<a href>",
    category: "media",
    count: "All links",
    purpose: "Crawling and PageRank equity flow. Use rel=sponsored or rel=ugc where relevant. Avoid JS-only handlers.",
    snippet: '<a href="/insurance/health">Health Insurance Audit Benchmarks</a>',
  },
  {
    tag: "<img>",
    category: "media",
    count: "Contextual",
    purpose: "Descriptive alt text, explicit width and height to prevent CLS. Lazy-load below-the-fold only.",
    snippet: '<img src="/assets/audit-infographic.webp" alt="IRDAI 30-Day SLA Flowchart" width="800" height="450" loading="lazy" />',
  },
  {
    tag: "<figure><figcaption>",
    category: "media",
    count: "Charts, diagrams",
    purpose: "Binds infographics, audit trees, and charts to explanatory caption text.",
    snippet: '<figure>\n  <img src="/tree.svg" alt="Stepped Audit Tree" />\n  <figcaption>Figure 1: Statutory SLA Escalation Tiers</figcaption>\n</figure>',
  },
  {
    tag: "JSON-LD (<script>)",
    category: "media",
    count: "1+",
    purpose: "Entity graph data (Article, Product, Organization, BreadcrumbList). Must strictly match visible text.",
    snippet: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "Article",\n  "headline": "IRDAI 30-Day SLA Guide"\n}\n</script>',
  },
];

const MYTHS_VS_FACTS = [
  {
    myth: "Word count is a ranking factor",
    fact: "No. Cover the topic fully. Length is a natural side effect, not an algorithmic scoring criterion.",
  },
  {
    myth: "You need AEO or llms.txt files for AI Overviews",
    fact: "No. Google confirms normal SEO, clean indexability, and direct answers in text are sufficient.",
  },
  {
    myth: "Meta keywords or rel=next/prev help rankings",
    fact: "Both are completely ignored by Google's crawler. Visible text and self-canonical URLs drive pagination.",
  },
  {
    myth: "rel=dofollow exists as an HTML attribute",
    fact: "It does not. All links pass PageRank and crawling equity by default unless rel=nofollow/sponsored/ugc is added.",
  },
  {
    myth: "Structured data guarantees rich results",
    fact: "It only makes pages eligible. FAQ rich results are limited to government/health sites; HowTo is retired.",
  },
  {
    myth: "Updating the date refreshes rankings automatically",
    fact: "Only meaningful, substantive content updates count. Fake date refreshes are classified as spam signals.",
  },
  {
    myth: "Exact-match titles always win search rankings",
    fact: "Google rewrites titles frequently. Search intent alignment, clarity, and CTR attractiveness matter far more.",
  },
];

const ARCHITECTURE_PRINCIPLES = [
  {
    title: "1. One Intent per URL",
    desc: "Map each target query to exactly one page. Two pages chasing the same intent cannibalise each other. Merge or differentiate them.",
  },
  {
    title: "2. Clean URL Hierarchy",
    desc: "Short, lowercase, hyphenated, stable slugs with no session IDs. Change a URL only with an immediate 301 and updated internal links.",
  },
  {
    title: "3. Topical Clusters & Silos",
    desc: "A pillar hub page links to detailed spokes, and each spoke links back to hub and siblings. Builds unmatched topical authority.",
  },
  {
    title: "4. Crawl & Indexing Controls",
    desc: "XML sitemap with only canonical 200 URLs. robots.txt blocks crawl traps (filters, internal search). Never robots-block a noindex page.",
  },
  {
    title: "5. Explicit HTTP Status Codes",
    desc: "Real 404 or 410 for removed pages, 301 for permanent moves, no redirect chains, and zero soft-404 deceptive responses.",
  },
  {
    title: "6. Site-Level Graph Schema",
    desc: "Organization & WebSite on home page, BreadcrumbList on inner pages, and visible breadcrumb navigation matching JSON-LD.",
  },
];

const PAGE_TEMPLATES = {
  article: {
    label: "Articles, Guides & Reviews",
    schema: "Article or BlogPosting, plus Person for author, and Review/ItemReviewed for single-item evaluations.",
    canonical: "Self-referencing absolute HTTPS canonical. Multi-part guides canonicalise each part to its own URL.",
    trust: "Visible byline linking to a real author page with credentials, machine-readable published & updated dates, statutory sources, and testing methodology.",
    avoid: "Fake AI personas, date-only bump updates, unmarked affiliate links, and thin superficial summaries.",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": "IRDAI Master Circular: Mandatory 30-Day Claim Settlement & Penal Interest SLA",
      "image": [
        "https://trustvalue.ai/images/article-16x9.jpg",
        "https://trustvalue.ai/images/article-4x3.jpg"
      ],
      "datePublished": "2026-11-15T09:00:00+05:30",
      "dateModified": "2026-11-20T11:30:00+05:30",
      "author": [
        {
          "@type": "Person",
          "name": "Kishan Shinde",
          "jobTitle": "Lead Regulatory & Compliance Analyst",
          "url": "https://trustvalue.ai/authors/kishan-shinde"
        }
      ],
      "publisher": {
        "@type": "Organization",
        "name": "TrustValue Telemetry & Audit",
        "logo": {
          "@type": "ImageObject",
          "url": "https://trustvalue.ai/logo.png"
        }
      }
    },
  },
  product: {
    label: "Product & Plan Pages",
    schema: "Product with offers, aggregateRating or review, plus BreadcrumbList.",
    canonical: "Self-referencing. Variants (color, size, term) point to master URL unless they have distinct search volume and content.",
    trust: "Show real price, availability, specs table, return/cancellation terms, and genuine reviews only. Schema ratings must match visible page numbers.",
    avoid: "Marking up ratings that are not shown in visible DOM, missing offers array, identical templated copy across SKUs.",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Product",
      "name": "HDFC Life Click 2 Protect Super",
      "image": ["https://trustvalue.ai/images/hdfc-c2p.webp"],
      "description": "Statutory audited term life plan with 99.3% claim settlement ratio and Section 45 3-year guarantee.",
      "sku": "HDFC-C2P-SUPER",
      "brand": { "@type": "Brand", "name": "HDFC Life" },
      "offers": {
        "@type": "Offer",
        "url": "https://trustvalue.ai/insurance/brands/hdfc-life/click-2-protect-super",
        "priceCurrency": "INR",
        "price": "9450",
        "availability": "https://schema.org/InStock"
      },
      "aggregateRating": {
        "@type": "AggregateRating",
        "ratingValue": "4.8",
        "reviewCount": "1240"
      }
    },
  },
  place: {
    label: "Places, Localities & Sectors",
    schema: "Place, City, or LocalBusiness as appropriate, plus BreadcrumbList. Use GeoCoordinates and PostalAddress.",
    canonical: "Self-referencing on the master canonical URL.",
    trust: "Lead with unique local data (project counts, registered RERA numbers, maps, verified photos, sources with dates). Link to parent sector and neighbours.",
    avoid: "Swapping only the locality name in an otherwise identical template. Run the 5-point page gate before indexing.",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Place",
      "name": "Bandra West, Mumbai Real Estate Hub",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Mumbai",
        "addressRegion": "MH",
        "addressCountry": "IN"
      },
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": 19.0596,
        "longitude": 72.8295
      }
    },
  },
  hub: {
    label: "Hubs, Categories & Pagination",
    schema: "BreadcrumbList and ItemList. Do NOT use Product or AggregateRating on generic listing archives.",
    canonical: "Every paginated page self-canonicals (e.g., /category?page=2 points to page=2). Never canonicalise page 2+ back to page 1.",
    trust: "Unique editorial introduction on the first page, crawlable links to items with descriptive anchors, and stable sort ordering.",
    avoid: "noindex on page 2+, crawlable filter facet permutations that produce infinite crawler traps, thin tag archives.",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "ItemList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "url": "https://trustvalue.ai/blog/irdai-master-circular-30-day-claim-settlement-sla"
        },
        {
          "@type": "ListItem",
          "position": 2,
          "url": "https://trustvalue.ai/blog/rbi-floating-rate-home-loan-reset-norms"
        }
      ]
    },
  },
};

const LINKS_EQUITY_DATA = {
  editorial: {
    title: "Editorial Citation",
    badge: "Passes PageRank Equity",
    badgeColor: "#10b981",
    code: '<a href="https://irdai.gov.in/circulars/2024">IRDAI Master Circular 2024</a>',
    exp: "No rel attribute needed. Used for external primary sources, government gazettes, and references you editorially vouch for.",
  },
  sponsored: {
    title: "Affiliate / Paid / Partner",
    badge: "Disclosure Required",
    badgeColor: "#f59e0b",
    code: '<a href="https://partner-portal.com/apply" rel="sponsored">Apply on Partner Portal</a>',
    exp: "Mandatory for monetised, sponsored, affiliate, or gifted links. Pair with a clear, visible disclosure near the link.",
  },
  ugc: {
    title: "Reviews & Discussions",
    badge: "Unvetted Content",
    badgeColor: "#8b5cf6",
    code: '<a href="https://user-forum.com/review" rel="ugc">User Experience Thread</a>',
    exp: "Apply automatically to links submitted inside user reviews, comment threads, and discussion boards that editorial staff has not vetted.",
  },
  internal: {
    title: "Internal Silo Link",
    badge: "Crawlable Authority Flow",
    badgeColor: "#38bdf8",
    code: '<a href="/insurance/term-insurance">Term Insurance SLA Audit Hub</a>',
    exp: "Standard anchor tag with descriptive keywords. Never add nofollow to your own internal editorial or directory hierarchy pages.",
  },
};

const CWV_METRICS = [
  {
    name: "LCP (Largest Contentful Paint)",
    good: "≤ 2.5 s",
    poor: "> 4.0 s",
    pct: 62.5,
    tips: [
      "Never lazy-load the hero image or above-the-fold infographics.",
      "Add fetchpriority=\"high\" to primary banner images.",
      "Serve modern WebP/AVIF formats with responsive srcset.",
      "Preload key critical fonts (font-display: swap).",
      "Edge caching and sub-150ms TTFB via Next.js ISR.",
    ],
  },
  {
    name: "INP (Interaction to Next Paint)",
    good: "≤ 200 ms",
    poor: "> 500 ms",
    pct: 40,
    tips: [
      "Break long CPU tasks into requestAnimationFrame / setTimeout slices.",
      "Defer third-party analytics and chat widgets.",
      "Avoid heavy DOM re-rendering inside keypress or click event handlers.",
    ],
  },
  {
    name: "CLS (Cumulative Layout Shift)",
    good: "≤ 0.10",
    poor: "> 0.25",
    pct: 40,
    tips: [
      "Set explicit width and height attributes on all images, SVGs, and iframes.",
      "Reserve static min-height placeholders for ads, banners, and dynamic modules.",
      "Use font-display: swap with size-adjust fallbacks to eliminate FOIT/FOUT shift.",
    ],
  },
];

const PROGRAMMATIC_GATE_QUESTIONS = [
  "Has unique proprietary data not found on sibling pages (specs, SLA counts, local regulatory facts)",
  "Answers a specific search intent query that consumers actively look for",
  "Contains at least one original element (infographic, tested measurement, telemetry chart, expert note)",
  "Title, H1 and lead paragraph differ meaningfully from sibling pages in the cluster",
  "Interlinked from a parent hub category and at least 2 contextual sibling pages",
];

const PRE_PUBLISH_20_POINTS = [
  "1. One primary intent per URL, with no cannibalising twin page",
  "2. Unique title and meta description, with the title within ~600px desktop limits",
  "3. Single H1 headline, no skipped heading levels (H2 -> H3), no headings in menus or footers",
  "4. Direct answer in the first screen (AEO snippet), followed by depth and comparison table",
  "5. Self-referencing absolute HTTPS canonical URL",
  "6. Only valid elements inside <head>; canonical, robots, and JSON-LD all parsed cleanly",
  "7. Server-rendered main content and internal links visible with JavaScript disabled",
  "8. JSON-LD structured data valid and 100% matching visible DOM values",
  "9. Visible byline linking to real author credentials, plus machine-readable published & updated dates",
  "10. Visible breadcrumbs in semantic <nav> matching BreadcrumbList schema",
  "11. Internal links in (3+ contextual pages) and out (hub, siblings) with zero orphan status",
  "12. Monetised partner links use rel=sponsored; user comment links use rel=ugc",
  "13. Images have descriptive alt text, explicit width/height, and hero is NOT lazy loaded",
  "14. Open Graph and Twitter Card tags present with 1200×630 landscape banner",
  "15. hreflang tags reciprocal and valid (for multi-region content)",
  "16. Programmatic pages pass the 5-point value gate or are tagged noindex",
  "17. Present in XML sitemap with accurate lastmod timestamp, returning HTTP 200 OK",
  "18. Core Web Vitals targets met: LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1",
  "19. No intrusive interstitials or layout obstruction; mobile content equals desktop",
  "20. Verified in Google Search Console URL Inspection, Schema Validator, and PageSpeed Insights",
];

export function BlueprintKnowledgeHub() {
  const [activeSection, setActiveSection] = useState<
    "overview" | "architecture" | "tags" | "templates" | "links" | "vitals" | "checklist"
  >("overview");

  // Tag inventory filter
  const [tagCategory, setTagCategory] = useState<"all" | "head" | "text" | "struct" | "media">("all");
  const [tagSearch, setTagSearch] = useState("");
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Template active tab
  const [activeTemplate, setActiveTemplate] = useState<"article" | "product" | "place" | "hub">("article");

  // Links active tab
  const [activeLinkType, setActiveLinkType] = useState<"editorial" | "sponsored" | "ugc" | "internal">("editorial");

  // Programmatic gate checks
  const [gateChecks, setGateChecks] = useState<boolean[]>([false, false, false, false, false]);

  // Pre-publish checklist interactive state
  const [checkedPoints, setCheckedPoints] = useState<boolean[]>(() => {
    return new Array(20).fill(false);
  });

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2200);
  };

  const filteredTags = useMemo(() => {
    return TAG_INVENTORY.filter((item) => {
      const matchCat = tagCategory === "all" || item.category === tagCategory;
      const matchSearch =
        item.tag.toLowerCase().includes(tagSearch.toLowerCase()) ||
        item.purpose.toLowerCase().includes(tagSearch.toLowerCase()) ||
        item.snippet.toLowerCase().includes(tagSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [tagCategory, tagSearch]);

  const gatePassedCount = gateChecks.filter(Boolean).length;
  const checklistPassedCount = checkedPoints.filter(Boolean).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Blueprint Header */}
      <div
        className="card"
        style={{
          background: "linear-gradient(135deg, rgba(15, 118, 110, 0.15), rgba(30, 41, 59, 0.7))",
          border: "1px solid rgba(45, 212, 191, 0.3)",
          padding: "20px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span
              style={{
                backgroundColor: "rgba(45, 212, 191, 0.2)",
                color: "#2dd4bf",
                padding: "3px 10px",
                borderRadius: "99px",
                fontSize: "11px",
                fontWeight: 700,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
              }}
            >
              Blueprint v2 Expert Standard
            </span>
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Official On-Page SEO, AEO &amp; Search Grounding Architecture
            </span>
          </div>
          <h2 style={{ fontSize: "20px", fontWeight: 700, marginTop: "6px", color: "#f8fafc" }}>
            Encyclopedic SEO &amp; Answer Engine Optimization Engine
          </h2>
          <p style={{ fontSize: "13px", color: "#94a3b8", marginTop: "4px", maxWidth: "800px" }}>
            Every tag, schema template, link equity rule, and programmatic indexation gate codified directly from the
            standard. Use this reference to ensure all 274 audited pages pass indexing criteria.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              padding: "10px 16px",
              borderRadius: "10px",
              backgroundColor: "rgba(15, 23, 42, 0.6)",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              textAlign: "right",
            }}
          >
            <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase" }}>Audit Readiness</div>
            <div style={{ fontSize: "18px", fontWeight: 800, color: checklistPassedCount >= 18 ? "#34d399" : "#fbbf24" }}>
              {checklistPassedCount} / 20 Points
            </div>
          </div>
        </div>
      </div>

      {/* Blueprint Sub-navigation */}
      <div
        style={{
          display: "flex",
          gap: "6px",
          overflowX: "auto",
          paddingBottom: "4px",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        {[
          { id: "overview", label: "1. Overview & Myths", icon: Sparkles },
          { id: "architecture", label: "2. Intent & Gate", icon: Layers },
          { id: "tags", label: "3. Tag Inventory (22)", icon: Code2 },
          { id: "templates", label: "4. Page-Type Templates", icon: FileText },
          { id: "links", label: "5. Links & Equity", icon: Link2 },
          { id: "vitals", label: "6. Core Web Vitals", icon: Activity },
          { id: "checklist", label: "7. 20-Point Audit Gate", icon: CheckCircle2 },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveSection(tab.id as any)}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: isActive ? 700 : 500,
                backgroundColor: isActive ? "rgba(45, 212, 191, 0.15)" : "transparent",
                color: isActive ? "#2dd4bf" : "var(--text-secondary)",
                border: `1px solid ${isActive ? "rgba(45, 212, 191, 0.4)" : "transparent"}`,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: OVERVIEW & MYTHS VS FACTS */}
      {activeSection === "overview" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
              What Actually Earns Rankings &amp; AI Citations
            </h3>
            <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
              Google sets no arbitrary quota for tags, headings or word count. Pages rank when they match search intent
              better than competing resources, can be crawled and parsed cleanly, and exhibit authoritative trust signals.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "12px" }}>
              <div style={{ padding: "14px", borderRadius: "10px", backgroundColor: "var(--bg-main)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#2dd4bf" }}>1. Intent Match</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                  One primary intent per URL. Title, H1, and first-screen text answer it directly. Outweighs every tag on the page.
                </div>
              </div>

              <div style={{ padding: "14px", borderRadius: "10px", backgroundColor: "var(--bg-main)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#38bdf8" }}>2. Crawlable HTML</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                  Full text, semantic links and metadata delivered in server-rendered response. Clean HTTP 200, sitemaps, and canonicals.
                </div>
              </div>

              <div style={{ padding: "14px", borderRadius: "10px", backgroundColor: "var(--bg-main)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#c084fc" }}>3. E-E-A-T Trust</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                  Real authors, verified credentials, transparent statutory audit methods, sourced data, and visible contact details.
                </div>
              </div>

              <div style={{ padding: "14px", borderRadius: "10px", backgroundColor: "var(--bg-main)", border: "1px solid var(--border-subtle)" }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#f59e0b" }}>4. Page Experience</div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                  Green Core Web Vitals at the 75th percentile of real mobile field visits (CrUX) with zero intrusive interstitials.
                </div>
              </div>
            </div>
          </div>

          {/* AI Overviews & Answer Engines Callout */}
          <div
            style={{
              padding: "16px 20px",
              borderRadius: "10px",
              backgroundColor: "rgba(245, 158, 11, 0.08)",
              border: "1px solid rgba(245, 158, 11, 0.3)",
              display: "flex",
              alignItems: "flex-start",
              gap: "14px",
            }}
          >
            <Bot size={22} color="#fbbf24" style={{ flexShrink: 0, marginTop: "2px" }} />
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#fbbf24" }}>
                AI Overviews / Answer Engine Grounding (AEO)
              </div>
              <p style={{ fontSize: "13px", color: "#e2e8f0", marginTop: "4px", lineHeight: "1.6" }}>
                Google officially states there are <b>no special AEO or GEO meta tags</b> and no required proprietary AI files.
                Eligibility follows normal SEO: clean server-rendered indexable pages, a concise direct answer near the top of the
                page, tables and lists for comparisons, structured data matching visible content, and genuine trust signals.
                Use <code style={{ color: "#fbbf24" }}>data-nosnippet</code> or <code style={{ color: "#fbbf24" }}>max-snippet</code> if you wish to limit automated quotation.
              </p>
            </div>
          </div>

          {/* Myths vs Facts Table */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700, color: "#f8fafc" }}>
              SEO Myths vs. Verified Engineering Facts
            </h3>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)", textAlign: "left", color: "var(--text-muted)" }}>
                    <th style={{ padding: "10px 14px", width: "35%" }}>Common SEO Myth</th>
                    <th style={{ padding: "10px 14px" }}>Technical / Algorithmic Reality</th>
                  </tr>
                </thead>
                <tbody>
                  {MYTHS_VS_FACTS.map((row, idx) => (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: "1px solid var(--border-subtle)",
                        backgroundColor: idx % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent",
                      }}
                    >
                      <td style={{ padding: "12px 14px", color: "#f87171", fontWeight: 600 }}>
                        ✕ {row.myth}
                      </td>
                      <td style={{ padding: "12px 14px", color: "#e2e8f0", lineHeight: "1.5" }}>
                        ✓ {row.fact}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: INTENT ARCHITECTURE & 5-POINT PAGE GATE */}
      {activeSection === "architecture" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* 6 Architectural Principles */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
              Intent, URL &amp; Crawl Architecture
            </h3>
            <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
              The architectural layer determines indexing and ranking outcomes across thousands of directory pages.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "12px" }}>
              {ARCHITECTURE_PRINCIPLES.map((principle, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: "14px",
                    borderRadius: "10px",
                    backgroundColor: "var(--bg-main)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#38bdf8" }}>{principle.title}</div>
                  <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "4px", lineHeight: "1.5" }}>
                    {principle.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Programmatic Page Gate */}
          <div
            className="card"
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "16px",
              border: "1px solid rgba(168, 85, 247, 0.3)",
              backgroundColor: "rgba(168, 85, 247, 0.03)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#c084fc", display: "flex", alignItems: "center", gap: "8px" }}>
                  <Sliders size={18} /> Programmatic Page Gate: Index vs. noindex Decision Matrix
                </h3>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Mandatory evaluation for mass sector, category, brand, and templated pages before releasing to the sitemap.
                </p>
              </div>

              <div
                style={{
                  padding: "6px 14px",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 700,
                  backgroundColor:
                    gatePassedCount >= 4
                      ? "rgba(16, 185, 129, 0.15)"
                      : gatePassedCount === 3
                      ? "rgba(245, 158, 11, 0.15)"
                      : "rgba(239, 68, 68, 0.15)",
                  color: gatePassedCount >= 4 ? "#34d399" : gatePassedCount === 3 ? "#fbbf24" : "#f87171",
                  border: `1px solid ${
                    gatePassedCount >= 4 ? "rgba(16, 185, 129, 0.4)" : gatePassedCount === 3 ? "rgba(245, 158, 11, 0.4)" : "rgba(239, 68, 68, 0.4)"
                  }`,
                }}
              >
                {gatePassedCount} of 5 Criteria Met
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {PROGRAMMATIC_GATE_QUESTIONS.map((q, idx) => (
                <label
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "10px 14px",
                    borderRadius: "8px",
                    backgroundColor: gateChecks[idx] ? "rgba(168, 85, 247, 0.1)" : "var(--bg-main)",
                    border: `1px solid ${gateChecks[idx] ? "rgba(168, 85, 247, 0.4)" : "var(--border-subtle)"}`,
                    cursor: "pointer",
                    fontSize: "13px",
                    color: gateChecks[idx] ? "#f8fafc" : "var(--text-secondary)",
                    transition: "all 0.15s ease",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={gateChecks[idx]}
                    onChange={(e) => {
                      const next = [...gateChecks];
                      next[idx] = e.target.checked;
                      setGateChecks(next);
                    }}
                    style={{ width: "16px", height: "16px", accentColor: "#c084fc", cursor: "pointer" }}
                  />
                  <span>{q}</span>
                </label>
              ))}
            </div>

            {/* Live Gate Verdict */}
            <div
              style={{
                padding: "14px 18px",
                borderRadius: "10px",
                backgroundColor:
                  gatePassedCount >= 4
                    ? "rgba(16, 185, 129, 0.12)"
                    : gatePassedCount === 3
                    ? "rgba(245, 158, 11, 0.12)"
                    : "rgba(239, 68, 68, 0.12)",
                border: `1px solid ${
                  gatePassedCount >= 4 ? "#10b981" : gatePassedCount === 3 ? "#f59e0b" : "#ef4444"
                }`,
                display: "flex",
                alignItems: "center",
                gap: "12px",
              }}
            >
              {gatePassedCount >= 4 ? (
                <CheckCircle2 size={22} color="#10b981" style={{ flexShrink: 0 }} />
              ) : gatePassedCount === 3 ? (
                <AlertTriangle size={22} color="#f59e0b" style={{ flexShrink: 0 }} />
              ) : (
                <XCircle size={22} color="#ef4444" style={{ flexShrink: 0 }} />
              )}
              <div>
                <div style={{ fontSize: "14px", fontWeight: 700, color: gatePassedCount >= 4 ? "#34d399" : gatePassedCount === 3 ? "#fbbf24" : "#f87171" }}>
                  {gatePassedCount >= 4
                    ? "✓ APPROVED FOR INDEXING (Canonical 200 in Sitemap)"
                    : gatePassedCount === 3
                    ? "⚠️ BORDERLINE (Add Unique Data or Original Measurement)"
                    : "✕ MANDATORY noindex, follow (Prevent Site-Wide Quality Penalty)"}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                  {gatePassedCount >= 4
                    ? `Passes ${gatePassedCount}/5 rigorous checks. The URL demonstrates strong standalone search value.`
                    : gatePassedCount === 3
                    ? `Scored ${gatePassedCount}/5. Enrich the content with proprietary telemetry or local benchmarks before including in sitemap.`
                    : `Only ${gatePassedCount}/5 criteria passed. Mass indexing of thin programmatic pages dilutes domain authority. Tag as <meta name="robots" content="noindex, follow">.`}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: TAG INVENTORY TABLE (22 ELEMENTS) */}
      {activeSection === "tags" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
                  Tag &amp; Element Inventory (22 Core HTML Elements)
                </h3>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Click any row to instantly copy production-grade code snippets to clipboard.
                </p>
              </div>

              {/* Category Filter Chips */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                {[
                  { id: "all", label: "All (22)" },
                  { id: "head", label: "Head (9)" },
                  { id: "text", label: "Text & Headings (3)" },
                  { id: "struct", label: "Structure (6)" },
                  { id: "media", label: "Media & Schema (4)" },
                ].map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setTagCategory(c.id as any)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "12px",
                      fontWeight: tagCategory === c.id ? 700 : 500,
                      backgroundColor: tagCategory === c.id ? "var(--accent-blue)" : "var(--bg-main)",
                      color: tagCategory === c.id ? "#fff" : "var(--text-secondary)",
                      border: "1px solid var(--border-subtle)",
                      cursor: "pointer",
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Filter */}
            <div style={{ position: "relative" }}>
              <Search size={15} color="var(--text-muted)" style={{ position: "absolute", left: "12px", top: "10px" }} />
              <input
                type="text"
                placeholder="Search tags, purposes, or code..."
                value={tagSearch}
                onChange={(e) => setTagSearch(e.target.value)}
                className="input-field"
                style={{ paddingLeft: "36px", fontSize: "12.5px", height: "36px" }}
              />
            </div>

            {/* Copy Notification Toast */}
            {copiedText && (
              <div
                style={{
                  padding: "8px 14px",
                  borderRadius: "6px",
                  backgroundColor: "rgba(16, 185, 129, 0.15)",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  color: "#34d399",
                  fontSize: "12px",
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Check size={14} /> Copied snippet to clipboard!
              </div>
            )}

            {/* Tags Table */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--border-subtle)", textAlign: "left", color: "var(--text-muted)" }}>
                    <th style={{ padding: "10px 12px", width: "24%" }}>Element</th>
                    <th style={{ padding: "10px 12px", width: "16%" }}>Required Count</th>
                    <th style={{ padding: "10px 12px", width: "45%" }}>Algorithmic Purpose</th>
                    <th style={{ padding: "10px 12px", width: "15%", textAlign: "right" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTags.map((item, idx) => (
                    <tr
                      key={idx}
                      onClick={() => handleCopy(item.snippet)}
                      style={{
                        borderBottom: "1px solid var(--border-subtle)",
                        cursor: "pointer",
                        transition: "background 0.12s ease",
                      }}
                      className="hover:bg-slate-800/40"
                    >
                      <td style={{ padding: "10px 12px" }}>
                        <code style={{ color: "#38bdf8", fontWeight: 600, fontSize: "12px" }}>{item.tag}</code>
                      </td>
                      <td style={{ padding: "10px 12px", color: "#fbbf24", fontSize: "12px", fontWeight: 500 }}>
                        {item.count}
                      </td>
                      <td style={{ padding: "10px 12px", color: "var(--text-secondary)", lineHeight: "1.45" }}>
                        {item.purpose}
                      </td>
                      <td style={{ padding: "10px 12px", textAlign: "right" }}>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: "4px 8px", fontSize: "11px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopy(item.snippet);
                          }}
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Heading Rules Card */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#f8fafc" }}>
              Strict Heading Hierarchy Specifications
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "10px" }}>
              <div style={{ padding: "10px 12px", borderRadius: "8px", backgroundColor: "var(--bg-main)", fontSize: "12.5px" }}>
                <b style={{ color: "#38bdf8" }}>H1: Exactly One per Page</b><br />
                <span style={{ color: "var(--text-secondary)" }}>
                  Describes the core entity or question. HTML permits multiple, but one keeps topical relevance unambiguous.
                </span>
              </div>
              <div style={{ padding: "10px 12px", borderRadius: "8px", backgroundColor: "var(--bg-main)", fontSize: "12.5px" }}>
                <b style={{ color: "#2dd4bf" }}>H2–H4: Natural Nesting Hierarchy</b><br />
                <span style={{ color: "var(--text-secondary)" }}>
                  Phrase H2s as the specific queries consumers search. Never skip levels going downward (e.g. H2 directly to H4).
                </span>
              </div>
              <div style={{ padding: "10px 12px", borderRadius: "8px", backgroundColor: "var(--bg-main)", fontSize: "12.5px" }}>
                <b style={{ color: "#f87171" }}>Zero Headings in Boilerplate</b><br />
                <span style={{ color: "var(--text-secondary)" }}>
                  Menus, footers, cookie banners and sidebars must strictly use &lt;p&gt; or &lt;span&gt; tags, never H tags.
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: PAGE-TYPE TEMPLATES (Article, Product, Place, Hub) */}
      {activeSection === "templates" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Template Selector Buttons */}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {(Object.keys(PAGE_TEMPLATES) as Array<keyof typeof PAGE_TEMPLATES>).map((k) => (
              <button
                key={k}
                onClick={() => setActiveTemplate(k)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: activeTemplate === k ? 700 : 500,
                  backgroundColor: activeTemplate === k ? "var(--accent-blue)" : "var(--bg-surface)",
                  color: activeTemplate === k ? "#fff" : "var(--text-secondary)",
                  border: `1px solid ${activeTemplate === k ? "var(--accent-blue)" : "var(--border-subtle)"}`,
                  cursor: "pointer",
                }}
              >
                {PAGE_TEMPLATES[k].label}
              </button>
            ))}
          </div>

          {/* Active Template Detailed Breakdown */}
          {(() => {
            const tmpl = PAGE_TEMPLATES[activeTemplate];
            const jsonString = JSON.stringify(tmpl.jsonLd, null, 2);

            return (
              <div style={{ display: "grid", gridTemplateColumns: "1.1fr 0.9fr", gap: "16px" }}>
                {/* Left: Requirements Cards */}
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div className="card" style={{ padding: "14px" }}>
                    <div style={{ fontSize: "12px", textTransform: "uppercase", fontWeight: 700, color: "#38bdf8" }}>
                      Schema.org Specification
                    </div>
                    <div style={{ fontSize: "13px", color: "#e2e8f0", marginTop: "4px", lineHeight: "1.5" }}>
                      {tmpl.schema}
                    </div>
                  </div>

                  <div className="card" style={{ padding: "14px" }}>
                    <div style={{ fontSize: "12px", textTransform: "uppercase", fontWeight: 700, color: "#2dd4bf" }}>
                      Canonical Protocol
                    </div>
                    <div style={{ fontSize: "13px", color: "#e2e8f0", marginTop: "4px", lineHeight: "1.5" }}>
                      {tmpl.canonical}
                    </div>
                  </div>

                  <div className="card" style={{ padding: "14px" }}>
                    <div style={{ fontSize: "12px", textTransform: "uppercase", fontWeight: 700, color: "#c084fc" }}>
                      Trust &amp; Content Signals (E-E-A-T)
                    </div>
                    <div style={{ fontSize: "13px", color: "#e2e8f0", marginTop: "4px", lineHeight: "1.5" }}>
                      {tmpl.trust}
                    </div>
                  </div>

                  <div
                    className="card"
                    style={{
                      padding: "14px",
                      backgroundColor: "rgba(239, 68, 68, 0.05)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                    }}
                  >
                    <div style={{ fontSize: "12px", textTransform: "uppercase", fontWeight: 700, color: "#f87171" }}>
                      What to Avoid (Penalties &amp; Index Drops)
                    </div>
                    <div style={{ fontSize: "13px", color: "#fca5a5", marginTop: "4px", lineHeight: "1.5" }}>
                      {tmpl.avoid}
                    </div>
                  </div>
                </div>

                {/* Right: Copyable JSON-LD Template */}
                <div className="card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#f8fafc", display: "flex", alignItems: "center", gap: "6px" }}>
                      <Code2 size={16} color="#38bdf8" /> Validated JSON-LD Template
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(jsonString)}
                      className="btn btn-secondary"
                      style={{ fontSize: "12px", padding: "4px 10px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                    >
                      <Copy size={13} /> Copy JSON-LD
                    </button>
                  </div>

                  <pre
                    style={{
                      backgroundColor: "#0B132B",
                      border: "1px solid rgba(56, 189, 248, 0.25)",
                      borderRadius: "8px",
                      padding: "14px",
                      fontSize: "12px",
                      color: "#99f6e4",
                      fontFamily: "ui-monospace, monospace",
                      overflowX: "auto",
                      lineHeight: "1.55",
                      flex: 1,
                    }}
                  >
                    {jsonString}
                  </pre>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SECTION 5: LINKS & EQUITY */}
      {activeSection === "links" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Link Type Selector */}
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {(Object.keys(LINKS_EQUITY_DATA) as Array<keyof typeof LINKS_EQUITY_DATA>).map((k) => (
              <button
                key={k}
                onClick={() => setActiveLinkType(k)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  fontWeight: activeLinkType === k ? 700 : 500,
                  backgroundColor: activeLinkType === k ? "var(--accent-blue)" : "var(--bg-surface)",
                  color: activeLinkType === k ? "#fff" : "var(--text-secondary)",
                  border: `1px solid ${activeLinkType === k ? "var(--accent-blue)" : "var(--border-subtle)"}`,
                  cursor: "pointer",
                }}
              >
                {LINKS_EQUITY_DATA[k].title}
              </button>
            ))}
          </div>

          {/* Active Link Type Detail Card */}
          {(() => {
            const item = LINKS_EQUITY_DATA[activeLinkType];
            return (
              <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
                    {item.title}
                  </div>
                  <span
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      padding: "3px 10px",
                      borderRadius: "99px",
                      backgroundColor: `${item.badgeColor}22`,
                      color: item.badgeColor,
                      border: `1px solid ${item.badgeColor}44`,
                    }}
                  >
                    {item.badge}
                  </span>
                </div>

                <div style={{ position: "relative" }}>
                  <pre
                    style={{
                      backgroundColor: "#0B132B",
                      border: "1px solid rgba(56, 189, 248, 0.25)",
                      borderRadius: "8px",
                      padding: "12px 14px",
                      fontSize: "13px",
                      color: "#99f6e4",
                      fontFamily: "ui-monospace, monospace",
                    }}
                  >
                    {item.code}
                  </pre>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.code)}
                    className="btn btn-secondary"
                    style={{ position: "absolute", right: "10px", top: "10px", fontSize: "11px", padding: "4px 8px" }}
                  >
                    <Copy size={12} /> Copy
                  </button>
                </div>

                <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                  {item.exp}
                </p>
              </div>
            );
          })()}

          {/* Equity Rules Matrix */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "12px" }}>
            <div className="card" style={{ padding: "14px" }}>
              <b style={{ color: "#38bdf8" }}>Internal Linking Density</b>
              <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "4px", lineHeight: "1.5" }}>
                Every important page needs at least 3 contextual links from related pages, plus breadcrumbs and hub links.
                Keep core revenue/authority pages within 3 clicks of the home page.
              </p>
            </div>

            <div className="card" style={{ padding: "14px" }}>
              <b style={{ color: "#2dd4bf" }}>Crawlable HTML Anchors</b>
              <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginTop: "4px", lineHeight: "1.5" }}>
                Always use standard <code style={{ color: "#2dd4bf" }}>&lt;a href&gt;</code> with genuine URLs. JavaScript onClick
                handlers, hash routes (#), and unlinked buttons are not reliably traversed by Googlebot.
              </p>
            </div>

            <div className="card" style={{ padding: "14px", backgroundColor: "rgba(245, 158, 11, 0.05)", border: "1px solid rgba(245, 158, 11, 0.3)" }}>
              <b style={{ color: "#fbbf24" }}>Redundant Combos Warning</b>
              <p style={{ fontSize: "12.5px", color: "#fef3c7", marginTop: "4px", lineHeight: "1.5" }}>
                <code style={{ color: "#fbbf24" }}>rel="sponsored nofollow"</code> and <code style={{ color: "#fbbf24" }}>rel="ugc nofollow"</code> add nothing.
                <code style={{ color: "#fbbf24" }}>sponsored</code> or <code style={{ color: "#fbbf24" }}>ugc</code> alone is completely sufficient.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 6: CORE WEB VITALS & SPEED */}
      {activeSection === "vitals" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
              Core Web Vitals Thresholds (Mobile 75th Percentile CrUX Standard)
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {CWV_METRICS.map((metric, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: "14px",
                    borderRadius: "10px",
                    backgroundColor: "var(--bg-main)",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ fontSize: "13.5px", fontWeight: 700, color: "#f8fafc" }}>
                      {metric.name}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      <span style={{ color: "#34d399", fontWeight: 600 }}>Good: {metric.good}</span> &bull;{" "}
                      <span style={{ color: "#f87171", fontWeight: 600 }}>Poor: {metric.poor}</span>
                    </div>
                  </div>

                  {/* Tri-color gauge segment */}
                  <div
                    style={{
                      height: "12px",
                      borderRadius: "6px",
                      overflow: "hidden",
                      display: "flex",
                      margin: "8px 0 12px 0",
                      backgroundColor: "rgba(255, 255, 255, 0.05)",
                    }}
                  >
                    <span style={{ width: `${metric.pct}%`, backgroundColor: "#10b981" }} title="Good range" />
                    <span style={{ flex: 1, backgroundColor: "#f59e0b" }} title="Needs Improvement" />
                    <span style={{ width: "25%", backgroundColor: "#ef4444" }} title="Poor range" />
                  </div>

                  {/* Actionable Developer Tips */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    {metric.tips.map((tip, tIdx) => (
                      <div key={tIdx} style={{ fontSize: "12px", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ color: "#38bdf8" }}>›</span> {tip}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 7: 20-POINT PRE-PUBLISH AUDIT CHECKLIST */}
      {activeSection === "checklist" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
                  20-Point Mandatory Pre-Publish Blueprint Audit
                </h3>
                <p style={{ fontSize: "12.5px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Every production article, brand hub, and offering must satisfy these 20 checks before indexation.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setCheckedPoints(new Array(20).fill(true))}
                  className="btn btn-secondary"
                  style={{ fontSize: "12px", padding: "5px 10px" }}
                >
                  ✓ Check All
                </button>
                <button
                  type="button"
                  onClick={() => setCheckedPoints(new Array(20).fill(false))}
                  className="btn btn-secondary"
                  style={{ fontSize: "12px", padding: "5px 10px" }}
                >
                  ↺ Reset
                </button>
              </div>
            </div>

            {/* Completion Bar */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "6px" }}>
                <span style={{ color: "var(--text-secondary)" }}>Audit Readiness Progress</span>
                <span style={{ fontWeight: 700, color: checklistPassedCount === 20 ? "#34d399" : "#fbbf24" }}>
                  {checklistPassedCount} / 20 ({Math.round((checklistPassedCount / 20) * 100)}%)
                </span>
              </div>
              <div style={{ height: "8px", borderRadius: "4px", backgroundColor: "rgba(255, 255, 255, 0.08)", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${(checklistPassedCount / 20) * 100}%`,
                    backgroundColor: checklistPassedCount === 20 ? "#10b981" : checklistPassedCount >= 16 ? "#38bdf8" : "#f59e0b",
                    transition: "width 0.25s ease",
                  }}
                />
              </div>
            </div>

            {/* Checklist Grid */}
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {PRE_PUBLISH_20_POINTS.map((point, idx) => (
                <label
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "9px 14px",
                    borderRadius: "8px",
                    backgroundColor: checkedPoints[idx] ? "rgba(16, 185, 129, 0.08)" : "var(--bg-main)",
                    border: `1px solid ${checkedPoints[idx] ? "rgba(16, 185, 129, 0.3)" : "var(--border-subtle)"}`,
                    cursor: "pointer",
                    fontSize: "13px",
                    color: checkedPoints[idx] ? "#f8fafc" : "var(--text-secondary)",
                    transition: "all 0.12s ease",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checkedPoints[idx]}
                    onChange={(e) => {
                      const next = [...checkedPoints];
                      next[idx] = e.target.checked;
                      setCheckedPoints(next);
                    }}
                    style={{ width: "16px", height: "16px", accentColor: "#10b981", cursor: "pointer" }}
                  />
                  <span>{point}</span>
                </label>
              ))}
            </div>

            {/* Official Validation Suite Links */}
            <div
              style={{
                marginTop: "10px",
                padding: "14px 18px",
                borderRadius: "10px",
                backgroundColor: "var(--bg-main)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#38bdf8", marginBottom: "6px" }}>
                Recommended External Validation Pipelines
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", lineHeight: "1.5" }}>
                Google Search Console (URL Inspection, Index Coverage, Page Experience), Google Rich Results Test,
                Schema.org Markup Validator, PageSpeed Insights (CrUX mobile field telemetry), and Screaming Frog SEO Spider.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
