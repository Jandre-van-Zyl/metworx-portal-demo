// frontend/src/components/categories/CategoryForm.tsx
import { FormEvent, useEffect, useState } from "react";
import type { Category, CategoryType, UpsertCategoryPayload } from "../../types/common";

type Props = {
  initial?: Partial<Category>;
  submitting?: boolean;
  onSubmit: (payload: UpsertCategoryPayload) => Promise<void> | void;
};

const TYPES = [
  { value: "toolkit", label: "Toolkit" },
  { value: "library", label: "Library" },
  { value: "asset", label: "Asset" },
  { value: "reimbursives", label: "Reimbursives" },
  { value: "other", label: "Other" },
] as const;

export default function CategoryForm({ initial, submitting = false, onSubmit }: Props) {
  const [type, setType] = useState<string>(initial?.type ?? "");
  const [name, setName] = useState<string>(initial?.name ?? "");
  const [description, setDescription] = useState<string>(initial?.description ?? "");
  const [active, setActive] = useState<boolean>(initial?.active ?? true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initial) {
      setType(initial.type ?? "");
      setName(initial.name ?? "");
      setDescription(initial.description ?? "");
      setActive(initial.active ?? true);
    }
  }, [initial]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!type) {
      setError("Type is required.");
      return;
    }
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    const payload: UpsertCategoryPayload = {
      type: type as CategoryType,
      name: name.trim(),
      description: description.trim() || undefined,
      active,
    };

    await onSubmit(payload);
  };

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 12 }}>
      {error && (
        <div
          style={{
            padding: 10,
            borderRadius: 8,
            border: "1px solid #b33",
            background: "#2a1111",
            color: "#fbb",
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "1fr 2fr" }}>
        <label>
          <div style={{ marginBottom: 6 }}>Type *</div>
          <select
            className="input"
            value={type}
            onChange={(e) => setType(e.target.value)}
            required
            disabled={submitting}
          >
            <option value="">Select type</option>
            {TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          <div style={{ marginBottom: 6 }}>Name *</div>
          <input
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Training Manuals"
            required
            disabled={submitting}
          />
        </label>
      </div>

      <label>
        <div style={{ marginBottom: 6 }}>Description</div>
        <textarea
          className="input"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional"
          disabled={submitting}
        />
      </label>

      <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => setActive(e.target.checked)}
          disabled={submitting}
        />
        <span>Active</span>
      </label>

      <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
        <button className="btn" type="submit" disabled={submitting}>
          {submitting ? "Saving…" : "Save Category"}
        </button>
      </div>
    </form>
  );
}
