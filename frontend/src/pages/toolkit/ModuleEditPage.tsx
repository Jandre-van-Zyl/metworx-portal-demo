// frontend/src/pages/toolkit/ModuleEditPage.tsx
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import ModuleForm from "../../components/toolkit/ModuleForm";
import EmptyState from "../../components/common/EmptyState";
import { getModule, updateModule } from "../../api/toolkit.api";
import { useToast } from "../../providers/ToastProvider";
import type { ToolkitModule, ToolkitModuleInput } from "../../types/toolkit";
import useDocumentTitle from "../../hooks/useDocumentTitle";

export default function ModuleEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { push } = useToast();

  const [moduleData, setModuleData] = useState<ToolkitModule | null>(null);
  const [loading, setLoading] = useState(true);

  useDocumentTitle(
    moduleData ? `Edit · ${moduleData.code || moduleData.name}` : "Edit Module"
  );

  useEffect(() => {
    if (!id) return;
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const data = await getModule(id);
        if (!cancelled) setModuleData(data);
      } catch (err: any) {
        if (!cancelled) {
          push({
            kind: "error",
            message: err?.response?.data?.message || "Failed to load module",
          });
          navigate("/toolkit", { replace: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, navigate, push]);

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
        <h2 style={{ margin: 0, marginRight: "auto" }}>Edit Module</h2>
        <Link className="btn" to={`/toolkit/${id}`}>
          Cancel
        </Link>
      </div>

      <div className="card">
        <ModuleForm
          initial={moduleData}
          onSubmit={(payload: ToolkitModuleInput) => updateModule(id, payload)}
          onSuccess={(module) => {
            push({ kind: "success", message: "Module updated" });
            navigate(`/toolkit/${module._id}`);
          }}
        />
      </div>
    </section>
  );
}
