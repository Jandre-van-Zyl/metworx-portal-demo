// frontend/src/pages/toolkit/ModuleFormPage.tsx
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ModuleForm from "../../components/toolkit/ModuleForm";
import { getModule } from "../../api/toolkit.api";
import type { ToolkitModule } from "../../types/toolkit";
import EmptyState from "../../components/common/EmptyState";
import { useToast } from "../../providers/ToastProvider";

export default function ModuleFormPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { push } = useToast();

  const isEdit = Boolean(id);
  const [initial, setInitial] = useState<ToolkitModule | undefined>();
  const [loading, setLoading] = useState<boolean>(isEdit);

  useEffect(() => {
    if (!isEdit || !id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const data = await getModule(id);
        if (!cancelled) setInitial(data);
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
  }, [id, isEdit, navigate, push]);

  if (loading) {
    return (
      <section className="card">
        <div style={{ color: "var(--muted)" }}>Loading…</div>
      </section>
    );
  }

  if (isEdit && !initial) {
    return (
      <section className="card">
        <EmptyState
          title="Module not found"
          description="This toolkit module may have been removed."
          action={<Link className="btn" to="/toolkit">Back to Modules</Link>}
        />
      </section>
    );
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <h2 style={{ margin: 0, marginRight: "auto" }}>
          {isEdit ? "Edit Module" : "Create Module"}
        </h2>
        <Link className="btn" to={isEdit && id ? `/toolkit/${id}` : "/toolkit"}>
          Cancel
        </Link>
      </div>

      <div className="card">
        <ModuleForm
          initial={initial ?? null}
          onSuccess={(module) => {
            push({
              kind: "success",
              message: isEdit ? "Module updated" : "Module created",
            });
            navigate(`/toolkit/${module._id}`);
          }}
        />
      </div>
    </section>
  );
}
