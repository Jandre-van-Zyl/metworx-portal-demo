// frontend/src/pages/toolkit/ModuleListPage.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import SearchBar from "../../components/common/SearchBar";

import { listModules } from "../../api/toolkit.api";
import { CategoriesAPI } from "../../api/categories.api";
import usePagination from "../../hooks/usePagination";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import type { ToolkitModule } from "../../types/toolkit";
import type { Category } from "../../types/common";

export default function ModuleListPage() {
  useDocumentTitle("Toolkit Modules");
  const { page, pageSize, setPage, setPageSize } = usePagination({
    initialPage: 1,
    initialPageSize: 10,
  });

  const [modules, setModules] = useState<ToolkitModule[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("");

  useEffect(() => {
    (async () => {
      try {
        const res = await CategoriesAPI.list({ type: "toolkit", pageSize: 200 });
        setCategories(res.data ?? []);
      } catch (err) {
        console.warn("Failed to load categories", err);
      }
    })();
  }, []);

  const fetchModules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listModules({
        search: searchTerm || undefined,
        categoryId: categoryFilter || undefined,
        page,
        limit: pageSize,
        sort: "-updatedAt",
      });
      setModules(response.data ?? []);
      setTotal(response.total ?? (response.data?.length ?? 0));
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || err?.message || "Failed to load modules");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, categoryFilter, page, pageSize]);

  useEffect(() => {
    fetchModules();
  }, [fetchModules]);

  const columns = useMemo(
    () => [
      {
        key: "code" as keyof ToolkitModule,
        header: "Code",
      },
      {
        key: "name" as keyof ToolkitModule,
        header: "Name",
        render: (_: unknown, row: ToolkitModule) => (
          <div style={{ display: "grid" }}>
            <span style={{ fontWeight: 600 }}>{row.name}</span>
            {row.description && (
              <span style={{ color: "var(--muted)", fontSize: 12 }}>
                {row.description}
              </span>
            )}
          </div>
        ),
      },
      {
        key: "documentCategoryId" as keyof ToolkitModule,
        header: "Category",
        render: (_: unknown, row: ToolkitModule) =>
          (row as any).categoryName ?? (row as any).documentCategoryName ?? "—",
      },
      {
        key: "type" as keyof ToolkitModule,
        header: "Type",
      },
      {
        key: "updatedAt" as keyof ToolkitModule,
        header: "Updated",
        render: (value: unknown) =>
          value ? new Date(String(value)).toLocaleString() : "—",
      },
      {
        key: "_id" as keyof ToolkitModule,
        header: "Actions",
        render: (_: unknown, row: ToolkitModule) => (
          <div style={{ display: "flex", gap: 8 }}>
            <Link className="btn" to={`/toolkit/${row._id}`}>
              View
            </Link>
            <Link className="btn" to={`/toolkit/${row._id}/edit`}>
              Edit
            </Link>
          </div>
        ),
      },
    ],
    []
  );

  if (error) {
    return (
      <EmptyState
        title="Error loading modules"
        description={error}
        action={<button className="btn" onClick={() => fetchModules()}>Retry</button>}
      />
    );
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0, marginRight: "auto" }}>Toolkit Modules</h2>
        <Link className="btn" to="/toolkit/create">
          + New Module
        </Link>
      </div>

      <div className="card" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "grid", gap: 10, gridTemplateColumns: "1fr 220px" }}>
          <SearchBar
            placeholder="Search modules by code, name, or description…"
            defaultQuery={searchTerm}
            onSearch={(term) => {
              setPage(1);
              setSearchTerm(term);
            }}
          />

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>Filter by category</span>
            <select
              className="input"
              value={categoryFilter}
              onChange={(e) => {
                setPage(1);
                setCategoryFilter(e.target.value);
              }}
            >
              <option value="">All categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="card">
        <DataTable<ToolkitModule>
          columns={columns as any}
          data={modules}
          loading={loading}
          emptyView={
            <EmptyState
              title="No modules"
              description="No toolkit modules found."
              action={<Link className="btn" to="/toolkit/create">Create module</Link>}
            />
          }
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={(next) => setPage(next)}
          onPageSizeChange={(size) => {
            setPage(1);
            setPageSize(size);
          }}
        />
      </div>
    </section>
  );
}
