/**
 * Users Management Page
 *
 * Admin-only view for managing system users. Allows admins to:
 * - Search and filter the user list
 * - Create new users with role and site assignments
 * - Edit an existing user's role, sites, or active status
 * - Deactivate users (soft delete)
 */
import { useCallback, useEffect, useState } from "react";
import { listUsers, createUser, updateUser, deactivateUser } from "../../api/users.api";
import { listSites } from "../../api/sites.api";
import { useToast } from "../../providers/ToastProvider";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import type { User, Role } from "../../types/users";
import type { Site } from "../../types/sites";

// ─── Types ────────────────────────────────────────────────────────────────────

interface UserFormState {
  name: string;
  email: string;
  password: string;
  role: Role;
  sites: string[];
  active: boolean;
}

const EMPTY_FORM: UserFormState = {
  name: "",
  email: "",
  password: "",
  role: "user",
  sites: [],
  active: true,
};

const ROLE_LABELS: Record<Role, string> = {
  admin: "Admin",
  site_admin: "Site Admin",
  user: "User",
};

// ─── Role badge ───────────────────────────────────────────────────────────────

function RoleBadge({ role }: { role: string }) {
  const colours: Record<string, string> = {
    admin: "#6366f1",
    site_admin: "#10b981",
    user: "#6b7280",
  };
  return (
    <span style={{
      display: "inline-block",
      padding: "2px 8px",
      borderRadius: 6,
      fontSize: 11,
      fontWeight: 700,
      textTransform: "uppercase" as const,
      letterSpacing: "0.06em",
      background: `${colours[role] ?? colours.user}22`,
      color: colours[role] ?? colours.user,
      border: `1px solid ${colours[role] ?? colours.user}44`,
    }}>
      {ROLE_LABELS[role as Role] ?? role}
    </span>
  );
}

