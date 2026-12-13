"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Trash2,
  Plus,
  X,
  Save,
  Calendar,
  Eye,
  EyeOff,
  Globe,
  ExternalLink,
  CheckCircle2,
  Image,
  Link2,
  Sparkles,
} from "lucide-react";
import { BlogPost, ContentStatus, SEOMetadata, FAQItem } from "../../../../lib/types";
import { getCurrentUser } from "../../../../lib/auth";
import { SeoInspector } from "../../../../components/SeoInspector";
import { analyzeSEO } from "../../../../lib/seo-engine";
import { FRONTEND_URL } from "../../../../lib/config";

interface Props {
  initialPost: BlogPost | null;
  slug: string;
  highlightMissing?: boolean;
  missingKeys?: string[];
}

const SECTOR_DEFAULTS: Record<string, { name: string; slug: string }> = {
  insurance: { name: "Insurance & Risk Protection", slug: "insurance" },
  "real-estate": { name: "Real Estate & Property", slug: "real-estate" },
  healthcare: { name: "Healthcare & Clinical", slug: "healthcare" },
  banking: { name: "Banking & Consumer Lending", slug: "banking" },
  investments: { name: "Investments & Wealth", slug: "investments" },
  tech: { name: "Hardware & Consumer Tech", slug: "hardware-consumer-tech" },
  general: { name: "General & Enterprise", slug: "general" },
};

