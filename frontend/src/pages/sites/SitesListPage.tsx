import React, { useEffect, useState } from "react";
import SearchBar from "../../components/common/SearchBar";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import { listSites, createSite, updateSite } from "../../api/sites.api";
import type { Site } from "../../types/sites";

export default function SitesListPage() {
  // table state
  const [rows, setRows] = useState<Site[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");

  // create form state (inline)
  const [name, setName] = useState("");
  const [active, setActive] = useState(true);
  const [creating, setCreating] = useState(false);

  // loading/error
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function fetchList(nextPage = page) {
    setLoading(true);
    setErr(null);
    try {
      const res = await listSites({
        query,
        page: nextPage,
        limit,
        active:
          activeFilter === ""
            ? undefined
            : activeFilter === "true"
            ? true
            : false,
      });
      setRows(res.data);
      setTotal(res.total);
      setPage(res.page);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to load sites");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchList(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, activeFilter]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setErr(null);
    try {
      await createSite({ name: name.trim(), active });
      setName("");
      setActive(true);
      await fetchList(1);
    } catch (e: any) {
      setErr(e?.message ?? "Failed to create site");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(site: Site) {
    try {
      await updateSite(site._id, { active: !site.active });
      setRows((prev) =>
        prev.map((s) => (s._id === site._id ? { ...s, active: !s.active } : s))
      );
    } catch (e: any) {
      setErr(e?.message ?? "Failed to update site");
    }
  }

  // 👇 Give columns an explicit type so TS binds row as Site
  const columns: {
    key: keyof Site;
    header: string;
    render?: (value: any, row: Site) => React.ReactNode;
  }[] = [
    { key: "_id", header: "ID" },
    { key: "name", header: "Name" },
    {
      key: "active",
      header: "Status",
      render: (value: boolean) => (
        <span
          style={{
            padding: "2px 8px",
            borderRadius: 999,
            fontSize: 12,
            background: value ? "#e6fffa" : "#fff5f5",
            color: value ? "#056868" : "#8a0011",
            border: `1px solid ${value ? "#b8f2e6" : "#ffd6d9"}`,
          }}
        >
          {value ? "Active" : "Inactive"}
        </span>
      ),
    },
    {
      key: "_id",
      header: "Actions",
      render: (_val, row) => (
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={() => toggleActive(row)}>
            {row.active ? "Deactivate" : "Activate"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <header className="card" style={{ padding: 16 }}>
        <h2 style={{ margin: 0 }}>Sites</h2>
        <p style={{ margin: "6px 0 0", color: "var(--muted)" }}>
          Manage the list of sites (e.g., Harmony, Ergo, SC). Create new sites
          and toggle active status.
        </p>
      </header>

      {/* Filters */}
      <div className="card" style={{ padding: 16, display: "grid", gap: 12 }}>
        <div
          style={{
            display: "flex",
            gap: 12,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <SearchBar
            placeholder="Search sites…"
            defaultQuery=""
            onSearch={(q) => setQuery(q)}
          />

          <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 14, color: "var(--muted)" }}>Active</span>
            <select
              className="input"
              value={activeFilter}
              onChange={(e) => setActiveFilter(e.target.value as any)}
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </label>

          {loading && (
            <span style={{ color: "var(--muted)", fontSize: 14 }}>
              Loading…
            </span>
          )}
          {err && (
            <span style={{ color: "crimson", fontSize: 14 }}>{err}</span>
          )}
        </div>
      </div>

      {/* Inline Create Form */}
      <div className="card" style={{ padding: 16 }}>
        <form
          onSubmit={handleCreate}
          style={{
            display: "flex",
            gap: 12,
            alignItems: "end",
            flexWrap: "wrap",
          }}
        >
          <label style={{ display: "grid", gap: 6 }}>
            <span style={{ fontSize: 14, color: "var(--muted)" }}>
              Site name
            </span>
            <input
              className="input"
              placeholder="e.g., Harmony"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              disabled={creating}
            />
          </label>

          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              disabled={creating}
            />
            <span style={{ fontSize: 14 }}>Active</span>
          </label>

          <button className="btn" type="submit" disabled={creating}>
            {creating ? "Creating…" : "Create Site"}
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0 }}>
        <div style={{ padding: 16 }}>
          <h3 style={{ margin: 0 }}>All Sites</h3>
        </div>
        <div style={{ padding: "0 16px 16px" }}>
          {/* 👇 Explicit generic so TS knows T = Site */}
          <DataTable<Site>
            columns={columns}
            data={rows}
            page={page}
            limit={limit}
            total={total}
            onPageChange={(p) => fetchList(p)}
            emptyView={
              <EmptyState
                title="No sites"
                description="Create your first site using the form above."
              />
            }
          />
        </div>
      </div>
    </section>
  );
}
