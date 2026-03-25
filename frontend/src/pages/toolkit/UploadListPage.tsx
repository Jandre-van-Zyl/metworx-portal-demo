// frontend/src/pages/toolkit/UploadListPage.tsx
import { useCallback, useEffect, useMemo, useState } from "react";

import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import SearchBar from "../../components/common/SearchBar";

import { listUploads, downloadFileUrl } from "../../api/toolkit.api";
import usePagination from "../../hooks/usePagination";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import type { ToolkitFile } from "../../types/toolkit";

export default function UploadListPage() {
  useDocumentTitle("Toolkit Uploads");
  const { page, pageSize, setPage, setPageSize } = usePagination({
    initialPage: 1,
    initialPageSize: 10,
  });

  const [rows, setRows] = useState<ToolkitFile[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchUploads = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listUploads({
        q: searchTerm || undefined,
        page,
        limit: pageSize,
        sort: "-uploadedAt",
      });
      setRows(response.data ?? []);
      setTotal(response.total ?? (response.data?.length ?? 0));
    } catch (err: any) {
      console.error(err);
      setError(err?.response?.data?.message || err?.message || "Failed to load uploads");
    } finally {
      setLoading(false);
    }
  }, [searchTerm, page, pageSize]);

  useEffect(() => {
    fetchUploads();
  }, [fetchUploads]);

  const columns = useMemo(
    () => [
      {
        key: "filename" as keyof ToolkitFile,
        header: "File Name",
        render: (_value: unknown, row: ToolkitFile) =>
          row.filename ?? row.attachment?.originalName ?? "—",
      },
      {
        key: "module" as keyof ToolkitFile,
        header: "Module",
        render: (_value: unknown, row: ToolkitFile) =>
          [row.moduleCode, row.moduleName]
            .filter(Boolean)
            .join(" — ") || row.module || "—",
      },
      {
        key: "uploadedByName" as keyof ToolkitFile,
        header: "Uploaded By",
        render: (value: unknown) => (value as string) || "—",
      },
      {
        key: "uploadedAt" as keyof ToolkitFile,
        header: "Uploaded",
        render: (value: unknown) =>
          value ? new Date(String(value)).toLocaleString() : "—",
      },
      {
        key: "_id" as keyof ToolkitFile,
        header: "Download",
        render: (_: unknown, row: ToolkitFile) => {
          const moduleId = row.moduleId ?? row.module;
          if (!moduleId) return <span style={{ color: "var(--muted)" }}>Unavailable</span>;
          const url = downloadFileUrl(moduleId, row._id);
          return (
            <a className="btn" href={url} target="_blank" rel="noreferrer">
              Download
            </a>
          );
        },
      },
    ],
    []
  );

  if (error) {
    return (
      <EmptyState
        title="Error loading uploads"
        description={error}
        action={(
          <button className="btn" onClick={() => fetchUploads()}>
            Retry
          </button>
        )}
      />
    );
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0, marginRight: "auto" }}>Toolkit Uploads</h2>
        <span style={{ color: "var(--muted)" }} aria-live="polite">
          Total: {total}
        </span>
      </div>

      <div className="card" style={{ display: "grid", gap: 12 }}>
        <SearchBar
          placeholder="Search by file name, module, or uploader…"
          defaultQuery={searchTerm}
          onSearch={(term) => {
            setPage(1);
            setSearchTerm(term);
          }}
        />
      </div>

      <div className="card">
        <DataTable<ToolkitFile>
          columns={columns as any}
          data={rows}
          loading={loading}
          emptyView={
            <EmptyState
              title="No uploads"
              description="No toolkit files have been uploaded yet."
            />
          }
          page={page}
          pageSize={pageSize}
          total={total}
          onPageChange={(nextPage) => setPage(nextPage)}
          onPageSizeChange={(size) => {
            setPage(1);
            setPageSize(size);
          }}
        />
      </div>
    </section>
  );
}
