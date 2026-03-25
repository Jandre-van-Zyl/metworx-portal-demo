/**
 * Sidebar
 *
 * Left-hand navigation panel. Links are grouped by feature area.
 * The active route is highlighted using the `aria-current="page"` attribute,
 * which is styled in globals.css.
 *
 * Role-restricted links (Administration group) are shown to all users here
 * but backend endpoints enforce access control — admins see the full
 * management pages, others will receive a 403.
 */
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../../providers/AuthProvider";

interface NavLink {
  to: string;
  text: string;
}

interface NavGroup {
  label: string;
  links: NavLink[];
  /** When true, only admin users see this group. */
  adminOnly?: boolean;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Toolkit",
    links: [
      { to: "/toolkit", text: "Modules" },
      { to: "/toolkit/uploads", text: "Uploads" },
    ],
  },
  {
    label: "Focus Interviews",
    links: [
      { to: "/focus", text: "Interviewees" },
      { to: "/focus/create", text: "New Interviewee" },
      { to: "/focus/reports", text: "Reports" },
    ],
  },
  {
    label: "Monthly Planning",
    links: [
      { to: "/planning/fuel", text: "Fuel Input" },
      { to: "/planning/allowance", text: "Travel Allowance" },
      { to: "/planning/other", text: "Other Transactions" },
      { to: "/planning/reports", text: "Generate Reports" },
      { to: "/planning/months", text: "Month Setup" },
      { to: "/planning/users", text: "User Month Access" },
    ],
  },
  {
    label: "Library & Assets",
    links: [
      { to: "/library", text: "Library" },
      { to: "/assets", text: "Assets" },
    ],
  },
  {
    label: "Administration",
    adminOnly: true,
    links: [
      { to: "/users", text: "User Management" },
      { to: "/categories", text: "Categories" },
      { to: "/sites", text: "Sites" },
    ],
  },
];

export default function Sidebar() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "site_admin";

  // Find the most specific (longest) matching link path for active state
  const isLinkActive = (link: NavLink): boolean => {
    const isExact = pathname === link.to;
    const isPrefix = link.to !== "/" && pathname.startsWith(link.to + "/");
    
    if (!isExact && !isPrefix) return false;
    
    // Check if there's a more specific link that also matches
    for (const group of NAV_GROUPS) {
      for (const otherLink of group.links) {
        if (otherLink.to === link.to) continue; // Skip self
        
        const otherIsExact = pathname === otherLink.to;
        const otherIsPrefix = otherLink.to !== "/" && pathname.startsWith(otherLink.to + "/");
        
        if ((otherIsExact || otherIsPrefix) && otherLink.to.length > link.to.length) {
          return false; // A more specific link matches, so this one is not active
        }
      }
    }
    
    return true;
  };

  return (
    <aside className="sidebar">
      {NAV_GROUPS.map((group) => {
        // Hide admin-only groups from regular users
        if (group.adminOnly && !isAdmin) return null;

        return (
          <div key={group.label} style={{ marginBottom: 20 }}>
            {/* Group label */}
            <div style={{
              color: "var(--muted)",
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              marginBottom: 6,
              paddingLeft: 10,
            }}>
              {group.label}
            </div>

            {/* Links */}
            <div style={{ display: "grid", gap: 2 }}>
              {group.links.map((link) => {
                const active = isLinkActive(link);

                return (
                  <Link
                    key={link.to + link.text}
                    to={link.to}
                    aria-current={active ? "page" : undefined}
                    style={{
                      display: "block",
                      padding: "7px 10px",
                      borderRadius: 8,
                      fontSize: 14,
                      fontWeight: active ? 600 : 400,
                      color: active ? "var(--text)" : "var(--muted)",
                      background: active ? "rgba(59,130,246,0.12)" : "transparent",
                      border: `1px solid ${active ? "rgba(59,130,246,0.25)" : "transparent"}`,
                      textDecoration: "none",
                      transition: "background 0.12s, color 0.12s",
                    }}
                    onMouseEnter={(e) => {
                      if (!active) (e.currentTarget as HTMLElement).style.color = "var(--text)";
                    }}
                    onMouseLeave={(e) => {
                      if (!active) (e.currentTarget as HTMLElement).style.color = "var(--muted)";
                    }}
                  >
                    {link.text}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </aside>
  );
}
