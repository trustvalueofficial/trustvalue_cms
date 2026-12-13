"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Crown, Shield, PenTool, Users, UserPlus, RefreshCw } from "lucide-react";
import { DEMO_USERS } from "../../../lib/auth";
import { AuditEvent } from "../../../lib/types";

interface BackendUserRow {
  id: string;
  email: string;
  full_name: string;
  status: string;
  role: string;
  last_login_at: string | null;
}

interface BackendAuditRow {
  id: string;
  actor_email: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  status: string;
  created_at: string;
}

export function ChainClient({ auditLogs }: { auditLogs: AuditEvent[] }) {
  const [selectedFilter, setSelectedFilter] = useState("all");
  const [backendUsers, setBackendUsers] = useState<BackendUserRow[]>([]);
  const [backendAudits, setBackendAudits] = useState<BackendAuditRow[]>([]);
  const [loadingBackend, setLoadingBackend] = useState(true);
  const [newEmail, setNewEmail] = useState("");
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState("editor");
  const [createMsg, setCreateMsg] = useState<string | null>(null);

  const loadBackendData = async () => {
    setLoadingBackend(true);
    try {
      const [uRes, aRes] = await Promise.all([
        fetch("/api/backend/api/v1/cms/users"),
        fetch("/api/backend/api/v1/cms/audit-logs?limit=20"),
      ]);
      if (uRes.ok) {
        const uJson = await uRes.json();
        setBackendUsers(uJson.data || []);
      }
      if (aRes.ok) {
        const aJson = await aRes.json();
        setBackendAudits(aJson.data || []);
      }
    } finally {
      setLoadingBackend(false);
    }
  };

  useEffect(() => {
    void loadBackendData();
  }, []);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateMsg(null);
    const res = await fetch("/api/backend/api/v1/cms/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: newEmail,
        fullName: newName,
        password: newPassword,
        role: newRole,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      setCreateMsg(`Error: ${json.message || "Failed to create user"}`);
      return;
    }
    setCreateMsg(`Created ${json.data.email} (${json.data.role}) in local SQL`);
    setNewEmail("");
    setNewName("");
    setNewPassword("");
    await loadBackendData();
  };

  const filteredLogs = auditLogs.filter((log) => {
    if (selectedFilter === "all") return true;
    return log.role === selectedFilter || log.entityType === selectedFilter;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h2 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.4px" }}>
            Superadmin Governance Chain &amp; Audit Trail
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
            Live Backend RBAC Users, Role Matrix, and Immutable Local SQL Audit Ledger.
          </p>
        </div>
        <button onClick={() => void loadBackendData()} className="btn btn-secondary" style={{ fontSize: "12px" }}>
          <RefreshCw size={14} /> Refresh SQL Data
        </button>
      </div>

      {/* Live SQL Users + Create User */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}>
          <Users size={18} color="var(--accent-emerald)" /> Live Database Users ({loadingBackend ? "..." : backendUsers.length})
        </h3>

        <form onSubmit={handleCreateUser} style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr 0.8fr auto", gap: "10px", alignItems: "end" }}>
          <div>
            <label style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Email</label>
            <input className="input-field" type="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="editor@trustvalue.ai" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Full Name</label>
            <input className="input-field" type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Rohan Varma" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Password (12+ chars, Aa1)</label>
            <input className="input-field" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="EditorPass!2026" />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>Role</label>
            <select className="input-field" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
              <option value="editor">editor</option>
              <option value="content_manager">content_manager</option>
              <option value="moderator">moderator</option>
              <option value="admin">admin</option>
              <option value="super_admin">super_admin</option>
            </select>
          </div>
          <button type="submit" className="btn btn-primary" style={{ height: "38px" }}>
            <UserPlus size={14} /> Add User
          </button>
        </form>

        {createMsg && (
          <div style={{ fontSize: "12px", color: createMsg.startsWith("Error") ? "#fda4af" : "#34d399" }}>
            {createMsg}
          </div>
        )}

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Last Login</th>
              </tr>
            </thead>
            <tbody>
              {backendUsers.map((u) => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                  <td style={{ fontFamily: "monospace", fontSize: "12px" }}>{u.email}</td>
                  <td><span className="badge badge-published">{u.role}</span></td>
                  <td>{u.status}</td>
                  <td style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : "Never"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Live SQL Audit Trail */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 600 }}>Live SQL Security &amp; Governance Audit Log ({backendAudits.length})</h3>
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Resource</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {backendAudits.map((row) => (
                <tr key={row.id}>
                  <td style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--text-muted)" }}>
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td style={{ fontSize: "12px" }}>{row.actor_email || "system"}</td>
                  <td><span className="badge badge-published">{row.action}</span></td>
                  <td style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--accent-blue)" }}>
                    {row.resource_type}{row.resource_id ? `/${row.resource_id}` : ""}
                  </td>
                  <td>{row.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Role Hierarchy Matrix */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <h3 style={{ fontSize: "16px", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}>
          <ShieldCheck size={18} color="var(--accent-purple)" /> Role Privilege Matrix
        </h3>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Tier Persona</th>
                <th>Assigned Identity</th>
                <th>Author Drafts</th>
                <th>Publish to Edge</th>
                <th>SEO Overrides</th>
                <th>Role &amp; Webhook Control</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "var(--accent-purple)" }}>
                    <Crown size={15} /> Super Admin (Level 0)
                  </span>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{DEMO_USERS.superadmin.name}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{DEMO_USERS.superadmin.email}</div>
                </td>
                <td>Full</td>
                <td>Direct Bypass</td>
                <td>Master Override</td>
                <td>Unrestricted</td>
              </tr>
              <tr>
                <td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "var(--accent-blue)" }}>
                    <Shield size={15} /> Editorial Admin
                  </span>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{DEMO_USERS.admin.name}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{DEMO_USERS.admin.email}</div>
                </td>
                <td>Full</td>
                <td>One-Click Publish</td>
                <td>Direct Edit</td>
                <td>Restricted</td>
              </tr>
              <tr>
                <td>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontWeight: 700, color: "var(--accent-emerald)" }}>
                    <PenTool size={15} /> Content Editor / Researcher
                  </span>
                </td>
                <td>
                  <div style={{ fontWeight: 600 }}>{DEMO_USERS.editor.name}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{DEMO_USERS.editor.email}</div>
                </td>
                <td>Full</td>
                <td>Requires Admin Review</td>
                <td>Assisted Only</td>
                <td>Restricted</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* File Content Event Ledger */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: 600 }}>Editorial File Event Ledger</h3>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
              Historical file-store events across sectors and blogs.
            </p>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              onClick={() => setSelectedFilter("all")}
              className={`btn ${selectedFilter === "all" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "6px 12px", fontSize: "12px" }}
            >
              All Events ({auditLogs.length})
            </button>
            <button
              onClick={() => setSelectedFilter("blog")}
              className={`btn ${selectedFilter === "blog" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "6px 12px", fontSize: "12px" }}
            >
              Blogs
            </button>
            <button
              onClick={() => setSelectedFilter("sector")}
              className={`btn ${selectedFilter === "sector" ? "btn-primary" : "btn-secondary"}`}
              style={{ padding: "6px 12px", fontSize: "12px" }}
            >
              Sectors
            </button>
          </div>
        </div>

        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor &amp; Role</th>
                <th>Action Type</th>
                <th>Entity Target</th>
                <th>Modification Description</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.map((log) => (
                <tr key={log.id}>
                  <td style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--text-muted)" }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{log.userName}</div>
                    <span style={{
                      fontSize: "10px",
                      textTransform: "uppercase",
                      color: log.role === "superadmin" ? "var(--accent-purple)" : "var(--accent-blue)",
                      fontWeight: 700,
                    }}>
                      {log.role}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-published">
                      {log.action}
                    </span>
                  </td>
                  <td style={{ fontFamily: "monospace", color: "var(--accent-blue)" }}>
                    {log.entityType}/{log.entityId}
                  </td>
                  <td style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
