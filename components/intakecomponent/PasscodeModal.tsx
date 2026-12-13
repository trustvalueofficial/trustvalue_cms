"use client";

import { useEffect, useState } from "react";
import { KeyRound, Lock, ShieldCheck, X, RefreshCw, AlertCircle } from "lucide-react";
import type {
  ContributorSummary,
  IntakeAuthMode,
  MasterAgentBlog,
} from "./types";

const WORKSPACE_STORAGE_KEY = "tv_cms_ma_workspace_id_v1";

function extractWorkspaceId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  try {
    if (trimmed.includes("://") || trimmed.includes("workspace_id=")) {
      const normalizedUrl = trimmed.startsWith("http") ? trimmed : `https://dummy.local/${trimmed.replace(/^\/+/, "")}`;
      const parsed = new URL(normalizedUrl);
      const fromQuery = parsed.searchParams.get("workspace_id");
      if (fromQuery) return fromQuery.trim();
    }
  } catch {
    // fallback to raw value
  }
  return trimmed;
}

interface PasscodeModalProps {
  isOpen: boolean;
  defaultWorkspaceId?: string;
  onClose: () => void;
  onUnlocked: (payload: {
    blogs: MasterAgentBlog[];
    usersSummary: ContributorSummary[];
    workspaceId?: string;
  }) => void;
}

