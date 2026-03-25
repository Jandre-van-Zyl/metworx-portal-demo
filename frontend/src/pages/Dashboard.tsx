/**
 * Dashboard Page
 *
 * Landing page shown to authenticated users. Displays headline KPI cards
 * sourced from /api/stats alongside a recent-interviewees preview.
 * Admins see system-wide counts; other roles see site-scoped counts.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboardStats, type DashboardStats } from "../api/stats.api";
import { useAuth } from "../providers/AuthProvider";
import useDocumentTitle from "../hooks/useDocumentTitle";

// ─── Stat Card ───────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: number | null;
  sub?: string;
  to?: string;
  accent?: string;
}

/** A single KPI tile shown in the overview grid. */
function StatCard({ label, value, sub, to, accent = "var(--brand)" }: StatCardProps) {
  const inner = (
    <div
      className="card"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 4,
        borderTop: `3px solid ${accent}`,
      }}
    >
      <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em" }}>
        {label}
      </div>
      <div style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.15 }}>
        {value === null ? "—" : value.toLocaleString()}
      </div>
      {sub && <div style={{ color: "var(--muted)", fontSize: 12 }}>{sub}</div>}
    </div>
  );

  return to ? (
    <Link to={to} style={{ textDecoration: "none", color: "inherit" }}>{inner}</Link>
  ) : inner;
}

/** Placeholder tile shown while data is loading. */
function SkeletonCard() {
  return (
    <div className="card" style={{ borderTop: "3px solid var(--border)", animation: "pulse 1.4s ease-in-out infinite" }}>
      <div style={{ height: 10, width: "55%", background: "var(--border)", borderRadius: 4, marginBottom: 12 }} />
      <div style={{ height: 28, width: "35%", background: "var(--border)", borderRadius: 4, marginBottom: 8 }} />
      <div style={{ height: 10, width: "65%", background: "var(--border)", borderRadius: 4 }} />
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function Dashboard() {
  useDocumentTitle("Dashboard · Metworx Portal");

  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    getDashboardStats()
      .then((data) => { if (!cancelled) setStats(data); })
      .catch((err) => {
        if (!cancelled)
          setError(err?.response?.data?.message ?? err?.message ?? "Failed to load stats");
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, []);

  const c = stats?.counts;
  const isAdmin = user?.role === "admin";

  return (
    <section style={{ display: "grid", gap: 20 }}>

      {/* ── Header ── */}
      <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0 }}>Welcome back, {user?.name ?? "—"}</h2>
          <div style={{ color: "var(--muted)", marginTop: 4, fontSize: 14 }}>
            Here's what's happening across your sites today.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="btn" to="/focus/create">+ New Interviewee</Link>
          <Link className="btn" to="/toolkit/create">+ New Module</Link>
        </div>
      </div>

      {/* ── Error banner ── */}
      {error && (
        <div className="card" style={{ borderColor: "var(--danger)", color: "#fecaca", fontSize: 14 }}>
          Could not load dashboard data: {error}
        </div>
      )}

      {/* ── KPI grid ── */}
      <div>
        <div style={{ color: "var(--muted)", fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 10 }}>
          Overview
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))", gap: 12 }}>
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          ) : (
            <>
              <StatCard label="Interviewees"    value={c?.interviewees ?? 0}     sub="active profiles"                           to="/focus"           accent="#6366f1" />
              <StatCard label="Toolkit Modules" value={c?.toolkitModules ?? 0}   sub="active modules"                            to="/toolkit"         accent="var(--brand)" />
              <StatCard label="Library Items"   value={c?.libraryItems ?? 0}     sub={`${c?.checkedOutLibrary ?? 0} checked out`} to="/library"         accent="#f59e0b" />
              <StatCard label="Assets"          value={c?.assets ?? 0}           sub={`${c?.checkedOutAssets ?? 0} checked out`}  to="/assets"          accent="#10b981" />
              {isAdmin && <StatCard label="Users"           value={c?.users ?? 0}           sub="active accounts"                           to="/users"           accent="#ec4899" />}
              {isAdmin && <StatCard label="Sites"           value={c?.sites ?? 0}           sub="active sites"                              to="/sites"           accent="#8b5cf6" />}
              {isAdmin && <StatCard label="Planning Months" value={c?.planningMonths ?? 0}  sub="open periods"                              to="/planning/months" accent="#14b8a6" />}
            </>
          )}
        </div>
      </div>

      {/* ── Recent interviewees ── */}
      <div className="card">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>Recent Interviewees</h3>
          <Link className="btn" to="/focus">View all</Link>
        </div>

        {loading ? (
          <div style={{ color: "var(--muted)", fontSize: 14 }}>Loading…</div>
        ) : stats?.recentInterviewees?.length ? (
          <div style={{ display: "grid", gap: 8 }}>
            {stats.recentInterviewees.map((person) => {
              const name =
                person.preferredName?.trim() ||
                [person.firstName, person.lastName].filter(Boolean).join(" ") ||
                "Unnamed";
              const initials = (
                (person.firstName?.[0] ?? "?") + (person.lastName?.[0] ?? "")
              ).toUpperCase();
              const siteName = (person.site as any)?.name ?? "";

              return (
                <Link
                  key={person._id}
                  to={`/focus/${person._id}`}
                  style={{ textDecoration: "none", color: "inherit" }}
                >
                  <div
                    style={{
                      display: "flex", alignItems: "center", gap: 12,
                      padding: "10px 12px", borderRadius: 10,
                      border: "1px solid var(--border)",
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = "rgba(59,130,246,0.06)"; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = ""; }}
                  >
                    {/* Avatar */}
                    <div style={{
                      width: 40, height: 40, borderRadius: 10, flexShrink: 0,
                      overflow: "hidden", background: "#0f172a",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      color: "#cbd5f5", fontWeight: 600, fontSize: 14,
                    }}>
                      {person.photo?.url
                        ? <img src={person.photo.url} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        : initials}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{name}</div>
                      <div style={{ color: "var(--muted)", fontSize: 13 }}>
                        {person.jobDescription || "—"}{siteName ? ` · ${siteName}` : ""}
                      </div>
                    </div>

                    <div style={{ color: "var(--muted)", fontSize: 18 }}>›</div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <div style={{ color: "var(--muted)", fontSize: 14, textAlign: "center", padding: "24px 0" }}>
            No interviewees yet.{" "}
            <Link to="/focus/create" style={{ color: "var(--brand)" }}>Add the first one.</Link>
          </div>
        )}
      </div>

      {/* ── Quick actions ── */}
      <div className="card">
        <h3 style={{ margin: "0 0 14px" }}>Quick Actions</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(155px, 1fr))", gap: 8 }}>
          {[
            { label: "Fuel Input",         to: "/planning/fuel" },
            { label: "Travel Allowance",   to: "/planning/allowance" },
            { label: "Other Transactions", to: "/planning/other" },
            { label: "Planning Reports",   to: "/planning/reports" },
            { label: "Focus Reports",      to: "/focus/reports" },
            { label: "Library",            to: "/library" },
            { label: "Assets",             to: "/assets" },
            { label: "Toolkit Uploads",    to: "/toolkit/uploads" },
          ].map(({ label, to }) => (
            <Link key={to} to={to} className="btn" style={{ justifyContent: "flex-start" }}>
              {label}
            </Link>
          ))}
        </div>
      </div>

    </section>
  );
}