// ─── Modal overlay ────────────────────────────────────────────────────────────

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 50,
      background: "rgba(0,0,0,0.6)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: 16,
    }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="card" style={{ width: "100%", maxWidth: 480, maxHeight: "90vh", overflow: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button className="btn" style={{ padding: "0 10px", height: 28 }} onClick={onClose}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ─── User form ────────────────────────────────────────────────────────────────

interface UserFormProps {
  initial?: UserFormState;
  sites: Site[];
  isEdit: boolean;
  loading: boolean;
  onSubmit: (data: UserFormState) => void;
  onCancel: () => void;
}

function UserForm({ initial = EMPTY_FORM, sites, isEdit, loading, onSubmit, onCancel }: UserFormProps) {
  const [form, setForm] = useState<UserFormState>(initial);

  const set = (patch: Partial<UserFormState>) => setForm((prev) => ({ ...prev, ...patch }));

  const toggleSite = (siteId: string) => {
    set({
      sites: form.sites.includes(siteId)
        ? form.sites.filter((s) => s !== siteId)
        : [...form.sites, siteId],
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
      <label>
        <div style={{ marginBottom: 4, fontSize: 13, color: "var(--muted)" }}>Full Name *</div>
        <input className="input" required value={form.name} onChange={(e) => set({ name: e.target.value })} disabled={loading} />
      </label>

      <label>
        <div style={{ marginBottom: 4, fontSize: 13, color: "var(--muted)" }}>Email *</div>
        <input className="input" type="email" required value={form.email} onChange={(e) => set({ email: e.target.value })} disabled={loading || isEdit} />
      </label>

      <label>
        <div style={{ marginBottom: 4, fontSize: 13, color: "var(--muted)" }}>
          {isEdit ? "New Password (leave blank to keep current)" : "Password *"}
        </div>
        <input
          className="input"
          type="password"
          required={!isEdit}
          value={form.password}
          onChange={(e) => set({ password: e.target.value })}
          disabled={loading}
          placeholder={isEdit ? "••••••••" : ""}
        />
      </label>

      <label>
        <div style={{ marginBottom: 4, fontSize: 13, color: "var(--muted)" }}>Role *</div>
        <select className="input" value={form.role} onChange={(e) => set({ role: e.target.value as Role })} disabled={loading}>
          <option value="user">User</option>
          <option value="site_admin">Site Admin</option>
          <option value="admin">Admin</option>
        </select>
      </label>

      {/* Site assignment */}
      {sites.length > 0 && (
        <div>
          <div style={{ marginBottom: 6, fontSize: 13, color: "var(--muted)" }}>Assigned Sites</div>
          <div style={{ display: "grid", gap: 6 }}>
            {sites.map((site) => (
              <label key={site._id} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={form.sites.includes(site._id)}
                  onChange={() => toggleSite(site._id)}
                  disabled={loading}
                />
                <span style={{ fontSize: 14 }}>{site.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {isEdit && (
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => set({ active: e.target.checked })}
            disabled={loading}
          />
          <span style={{ fontSize: 14 }}>Active account</span>
        </label>
      )}

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 }}>
        <button type="button" className="btn" onClick={onCancel} disabled={loading}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={loading}>
          {loading ? "Saving…" : isEdit ? "Save Changes" : "Create User"}
        </button>
      </div>
    </form>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function UsersPage() {
  useDocumentTitle("User Management · Metworx Portal");

  const { push } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Filters
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("");

  // Modal state
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<User | null>(null);

  // ── Data loading ──────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, sitesRes] = await Promise.all([
        listUsers({ query: query || undefined, role: (roleFilter || undefined) as Role | undefined }),
        listSites({ active: true, limit: 200 }),
      ]);
      setUsers(usersRes.data ?? []);
      setTotal(usersRes.total ?? 0);
      setSites(sitesRes.data ?? []);
    } catch (err: any) {
      push({ kind: "error", message: err?.response?.data?.message ?? err?.message ?? "Failed to load users" });
    } finally {
      setLoading(false);
    }
  }, [query, roleFilter, push]);

  useEffect(() => { load(); }, [load]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleCreate = async (form: UserFormState) => {
    setSaving(true);
    try {
      await createUser({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        sites: form.sites,
        active: form.active,
      });
      push({ kind: "success", message: "User created" });
      setShowCreate(false);
      load();
    } catch (err: any) {
      push({ kind: "error", message: err?.response?.data?.message ?? err?.message ?? "Failed to create user" });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (form: UserFormState) => {
    if (!editing) return;
    setSaving(true);
    try {
      const patch: Record<string, unknown> = {
        role: form.role,
        sites: form.sites,
        active: form.active,
      };
      if (form.password) patch.password = form.password;
      await updateUser(editing._id, patch);
      push({ kind: "success", message: "User updated" });
      setEditing(null);
      load();
    } catch (err: any) {
      push({ kind: "error", message: err?.response?.data?.message ?? err?.message ?? "Failed to update user" });
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async () => {
    if (!confirmDeactivate) return;
    setSaving(true);
    try {
      await deactivateUser(confirmDeactivate._id);
      push({ kind: "success", message: `${confirmDeactivate.name} deactivated` });
      setConfirmDeactivate(null);
      load();
    } catch (err: any) {
      push({ kind: "error", message: err?.response?.data?.message ?? err?.message ?? "Failed to deactivate user" });
    } finally {
      setSaving(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  /** Map a User's site list to human-readable names using the loaded sites. */
  const siteNames = (user: User): string => {
    if (!user.sites?.length) return "—";
    return user.sites
      .map((s) => {
        const found = sites.find((site) => site._id === (typeof s === "string" ? s : (s as any)?._id));
        return found?.name ?? (typeof s === "string" ? s : "—");
      })
      .join(", ");
  };

  /** Build initial form state from an existing User for the edit modal. */
  const toFormState = (u: User): UserFormState => ({
    name: u.name,
    email: u.email,
    password: "",
    role: u.role,
    sites: u.sites.map((s) => (typeof s === "string" ? s : (s as any)?._id ?? "")),
    active: u.active,
  });

  return (
    <section style={{ display: "grid", gap: 16 }}>

      {/* ── Header ── */}
      <div className="card" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0 }}>User Management</h2>
          <div style={{ color: "var(--muted)", fontSize: 14, marginTop: 4 }}>
            {loading ? "Loading…" : `${total} user${total !== 1 ? "s" : ""}`}
          </div>
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreate(true)}>
          + New User
        </button>
      </div>

      {/* ── Filters ── */}
      <div className="card" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input
          className="input"
          placeholder="Search name or email…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ maxWidth: 280 }}
        />
        <select
          className="input"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          style={{ maxWidth: 180 }}
        >
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="site_admin">Site Admin</option>
          <option value="user">User</option>
        </select>
      </div>

      {/* ── Table ── */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 24, color: "var(--muted)" }}>Loading users…</div>
        ) : users.length === 0 ? (
          <div style={{ padding: 24, color: "var(--muted)", textAlign: "center" }}>
            No users found.
          </div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Sites</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td style={{ fontWeight: 600 }}>{u.name}</td>
                  <td style={{ color: "var(--muted)", fontSize: 13 }}>{u.email}</td>
                  <td><RoleBadge role={u.role} /></td>
                  <td style={{ color: "var(--muted)", fontSize: 13 }}>{siteNames(u)}</td>
                  <td>
                    <span style={{
                      display: "inline-block",
                      padding: "2px 8px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      background: u.active ? "rgba(16,185,129,0.15)" : "rgba(156,163,175,0.1)",
                      color: u.active ? "#10b981" : "var(--muted)",
                    }}>
                      {u.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        className="btn btn--sm"
                        onClick={() => setEditing(u)}
                      >
                        Edit
                      </button>
                      {u.active && (
                        <button
                          className="btn btn--sm btn--danger"
                          onClick={() => setConfirmDeactivate(u)}
                        >
                          Deactivate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Create modal ── */}
      {showCreate && (
        <Modal title="New User" onClose={() => setShowCreate(false)}>
          <UserForm
            sites={sites}
            isEdit={false}
            loading={saving}
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
          />
        </Modal>
      )}

      {/* ── Edit modal ── */}
      {editing && (
        <Modal title={`Edit — ${editing.name}`} onClose={() => setEditing(null)}>
          <UserForm
            initial={toFormState(editing)}
            sites={sites}
            isEdit
            loading={saving}
            onSubmit={handleEdit}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}

      {/* ── Deactivate confirm ── */}
      {confirmDeactivate && (
        <Modal title="Deactivate user?" onClose={() => setConfirmDeactivate(null)}>
          <p style={{ color: "var(--muted)", marginTop: 0 }}>
            Are you sure you want to deactivate <strong>{confirmDeactivate.name}</strong>?
            They will no longer be able to sign in.
          </p>
          <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
            <button className="btn" onClick={() => setConfirmDeactivate(null)} disabled={saving}>Cancel</button>
            <button className="btn btn--danger" onClick={handleDeactivate} disabled={saving}>
              {saving ? "Deactivating…" : "Deactivate"}
            </button>
          </div>
        </Modal>
      )}

    </section>
  );
}