export function PasscodeModal({
  isOpen,
  defaultWorkspaceId = "",
  onClose,
  onUnlocked,
}: PasscodeModalProps) {
  const [mode, setMode] = useState<IntakeAuthMode>("workspace_passcode");
  const [passcode, setPasscode] = useState("");
  const [workspaceId, setWorkspaceId] = useState(defaultWorkspaceId);
  const [requestId, setRequestId] = useState("");
  const [requestMeta, setRequestMeta] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [requestingCode, setRequestingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultWorkspaceId) return;
    try {
      const savedWs = localStorage.getItem(WORKSPACE_STORAGE_KEY);
      if (savedWs) setWorkspaceId(savedWs);
    } catch {
      // ignore storage errors
    }
  }, [defaultWorkspaceId]);

  if (!isOpen) return null;

  const handleRequestWorkspaceCode = async () => {
    setError(null);
    const resolvedWsId = extractWorkspaceId(workspaceId);
    if (!resolvedWsId) {
      setError("Please enter your Workspace ID or paste the MasterAgents Share URL first.");
      return;
    }
    setWorkspaceId(resolvedWsId);
    try {
      localStorage.setItem(WORKSPACE_STORAGE_KEY, resolvedWsId);
    } catch {
      // ignore
    }
    setRequestingCode(true);
    try {
      const res = await fetch("/api/v1/intake/masteragents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request_passcode",
          workspaceId: resolvedWsId,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message || "Failed to request 4-digit passcode.");
        setRequestingCode(false);
        return;
      }
      setRequestId(json.data.requestId);
      setRequestMeta(
        `Request sent to "${json.data.workspaceName || "workspace"}" (ID: ${json.data.requestId}, expires in ${json.data.expiresInSeconds}s). Enter the 4-digit code below.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach MasterAgents API");
    } finally {
      setRequestingCode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!passcode.trim()) {
      setError("Please enter the passcode.");
      return;
    }

    if (mode === "workspace_passcode" && !requestId) {
      setError("Click 'Request 4-Digit Passcode' first to generate an active code.");
      return;
    }

    setLoading(true);
    try {
      const resolvedWsId = extractWorkspaceId(workspaceId);
      const payload =
        mode === "workspace_passcode"
          ? {
              action: "verify_passcode",
              requestId,
              passcode: passcode.trim(),
              workspaceId: resolvedWsId,
            }
          : {
              action: "fetch_admin_blogs",
              passcode: passcode.trim(),
            };

      const res = await fetch("/api/v1/intake/masteragents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.success || !json.data) {
        setError(json.message || "Invalid passcode or unauthorized response from MasterAgents.");
        setLoading(false);
        return;
      }

      onUnlocked({
        blogs: json.data.blogs || [],
        usersSummary: json.data.usersSummary || [],
        workspaceId: json.data.workspaceId || workspaceId || undefined,
      });
      setPasscode("");
      setRequestId("");
      setRequestMeta(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error connecting to API");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        backgroundColor: "rgba(2, 6, 23, 0.78)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: "500px",
          padding: "26px",
          border: "1px solid rgba(59, 130, 246, 0.35)",
          boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #2563eb, #4f46e5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ffffff",
                flexShrink: 0,
              }}
            >
              <Lock size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: 700, color: "var(--text-primary)" }}>
                Enter Passcode to Load Blogs
              </h2>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                Fetches staged articles from MasterAgents. Nothing enters our DB until you pass it.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close passcode dialog"
            style={{
              backgroundColor: "rgba(255,255,255,0.06)",
              color: "#94a3b8",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Auth Mode Switcher */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          <button
            type="button"
            onClick={() => {
              setMode("workspace_passcode");
              setError(null);
            }}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              backgroundColor:
                mode === "workspace_passcode" ? "rgba(16, 185, 129, 0.2)" : "rgba(15, 23, 42, 0.6)",
              color: mode === "workspace_passcode" ? "#6ee7b7" : "#94a3b8",
              border:
                mode === "workspace_passcode"
                  ? "1px solid #10b981"
                  : "1px solid var(--border-subtle)",
            }}
          >
            4-Digit Workspace Code
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("admin_blogs");
              setError(null);
            }}
            style={{
              padding: "9px 12px",
              borderRadius: "8px",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              backgroundColor:
                mode === "admin_blogs" ? "rgba(37, 99, 235, 0.2)" : "rgba(15, 23, 42, 0.6)",
              color: mode === "admin_blogs" ? "#93c5fd" : "#94a3b8",
              border:
                mode === "admin_blogs"
                  ? "1px solid #3b82f6"
                  : "1px solid var(--border-subtle)",
            }}
          >
            Direct /api/admin/blogs
          </button>
        </div>

        {error && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "rgba(244, 63, 94, 0.12)",
              border: "1px solid rgba(244, 63, 94, 0.35)",
              color: "#fda4af",
              fontSize: "12.5px",
              display: "flex",
              alignItems: "flex-start",
              gap: "8px",
            }}
          >
            <AlertCircle size={15} style={{ flexShrink: 0, marginTop: "2px" }} />
            <span>{error}</span>
          </div>
        )}

        {requestMeta && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              color: "#6ee7b7",
              fontSize: "12px",
            }}
          >
            {requestMeta}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {mode === "workspace_passcode" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              <label style={{ fontSize: "12px", color: "var(--text-secondary)", fontWeight: 600 }}>
                MasterAgents Workspace ID or Share URL
              </label>
              <div style={{ display: "flex", gap: "8px" }}>
                <input
                  type="text"
                  value={workspaceId}
                  onChange={(e) => setWorkspaceId(e.target.value)}
                  placeholder="Paste workspace_id or workspace-blogs.html?workspace_id=..."
                  className="input-field"
                  style={{ flex: 1, fontFamily: "monospace", fontSize: "12.5px" }}
                />
                <button
                  type="button"
                  onClick={handleRequestWorkspaceCode}
                  disabled={requestingCode}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    backgroundColor: "#0f766e",
                    color: "#ffffff",
                    fontSize: "12px",
                    fontWeight: 600,
                    border: "1px solid #14b8a6",
                    cursor: requestingCode ? "wait" : "pointer",
                    whiteSpace: "nowrap",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <RefreshCw size={13} />
                  {requestingCode ? "Sending..." : "Request Code"}
                </button>
              </div>
            </div>
          )}

          <div>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", fontWeight: 600, marginBottom: "6px" }}>
              {mode === "workspace_passcode"
                ? "4-Digit Passcode (from MasterAgents Dashboard)"
                : "Admin API Passcode / Bearer Token"}
            </label>
            <div style={{ position: "relative" }}>
              <KeyRound
                size={15}
                style={{ position: "absolute", left: "12px", top: "13px", color: "var(--text-muted)" }}
              />
              <input
                type="password"
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={
                  mode === "workspace_passcode"
                    ? "Enter 4-digit passcode (e.g. 4821)"
                    : "Enter passcode for /api/admin/blogs"
                }
                className="input-field"
                style={{ paddingLeft: "36px", letterSpacing: mode === "workspace_passcode" ? "3px" : "normal" }}
              />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              marginTop: "4px",
            }}
          >
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "var(--text-muted)" }}>
              <ShieldCheck size={14} color="#10b981" />
              Super Admin verified session
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: "9px 14px",
                  borderRadius: "8px",
                  backgroundColor: "rgba(255,255,255,0.06)",
                  color: "#cbd5e1",
                  border: "1px solid var(--border-subtle)",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: "9px 18px",
                  borderRadius: "8px",
                  backgroundColor: "#2563eb",
                  color: "#ffffff",
                  border: "1px solid #3b82f6",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: loading ? "wait" : "pointer",
                }}
              >
                {loading ? "Calling API..." : "Verify & Load Blogs"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
