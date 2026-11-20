"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  Building2,
  FolderTree,
  ExternalLink,
  Save,
  Trash2,
  Plus,
  X,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  FileCheck2,
  Layers,
  Sparkles,
  ShieldAlert,
  ThumbsUp,
  ThumbsDown,
  HelpCircle as FaqIcon,
  Link2,
} from "lucide-react";
import { Offering, SectorConfig, Provider, FAQItem, OfferingVariant, SourceRef } from "../../../../lib/types";

interface Props {
  initialOffering: Offering | null;
  slug: string;
  defaultSector: string;
  availableSectors: SectorConfig[];
  availableProviders: Provider[];
  highlightMissing?: boolean;
  missingKeys?: string[];
}

export function OfferingEditorClient({
  initialOffering,
  slug,
  defaultSector,
  availableSectors,
  availableProviders,
  highlightMissing = false,
  missingKeys = [],
}: Props) {
  const router = useRouter();
  const isNew = slug === "new";

  const [dismissNotice, setDismissNotice] = useState(false);
  const [isHighlightActive, setIsHighlightActive] = useState(() => {
    if (highlightMissing) return true;
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("highlightMissing") === "true";
    }
    return false;
  });

  const activeMissingKeys = useMemo(() => {
    const set = new Set<string>(missingKeys);
    if (typeof window !== "undefined") {
      const spMissing = new URLSearchParams(window.location.search).get("missing");
      if (spMissing) {
        spMissing.split(",").forEach((k) => set.add(k.trim()));
      }
    }
    return set;
  }, [missingKeys]);

  const shouldHighlight = Boolean(isHighlightActive && !dismissNotice);

  // Core Identity State
  const [name, setName] = useState(initialOffering?.name || "");
  const [offeringSlug, setOfferingSlug] = useState(isNew ? "" : initialOffering?.slug || slug);
  const [sector, setSector] = useState(initialOffering?.sector || defaultSector);
  const [provider, setProvider] = useState(initialOffering?.provider || availableProviders[0]?.slug || "");
  const [primaryCategory, setPrimaryCategory] = useState(initialOffering?.primaryCategory || "life/term-insurance");
  const [status, setStatus] = useState<"published" | "draft">(initialOffering?.status || "published");
  const [lastVerified, setLastVerified] = useState(initialOffering?.lastVerified || new Date().toISOString().split("T")[0]);
  const [summary, setSummary] = useState(initialOffering?.summary || "");
  const [aboutText, setAboutText] = useState(
    initialOffering?.aboutContent && initialOffering.aboutContent.length > 0
      ? initialOffering.aboutContent.join("\n\n")
      : ""
  );

  // Attributes Matrix State
  const initialAttrs = initialOffering?.attributes || {};
  const [premium, setPremium] = useState(String(initialAttrs["premium"] || initialAttrs["price_range"] || ""));
  const [coverage, setCoverage] = useState(String(initialAttrs["sum_assured"] || initialAttrs["coverage_limit"] || ""));
  const [claimSettlement, setClaimSettlement] = useState(String(initialAttrs["claim_settlement_ratio"] || "98.10%"));
  const [gracePeriod, setGracePeriod] = useState(String(initialAttrs["grace_period"] || "30 days"));
  const [waitingPeriod, setWaitingPeriod] = useState(String(initialAttrs["waiting_period"] || "Zero days"));
  const [entryAge, setEntryAge] = useState(String(initialAttrs["entry_age"] || "18 - 65 years"));

  // Custom key-value attributes
  const reservedKeys = new Set(["premium", "price_range", "sum_assured", "coverage_limit", "claim_settlement_ratio", "grace_period", "waiting_period", "entry_age", "exclusions"]);
  const initialCustomAttrs = Object.entries(initialAttrs)
    .filter(([k]) => !reservedKeys.has(k))
    .map(([k, v]) => ({ key: k, val: String(v) }));
  const [customAttrs, setCustomAttrs] = useState<{ key: string; val: string }[]>(initialCustomAttrs);

  // Exclusions (Warnings)
  const initialExclusions = Array.isArray(initialAttrs["exclusions"])
    ? (initialAttrs["exclusions"] as string[])
    : ["Suicide exclusion applies within the first 12 months from policy inception as per regulatory mandate."];
  const [exclusions, setExclusions] = useState<string[]>(initialExclusions);

  // Pros & Cons
  const [pros, setPros] = useState<string[]>(
    initialOffering?.pros && initialOffering.pros.length > 0
      ? initialOffering.pros
      : ["Zero documentation claim settlement guarantee for standard salaried profiles.", "Comprehensive terminal illness benefit included at no extra cost."]
  );
  const [cons, setCons] = useState<string[]>(
    initialOffering?.cons && initialOffering.cons.length > 0
      ? initialOffering.cons
      : ["Medical underwriting required above ₹ 2 Crore sum assured.", "Tele-medical check mandatory for applicants above 45 years."]
  );

  // FAQs
  const [faqs, setFaqs] = useState<FAQItem[]>(
    initialOffering?.faqs && initialOffering.faqs.length > 0
      ? initialOffering.faqs
      : [
          { question: "Can this policy be challenged by the insurer after 3 years?", answer: "Under Section 45 of the Insurance Act 1938, no life policy can be questioned or rejected after 3 consecutive years from inception on any ground." },
        ]
  );

  // Variants & Sources
  const [variants, setVariants] = useState<OfferingVariant[]>(initialOffering?.variants || []);
  const [sources, setSources] = useState<SourceRef[]>(
    initialOffering?.sources && initialOffering.sources.length > 0
      ? initialOffering.sources
      : [
          { title: "Statutory Product Filing & Brochure", url: "https://example.com/brochure.pdf", accessedOn: new Date().toISOString().split("T")[0] },
        ]
  );

  // UI state
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Dynamic missing flags for SEO Blueprint highlighting
  const isNameMissing = shouldHighlight && (!name.trim() || activeMissingKeys.has("h1_single") || activeMissingKeys.has("primary_intent"));
  const isSlugMissing = shouldHighlight && (!offeringSlug.trim() || activeMissingKeys.has("canonical"));
  const isSummaryMissing = shouldHighlight && (!summary.trim() || summary.length < 50 || activeMissingKeys.has("meta_desc") || activeMissingKeys.has("meta_desc_short") || activeMissingKeys.has("direct_answer"));
  const isAboutMissing = shouldHighlight && (!aboutText.trim() || activeMissingKeys.has("h2_subtopics"));
  const isProsConsMissing = shouldHighlight && ((pros.length === 0 && cons.length === 0) || activeMissingKeys.has("h2_subtopics"));
  const isPremiumMissing = shouldHighlight && (!premium.trim() || activeMissingKeys.has("table_specs"));
  const isCoverageMissing = shouldHighlight && (!coverage.trim() || activeMissingKeys.has("table_specs"));
  const isFaqsMissing = shouldHighlight && (faqs.length === 0 || activeMissingKeys.has("faqs_aeo"));
  const isExclusionsMissing = shouldHighlight && (exclusions.length === 0 || activeMissingKeys.has("table_specs"));

  const missingIssuesList = [
    isNameMissing && "Plan Name (H1 Headline)",
    isSlugMissing && "Permanent Plan Slug",
    isSummaryMissing && "Executive Summary (AEO Direct Answer)",
    isAboutMissing && "About this Plan / Subtopics (H2-H3 Architecture)",
    isProsConsMissing && "Audited Pros & Cons / Tradeoffs",
    isPremiumMissing && "Indicative Premium / Price Range",
    isCoverageMissing && "Coverage Limit / Sum Assured",
    isFaqsMissing && "FAQ Structured Data (FAQPage Schema)",
    isExclusionsMissing && "Policy Exclusions & Disclosures",
  ].filter(Boolean) as string[];

  const finalMissingIssues = missingIssuesList.length > 0
    ? missingIssuesList
    : shouldHighlight && activeMissingKeys.size > 0
      ? Array.from(activeMissingKeys).map((k) => k.replace(/_/g, " ").toUpperCase())
      : shouldHighlight
        ? ["About this Plan / Subtopics (H2-H3)", "Structured Specifications Matrix"]
        : [];

  const redFieldStyle: React.CSSProperties = {
    border: "2px solid #ef4444",
    outline: "2px solid #ef4444",
    boxShadow: "0 0 0 3px rgba(239, 68, 68, 0.25)",
    backgroundColor: "rgba(239, 68, 68, 0.05)",
  };

  // Filtered categories for selected sector
  const currentSectorConfig = useMemo(() => {
    return availableSectors.find((s) => s.slug === sector);
  }, [availableSectors, sector]);

  const flattenedCategories = useMemo(() => {
    if (!currentSectorConfig?.categories) return [];
    const list: { path: string; label: string }[] = [];
    currentSectorConfig.categories.forEach((cat) => {
      list.push({ path: cat.slug, label: cat.name });
      if (cat.children && cat.children.length > 0) {
        cat.children.forEach((c2) => {
          list.push({ path: `${cat.slug}/${c2.slug}`, label: `  ↳ ${c2.name}` });
        });
      }
    });
    return list;
  }, [currentSectorConfig]);

  const sectorProviders = useMemo(() => {
    return availableProviders.filter((p) => {
      if (!p.sectors) return true;
      return sector in p.sectors;
    });
  }, [availableProviders, sector]);

  const handleNameChange = (val: string) => {
    setName(val);
    if (isNew) {
      setOfferingSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    }
  };

  // Custom attributes handlers
  const handleAddCustomAttr = () => setCustomAttrs([...customAttrs, { key: "new_metric", val: "" }]);
  const handleRemoveCustomAttr = (idx: number) => setCustomAttrs(customAttrs.filter((_, i) => i !== idx));
  const handleCustomAttrChange = (idx: number, field: "key" | "val", v: string) => {
    const updated = [...customAttrs];
    updated[idx] = { ...updated[idx], [field]: v };
    setCustomAttrs(updated);
  };

  // Exclusions handlers
  const handleAddExclusion = () => setExclusions([...exclusions, ""]);
  const handleRemoveExclusion = (idx: number) => setExclusions(exclusions.filter((_, i) => i !== idx));
  const handleExclusionChange = (idx: number, v: string) => {
    const updated = [...exclusions];
    updated[idx] = v;
    setExclusions(updated);
  };

  // Pros / Cons handlers
  const handleAddPro = () => setPros([...pros, ""]);
  const handleRemovePro = (idx: number) => setPros(pros.filter((_, i) => i !== idx));
  const handleProChange = (idx: number, v: string) => {
    const updated = [...pros];
    updated[idx] = v;
    setPros(updated);
  };

  const handleAddCon = () => setCons([...cons, ""]);
  const handleRemoveCon = (idx: number) => setCons(cons.filter((_, i) => i !== idx));
  const handleConChange = (idx: number, v: string) => {
    const updated = [...cons];
    updated[idx] = v;
    setCons(updated);
  };

  // FAQs handlers
  const handleAddFaq = () => setFaqs([...faqs, { question: "", answer: "" }]);
  const handleRemoveFaq = (idx: number) => setFaqs(faqs.filter((_, i) => i !== idx));
  const handleFaqChange = (idx: number, field: "question" | "answer", v: string) => {
    const updated = [...faqs];
    updated[idx] = { ...updated[idx], [field]: v };
    setFaqs(updated);
  };

  // Variants handlers
  const handleAddVariant = () => {
    setVariants([...variants, { slug: `variant-${variants.length + 1}`, name: "Plus Option", attributes: {} }]);
  };
  const handleRemoveVariant = (idx: number) => setVariants(variants.filter((_, i) => i !== idx));
  const handleVariantChange = (idx: number, field: "slug" | "name", v: string) => {
    const updated = [...variants];
    updated[idx] = { ...updated[idx], [field]: v };
    setVariants(updated);
  };

  // Sources handlers
  const handleAddSource = () => setSources([...sources, { title: "", url: "", accessedOn: new Date().toISOString().split("T")[0] }]);
  const handleRemoveSource = (idx: number) => setSources(sources.filter((_, i) => i !== idx));
  const handleSourceChange = (idx: number, field: keyof SourceRef, v: string) => {
    const updated = [...sources];
    updated[idx] = { ...updated[idx], [field]: v };
    setSources(updated);
  };

  // Save Offering
  const handleSave = async () => {
    if (!name.trim() || !offeringSlug.trim() || !provider || !sector) {
      setNotice({ type: "error", text: "Plan name, slug, provider, and sector are required." });
      return;
    }

    setIsSaving(true);
    setNotice(null);

    const mergedAttributes: Record<string, any> = {
      ...(premium ? { premium: premium.trim(), price_range: premium.trim() } : {}),
      ...(coverage ? { sum_assured: coverage.trim(), coverage_limit: coverage.trim() } : {}),
      ...(claimSettlement ? { claim_settlement_ratio: claimSettlement.trim() } : {}),
      ...(gracePeriod ? { grace_period: gracePeriod.trim() } : {}),
      ...(waitingPeriod ? { waiting_period: waitingPeriod.trim() } : {}),
      ...(entryAge ? { entry_age: entryAge.trim() } : {}),
      exclusions: exclusions.filter((e) => e.trim().length > 0),
    };

    customAttrs.forEach((ca) => {
      if (ca.key.trim() && ca.val.trim()) {
        mergedAttributes[ca.key.trim()] = ca.val.trim();
      }
    });

    const aboutContentParsed = aboutText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const payload: Offering = {
      slug: offeringSlug.trim(),
      name: name.trim(),
      sector: sector.trim(),
      provider: provider.trim(),
      primaryCategory: primaryCategory.trim(),
      status,
      lastVerified: lastVerified || new Date().toISOString().split("T")[0],
      summary: summary.trim() || `Statutory audited plan offering by ${provider}.`,
      aboutContent: aboutContentParsed.length > 0 ? aboutContentParsed : undefined,
      attributes: mergedAttributes,
      variants,
      pros: pros.filter((p) => p.trim().length > 0),
      cons: cons.filter((c) => c.trim().length > 0),
      faqs: faqs.filter((f) => (f.question || f.q) && (f.answer || f.a)),
      sources: sources.filter((s) => s.title.trim() && s.url.trim()),
    };

    try {
      const url = isNew ? "/api/v1/offerings" : `/api/v1/offerings/${offeringSlug}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save plan offering.");

      setNotice({ type: "success", text: `Plan offering "${name}" saved and synchronized with frontend!` });
      if (isNew) {
        setTimeout(() => router.push(`/dashboard/offerings/${offeringSlug}?sector=${sector}`), 1000);
      }
    } catch (err: any) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Offering
  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to permanently delete plan offering "${name}"?`)) return;

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/offerings/${offeringSlug}?sector=${sector}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete plan offering.");

      alert(`Plan offering "${name}" was deleted successfully.`);
      router.push("/dashboard/offerings");
    } catch (err: any) {
      alert("Error: " + err.message);
      setIsDeleting(false);
    }
  };

  const liveStorefrontUrl = `http://localhost:3000/${sector}/brands/${provider}/${offeringSlug}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Header Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link
            href="/dashboard/offerings"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "7px 12px",
              borderRadius: "8px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              color: "var(--text-secondary)",
              fontSize: "13px",
              textDecoration: "none",
            }}
          >
            <ArrowLeft size={14} /> Back to Offerings
          </Link>
          <div>
            <h1 style={{ fontSize: "22px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
              {isNew ? "Create Plan Offering" : name || offeringSlug}
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "2px", fontSize: "12px", color: "var(--text-muted)" }}>
              <span>Slug: <code style={{ color: "var(--accent-amber)" }}>{offeringSlug || "auto-generated"}</code></span>
              <span>&bull;</span>
              <span>Provider: <strong style={{ color: "#38bdf8" }}>{provider}</strong></span>
              <span>&bull;</span>
              <span>Status: <strong style={{ color: status === "published" ? "var(--accent-emerald)" : "var(--accent-amber)", textTransform: "capitalize" }}>{status}</strong></span>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {!isNew && (
            <a
              href={liveStorefrontUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                background: "rgba(245,158,11,0.12)",
                border: "1px solid rgba(245,158,11,0.3)",
                color: "var(--accent-amber)",
                fontSize: "13px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <ExternalLink size={14} /> View Storefront
            </a>
          )}

          {!isNew && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                borderRadius: "8px",
                background: "rgba(239,68,68,0.12)",
                border: "1px solid rgba(239,68,68,0.3)",
                color: "var(--accent-rose)",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Trash2 size={14} /> {isDeleting ? "Deleting..." : "Delete Plan"}
            </button>
          )}

          <button
            onClick={handleSave}
            disabled={isSaving}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 20px",
              borderRadius: "8px",
              background: "#f59e0b",
              border: "1px solid #f59e0b",
              color: "#451a03",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(245,158,11,0.3)",
            }}
          >
            <Save size={15} /> {isSaving ? "Saving..." : "Save & Publish Plan"}
          </button>
        </div>
      </div>

      {/* SEO Blueprint Audit Fix Banner */}
      {shouldHighlight && finalMissingIssues.length > 0 && (
        <div
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.12)",
            border: "2px solid #ef4444",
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
                On-Page SEO Blueprint: {finalMissingIssues.length} Missing Element{finalMissingIssues.length > 1 ? "s" : ""} Highlighted in Red
              </div>
              <div style={{ fontSize: "12px", color: "#fecaca", marginTop: "2px" }}>
                The fields with red borders below need attention to achieve an Index-Ready score:{" "}
                <b>{finalMissingIssues.join(", ")}</b>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDismissNotice(true);
              setIsHighlightActive(false);
            }}
            style={{
              background: "rgba(239, 68, 68, 0.2)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fecaca",
              padding: "5px 10px",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            Dismiss Alert ✕
          </button>
        </div>
      )}

      {/* Status Notice */}
      {notice && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 500,
            background: notice.type === "success" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
            color: notice.type === "success" ? "var(--accent-emerald)" : "var(--accent-rose)",
            border: `1px solid ${notice.type === "success" ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          {notice.type === "success" ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Main Two-Column Layout (Continuous Single-Scroll) */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: "24px", alignItems: "start" }}>
        {/* Left Column: Continuous Form Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
          
          {/* SECTION 1: IDENTITY & CHAIN */}
          <div
            id="sec-identity"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 1 of 6
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                1. Plan Identity &amp; Directory Placement
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                Defines where this plan lives in the directory tree (Sector &rarr; Brand &rarr; Category).
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  1. Parent Sector *
                </label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                >
                  {availableSectors.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name} ({s.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  2. Underwriting Provider Brand *
                </label>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                >
                  {sectorProviders.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.name} ({p.slug})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  3. Primary Category Taxonomy Path *
                </label>
                <select
                  value={primaryCategory}
                  onChange={(e) => setPrimaryCategory(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px", fontFamily: "var(--font-mono, monospace)" }}
                >
                  {flattenedCategories.length > 0 ? (
                    flattenedCategories.map((c) => (
                      <option key={c.path} value={c.path}>
                        {c.label} ({c.path})
                      </option>
                    ))
                  ) : (
                    <option value="life/term-insurance">life/term-insurance</option>
                  )}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Last Statutory Verification Date
                </label>
                <input
                  type="date"
                  value={lastVerified}
                  onChange={(e) => setLastVerified(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Plan / Offering Name *</span>
                  {isNameMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing / Needs Fix</span>
                  )}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Click 2 Protect Super"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    ...(isNameMissing ? redFieldStyle : {}),
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Permanent Plan Slug *</span>
                  {isSlugMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={offeringSlug}
                  onChange={(e) => setOfferingSlug(e.target.value)}
                  placeholder="e.g. click-2-protect-super"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontFamily: "var(--font-mono, monospace)",
                    ...(isSlugMissing ? redFieldStyle : {}),
                  }}
                  disabled={!isNew}
                  required
                />
              </div>
            </div>
          </div>

          {/* SECTION 2: ABOUT THIS PLAN & SUMMARY */}
          <div
            id="sec-about"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 2 of 6
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                2. About this Plan &amp; Description
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                This directly feeds the &quot;About this plan&quot; section on the live storefront product audit page.
              </p>
            </div>

            <div>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                <span>Short Executive Summary (Sidebar Pill)</span>
                {isSummaryMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing / Needs Fix</span>
                )}
              </label>
              <textarea
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="1-2 sentences summarizing plan coverage, turnaround SLA guarantee, and key positioning..."
                className="input-field"
                style={{
                  width: "100%",
                  minHeight: "75px",
                  padding: "10px 12px",
                  lineHeight: 1.5,
                  ...(isSummaryMissing ? redFieldStyle : {}),
                }}
              />
            </div>

            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "5px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)" }}>
                  <span>About this plan &bull; Full Description (Paragraphs)</span>
                  {isAboutMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <span style={{ fontSize: "11px", color: "var(--accent-amber)", fontWeight: 600 }}>
                  Populates &quot;About this plan&quot; on storefront
                </span>
              </div>
              <textarea
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                placeholder="Enter detailed description paragraphs. Separate paragraphs with a blank line (Enter twice)...&#10;&#10;e.g.&#10;HDFC Life Click 2 Protect Super is a non-linked, pure risk individual life insurance plan...&#10;&#10;Unlike endowment policies, pure term covers offer the highest sum assured per rupee of premium paid..."
                className="input-field"
                style={{
                  width: "100%",
                  minHeight: "140px",
                  padding: "12px 14px",
                  lineHeight: 1.6,
                  ...(isAboutMissing ? redFieldStyle : {}),
                }}
              />
              <small style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                Press Enter twice between paragraphs. Each paragraph will render cleanly under <strong>&quot;About this plan&quot;</strong>.
              </small>
            </div>
          </div>

          {/* SECTION 3: PRICING & KEY ATTRIBUTES */}
          <div
            id="sec-attributes"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "18px",
            }}
          >
            <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 3 of 6
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                3. Indicative Pricing &amp; Key Attributes
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                Feeds the 70% product attributes side of the audit engine and head-to-head comparison tables.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Indicative Premium / Price Range</span>
                  {isPremiumMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={premium}
                  onChange={(e) => setPremium(e.target.value)}
                  placeholder="e.g. ₹ 850–2,400 / month"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    ...(isPremiumMissing ? redFieldStyle : {}),
                  }}
                />
              </div>

              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Max Benefit / Cover / Sum Assured</span>
                  {isCoverageMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={coverage}
                  onChange={(e) => setCoverage(e.target.value)}
                  placeholder="e.g. ₹ 1 Crore – 10 Crore"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    ...(isCoverageMissing ? redFieldStyle : {}),
                  }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Plan Claim Settlement Ratio
                </label>
                <input
                  type="text"
                  value={claimSettlement}
                  onChange={(e) => setClaimSettlement(e.target.value)}
                  placeholder="e.g. 98.10%"
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Grace Period
                </label>
                <input
                  type="text"
                  value={gracePeriod}
                  onChange={(e) => setGracePeriod(e.target.value)}
                  placeholder="e.g. 30 days"
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Waiting Period
                </label>
                <input
                  type="text"
                  value={waitingPeriod}
                  onChange={(e) => setWaitingPeriod(e.target.value)}
                  placeholder="e.g. Zero days (immediate coverage)"
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Eligible Entry Age
                </label>
                <input
                  type="text"
                  value={entryAge}
                  onChange={(e) => setEntryAge(e.target.value)}
                  placeholder="e.g. 18 – 65 years"
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>
            </div>

            {/* Custom Key-Value Attributes */}
            <div style={{ paddingTop: "14px", borderTop: "1px solid var(--border-subtle)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <div>
                  <h4 style={{ fontSize: "14px", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                    Additional Sector Attributes ({customAttrs.length})
                  </h4>
                  <small style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                    e.g. policy_term, surrender_benefit, medical_test_waiver.
                  </small>
                </div>
                <button
                  type="button"
                  onClick={handleAddCustomAttr}
                  style={{
                    padding: "5px 10px",
                    borderRadius: "6px",
                    background: "rgba(245,158,11,0.15)",
                    border: "1px solid rgba(245,158,11,0.3)",
                    color: "var(--accent-amber)",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <Plus size={13} /> Add Metric
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "10px" }}>
                {customAttrs.map((ca, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.2fr 1.5fr 36px",
                      gap: "8px",
                      alignItems: "center",
                      background: "var(--bg-main)",
                      padding: "8px 10px",
                      borderRadius: "6px",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Attribute key (e.g. policy_term)"
                      value={ca.key}
                      onChange={(e) => handleCustomAttrChange(idx, "key", e.target.value)}
                      className="input-field"
                      style={{ padding: "6px 10px", fontSize: "12px", fontFamily: "var(--font-mono, monospace)" }}
                    />
                    <input
                      type="text"
                      placeholder="Value (e.g. Up to 85 years)"
                      value={ca.val}
                      onChange={(e) => handleCustomAttrChange(idx, "val", e.target.value)}
                      className="input-field"
                      style={{ padding: "6px 10px", fontSize: "12px" }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomAttr(idx)}
                      style={{ background: "none", border: "none", color: "var(--accent-rose)", cursor: "pointer" }}
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* SECTION 4: EXCLUSIONS */}
          <div
            id="sec-exclusions"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: isExclusionsMissing ? "2px solid #ef4444" : "1px solid var(--border-subtle)",
              outline: isExclusionsMissing ? "2px solid #ef4444" : undefined,
              boxShadow: isExclusionsMissing ? "0 0 0 4px rgba(239, 68, 68, 0.25)" : undefined,
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Section 4 of 6
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                    4. Check Before You Buy (Policy Exclusions) ({exclusions.length})
                  </h3>
                  {isExclusionsMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing Specs / Exclusions</span>
                  )}
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                  Rendered prominently into the &quot;Check Before You Buy&quot; advisory box on the plan page.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddExclusion}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  background: "rgba(245,158,11,0.15)",
                  border: "1px solid rgba(245,158,11,0.3)",
                  color: "var(--accent-amber)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Plus size={14} /> Add Exclusion
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {exclusions.map((exc, idx) => (
                <div key={idx} style={{ display: "flex", gap: "8px", alignItems: "center", background: "var(--bg-main)", padding: "8px 10px", borderRadius: "6px", border: "1px solid var(--border-subtle)" }}>
                  <input
                    type="text"
                    placeholder="e.g. Suicide exclusion in first 12 months / Adventure sports restriction..."
                    value={exc}
                    onChange={(e) => handleExclusionChange(idx, e.target.value)}
                    className="input-field"
                    style={{ flex: 1, padding: "7px 10px", fontSize: "12px" }}
                  />
                  <button type="button" onClick={() => handleRemoveExclusion(idx)} style={{ background: "none", border: "none", color: "var(--accent-rose)", cursor: "pointer", padding: "4px" }}>
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 5: PROS & CONS */}
          <div
            id="sec-pros-cons"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: isProsConsMissing ? "2px solid #ef4444" : "1px solid var(--border-subtle)",
              outline: isProsConsMissing ? "2px solid #ef4444" : undefined,
              boxShadow: isProsConsMissing ? "0 0 0 4px rgba(239, 68, 68, 0.25)" : undefined,
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 5 of 6
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                  5. Transparent Pros &amp; Cons Evaluation
                </h3>
                {isProsConsMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing Subtopics / Tradeoffs</span>
                )}
              </div>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                Balanced, objective strengths and limitations evaluated for consumer transparency.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
              {/* PROS */}
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--accent-emerald)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <ThumbsUp size={14} /> Transparent Pros ({pros.length})
                  </span>
                  <button type="button" onClick={handleAddPro} style={{ padding: "4px 8px", borderRadius: "5px", background: "rgba(16,185,129,0.15)", border: "1px solid rgba(16,185,129,0.3)", color: "var(--accent-emerald)", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}>
                    + Pro
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {pros.map((p, idx) => (
                    <div key={idx} style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <input
                        type="text"
                        value={p}
                        onChange={(e) => handleProChange(idx, e.target.value)}
                        placeholder="e.g. Free terminal illness accelerator rider"
                        className="input-field"
                        style={{ flex: 1, padding: "6px 8px", fontSize: "12px" }}
                      />
                      <button type="button" onClick={() => handleRemovePro(idx)} style={{ background: "none", border: "none", color: "var(--accent-rose)", cursor: "pointer" }}>
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* CONS */}
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--accent-rose)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    <ThumbsDown size={14} /> Transparent Cons ({cons.length})
                  </span>
                  <button type="button" onClick={handleAddCon} style={{ padding: "4px 8px", borderRadius: "5px", background: "rgba(239,68,68,0.15)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--accent-rose)", fontSize: "11px", fontWeight: 600, cursor: "pointer" }}>
                    + Con
                  </button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  {cons.map((c, idx) => (
                    <div key={idx} style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                      <input
                        type="text"
                        value={c}
                        onChange={(e) => handleConChange(idx, e.target.value)}
                        placeholder="e.g. Higher premium for smokers compared to peer average"
                        className="input-field"
                        style={{ flex: 1, padding: "6px 8px", fontSize: "12px" }}
                      />
                      <button type="button" onClick={() => handleRemoveCon(idx)} style={{ background: "none", border: "none", color: "var(--accent-rose)", cursor: "pointer" }}>
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* SECTION 6: FAQS */}
          <div
            id="sec-faqs"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: isFaqsMissing ? "2px solid #ef4444" : "1px solid var(--border-subtle)",
              outline: isFaqsMissing ? "2px solid #ef4444" : undefined,
              boxShadow: isFaqsMissing ? "0 0 0 4px rgba(239, 68, 68, 0.25)" : undefined,
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Section 6 of 6
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                    6. Plan FAQs &amp; Google FAQ Schema ({faqs.length})
                  </h3>
                  {isFaqsMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing FAQPage Schema</span>
                  )}
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                  Injects FAQPage structured schema on the offering page to rank in Google Q&amp;A carousels.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddFaq}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  background: "rgba(245,158,11,0.15)",
                  border: "1px solid rgba(245,158,11,0.3)",
                  color: "var(--accent-amber)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Plus size={14} /> Add FAQ
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {faqs.map((faq, idx) => (
                <div key={idx} style={{ padding: "12px", borderRadius: "8px", background: "var(--bg-main)", border: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                    <input
                      type="text"
                      placeholder="Question (e.g. Does this plan cover pre-existing diseases?)"
                      value={faq.question || faq.q || ""}
                      onChange={(e) => handleFaqChange(idx, "question", e.target.value)}
                      className="input-field"
                      style={{ flex: 1, padding: "6px 10px", fontSize: "12px", fontWeight: 600 }}
                    />
                    <button type="button" onClick={() => handleRemoveFaq(idx)} style={{ background: "none", border: "none", color: "var(--accent-rose)", cursor: "pointer" }}>
                      <X size={16} />
                    </button>
                  </div>
                  <textarea
                    placeholder="Regulatory statutory answer..."
                    value={faq.answer || faq.a || ""}
                    onChange={(e) => handleFaqChange(idx, "answer", e.target.value)}
                    className="input-field"
                    style={{ width: "100%", minHeight: "55px", padding: "6px 10px", fontSize: "12px" }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sticky Sidebar (Quick-Jump Table of Contents & Save Deck) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", position: "sticky", top: "20px" }}>
          {/* Quick-Jump Table of Contents */}
          <div
            className="card"
            style={{
              padding: "16px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "12px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>
              Quick Navigation
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              {[
                { id: "sec-identity", label: "1. Plan Identity" },
                { id: "sec-about", label: "2. About this Plan" },
                { id: "sec-attributes", label: "3. Pricing & Attributes" },
                { id: "sec-exclusions", label: "4. Policy Exclusions" },
                { id: "sec-pros-cons", label: "5. Pros & Cons" },
                { id: "sec-faqs", label: "6. Plan FAQs" },
              ].map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  style={{
                    padding: "6px 10px",
                    borderRadius: "6px",
                    fontSize: "12px",
                    color: "var(--text-secondary)",
                    textDecoration: "none",
                    display: "block",
                  }}
                  className="hover:bg-slate-800/50 hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </div>

          {/* Publication Status Card */}
          <div
            className="card"
            style={{
              padding: "16px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "12px",
            }}
          >
            <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
              Publication Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as any)}
              className="input-field"
              style={{ width: "100%", padding: "8px 10px", fontSize: "13px" }}
            >
              <option value="published">🟢 Published (Live)</option>
              <option value="draft">🟡 Draft (Under Review)</option>
            </select>
          </div>

          {/* Relational Parentage Overview */}
          <div
            className="card"
            style={{
              padding: "16px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              fontSize: "12px",
            }}
          >
            <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-blue)", textTransform: "uppercase" }}>
              Placement Route
            </div>
            <div>Sector: <strong style={{ color: "var(--text-primary)" }}>{sector}</strong></div>
            <div>Brand: <strong style={{ color: "var(--text-primary)" }}>{provider}</strong></div>
            <div>Category: <code style={{ color: "#38bdf8", fontSize: "11px" }}>{primaryCategory}</code></div>
          </div>

          {/* Save Action Sticky Card */}
          <div
            className="card"
            style={{
              padding: "18px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "12px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <button
              onClick={handleSave}
              disabled={isSaving}
              style={{
                width: "100%",
                padding: "12px 16px",
                borderRadius: "8px",
                background: "#f59e0b",
                border: "1px solid #f59e0b",
                color: "#451a03",
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                boxShadow: "0 2px 8px rgba(245,158,11,0.3)",
              }}
            >
              <Save size={16} /> {isSaving ? "Saving..." : "Save & Publish Plan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
