"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  Globe,
  ShieldCheck,
  Sparkles,
  Save,
  Trash2,
  ExternalLink,
  Plus,
  X,
  CheckCircle2,
  HelpCircle,
  AlertTriangle,
  FileText,
  Newspaper,
  Layers,
  Package,
  Check,
} from "lucide-react";
import { Provider, FactItem, WarningItem, NewsItem, FAQItem, Offering } from "../../../../lib/types";

interface SectorOption {
  slug: string;
  name: string;
  icon?: string;
}

interface Props {
  initialProvider: Provider | null;
  slug: string;
  targetSector?: string;
  availableSectors: SectorOption[];
  linkedOfferings: Offering[];
  highlightMissing?: boolean;
  missingKeys?: string[];
}

export function ProviderEditorClient({
  initialProvider,
  slug,
  targetSector,
  availableSectors,
  linkedOfferings,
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

  const defaultSector =
    targetSector ||
    (initialProvider?.sectors && Object.keys(initialProvider.sectors).length > 0
      ? Object.keys(initialProvider.sectors)[0]
      : availableSectors[0]?.slug || "insurance");

  const [selectedSector, setSelectedSector] = useState<string>(defaultSector);

  // Form State
  const [name, setName] = useState(initialProvider?.name || "");
  const [providerSlug, setProviderSlug] = useState(isNew ? "" : initialProvider?.slug || slug);
  const [type, setType] = useState(initialProvider?.type || "Life Insurer");
  const [parentGroup, setParentGroup] = useState(initialProvider?.parentGroup || "");
  const [website, setWebsite] = useState(initialProvider?.website || "");

  // Sector Profile State
  const prof = initialProvider?.sectors?.[selectedSector] || {
    description: "",
    registration: "",
    trust: {},
  };

  const [description, setDescription] = useState(prof.description || "");
  const [aboutText, setAboutText] = useState(
    prof.aboutContent && prof.aboutContent.length > 0
      ? prof.aboutContent.join("\n\n")
      : ""
  );
  const [registration, setRegistration] = useState(prof.registration || "IRDAI-REG-101");

  // Trust telemetry
  const [trustScore, setTrustScore] = useState(prof.trust?.["Trust Score"] || "94.5");
  const [claimRatio, setClaimRatio] = useState(prof.trust?.["Claim Settlement Ratio"] || "98.10%");
  const [solvencyRatio, setSolvencyRatio] = useState(prof.trust?.["IRDAI Solvency Ratio"] || "2.12x");
  const [turnaroundDays, setTurnaroundDays] = useState(prof.trust?.["Turnaround Days"] || "4.2 days");

  // Facts Table
  const [facts, setFacts] = useState<FactItem[]>(
    prof.facts && prof.facts.length > 0
      ? prof.facts
      : [
          { key: "Registration / License", val: prof.registration || "IRDAI-REG-101", citation: "1" },
          { key: "Parent Group", val: initialProvider?.parentGroup || "Corporate Group", citation: "1" },
          { key: "Official Website", val: initialProvider?.website || "https://example.com", citation: "1" },
          { key: "Active Product Count", val: `${linkedOfferings.length} Audited Plans`, citation: "2" },
        ]
  );

  // Warnings / Check before you buy
  const [warnings, setWarnings] = useState<WarningItem[]>(
    prof.warnings && prof.warnings.length > 0
      ? prof.warnings
      : [
          { text: "Mandatory 30-day grace period applies for annual renewal premiums under statutory regulations.", citation: "1" },
        ]
  );

  // News Items
  const [newsList, setNewsList] = useState<NewsItem[]>(
    prof.newsList && prof.newsList.length > 0
      ? prof.newsList
      : [
          { date: "2026-10-15", title: "Statutory Solvency Audit Compliance Affirmed", desc: "Regulator confirmed solvency margin ratio comfortably above prescribed threshold.", citation: "1" },
        ]
  );

  // FAQs
  const [faqs, setFaqs] = useState<FAQItem[]>(
    prof.faqs && prof.faqs.length > 0
      ? prof.faqs
      : [
          { question: "What is the claim turnaround timeline?", answer: "Claims submitted with complete documentation are processed within an average of 4.2 business days." },
        ]
  );

  // UI state
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (isNew) {
      setProviderSlug(val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""));
    }
  };

  // Facts handlers
  const handleAddFact = () => setFacts([...facts, { key: "New Metric", val: "Value", citation: "1" }]);
  const handleRemoveFact = (idx: number) => setFacts(facts.filter((_, i) => i !== idx));
  const handleFactChange = (idx: number, field: keyof FactItem, val: string) => {
    const updated = [...facts];
    updated[idx] = { ...updated[idx], [field]: val };
    setFacts(updated);
  };

  // Warnings handlers
  const handleAddWarning = () => setWarnings([...warnings, { text: "Critical policy disclosure or regulatory notice...", citation: "1" }]);
  const handleRemoveWarning = (idx: number) => setWarnings(warnings.filter((_, i) => i !== idx));
  const handleWarningChange = (idx: number, val: string) => {
    const updated = [...warnings];
    updated[idx] = { ...updated[idx], text: val };
    setWarnings(updated);
  };

  // News handlers
  const handleAddNews = () => setNewsList([...newsList, { date: new Date().toISOString().split("T")[0], title: "New Regulatory Filing Notice", desc: "Summary of circular or institutional update...", citation: "1" }]);
  const handleRemoveNews = (idx: number) => setNewsList(newsList.filter((_, i) => i !== idx));
  const handleNewsChange = (idx: number, field: keyof NewsItem, val: string) => {
    const updated = [...newsList];
    updated[idx] = { ...updated[idx], [field]: val };
    setNewsList(updated);
  };

  // FAQ handlers
  const handleAddFaq = () => setFaqs([...faqs, { question: "Frequently asked consumer question?", answer: "Clear, factual, statutory answer grounded in official records." }]);
  const handleRemoveFaq = (idx: number) => setFaqs(faqs.filter((_, i) => i !== idx));
  const handleFaqChange = (idx: number, field: "question" | "answer", val: string) => {
    const updated = [...faqs];
    updated[idx] = { ...updated[idx], [field]: val };
    setFaqs(updated);
  };

  // Dynamic missing flags for SEO Blueprint highlighting
  const isNameMissing = shouldHighlight && (!name.trim() || activeMissingKeys.has("h1_single") || activeMissingKeys.has("primary_intent"));
  const isSlugMissing = shouldHighlight && (!providerSlug.trim() || activeMissingKeys.has("canonical"));
  const isWebsiteMissing = shouldHighlight && (!website.trim() || activeMissingKeys.has("canonical"));
  const isDescriptionMissing = shouldHighlight && (!description.trim() || description.length < 50 || activeMissingKeys.has("meta_desc") || activeMissingKeys.has("meta_desc_short") || activeMissingKeys.has("meta_desc_length") || activeMissingKeys.has("direct_answer"));
  const isAboutMissing = shouldHighlight && (!aboutText.trim() || activeMissingKeys.has("h2_subtopics"));
  const isRegistrationMissing = shouldHighlight && (!registration.trim() || activeMissingKeys.has("eeat_trust"));
  const isTrustScoreMissing = shouldHighlight && (!trustScore.trim() || activeMissingKeys.has("table_specs"));
  const isClaimRatioMissing = shouldHighlight && (!claimRatio.trim() || activeMissingKeys.has("table_specs"));
  const isFactsMissing = shouldHighlight && (facts.length === 0 || activeMissingKeys.has("table_specs"));
  const isFaqsMissing = shouldHighlight && (faqs.length === 0 || activeMissingKeys.has("faqs_aeo"));

  const missingIssuesList = [
    isNameMissing && "Brand / Provider Name (H1 Headline)",
    isSlugMissing && "Permanent Brand Slug",
    isWebsiteMissing && "Official Website URL",
    isDescriptionMissing && "Overview / Direct Answer (AEO)",
    isAboutMissing && "About Brand & Thematic Subtopics (H2-H3 Architecture)",
    isRegistrationMissing && "Regulatory Registration Number (E-E-A-T Credential)",
    isTrustScoreMissing && "Authenticity Trust Score",
    isClaimRatioMissing && "Claim Settlement Ratio",
    isFactsMissing && "Specs / Facts Table",
    isFaqsMissing && "FAQ Structured Data (FAQPage Schema)",
  ].filter(Boolean) as string[];

  const finalMissingIssues = missingIssuesList.length > 0
    ? missingIssuesList
    : shouldHighlight && activeMissingKeys.size > 0
      ? Array.from(activeMissingKeys).map((k) => k.replace(/_/g, " ").toUpperCase())
      : shouldHighlight
        ? ["About Brand Subtopics (H2-H3)", "Specs & Facts Table"]
        : [];

  const redFieldStyle: React.CSSProperties = {
    border: "2px solid #ef4444",
    outline: "2px solid #ef4444",
    boxShadow: "0 0 0 3px rgba(239, 68, 68, 0.25)",
    backgroundColor: "rgba(239, 68, 68, 0.05)",
  };

  // Save Provider
  const handleSave = async () => {
    if (!name.trim() || !providerSlug.trim()) {
      setNotice({ type: "error", text: "Brand name and slug are required." });
      return;
    }

    setIsSaving(true);
    setNotice(null);

    const aboutContentParsed = aboutText
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const payload: Provider = {
      slug: providerSlug.trim(),
      name: name.trim(),
      type: type.trim(),
      parentGroup: parentGroup.trim() || undefined,
      website: website.trim() || undefined,
      sectors: {
        ...(initialProvider?.sectors || {}),
        [selectedSector]: {
          description: description.trim() || `${name} corporate trust profile and statutory audit telemetry.`,
          registration: registration.trim() || undefined,
          aboutContent: aboutContentParsed.length > 0 ? aboutContentParsed : undefined,
          trust: {
            "Trust Score": trustScore.trim(),
            "Claim Settlement Ratio": claimRatio.trim(),
            "IRDAI Solvency Ratio": solvencyRatio.trim(),
            "Turnaround Days": turnaroundDays.trim(),
          },
          facts,
          warnings,
          newsList,
          faqs,
        },
      },
    };

    try {
      const url = isNew ? "/api/v1/providers" : `/api/v1/providers/${providerSlug}`;
      const method = isNew ? "POST" : "PUT";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save brand profile.");

      setNotice({ type: "success", text: `Brand "${name}" saved and synchronized with frontend!` });
      if (isNew) {
        setTimeout(() => router.push(`/dashboard/providers/${providerSlug}`), 1000);
      }
    } catch (err: any) {
      setNotice({ type: "error", text: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  // Delete Provider
  const handleDelete = async () => {
    if (linkedOfferings.length > 0) {
      const confirmForce = confirm(
        `Warning: This brand has ${linkedOfferings.length} active linked plan(s). Are you sure you want to permanently delete it?`
      );
      if (!confirmForce) return;
    } else {
      if (!confirm(`Are you sure you want to permanently delete "${name}" (${providerSlug})?`)) return;
    }

    setIsDeleting(true);
    try {
      const res = await fetch(`/api/v1/providers/${providerSlug}?force=true`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete brand.");

      alert(`Brand "${name}" was deleted successfully.`);
      router.push("/dashboard/providers");
    } catch (err: any) {
      alert("Error: " + err.message);
      setIsDeleting(false);
    }
  };

  const liveStorefrontUrl = `http://localhost:3000/${selectedSector}/brands/${providerSlug}`;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Header Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link
            href="/dashboard/providers"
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
            <ArrowLeft size={14} /> Back to Brands
          </Link>
          <div>
            <h1 style={{ fontSize: "22px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
              {isNew ? "Register New Brand Profile" : name || providerSlug}
            </h1>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "2px", fontSize: "12px", color: "var(--text-muted)" }}>
              <span>Slug: <code style={{ color: "var(--accent-emerald)" }}>{providerSlug || "auto-generated"}</code></span>
              <span>&bull;</span>
              <span>Sector: <strong style={{ color: "#38bdf8", textTransform: "capitalize" }}>{selectedSector}</strong></span>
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
                background: "rgba(16,185,129,0.12)",
                border: "1px solid rgba(16,185,129,0.3)",
                color: "var(--accent-emerald)",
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
              <Trash2 size={14} /> {isDeleting ? "Deleting..." : "Delete"}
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
              background: "#10b981",
              border: "1px solid #10b981",
              color: "#064e3b",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(16,185,129,0.3)",
            }}
          >
            <Save size={15} /> {isSaving ? "Saving & Syncing..." : "Save & Publish Brand"}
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
          
          {/* SECTION 1: BRAND IDENTITY */}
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
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-emerald)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 1 of 5
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                1. Brand Identity &amp; Corporate Group
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                Enter the official institution name, corporate entity type, and verified website.
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Official Brand / Entity Name *</span>
                  {isNameMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing / Needs Fix</span>
                  )}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. HDFC Life Insurance"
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
                  <span>Permanent Brand Slug *</span>
                  {isSlugMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={providerSlug}
                  onChange={(e) => setProviderSlug(e.target.value)}
                  placeholder="e.g. hdfc-life"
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

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Entity Classification *
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                >
                  <option value="Life Insurer">Life Insurer (Term, ULIP, Pension)</option>
                  <option value="General Insurer">General Insurer (Health, Motor, Travel)</option>
                  <option value="Standalone Health Insurer">Standalone Health Insurer</option>
                  <option value="Bank">Bank (Public / Private Scheduled Commercial)</option>
                  <option value="Builder">Builder / Real Estate Promoter</option>
                  <option value="Hospital chain">Hospital Chain</option>
                  <option value="Consumer Brand">Consumer Brand</option>
                  <option value="Fintech">Fintech / NBFC</option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Parent Conglomerate / Group
                </label>
                <input
                  type="text"
                  value={parentGroup}
                  onChange={(e) => setParentGroup(e.target.value)}
                  placeholder="e.g. HDFC Bank Group / Tata Sons"
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                <span>Official Verified Website URL</span>
                {isWebsiteMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                )}
              </label>
              <input
                type="url"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://www.hdfclife.com"
                className="input-field"
                style={{
                  width: "100%",
                  padding: "9px 12px",
                  ...(isWebsiteMissing ? redFieldStyle : {}),
                }}
              />
            </div>
          </div>

          {/* SECTION 2: ABOUT THIS BRAND */}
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
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-emerald)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 2 of 5
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                2. About this Brand (Executive Overview)
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                This text directly renders in the &quot;About&quot; section on the live storefront brand profile.
              </p>
            </div>

            <div>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                <span>Brand Overview &amp; Market Position</span>
                {isDescriptionMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing / Needs Fix</span>
                )}
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Write an objective overview of the brand's operations, market history, and consumer service record..."
                className="input-field"
                style={{
                  width: "100%",
                  minHeight: "110px",
                  padding: "10px 12px",
                  lineHeight: 1.5,
                  ...(isDescriptionMissing ? redFieldStyle : {}),
                }}
              />
              <small style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                Separate paragraphs by pressing Enter twice (a blank line).
              </small>
            </div>

            <div>
              <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                <span>In-Depth Editorial &amp; Thematic Subtopics (H2-H3 Architecture)</span>
                {isAboutMissing && (
                  <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing H2/H3 Thematic Subtopics</span>
                )}
              </label>
              <textarea
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                placeholder="Enter detailed editorial narrative, market history, or thematic subsections (e.g. History &amp; Ownership, Manufacturing &amp; Claims Network)..."
                className="input-field"
                style={{
                  width: "100%",
                  minHeight: "120px",
                  padding: "10px 12px",
                  lineHeight: 1.5,
                  ...(isAboutMissing ? redFieldStyle : {}),
                }}
              />
              <small style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                Enter multi-paragraph content. Separate paragraphs with double-newlines. Fulfills the Blueprint H2/H3 Heading Hierarchy standard.
              </small>
            </div>
          </div>

          {/* SECTION 3: STANDING & TELEMETRY */}
          <div
            id="sec-standing"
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
              <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-emerald)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Section 3 of 5
              </div>
              <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                3. Standing Ratios &amp; Statutory Telemetry
              </h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                Official numbers verified from statutory filings (green verified badge, claim ratios, solvency).
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Statutory Registration Code *</span>
                  {isRegistrationMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={registration}
                  onChange={(e) => setRegistration(e.target.value)}
                  placeholder="e.g. IRDAI-REG-101"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontFamily: "var(--font-mono, monospace)",
                    ...(isRegistrationMissing ? redFieldStyle : {}),
                  }}
                  required
                />
              </div>

              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Overall Authenticity Trust Score (0 – 100)</span>
                  {isTrustScoreMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={trustScore}
                  onChange={(e) => setTrustScore(e.target.value)}
                  placeholder="e.g. 95.0"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontWeight: 700,
                    color: "var(--accent-emerald)",
                    ...(isTrustScoreMissing ? redFieldStyle : {}),
                  }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  <span>Claim Settlement Ratio (CSR %)</span>
                  {isClaimRatioMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing</span>
                  )}
                </label>
                <input
                  type="text"
                  value={claimRatio}
                  onChange={(e) => setClaimRatio(e.target.value)}
                  placeholder="e.g. 98.10%"
                  className="input-field"
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    ...(isClaimRatioMissing ? redFieldStyle : {}),
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                  Solvency Margin Ratio (x)
                </label>
                <input
                  type="text"
                  value={solvencyRatio}
                  onChange={(e) => setSolvencyRatio(e.target.value)}
                  placeholder="e.g. 2.12x"
                  className="input-field"
                  style={{ width: "100%", padding: "9px 12px" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "5px" }}>
                Grievance Resolution SLA (Days)
              </label>
              <input
                type="text"
                value={turnaroundDays}
                onChange={(e) => setTurnaroundDays(e.target.value)}
                placeholder="e.g. 4.2 days"
                className="input-field"
                style={{ width: "100%", padding: "9px 12px" }}
              />
            </div>
          </div>

          {/* SECTION 4: FACTS & FOOTNOTES */}
          <div
            id="sec-facts"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: isFactsMissing ? "2px solid #ef4444" : "1px solid var(--border-subtle)",
              outline: isFactsMissing ? "2px solid #ef4444" : undefined,
              boxShadow: isFactsMissing ? "0 0 0 4px rgba(239, 68, 68, 0.25)" : undefined,
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "16px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px" }}>
              <div>
                <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-emerald)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                  Section 4 of 5
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                    4. The Facts Table &amp; Footnotes ({facts.length})
                  </h3>
                  {isFactsMissing && (
                    <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing Specs Table</span>
                  )}
                </div>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                  Each fact displays in the &quot;The Facts&quot; section on the brand page with official footnotes.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddFact}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  background: "rgba(16,185,129,0.15)",
                  border: "1px solid rgba(16,185,129,0.3)",
                  color: "var(--accent-emerald)",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Plus size={14} /> Add Row
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {facts.map((fact, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1.2fr 1.5fr 70px 36px",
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
                    placeholder="Metric Label (e.g. AUM)"
                    value={fact.key}
                    onChange={(e) => handleFactChange(idx, "key", e.target.value)}
                    className="input-field"
                    style={{ padding: "6px 10px", fontSize: "12px" }}
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. ₹ 2.5 Lakh Crore)"
                    value={fact.val}
                    onChange={(e) => handleFactChange(idx, "val", e.target.value)}
                    className="input-field"
                    style={{ padding: "6px 10px", fontSize: "12px" }}
                  />
                  <input
                    type="text"
                    placeholder="Cite #"
                    value={fact.citation || "1"}
                    onChange={(e) => handleFactChange(idx, "citation", e.target.value)}
                    className="input-field"
                    style={{ padding: "6px 10px", fontSize: "12px", textAlign: "center" }}
                    title="Citation Footnote Number"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveFact(idx)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--accent-rose)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    title="Remove Fact"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 5: CONSUMER SAFEGUARDS & FAQS */}
          <div
            id="sec-news-faqs"
            className="card"
            style={{
              padding: "24px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            {/* WARNINGS */}
            <div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px", marginBottom: "12px" }}>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-amber)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Section 5A
                  </div>
                  <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                    5. Consumer Safeguards &amp; Warnings ({warnings.length})
                  </h3>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                    Prominently displayed in the &quot;Check Before You Buy&quot; advisory box.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddWarning}
                  style={{
                    padding: "6px 12px",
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
                  <Plus size={14} /> Add Warning
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {warnings.map((w, idx) => (
                  <div key={idx} style={{ display: "flex", gap: "8px", alignItems: "center", background: "var(--bg-main)", padding: "8px 10px", borderRadius: "6px", border: "1px solid var(--border-subtle)" }}>
                    <input
                      type="text"
                      placeholder="Regulatory warning, critical exclusion, or grievance clause..."
                      value={w.text}
                      onChange={(e) => handleWarningChange(idx, e.target.value)}
                      className="input-field"
                      style={{ flex: 1, padding: "6px 10px", fontSize: "12px" }}
                    />
                    <button type="button" onClick={() => handleRemoveWarning(idx)} style={{ background: "none", border: "none", color: "var(--accent-rose)", cursor: "pointer", padding: "4px" }}>
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQS */}
            <div
              style={{
                paddingTop: "16px",
                borderTop: "1px solid var(--border-subtle)",
                borderRadius: "10px",
                padding: isFaqsMissing ? "14px" : undefined,
                border: isFaqsMissing ? "2px solid #ef4444" : undefined,
                outline: isFaqsMissing ? "2px solid #ef4444" : undefined,
                boxShadow: isFaqsMissing ? "0 0 0 4px rgba(239, 68, 68, 0.25)" : undefined,
                backgroundColor: isFaqsMissing ? "rgba(239, 68, 68, 0.04)" : undefined,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px", marginBottom: "12px" }}>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--accent-emerald)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Section 5B
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <h3 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)", margin: "4px 0 2px 0" }}>
                      Brand FAQs &amp; Schema ({faqs.length})
                    </h3>
                    {isFaqsMissing && (
                      <span style={{ color: "#ef4444", fontSize: "11px", fontWeight: 700 }}>🚨 Missing FAQPage Schema</span>
                    )}
                  </div>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
                    Populates the FAQ accordions and automatically generates Google FAQPage JSON-LD schema.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddFaq}
                  style={{
                    padding: "6px 12px",
                    borderRadius: "6px",
                    background: "rgba(16,185,129,0.15)",
                    border: "1px solid rgba(16,185,129,0.3)",
                    color: "var(--accent-emerald)",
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
                        placeholder="Question (e.g. Can this policy be cancelled after 3 years?)"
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
                      placeholder="Statutory answer with citations..."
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
                { id: "sec-identity", label: "1. Brand Identity" },
                { id: "sec-about", label: "2. About this Brand" },
                { id: "sec-standing", label: "3. Standing & Ratios" },
                { id: "sec-facts", label: "4. Facts Table" },
                { id: "sec-news-faqs", label: "5. Warnings & FAQs" },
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

          {/* Sector Selector */}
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
              Operating Sector
            </label>
            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="input-field"
              style={{ width: "100%", padding: "8px 10px", fontSize: "13px" }}
            >
              {availableSectors.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.name} ({s.slug})
                </option>
              ))}
            </select>
          </div>

          {/* Linked Products Count */}
          <div
            className="card"
            style={{
              padding: "16px",
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "12px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
              <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-primary)" }}>Linked Plans</span>
              <span style={{ fontSize: "13px", fontWeight: 800, color: "var(--accent-emerald)" }}>{linkedOfferings.length}</span>
            </div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
              {linkedOfferings.length} audited plans registered under this brand.
            </p>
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
                background: "#10b981",
                border: "1px solid #10b981",
                color: "#064e3b",
                fontSize: "14px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                boxShadow: "0 2px 8px rgba(16,185,129,0.3)",
              }}
            >
              <Save size={16} /> {isSaving ? "Saving..." : "Save & Publish Brand"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
