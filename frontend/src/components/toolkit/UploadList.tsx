// frontend/src/components/toolkit/UploadList.tsx
import DataTable from "../common/DataTable";
import EmptyState from "../common/EmptyState";
import type { ToolkitFile } from "../../types/toolkit";

type Props = {
  files: ToolkitFile[];
  onDownload: (file: ToolkitFile) => void;
  onDelete?: (file: ToolkitFile) => void;
};

export default function UploadList({ files, onDownload, onDelete }: Props) {
  if (!files?.length) {
    return (
      <EmptyState
        title="No files yet"
        description="Upload the first version to get started."
      />
    );
  }

  return (
    <DataTable<ToolkitFile>
      columns={[
        {
          key: "filename" as keyof ToolkitFile,
          header: "Filename",
          render: (_: unknown, row: ToolkitFile) => (
            <div style={{ display: "grid" }}>
              <span style={{ fontWeight: 600 }}>
                {row.filename ?? row.attachment?.originalName ?? "—"}
              </span>
              <span style={{ color: "var(--muted)", fontSize: 12 }}>
                {row.mimetype || row.attachment?.mimeType || "—"} • {formatSize(row.size ?? row.attachment?.size)}
              </span>
            </div>
          ),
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
          render: (_: unknown, row: ToolkitFile) => (
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" onClick={() => onDownload(row)}>
                Download
              </button>
              {onDelete && (
                <button
                  className="btn"
                  style={{ background: "#7f1d1d", borderColor: "#991b1b" }}
                  onClick={() => onDelete(row)}
                >
                  Delete
                </button>
              )}
            </div>
          ),
        },
      ]}
      data={files}
      emptyView={
        <EmptyState
          title="No files yet"
          description="Upload the first version to get started."
        />
      }
    />
  );
}

function formatSize(bytes?: number) {
  if (bytes == null) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  const gb = mb / 1024;
  return `${gb.toFixed(1)} GB`;
}
