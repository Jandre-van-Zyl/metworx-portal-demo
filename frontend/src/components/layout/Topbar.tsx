/**
 * Topbar
 *
 * Fixed header bar spanning the full width of the application shell.
 * Shows the product name, the signed-in user's display name and role
 * badge, and a sign-out button.
 */
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../providers/AuthProvider";

/** Human-readable labels for each system role. */
const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  site_admin: "Site Admin",
  user: "User",
};

/** Tinted background for each role badge. */
const ROLE_COLOURS: Record<string, string> = {
  admin: "rgba(99,102,241,0.20)",
  site_admin: "rgba(16,185,129,0.20)",
  user: "rgba(156,163,175,0.15)",
};

export default function Topbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      {/* ── Brand ── */}
      <div style={{ fontWeight: 700, fontSize: 16, letterSpacing: "-0.01em", userSelect: "none" }}>
        Metworx Portal
      </div>

      {/* ── Spacer ── */}
      <div style={{ flex: 1 }} />

      {/* ── User meta + logout ── */}
      {user && (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Role badge */}
          <span style={{
            padding: "2px 8px",
            borderRadius: 6,
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            background: ROLE_COLOURS[user.role] ?? ROLE_COLOURS.user,
            color: "var(--text)",
            border: "1px solid var(--border)",
          }}>
            {ROLE_LABELS[user.role] ?? user.role}
          </span>

          {/* Display name */}
          <span style={{ color: "var(--muted)", fontSize: 14, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {user.name}
          </span>

          {/* Sign out */}
          <button
            className="btn btn--danger"
            style={{ height: 30, padding: "0 12px", fontSize: 13 }}
            onClick={handleLogout}
            title="Sign out"
          >
            Sign out
          </button>
        </div>
      )}
    </header>
  );
}