export function BlogEditorClient({
  initialPost,
  slug,
  highlightMissing = false,
  missingKeys = [],
}: Props) {
  const router = useRouter();
  const [currentUser] = useState(() => getCurrentUser());
  const isNew = slug === "new";
  const [slugEdited, setSlugEdited] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const slugifyTitle = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const [isHighlightActive] = useState(() => {
    if (highlightMissing) return true;
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("highlightMissing") === "true";
    }
    return false;
  });
  const [dismissNotice, setDismissNotice] = useState(false);

  const [authorsInput, setAuthorsInput] = useState<string>(() => {
    if (initialPost?.authors && Array.isArray(initialPost.authors)) {
      return initialPost.authors.join(", ");
    }
    if (initialPost?.author !== undefined) {
      return initialPost.author;
    }
    return isNew ? "Dr. Aris Thorne (Lead Systems Architect), Elena Rostova (Senior Empirical Telemetry Analyst)" : "";
  });

  const [post, setPost] = useState<BlogPost>(() => {
    if (initialPost) {
      const normalizedFaqs = (initialPost.faqData || []).map((f) => ({
        q: f.q || f.question || "",
        a: f.a || f.answer || "",
        question: f.question || f.q || "",
        answer: f.answer || f.a || "",
      }));
      return { ...initialPost, faqData: normalizedFaqs };
    }
    return {
      slug: "",
      title: "",
      sector: "insurance",
      categoryName: "Insurance & Risk Protection",
      categorySlug: "insurance",
      readTime: "5 min read",
      summary: "",
      directAnswer: "",
      body: "<h2>Key Strategic Takeaways &amp; Operational Highlights</h2>\n<p>Overview of statutory protections and operational safeguards under standard regulatory directives.</p>\n\n<h2>Verified Specifications &amp; Performance Matrix</h2>\n<p>Detailed empirical telemetry and turnaround performance figures verified from audited reports.</p>\n\n<h2>Frequently Asked Questions &amp; Fact Checks</h2>\n<p>Clear, direct factual answers addressing core statutory inquiries.</p>",
      status: "draft",
      author: "Dr. Aris Thorne (Lead Systems Architect)",
      authors: [
        "Dr. Aris Thorne (Lead Systems Architect)",
        "Elena Rostova (Senior Empirical Telemetry Analyst)",
      ],
      featuredImage: "",
      faqData: [],
      relatedSlugs: [],
      views: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publishedAt: "",
      seo: {
        title: "New Regulatory Guide | TrustValue Research",
        description: "Clear executive summary detailing regulatory safeguards and circular precedents.",
        focusKeyword: "Regulatory",
        keywords: ["Regulatory", "TrustValue", "Consumer Protection"],
        schemaType: "Article",
      },
    };
  });

  const [isSaving, setIsSaving] = useState(false);
  const [treeNotice, setTreeNotice] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const handleAiAction = async (task: "faq_generator" | "direct_answer" | "seo_optimizer" | "fact_check") => {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/v1/agents/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: "agency-orchestrator",
          taskType: task,
          inputContent: post.body,
          context: post.title,
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        if (task === "faq_generator" && json.data.faqs) {
          const formatted = json.data.faqs.map((f: any) => ({ q: f.question, a: f.answer }));
          handleFieldChange("faqData", [...(post.faqData || []), ...formatted]);
          setAiNotice("✨ Generated 3 Schema.org FAQ items into the repeater below!");
        } else if (task === "direct_answer" && json.data.directAnswer) {
          handleFieldChange("directAnswer", json.data.directAnswer);
          setAiNotice("⚡ Direct Quick Answer synthesized for Google Featured Snippets!");
        } else if (task === "seo_optimizer") {
          handleSeoChange("focusKeyword", json.data.focusKeyword || post.seo?.focusKeyword || "");
          handleSeoChange("description", json.data.suggestedDescription || post.seo?.description || "");
          handleSeoChange("keywords", json.data.keywords || post.seo?.keywords || []);
          setAiNotice("🔍 Focus Keyword & Meta Description updated with high-CTR signals!");
        } else if (task === "fact_check") {
          setAiNotice(`🛡️ ${json.data.verdict} (Confidence: ${json.data.confidence}%). Flags: ${json.data.flags?.join("; ")}`);
        }
      } else {
        setAiNotice(`Error: ${json.error || "Agent consultation failed"}`);
      }
    } catch (err: any) {
      setAiNotice(`Agent connection error: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleFieldChange = (key: keyof BlogPost, val: any) => {
    if (key === "slug") {
      if (isNew) setSlugEdited(true);
      setPost((prev) => ({ ...prev, slug: val }));
      return;
    }
    if (key === "title" && isNew && !slugEdited) {
      setPost((prev) => ({
        ...prev,
        title: val,
        slug: slugifyTitle(String(val ?? "")),
      }));
      return;
    }
    setPost((prev) => ({ ...prev, [key]: val }));
  };

  const handleSeoChange = (key: keyof SEOMetadata, val: any) => {
    setPost((prev) => ({
      ...prev,
      seo: { ...prev.seo, [key]: val },
    }));
  };

  const handleAuthorsChange = (val: string) => {
    setAuthorsInput(val);
    const parsed = val.split(",").map((s) => s.trim()).filter(Boolean);
    setPost((prev) => ({
      ...prev,
      authors: parsed,
      author: parsed[0] || "",
    }));
  };

  const handleSectorChange = (val: string) => {
    const def = SECTOR_DEFAULTS[val];
    setPost((prev) => ({
      ...prev,
      sector: val,
      categoryName: prev.categoryName && !Object.values(SECTOR_DEFAULTS).some((d) => d.name === prev.categoryName) ? prev.categoryName : (def?.name || val),
      categorySlug: prev.categorySlug && !Object.values(SECTOR_DEFAULTS).some((d) => d.slug === prev.categorySlug) ? prev.categorySlug : (def?.slug || val),
    }));
  };

  // Live Table of Contents detector scanning H2 tags from content
  const detectedH2Headings = useMemo(() => {
    const list: string[] = [];
    const htmlMatches = (post.body || "").matchAll(/<h2(?:\s+[^>]*)?>(.*?)<\/h2>/gis);
    for (const m of htmlMatches) {
      const clean = m[1].replace(/<[^>]+>/g, "").trim();
      if (clean) list.push(clean);
    }
    const mdMatches = (post.body || "").matchAll(/^##\s+(.+)$/gm);
    for (const m of mdMatches) {
      const clean = m[1].trim();
      if (clean && !list.includes(clean)) list.push(clean);
    }
    return list;
  }, [post.body]);

  // Stepped Tree Chart Builder State
  const [showTreeBuilder, setShowTreeBuilder] = useState(false);
  const [treeConfig, setTreeConfig] = useState({
    step1Title: "Step 1: Statutory Scope & Intake",
    step1Sub: "Proposal Baseline Verification",
    steps: [
      { num: "2A", title: "SLA Protocol", metric: "98.6%", sub: "30-Day Turnaround SLA" },
      { num: "2B", title: "Evidence Ratio", metric: "96.2%", sub: "Dispute Telemetry" },
      { num: "3A", title: "Section 45 Rule", metric: "100.0%", sub: "Incontestability Bar" },
      { num: "3B", title: "Recourse SLA", metric: "97.4%", sub: "Ombudsman Forum" },
    ],
    verdictTitle: "Step 4: Statutory Final Verdict • ✓ 100% Verified Telemetry",
    verdictNote: "Statutory turnaround and empirical compliance verified without dispute.",
  });

  const updateTreeStep = (index: number, field: "title" | "metric" | "sub", value: string) => {
    setTreeConfig((prev) => {
      const nextSteps = [...prev.steps];
      nextSteps[index] = { ...nextSteps[index], [field]: value };
      return { ...prev, steps: nextSteps };
    });
  };

  // Helper to wrap text into clean lines at word boundaries
  const wrapSvgWords = (text: string, maxChars: number, maxLines: number): string[] => {
    const words = (text || "").trim().split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      if ((cur + " " + w).trim().length <= maxChars) {
        cur = (cur + " " + w).trim();
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  };

  // Builds a clean, borderless, boxless stepped process tree SVG (lines + circles only, NO rect, NO figcaption, NO "Figure 1")
  // Zero gaps between lines, wrapped text labels without truncation, and dynamic height
  const buildCleanTreeSvg = (cfg = treeConfig, customTitle?: string, customNote?: string) => {
    const safeTitle = (customTitle || post.title || "Statutory Evaluation").replace(/["&<>]/g, "");
    const safeS1Title = (cfg.step1Title || "Step 1: Statutory Scope & Intake").replace(/["&<>]/g, "");
    const safeS1Sub = (cfg.step1Sub || "Proposal Baseline Verification").replace(/["&<>]/g, "");
    const safeVTitle = (cfg.verdictTitle || "Step 4: Statutory Final Verdict • ✓ 100% Verified Telemetry").replace(/["&<>]/g, "");
    const rawNote = (customNote || cfg.verdictNote || post.directAnswer || post.summary || "Statutory turnaround and empirical compliance verified.").replace(/["&<>]/g, "");

    const xCoords = [125, 345, 565, 785];

    // Check if any step label wraps to 2 lines
    let maxLabelLines = 1;
    for (const st of cfg.steps) {
      const lines = wrapSvgWords(st.sub || "", 20, 2);
      if (lines.length > maxLabelLines) maxLabelLines = lines.length;
    }

    const lineToConvStart = maxLabelLines === 1 ? 260 : 272;
    const convY = lineToConvStart + 24;            // 284 or 296
    const step4Top = convY + 22;                  // 306 or 318
    const step4Cy = step4Top + 20;                // 326 or 338
    const step4VerdictY = step4Cy + 34;          // 360 or 372
    const daStartY = step4VerdictY + 20;          // 380 or 392

    const stepNodes = cfg.steps.map((st, i) => {
      const bx = xCoords[i] || (125 + i * 220);
      const title = (st.title || "").replace(/["&<>]/g, "");
      const metric = (st.metric || "").replace(/["&<>]/g, "");
      const subLines = wrapSvgWords(st.sub || "", 20, 2);

      const subSvg = subLines.length <= 1
        ? `<text x="${bx}" y="244" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500" fill="#64748B" text-anchor="middle">${subLines[0] || ""}</text>`
        : `<text x="${bx}" y="240" font-family="system-ui, -apple-system, sans-serif" font-size="10.5" font-weight="500" fill="#64748B" text-anchor="middle">
        <tspan x="${bx}" dy="0">${subLines[0] || ""}</tspan>
        <tspan x="${bx}" dy="14">${subLines[1] || ""}</tspan>
      </text>`;

      return `
    <!-- Step ${st.num} Node -->
    <!-- Top drop line: connects horizontal bar (y=95) seamlessly to top edge of circle (y=132) -->
    <line x1="${bx}" y1="95" x2="${bx}" y2="132" stroke="#94A3B8" stroke-width="1.8"/>
    <circle cx="${bx}" cy="95" r="2.5" fill="#94A3B8"/>
    <circle cx="${bx}" cy="152" r="20" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
    <text x="${bx}" y="157" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="700" fill="#0F172A" text-anchor="middle">${st.num}</text>
    
    <text x="${bx}" y="188" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="700" fill="#0F172A" text-anchor="middle">${title}</text>
    <text x="${bx}" y="210" font-family="system-ui, -apple-system, sans-serif" font-size="16.5" font-weight="800" fill="#0F172A" text-anchor="middle">${metric}</text>
    ${subSvg}
    <!-- Bottom line: connects from below label (y=${lineToConvStart}) directly into convergence bar (y=${convY}) -->
    <line x1="${bx}" y1="${lineToConvStart}" x2="${bx}" y2="${convY}" stroke="#94A3B8" stroke-width="1.8"/>
    <circle cx="${bx}" cy="${convY}" r="2.5" fill="#94A3B8"/>`;
    }).join("\n");

    const daLines = wrapSvgWords(rawNote, 82, 4);
    const daTspans = daLines.map((line, idx) =>
      `<tspan x="460" dy="${idx > 0 ? 18 : 0}">${line}</tspan>`
    ).join("");

    const totalHeight = daStartY + (daLines.length * 19) + 24;

    return `<figure>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 ${totalHeight}" width="100%" height="auto">
    <!-- Minimal Header (No Box, No Border) -->
    <text x="32" y="24" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="700" fill="#0F172A">STATUTORY AUDIT TREE &#8226; STEPPED PROCESS</text>
    <text x="888" y="24" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="600" fill="#64748B" text-anchor="end">${safeTitle}</text>

    <!-- STEP 1: ROOT NODE (Top Center) -->
    <circle cx="460" cy="52" r="20" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
    <text x="460" y="57" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="800" fill="#0F172A" text-anchor="middle">1</text>
    <text x="495" y="48" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="700" fill="#0F172A">${safeS1Title}</text>
    <text x="495" y="64" font-family="system-ui, -apple-system, sans-serif" font-size="11" font-weight="500" fill="#64748B">${safeS1Sub}</text>

    <!-- TREE BRANCH LINES: Step 1 -> Step 2 & 3 -->
    <!-- Drop from Step 1 bottom edge (52 + 20 = 72) down to branch line (y=95) -->
    <line x1="460" y1="72" x2="460" y2="95" stroke="#94A3B8" stroke-width="1.8"/>
    <circle cx="460" cy="95" r="3" fill="#0F172A"/>
    <!-- Top horizontal branch bar -->
    <line x1="125" y1="95" x2="785" y2="95" stroke="#94A3B8" stroke-width="1.8"/>

    <!-- STEP 2 & 3: 4 NODES -->
    ${stepNodes}

    <!-- TREE CONVERGENCE LINES: Step 2 & 3 -> Step 4 -->
    <!-- Bottom horizontal convergence bar -->
    <line x1="125" y1="${convY}" x2="785" y2="${convY}" stroke="#94A3B8" stroke-width="1.8"/>
    <circle cx="460" cy="${convY}" r="3.5" fill="#0F172A"/>
    <!-- Drop from convergence bar (y=${convY}) directly to Step 4 circle top (y=${step4Top}) -->
    <line x1="460" y1="${convY}" x2="460" y2="${step4Top}" stroke="#94A3B8" stroke-width="1.8"/>

    <!-- STEP 4: TERMINAL NODE -->
    <circle cx="460" cy="${step4Cy}" r="20" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
    <text x="460" y="${step4Cy + 5}" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="800" fill="#0F172A" text-anchor="middle">4</text>
    <text x="460" y="${step4VerdictY}" font-family="system-ui, -apple-system, sans-serif" font-size="12.5" font-weight="700" fill="#0F172A" text-anchor="middle">${safeVTitle}</text>
    <text x="460" y="${daStartY}" font-family="system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="500" fill="#475569" text-anchor="middle">
      ${daTspans}
    </text>
  </svg>
</figure>`;
  };

  const insertTreeInfographic = (customSvg?: string) => {
    const svgCode = customSvg || buildCleanTreeSvg(treeConfig, post.title, treeConfig.verdictNote || post.directAnswer || post.summary);
    setPost((prev) => ({
      ...prev,
      body: prev.body + "\n\n<h2 id=\"sec-empirical-benchmark-architecture-infographic\">Empirical Benchmark &amp; Architecture Infographic</h2>\n" + svgCode,
    }));
    setTreeNotice("🌳 Appended clean borderless stepped tree chart into article content!");
    setTimeout(() => setTreeNotice(null), 5000);
  };

  // Quick 1-Click Insert for responsive SVG Infographic
  const insertInfographicTemplate = () => {
    insertTreeInfographic();
  };

  // FAQ Handlers
  const addFaq = () => {
    handleFieldChange("faqData", [...(post.faqData || []), { q: "", a: "" }]);
  };

  const updateFaq = (idx: number, field: "q" | "a", val: string) => {
    const updated = [...(post.faqData || [])];
    const item = { ...updated[idx] };
    if (field === "q") {
      item.q = val;
      item.question = val;
    } else {
      item.a = val;
      item.answer = val;
    }
    updated[idx] = item;
    handleFieldChange("faqData", updated);
  };

  const removeFaq = (idx: number) => {
    handleFieldChange(
      "faqData",
      (post.faqData || []).filter((_, i) => i !== idx)
    );
  };

  const handleSave = async (targetStatus?: ContentStatus) => {
    setSaveError(null);
    const derivedSlug = (isNew ? post.slug || slugifyTitle(post.title) : post.slug)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!post.title.trim()) {
      setSaveError("Article title is required.");
      return;
    }
    if (!derivedSlug) {
      setSaveError("URL slug is required (e.g. section-45-claim-guide).");
      return;
    }

    setIsSaving(true);
    const finalStatus = targetStatus || post.status;
    const updatedPost: BlogPost = {
      ...post,
      slug: derivedSlug,
      status: finalStatus,
      publishedAt:
        finalStatus === "published"
          ? post.publishedAt || new Date().toISOString()
          : post.publishedAt,
      author: post.author !== undefined ? post.author : (post.authors?.[0] || ""),
      authors: post.authors !== undefined ? post.authors : [],
      updatedAt: new Date().toISOString(),
    };

    try {
      const res = isNew
        ? await fetch("/api/v1/blogs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updatedPost),
          })
        : await fetch(`/api/v1/blogs/${updatedPost.slug}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updatedPost),
          });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(json.error || json.message || `Failed to save article (${res.status})`);
        setIsSaving(false);
        return;
      }

      const savedSlug = json.data?.slug || updatedPost.slug;
      setPost({ ...updatedPost, slug: savedSlug });
      setIsSaving(false);
      if (isNew) {
        router.push(`/dashboard/blogs/${savedSlug}`);
      }
      router.refresh();
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : "Network error while saving article");
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete article "${post.title}"?`)) {
      try {
        await fetch(`/api/v1/blogs/${post.slug}`, { method: "DELETE" });
      } catch {
        // ignore
      }
      router.push("/dashboard/blogs");
    }
  };

  const wordCount = post.body.trim().split(/\s+/).filter(Boolean).length;
  const seoAnalysis = analyzeSEO(post.seo, post.body);

  // Dynamic missing flags for SEO Blueprint highlighting
  const isTitleMissing = isHighlightActive && (!post.title || post.title.trim().length === 0 || post.title.length > 65);
  const isDirectAnswerMissing = isHighlightActive && (!post.directAnswer || post.directAnswer.trim().length === 0);
  const isSummaryMissing = isHighlightActive && (!post.summary || post.summary.trim().length === 0);
  const isSeoTitleMissing = isHighlightActive && (!post.seo?.title || post.seo.title.trim().length === 0 || post.seo.title.length > 65);
  const isSeoDescMissing = isHighlightActive && (!post.seo?.description || post.seo.description.trim().length === 0);
  const isImageMissing = isHighlightActive && (!post.featuredImage || post.featuredImage.trim().length === 0);
  const isAuthorMissing = isHighlightActive && (!authorsInput || authorsInput.trim().length === 0 || (post.authors || []).length < 2);

  const missingIssuesList = [
    isTitleMissing && "Question / Article Title (SERP limit <= 60 chars)",
    isDirectAnswerMissing && "Direct Quick Answer (AEO First-Screen Snippet)",
    isSummaryMissing && "Executive Summary / Lead Paragraph",
    isSeoDescMissing && "SEO Meta Description (Google snippet)",
    isImageMissing && "1200×630 Featured Social Image (Open Graph)",
    isAuthorMissing && "E-E-A-T Authors (Minimum 2 verified contributors)",
  ].filter(Boolean) as string[];

  const redFieldStyle = {
    border: "2px solid #ef4444",
    boxShadow: "0 0 0 3px rgba(239, 68, 68, 0.25)",
    backgroundColor: "rgba(239, 68, 68, 0.04)",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link href="/dashboard/blogs" className="btn btn-secondary" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> All Articles
          </Link>
          <div>
            <h2 style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.4px" }}>
              {isNew ? "Draft New Research Article" : "Editorial Writing Desk"}
            </h2>
            <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              {wordCount} words &bull; Estimated read time: {Math.ceil(wordCount / 180)} min
            </p>
          </div>
        </div>

        {!isNew && currentUser.role === "superadmin" && (
          <button onClick={handleDelete} className="btn btn-outline-danger" style={{ padding: "8px 14px", fontSize: "13px" }}>
            <Trash2 size={14} /> Delete This Article
          </button>
        )}
      </div>

      {/* SEO Blueprint Audit Fix Banner */}
      {isHighlightActive && missingIssuesList.length > 0 && !dismissNotice && (
        <div
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.12)",
            border: "1px solid #ef4444",
            borderRadius: "10px",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            boxShadow: "0 4px 14px rgba(239, 68, 68, 0.15)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <span style={{ fontSize: "20px", lineHeight: 1 }}>🚨</span>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#fca5a5" }}>
                On-Page SEO Blueprint: {missingIssuesList.length} Missing Field{missingIssuesList.length > 1 ? "s" : ""} Highlighted in Red
              </div>
              <div style={{ fontSize: "12px", color: "#fecaca", marginTop: "2px" }}>
                The fields with red borders below need to be filled in to achieve an Index-Ready score:{" "}
                <b>{missingIssuesList.join(", ")}</b>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissNotice(true)}
            style={{
              background: "transparent",
              border: "none",
              color: "#fca5a5",
              cursor: "pointer",
              fontSize: "16px",
              padding: "4px 8px",
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Editor Layout */}
      <div className="editor-layout">
        {/* Left: Content Editor */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Agency Agents Editorial Copilot Bar */}
          <div
            style={{
              background: "linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(30, 41, 59, 0.7))",
              border: "1px solid rgba(139, 92, 246, 0.3)",
              borderRadius: "12px",
              padding: "16px 20px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 700, color: "#c084fc" }}>
                <Sparkles size={16} /> Agency Agents Editorial Copilot (279 AI Agents)
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                Autonomous Research &amp; Fact Checking
              </span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                onClick={() => handleAiAction("faq_generator")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.4)", color: "#e2e8f0" }}
              >
                ✨ Auto-Generate FAQs
              </button>
              <button
                type="button"
                onClick={() => handleAiAction("direct_answer")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.4)", color: "#e2e8f0" }}
              >
                ⚡ Synthesize Direct Answer
              </button>
              <button
                type="button"
                onClick={() => handleAiAction("seo_optimizer")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(59, 130, 246, 0.15)", border: "1px solid rgba(59, 130, 246, 0.4)", color: "#e2e8f0" }}
              >
                🔍 Optimize SEO &amp; Keywords
              </button>
              <button
                type="button"
                onClick={() => handleAiAction("fact_check")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(245, 158, 11, 0.15)", border: "1px solid rgba(245, 158, 11, 0.4)", color: "#e2e8f0" }}
              >
                🛡️ Statutory Fact Check
              </button>
              <button
                type="button"
                onClick={() => setShowTreeBuilder(true)}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.4)", color: "#34d399" }}
              >
                🌳 Stepped Tree Builder
              </button>
              <button
                type="button"
                onClick={() => {
                  const svgHtml = buildCleanTreeSvg();
                  setPost((prev) => ({
                    ...prev,
                    body: (prev.body || "") + "\n\n" + svgHtml,
                  }));
                  setAiNotice("⚡ Clean borderless Stepped Audit Tree inserted at end of article!");
                }}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(59, 130, 246, 0.15)", border: "1px solid rgba(59, 130, 246, 0.4)", color: "#60a5fa" }}
              >
                ⚡ Quick Insert Tree Chart
              </button>
            </div>

            {aiNotice && (
              <div
                style={{
                  fontSize: "12px",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  background: "rgba(15, 23, 42, 0.8)",
                  border: "1px solid rgba(139, 92, 246, 0.4)",
                  color: "#cbd5e1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span>{aiNotice}</span>
                <button
                  type="button"
                  onClick={() => setAiNotice(null)}
                  style={{ background: "transparent", border: "none", color: "inherit", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
            )}
          </div>

          {/* Article Info Card */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Question & Article Content</h3>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>Question / Article Title *</span>
                {isTitleMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>
                    🚨 Missing / Needs Fix
                  </span>
                )}
              </label>
              <input
                type="text"
                value={post.title}
                onChange={(e) => handleFieldChange("title", e.target.value)}
                className="input-field"
                style={{
                  fontSize: "16px",
                  fontWeight: 600,
                  ...(isTitleMissing ? redFieldStyle : {}),
                }}
                placeholder="e.g. Will Section 45 protect my claim after 3 years?"
              />
              {isTitleMissing && (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Title must be unique and within ~600px / 65 characters to avoid truncation.
                </small>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>URL Slug (SEO Permalinks)</label>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>/articles/</span>
                  <input
                    type="text"
                    value={post.slug}
                    disabled={!isNew}
                    onChange={(e) => handleFieldChange("slug", e.target.value)}
                    placeholder="auto-generated-from-title"
                    className="input-field"
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Audited Sector</label>
                <select
                  value={post.sector}
                  onChange={(e) => handleSectorChange(e.target.value)}
                  className="input-field"
                >
                  <option value="insurance">Insurance</option>
                  <option value="real-estate">Real Estate</option>
                  <option value="healthcare">Healthcare</option>
                  <option value="banking">Banking</option>
                  <option value="investments">Investments</option>
                  <option value="tech">Hardware &amp; Consumer Tech</option>
                  <option value="general">General &amp; Enterprise</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>Direct Quick Answer (Featured at the top of the article)</span>
                {isDirectAnswerMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>
                    🚨 Missing AEO Answer
                  </span>
                )}
              </label>
              <textarea
                rows={2}
                value={post.directAnswer || ""}
                onChange={(e) => handleFieldChange("directAnswer", e.target.value)}
                className="input-field"
                placeholder="Provide a concise 1-2 sentence direct answer for visitors & featured snippets..."
                style={{
                  fontFamily: "inherit",
                  ...(isDirectAnswerMissing ? redFieldStyle : {}),
                }}
              />
              {isDirectAnswerMissing && (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Blueprint AEO Requirement: 1-2 sentence direct answer at the top of page for AI Overview citations.
                </small>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>Executive Summary / Lead Paragraph (Italic highlight below Key Takeaway &amp; on Blog Cards)</span>
                {isSummaryMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>
                    🚨 Missing Summary
                  </span>
                )}
              </label>
              <textarea
                rows={2}
                value={post.summary || ""}
                onChange={(e) => handleFieldChange("summary", e.target.value)}
                className="input-field"
                placeholder="Provide an executive summary / lead paragraph or leave blank..."
                style={{
                  fontFamily: "inherit",
                  ...(isSummaryMissing ? redFieldStyle : {}),
                }}
              />
              {isSummaryMissing ? (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Missing Summary: Executive summary is displayed on blog card previews and snippet grounding.
                </small>
              ) : (
                <small style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                  Renders directly under the Direct Statutory Key Takeaway card with the orange accent border.
                </small>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                <label style={{ margin: 0 }}>Full In-Depth Content &amp; Analysis (HTML supported) *</label>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setShowTreeBuilder((v) => !v)}
                    className="btn btn-secondary"
                    style={{
                      fontSize: "12px",
                      padding: "5px 12px",
                      background: showTreeBuilder ? "rgba(16, 185, 129, 0.25)" : "rgba(16, 185, 129, 0.12)",
                      border: "1px solid rgba(16, 185, 129, 0.4)",
                      color: "#10b981",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      borderRadius: "6px",
                    }}
                  >
                    🌳 {showTreeBuilder ? "Hide Tree Builder" : "Stepped Tree Builder"}
                  </button>
                  <button
                    type="button"
                    onClick={insertInfographicTemplate}
                    className="btn btn-secondary"
                    style={{
                      fontSize: "12px",
                      padding: "5px 12px",
                      background: "rgba(59, 130, 246, 0.12)",
                      border: "1px solid rgba(59, 130, 246, 0.4)",
                      color: "#60a5fa",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      borderRadius: "6px",
                    }}
                  >
                    ⚡ Quick Insert Tree Chart
                  </button>
                </div>
              </div>

              {treeNotice && (
                <div style={{
                  fontSize: "12px",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  background: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  color: "#34d399",
                  marginBottom: "10px",
                }}>
                  {treeNotice}
                </div>
              )}

              {/* Stepped Tree Chart Builder Form */}
            {showTreeBuilder && (
              <div
                style={{
                  marginTop: "16px",
                  padding: "18px 20px",
                  background: "rgba(15, 23, 42, 0.95)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  borderRadius: "12px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "14px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: "14px", fontWeight: 700, color: "#10b981", display: "flex", alignItems: "center", gap: "8px" }}>
                      <span>🌳 Stepped Process Tree Chart Builder</span>
                      <span style={{ fontSize: "11px", fontWeight: 500, color: "#94a3b8", background: "rgba(255,255,255,0.06)", padding: "2px 8px", borderRadius: "10px" }}>
                        Pure Circles &amp; Lines • Zero Boxes
                      </span>
                    </h4>
                    <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#94a3b8" }}>
                      Customize each step metric and label. The generator outputs clean SVG with only lines, circles, and steps (no boxes, no borders, no figure notes).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowTreeBuilder(false)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#94a3b8",
                      fontSize: "16px",
                      cursor: "pointer",
                      padding: "4px 8px",
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Step 1: Root Node */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase" }}>
                      Step 1 Title (Intake)
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      style={{ fontSize: "12px", padding: "6px 10px", marginTop: "4px" }}
                      value={treeConfig.step1Title}
                      onChange={(e) => setTreeConfig({ ...treeConfig, step1Title: e.target.value })}
                      placeholder="e.g. Step 1: Statutory Scope & Intake"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase" }}>
                      Step 1 Subtitle
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      style={{ fontSize: "12px", padding: "6px 10px", marginTop: "4px" }}
                      value={treeConfig.step1Sub}
                      onChange={(e) => setTreeConfig({ ...treeConfig, step1Sub: e.target.value })}
                      placeholder="e.g. Proposal Baseline Verification"
                    />
                  </div>
                </div>

                {/* Steps 2A, 2B, 3A, 3B Grid */}
                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                    Branch Steps (2A, 2B, 3A, 3B Process Metrics)
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                    {treeConfig.steps.map((st, idx) => (
                      <div
                        key={st.num}
                        style={{
                          background: "rgba(30, 41, 59, 0.6)",
                          border: "1px solid rgba(148, 163, 184, 0.2)",
                          borderRadius: "8px",
                          padding: "10px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "6px",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <span style={{ fontSize: "11px", fontWeight: 800, color: "#38bdf8" }}>Step ({st.num})</span>
                          <input
                            type="text"
                            style={{
                              width: "70px",
                              fontSize: "12px",
                              fontWeight: 800,
                              textAlign: "right",
                              padding: "2px 6px",
                              borderRadius: "4px",
                              background: "rgba(15, 23, 42, 0.8)",
                              color: "#f8fafc",
                              border: "1px solid rgba(148, 163, 184, 0.3)",
                            }}
                            value={st.metric}
                            onChange={(e) => updateTreeStep(idx, "metric", e.target.value)}
                            placeholder="e.g. 98.6%"
                          />
                        </div>
                        <input
                          type="text"
                          className="input-field"
                          style={{ fontSize: "12px", padding: "4px 8px" }}
                          value={st.title}
                          onChange={(e) => updateTreeStep(idx, "title", e.target.value)}
                          placeholder="Step Title"
                        />
                        <input
                          type="text"
                          className="input-field"
                          style={{ fontSize: "11px", padding: "4px 8px", color: "#94a3b8" }}
                          value={st.sub}
                          onChange={(e) => updateTreeStep(idx, "sub", e.target.value)}
                          placeholder="Subtitle description"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step 4: Terminal Verdict */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "12px" }}>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase" }}>
                      Step 4 Verdict Title
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      style={{ fontSize: "12px", padding: "6px 10px", marginTop: "4px" }}
                      value={treeConfig.verdictTitle}
                      onChange={(e) => setTreeConfig({ ...treeConfig, verdictTitle: e.target.value })}
                      placeholder="Step 4: Statutory Final Verdict"
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "11px", fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase" }}>
                      Step 4 BLUF Verdict Note
                    </label>
                    <input
                      type="text"
                      className="input-field"
                      style={{ fontSize: "12px", padding: "6px 10px", marginTop: "4px" }}
                      value={treeConfig.verdictNote}
                      onChange={(e) => setTreeConfig({ ...treeConfig, verdictNote: e.target.value })}
                      placeholder="Statutory turnaround and empirical compliance verified."
                    />
                  </div>
                </div>

                {/* Live Real-time Preview */}
                <div>
                  <label style={{ fontSize: "11px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                    👁️ Live Tree Chart Preview (Zero Boxes &amp; Pure Lines)
                  </label>
                  <div
                    style={{
                      background: "#FFFFFF",
                      borderRadius: "8px",
                      padding: "12px",
                      overflowX: "auto",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                    }}
                    dangerouslySetInnerHTML={{
                      __html: buildCleanTreeSvg(treeConfig, post.title, treeConfig.verdictNote || post.directAnswer || post.summary),
                    }}
                  />
                </div>

                {/* Action Buttons */}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "6px" }}>
                  <button
                    type="button"
                    onClick={() => insertTreeInfographic()}
                    style={{
                      padding: "8px 18px",
                      background: "#10b981",
                      border: "1px solid #059669",
                      borderRadius: "6px",
                      color: "#FFFFFF",
                      fontWeight: 700,
                      fontSize: "13px",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    ✨ Insert Custom Tree Chart into Content
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTreeConfig({
                        step1Title: "Step 1: Statutory Scope & Intake",
                        step1Sub: "Proposal Baseline Verification",
                        steps: [
                          { num: "2A", title: "SLA Protocol", metric: "98.6%", sub: "30-Day Turnaround SLA" },
                          { num: "2B", title: "Evidence Ratio", metric: "96.2%", sub: "Dispute Telemetry" },
                          { num: "3A", title: "Section 45 Rule", metric: "100.0%", sub: "Incontestability Bar" },
                          { num: "3B", title: "Recourse SLA", metric: "97.4%", sub: "Ombudsman Forum" },
                        ],
                        verdictTitle: "Step 4: Statutory Final Verdict • ✓ 100% Verified Telemetry",
                        verdictNote: post.directAnswer || post.summary || "Statutory turnaround and empirical compliance verified without dispute.",
                      });
                    }}
                    style={{
                      padding: "8px 14px",
                      background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.15)",
                      borderRadius: "6px",
                      color: "#cbd5e1",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    ↺ Reset Defaults
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTreeBuilder(false)}
                    style={{
                      marginLeft: "auto",
                      padding: "8px 14px",
                      background: "transparent",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "6px",
                      color: "#94a3b8",
                      fontSize: "12px",
                      cursor: "pointer",
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
              <textarea
                rows={18}
                value={post.body}
                onChange={(e) => handleFieldChange("body", e.target.value)}
                className="input-field"
                placeholder="<p>Detailed technical breakdown, specifications, and regulatory analysis...</p>"
                style={{
                  fontFamily: "monospace",
                  lineHeight: "1.6",
                  fontSize: "13px",
                  resize: "vertical",
                }}
              />
              <small>
                HTML tags like &lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;table&gt;, &lt;strong&gt; are fully supported.
              </small>

              {/* Live Detected Table of Contents (TOC) Preview */}
              <div style={{
                background: "rgba(15, 23, 42, 0.6)",
                border: "1px dashed var(--border-subtle)",
                borderRadius: "8px",
                padding: "12px 16px",
                marginTop: "10px",
              }}>
                <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <span>📑 Dynamic Table of Contents ({detectedH2Headings.length} &lt;h2&gt; sections):</span>
                  {detectedH2Headings.length >= 5 ? (
                    <span style={{ color: "#10b981", fontSize: "11px", fontWeight: 700 }}>✓ Compliant (&ge; 5)</span>
                  ) : (
                    <span style={{ color: "#f59e0b", fontSize: "11px" }}>⚠ Recommend &ge; 5 H2 headings</span>
                  )}
                </div>
                {detectedH2Headings.length > 0 ? (
                  <ol style={{ margin: 0, paddingLeft: "20px", fontSize: "12px", color: "var(--text-muted)" }}>
                    {detectedH2Headings.map((h: string, i: number) => (
                      <li key={i} style={{ marginBottom: "2px" }}>{h}</li>
                    ))}
                  </ol>
                ) : (
                  <div style={{ fontSize: "12px", color: "#ef4444" }}>
                    No &lt;h2&gt; headings detected. Use &lt;h2&gt;Section Title&lt;/h2&gt; or ## Heading for dynamic TOC parsing.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* FAQ Repeater (Schema.org FAQPage) */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Interactive FAQs (Schema.org FAQPage)</h3>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                  These questions are rendered as accordions and automatically injected into Google FAQPage JSON-LD.
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={addFaq}>
                <Plus size={13} /> Add Question
              </button>
            </div>
            <div>
              {(post.faqData || []).map((faq, idx) => (
                <div key={idx} className="faq-repeater-item">
                  <button
                    type="button"
                    className="faq-remove-btn"
                    onClick={() => removeFaq(idx)}
                    title="Remove FAQ"
                  >
                    ✕
                  </button>
                  <div className="form-group" style={{ marginBottom: "8px" }}>
                    <label style={{ fontWeight: 600, fontSize: "12px" }}>Question</label>
                    <input
                      type="text"
                      className="input-field"
                      value={faq.q || (faq as any).question || ""}
                      onChange={(e) => updateFaq(idx, "q", e.target.value)}
                      placeholder="e.g. Can insurers reject a claim after 3 years?"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontWeight: 600, fontSize: "12px" }}>Answer</label>
                    <textarea
                      className="input-field"
                      rows={2}
                      value={faq.a || (faq as any).answer || ""}
                      onChange={(e) => updateFaq(idx, "a", e.target.value)}
                      placeholder="Provide a clear, concise answer..."
                      style={{ fontFamily: "inherit" }}
                    />
                  </div>
                </div>
              ))}
              {(!post.faqData || post.faqData.length === 0) && (
                <p style={{ fontSize: "13px", color: "var(--text-muted)", textAlign: "center", padding: "20px" }}>
                  No FAQs added yet. Click "+ Add Question" to create Schema.org FAQ entries.
                </p>
              )}
            </div>
          </div>

          {/* SEO & SERP Meta Box */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Google Search Snippet Preview</h3>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>SEO Meta Title (recommended 50-60 chars)</span>
                {isSeoTitleMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>
                    🚨 Missing / Overlength
                  </span>
                )}
              </label>
              <input
                type="text"
                value={post.seo.title}
                onChange={(e) => handleSeoChange("title", e.target.value)}
                className="input-field"
                placeholder="Will iPhone 17 Support 120Hz? Complete Analysis"
                style={isSeoTitleMissing ? redFieldStyle : undefined}
              />
              {isSeoTitleMissing && (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Meta title must be 35-65 characters to display completely in Google SERP.
                </small>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>SEO Meta Description (recommended 140-160 chars)</span>
                {isSeoDescMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>
                    🚨 Missing Meta Description
                  </span>
                )}
              </label>
              <textarea
                rows={2}
                value={post.seo.description}
                onChange={(e) => handleSeoChange("description", e.target.value)}
                className="input-field"
                placeholder="Discover verified details regarding 120Hz display tech..."
                style={{
                  fontFamily: "inherit",
                  ...(isSeoDescMissing ? redFieldStyle : {}),
                }}
              />
              {isSeoDescMissing && (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Meta description is required. Target 120-160 characters describing verified value.
                </small>
              )}
            </div>

            {/* Live SERP Preview */}
            <div className="serp-preview">
              <div className="serp-url">
                trustvalue.ai/articles/{post.slug || "sample-slug"}
              </div>
              <div className="serp-title">
                {post.seo.title || post.title || "Article Title Preview"}
              </div>
              <div className="serp-desc">
                {post.seo.description || "Detailed answers and analysis from TrustValue research..."}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Publishing & Options Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Publishing Options Card */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={{ fontSize: "15px", fontWeight: 700, margin: 0 }}>Publishing Options</h3>
              {post.status === "published" ? (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#10b981",
                  background: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  padding: "3px 8px",
                  borderRadius: "9999px",
                }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#10b981" }} />
                  LIVE
                </span>
              ) : (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#f59e0b",
                  background: "rgba(245, 158, 11, 0.12)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  padding: "3px 8px",
                  borderRadius: "9999px",
                }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#f59e0b" }} />
                  {post.status === "draft" ? "DRAFT" : post.status.toUpperCase()}
                </span>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Status</label>
              <select
                value={post.status}
                onChange={(e) => handleFieldChange("status", e.target.value)}
                className="input-field"
              >
                <option value="published">Published (Live + Cached)</option>
                <option value="scheduled">Scheduled (Automated Drip Queue)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="in_review">In Review</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Publish Date & Time</label>
              <input
                type="text"
                value={post.publishedAt || ""}
                onChange={(e) => handleFieldChange("publishedAt", e.target.value)}
                className="input-field"
                placeholder="YYYY-MM-DD HH:MM:SS"
              />
              <small>
                For scheduled posts, this is when the article will automatically go live and ping Google Search Console.
              </small>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Category Name</label>
                <input
                  type="text"
                  value={post.categoryName || ""}
                  onChange={(e) => handleFieldChange("categoryName", e.target.value)}
                  placeholder="e.g. Hardware & Consumer Tech"
                  className="input-field"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Category Slug</label>
                <input
                  type="text"
                  value={post.categorySlug || ""}
                  onChange={(e) => handleFieldChange("categorySlug", e.target.value)}
                  placeholder="e.g. hardware-consumer-tech"
                  className="input-field"
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>Featured Image URL (WebP)</span>
                {isImageMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>
                    🚨 Missing OG Image
                  </span>
                )}
              </label>
              <input
                type="text"
                value={post.featuredImage || ""}
                onChange={(e) => handleFieldChange("featuredImage", e.target.value)}
                className="input-field"
                placeholder="https://.../image.webp"
                style={isImageMissing ? redFieldStyle : undefined}
              />
              {isImageMissing && (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Open Graph 1200×630 banner image is required for rich social card previews.
                </small>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <span>EEAT Authors (min 2, max 6) *</span>
                <span style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: isAuthorMissing ? "#ef4444" : (post.authors || []).length >= 2 ? "#10b981" : "#f59e0b",
                }}>
                  {isAuthorMissing ? "🚨 Minimum 2 Authors Required" : `${(post.authors || []).length} Contributors`}
                </span>
              </label>
              <input
                type="text"
                value={authorsInput}
                onChange={(e) => handleAuthorsChange(e.target.value)}
                className="input-field"
                placeholder="Dr. Aris Thorne (Systems Architect), Elena Rostova (Hardware Specialist)"
                style={isAuthorMissing ? redFieldStyle : undefined}
              />
              {isAuthorMissing ? (
                <small style={{ color: "#f87171", fontSize: "11px", fontWeight: 600 }}>
                  🚨 Blueprint E-E-A-T Requirement: Provide at least 2 real authors with credentials separated by comma.
                </small>
              ) : (
                <small style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                  Comma-separated contributors with credentials. Minimum 2 required.
                </small>
              )}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Related Sibling Slugs</label>
                <input
                  type="text"
                  value={post.relatedArticles || (post.relatedSlugs || []).join(", ")}
                  onChange={(e) => {
                    handleFieldChange("relatedArticles", e.target.value);
                    handleFieldChange("relatedSlugs", e.target.value.split(",").map((s) => s.trim()).filter(Boolean));
                  }}
                  placeholder="slug-a, slug-b"
                  className="input-field"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Focus Keyword</label>
                <input
                  type="text"
                  value={post.seo.focusKeyword || ""}
                  onChange={(e) => handleSeoChange("focusKeyword", e.target.value)}
                  placeholder="e.g. Section 45"
                  className="input-field"
                />
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "8px 0" }} />

            {/* Dynamic Publishing & Edit Actions */}
            {saveError && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "8px",
                  backgroundColor: "rgba(244, 63, 94, 0.12)",
                  border: "1px solid rgba(244, 63, 94, 0.35)",
                  color: "#fda4af",
                  fontSize: "12.5px",
                }}
              >
                {saveError}
              </div>
            )}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {post.status === "published" ? (
                <>
                  {/* Save/Update Button */}
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                    onClick={() => handleSave("published")}
                    disabled={isSaving}
                  >
                    {isSaving ? <>⏳ Updating...</> : <><Save size={15} /> Save &amp; Update Changes</>}
                  </button>

                  {/* Unpublish Button */}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      background: "rgba(245, 158, 11, 0.12)",
                      border: "1px solid rgba(245, 158, 11, 0.35)",
                      color: "#fbbf24",
                    }}
                    onClick={() => handleSave("draft")}
                    disabled={isSaving}
                  >
                    <EyeOff size={15} /> Unpublish (Move to Draft)
                  </button>

                  {/* View Live Article Link */}
                  {!isNew && (
                    <a
                      href={`${FRONTEND_URL}/blog/${post.sector || post.categorySlug || "general"}/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{
                        width: "100%",
                        padding: "9px",
                        fontSize: "12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        color: "#94a3b8",
                      }}
                    >
                      <ExternalLink size={13} /> View Live on Frontend
                    </a>
                  )}
                </>
              ) : (
                <>
                  {/* Publish Live Button */}
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      background: "#10b981",
                      borderColor: "#059669",
                      color: "#ffffff",
                    }}
                    onClick={() => handleSave("published")}
                    disabled={isSaving}
                  >
                    {isSaving ? <>⏳ Publishing...</> : <><Globe size={15} /> Publish Live</>}
                  </button>

                  {/* Save Draft Button */}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                    onClick={() => handleSave("draft")}
                    disabled={isSaving}
                  >
                    <Save size={15} /> Save Draft
                  </button>
                </>
              )}

              {/* Delete Button */}
              {!isNew && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="btn btn-outline-danger"
                  style={{
                    width: "100%",
                    padding: "10px",
                    fontWeight: 600,
                    marginTop: "4px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  <Trash2 size={14} /> Delete This Article
                </button>
              )}
            </div>
          </div>

          {/* SERP Inspector */}
          <SeoInspector
            metadata={post.seo}
            slug={`blog/${post.sector || post.categorySlug || "general"}/${post.slug}`}
            bodyText={post.body}
          />
        </div>
      </div>
    </div>
  );
}
