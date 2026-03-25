import { useEffect, useMemo, useState } from "react";
import { CategoriesAPI } from "../../api/categories.api";
import type { Category, CategoryPayload, CategoryType } from "../../types/common";
import CategoryTable from "../../components/categories/CategoryTable";
import CategoryForm from "../../components/categories/CategoryForm";
import { useToast } from "../../providers/ToastProvider";

type Mode = "list" | "create" | "edit";

const TYPES: (CategoryType | "")[] = [
  "",
  "toolkit",
  "library",
  "asset",
  "reimbursives",
  "other",
];

export default function CategoriesPage() {
  const { push } = useToast();

  const [mode, setMode] = useState<Mode>("list");
  const [editing, setEditing] = useState<Category | null>(null);

  const [q, setQ] = useState("" );
  const [type, setType] = useState<CategoryType | "">("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [rows, setRows] = useState<Category[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const params = useMemo(
    () => ({ q: q || undefined, type: type || undefined, page, pageSize }),
    [q, type, page, pageSize]
  );

  const load = async () => {
    setLoading(true);
    try {
      const res = await CategoriesAPI.list(params);
      setRows(res.data);
      setTotal(res.total);
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to load categories",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const handleCreate = async (payload: CategoryPayload) => {
    setSubmitting(true);
    try {
      await CategoriesAPI.create(payload);
      push({ kind: "success", message: "Category created" });
      setMode("list");
      await load();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to create category",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (payload: CategoryPayload) => {
    if (!editing) return;
    setSubmitting(true);
    try {
      await CategoriesAPI.update(editing._id, payload);
      push({ kind: "success", message: "Category updated" });
      setEditing(null);
      setMode("list");
      await load();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to update category",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this category? If it is in use, inactivate instead.")) return;
    try {
      await CategoriesAPI.remove(id);
      push({ kind: "success", message: "Category deleted" });
      await load();
    } catch (err: any) {
      push({
        kind: "error",
        message:
          err?.response?.data?.message || "Delete failed (category might be in use).",
      });
    }
  };

  const handleToggle = async (id: string, active: boolean) => {
    try {
      await CategoriesAPI.toggle(id, active);
      await load();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to update status",
      });
    }
  };

  const resetForm = () => {
    setMode("list");
    setEditing(null);
    setSubmitting(false);
  };

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "grid", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <h2 style={{ margin: 0 }}>Category Management</h2>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
            {mode === "list" && (
              <button className="btn" onClick={() => setMode("create")}>
                New Category
              </button>
            )}
            {mode !== "list" && (
              <button className="btn" onClick={resetForm}>
                Cancel
              </button>
            )}
          </div>
        </div>

        {mode === "list" && (
          <div
            style={{
              display: "grid",
              gap: 8,
              gridTemplateColumns: "1fr 220px",
            }}
          >
            <input
              className="input"
              placeholder="Search name/description…"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <select
              className="input"
              value={type}
              onChange={(e) => {
                setType(e.target.value as CategoryType | "");
                setPage(1);
              }}
            >
              {TYPES.map((t) => (
                <option key={t || "all"} value={t}>
                  {t ? t[0].toUpperCase() + t.slice(1) : "All Types"}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {mode !== "list" && (
        <div className="card" style={{ maxWidth: 720 }}>
          <h3 style={{ marginTop: 0 }}>
            {mode === "create" ? "New Category" : "Edit Category"}
          </h3>
          <CategoryForm
            initial={
              mode === "edit"
                ? {
                    type: editing?.type ?? "toolkit",
                    name: editing?.name ?? "",
                    description: editing?.description,
                    active: editing?.active,
                  }
                : {
                    type: (type || "toolkit") as CategoryType,
                    name: "",
                    description: "",
                    active: true,
                  }
            }
            submitting={submitting}
            onSubmit={mode === "create" ? handleCreate : handleUpdate}
          />
        </div>
      )}

      {mode === "list" && (
        <div className="card">
          <CategoryTable
            data={rows}
            loading={loading}
            page={page}
            pageSize={pageSize}
            total={total}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            onEdit={(row) => {
              setEditing(row);
              setMode("edit");
            }}
            onDelete={handleDelete}
            onToggleActive={handleToggle}
          />
        </div>
      )}
    </section>
  );
}
