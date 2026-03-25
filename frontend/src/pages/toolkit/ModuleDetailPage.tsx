// frontend/src/pages/toolkit/ModuleDetailPage.tsx
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import EmptyState from "../../components/common/EmptyState";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import FileUpload from "../../components/common/FileUpload";
import UploadList from "../../components/toolkit/UploadList";
import ModuleDetail from "../../components/toolkit/ModuleDetail";

import {
  deleteModuleFile,
  downloadFileUrl,
  getModule,
  listModuleUploads,
  uploadModuleFiles,
} from "../../api/toolkit.api";
import { useToast } from "../../providers/ToastProvider";
import type { ToolkitFile, ToolkitModule } from "../../types/toolkit";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function ModuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { push } = useToast();

  const [moduleData, setModuleData] = useState<ToolkitModule | null>(null);
  const [files, setFiles] = useState<ToolkitFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<ToolkitFile | null>(null);

  useDocumentTitle(
    moduleData ? `Toolkit · ${moduleData.code || moduleData.name}` : "Toolkit Module"
  );

  const fetchData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [moduleRes, uploadsRes] = await Promise.all([
        getModule(id),
        listModuleUploads(id),
      ]);
      setModuleData(moduleRes ?? null);
      setFiles(uploadsRes?.data ?? []);
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to load module",
      });
      navigate("/toolkit", { replace: true });
    } finally {
      setLoading(false);
    }
  }, [id, navigate, push]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUpload = async (incoming: File[]) => {
    if (!id || !incoming.length) return;
    try {
      setUploading(true);
      await uploadModuleFiles({ moduleId: id, files: incoming });
      push({ kind: "success", message: "File uploaded" });
      await fetchData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Upload failed",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!id || !confirmDelete) return;
    try {
      await deleteModuleFile({ moduleId: id, fileId: confirmDelete._id });
      push({ kind: "success", message: "File deleted" });
      await fetchData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to delete file",
      });
    } finally {
      setConfirmDelete(null);
    }
  };

  const handleDownload = (file: ToolkitFile) => {
    if (!id) return;
    const url = downloadFileUrl(id, file._id);
    window.open(url, "_blank", "noopener");
  };

  if (!id) {
    return (
      <EmptyState
        title="Module not found"
        description="The requested module could not be identified."
        action={<Link className="btn" to="/toolkit">Back to list</Link>}
      />
    );
  }

  if (loading) {
    return (
      <section className="card">
        <div style={{ color: "var(--muted)" }}>Loading…</div>
      </section>
    );
  }

  if (!moduleData) {
    return (
      <EmptyState
        title="Module not found"
        description="This module may have been removed."
        action={<Link className="btn" to="/toolkit">Back to list</Link>}
      />
    );
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h2 style={{ margin: 0, marginRight: "auto" }}>
          {moduleData.code} — {moduleData.name}
        </h2>
        <Link className="btn" to="/toolkit">
          Back
        </Link>
        <Link className="btn" to={`/toolkit/${moduleData._id}/edit`}>
          Edit
        </Link>
      </div>

      <div className="card">
        <ModuleDetail module={moduleData} />
      </div>

      <div className="card" style={{ display: "grid", gap: 12 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <h3 style={{ margin: 0 }}>Files & Versions</h3>
          <FileUpload
            label={uploading ? "Uploading…" : "Upload file"}
            onFilesSelected={handleUpload}
            disabled={uploading}
          />
        </div>

        <UploadList
          files={files}
          onDownload={handleDownload}
          onDelete={(file) => setConfirmDelete(file)}
        />
      </div>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Delete file?"
        description="This will permanently remove the selected file version."
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={handleDeleteConfirmed}
      />
    </section>
  );
}
