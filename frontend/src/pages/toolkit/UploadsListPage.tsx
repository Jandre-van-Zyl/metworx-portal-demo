// frontend/src/pages/toolkit/UploadsListPage.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import SearchBar from "../../components/common/SearchBar";
import SelectSite from "../../components/common/SelectSite";

import { listUploads, downloadFileUrl } from "../../api/toolkit.api";
import { listSites } from "../../api/sites.api";
import { CategoriesAPI } from "../../api/categories.api";
import type { ToolkitFile } from "../../types/toolkit";
import type { Site } from "../../types/sites";
import type { Category } from "../../types/common";
import usePagination from "../../hooks/usePagination";
import { useToast } from "../../providers/ToastProvider";
import { toCSV, downloadCSV } from "../../utils/csv";

interface Filters {
  q: string;
  siteId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
}

export default function UploadsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { push } = useToast();

  const { page, pageSize, setPage, setPageSize } = usePagination({
    initialPage: Number(searchParams.get("page") || 1),
    initialPageSize: Number(searchParams.get("size") || 10),
  });

  const [filters, setFilters] = useState<Filters>({
    q: searchParams.get("q") || "",
    siteId: searchParams.get("siteId") || undefined,
    categoryId: searchParams.get("categoryId") || undefined,
    from: searchParams.get("from") || "",
    to: searchParams.get("to") || "",
  });

  const [rows, setRows] = useState<ToolkitFile[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [sites, setSites] = useState<Site[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [siteRes, categoryRes] = await Promise.all([
          listSites({ active: true, limit: 200 }),
          CategoriesAPI.list({ type: "toolkit", pageSize: 200 }),
        ]);
        setSites(siteRes.data ?? []);
        setCategories(categoryRes.data ?? []);
      } catch (err) {
        console.warn("Failed to load filter options", err);
      }
    })();
  }, []);

  useEffect(() => {
    const next = new URLSearchParams();
    if (filters.q) next.set("q", filters.q);
    if (filters.siteId) next.set("siteId", filters.siteId);
    if (filters.categoryId) next.set("categoryId", filters.categoryId);
    if (filters.from) next.set("from", filters.from);
    if (filters.to) next.set("to", filters.to);
    next.set("page", String(page));
    next.set("size", String(pageSize));
    setSearchParams(next, { replace: true });
  }, [filters, page, pageSize, setSearchParams]);

  const queryPayload = useMemo(
    () => ({
      q: filters.q || undefined,
      siteId: filters.siteId || undefined,
      categoryId: filters.categoryId || undefined,
      from: filters.from || undefined,
      to: filters.to || undefined,
      page,
      limit: pageSize,
      sort: "-uploadedAt",
    }),
    [filters, page, pageSize]
  );

  const loadUploads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listUploads(queryPayload);
      setRows(res.data ?? []);
      setTotal(res.total ?? 0);
    } catch (err: any) {
      console.error(err);
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to load uploads",
      });
    } finally {
      setLoading(false);
    }
  }, [queryPayload, push]);

  useEffect(() => {
    loadUploads();
  }, [loadUploads]);

  const columns = useMemo(
    () => [
      {
        key: "module" as keyof ToolkitFile,
        header: "Module",
        render: (_value: unknown, row: ToolkitFile) => {
          const code = row.moduleCode ?? "";
          const name = row.moduleName ?? "";
          const composite = [code, name].filter(Boolean).join(" — ");
          return composite || row.module || "—";
        },
      },
      {
        key: "attachment" as keyof ToolkitFile,
        header: "File",
        render: (value: unknown, row: ToolkitFile) => {
          const attachment = value as ToolkitFile["attachment"] | undefined;
          const label = row.filename ?? attachment?.originalName ?? "—";
          const size = row.size ?? attachment?.size;
          const mime = row.mimetype ?? attachment?.mimeType;
          return (
            <div style={{ display: "grid" }}>
              <span style={{ fontWeight: 600 }}>{label}</span>
              <span style={{ color: "var(--muted)", fontSize: 12 }}>
                {mime ?? ""}
                {mime ? " • " : ""}
                {typeof size === "number" ? formatSize(size) : ""}
              </span>
            </div>
          );
        },
      },
      {
        key: "version" as keyof ToolkitFile,
        header: "Version",
        render: (value: unknown) => (
          <span
            style={{
              padding: "2px 8px",
              borderRadius: 999,
              border: "1px solid var(--border)",
              fontSize: 12,
            }}
          >
            v{String(value ?? 1)}
          </span>
        ),
      },
      {
        key: "categoryName" as keyof ToolkitFile,
        header: "Category",
        render: (value: unknown) => (value as string) || "—",
      },
      {
        key: "uploadedByName" as keyof ToolkitFile,
        header: "Uploaded By",
        render: (value: unknown) => (value as string) || "—",
      },
      {
        key: "uploadedAt" as keyof ToolkitFile,
        header: "Uploaded At",
        render: (value: unknown) =>
          value ? new Date(String(value)).toLocaleString() : "—",
      },
      {
        key: "_id" as keyof ToolkitFile,
        header: "Actions",
        render: (_value: unknown, row: ToolkitFile) => (
          <a
            className="btn"
            href={downloadFileUrl(row.moduleId ?? row.module, row._id)}
            target="_blank"
            rel="noreferrer"
          >
            Download
          </a>
        ),
      },
    ],
    []
  );

  const exportCsv = () => {
    if (!rows.length) {
      push({ kind: "info", message: "Nothing to export yet" });
      return;
    }

    try {
      const mapped = rows.map((row) => ({
        moduleCode: row.moduleCode ?? "",
        moduleName: row.moduleName ?? "",
        filename: row.filename ?? row.attachment?.originalName ?? "",
        version: row.version,
        category: row.categoryName ?? "",
        site: row.siteName ?? "",
        uploadedBy: row.uploadedByName ?? "",
        uploadedAt: row.uploadedAt ?? "",
        size: row.size ?? row.attachment?.size ?? 0,
        mimetype: row.mimetype ?? row.attachment?.mimeType ?? "",
      }));

      const csv = typeof toCSV === "function" ? toCSV(mapped) : buildCsv(mapped);
      const downloader = typeof downloadCSV === "function" ? downloadCSV : downloadBlob;
      downloader(csv, "toolkit_uploads.csv");
    } catch (err) {
      console.error(err);
      push({ kind: "error", message: "Failed to export CSV" });
    }
  };

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0, marginRight: "auto" }}>Toolkit Uploads</h2>
        <button className="btn" onClick={exportCsv}>
          Export CSV
        </button>
      </div>

      <div className="card" style={{ display: "grid", gap: 12 }}>
        <div
          style={{
            display: "grid",
            gap: 10,
            gridTemplateColumns: "1fr 200px 200px 160px 160px",
          }}
        >
          <SearchBar
            placeholder="Search filename, module…"
            defaultQuery={filters.q}
            onSearch={(term) => {
              setPage(1);
              setFilters((prev) => ({ ...prev, q: term }));
            }}
          />

          <SelectSite
            value={filters.siteId}
            onChange={(value) => {
              setPage(1);
              setFilters((prev) => ({ ...prev, siteId: value }));
            }}
            options={sites}
            placeholder="All sites"
          />

          <select
            className="input"
            value={filters.categoryId || ""}
            onChange={(e) => {
              setPage(1);
              setFilters((prev) => ({
                ...prev,
                categoryId: e.target.value || undefined,
              }));
            }}
          >
            <option value="">All categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <input
            className="input"
            type="date"
            value={filters.from || ""}
            onChange={(e) => {
              setPage(1);
              setFilters((prev) => ({ ...prev, from: e.target.value || "" }));
            }}
          />

          <input
            className="input"
            type="date"
            value={filters.to || ""}
            onChange={(e) => {
              setPage(1);
              setFilters((prev) => ({ ...prev, to: e.target.value || "" }));
            }}
          />
        </div>
      </div>

      <div className="card">
        <DataTable<ToolkitFile>
          columns={columns as any}
          data={rows}
          loading={loading}
          emptyView={<EmptyState title="No uploads found" description="Try adjusting your filters." />}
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

function formatSize(bytes: number) {
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}

function buildCsv(rows: Array<Record<string, unknown>>): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const lines = rows.map((row) =>
    headers
      .map((key) => {
        const raw = row[key];
        const cell = raw == null ? "" : String(raw);
        const escaped = cell.replaceAll('"', '""');
        return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
      })
      .join(",")
  );
  return [headers.join(","), ...lines].join("\n");
}

function downloadBlob(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
