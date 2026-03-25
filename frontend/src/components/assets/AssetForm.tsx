// frontend/src/components/assets/AssetForm.tsx
import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createAsset, getAsset, updateAsset } from "../../api/assets.api";
import type { AssetItem, AssetPayload } from "../../types/assets";
import EmptyState from "../common/EmptyState";

export default function AssetForm() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();

  const [form, setForm] = useState<Partial<AssetItem>>({
    assetNumber: "",
    name: "",
    description: "",
    assignedTo: "",
  });
  const [loading, setLoading] = useState(false);

  const isEdit = Boolean(id);

  useEffect(() => {
    if (!isEdit || !id) return;
    setLoading(true);
    getAsset(id)
      .then((data) => setForm(data))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name?.trim()) {
      alert("Name is required");
      return;
    }

    setLoading(true);
    try {
      const payload: AssetPayload = {
        assetNumber: form.assetNumber?.trim() || undefined,
        name: form.name.trim(),
        description: form.description?.trim() || undefined,
        assignedTo: form.assignedTo?.trim() || undefined,
        status: form.status,
      };

      if (isEdit && id) {
        await updateAsset(id, payload);
        alert("Asset updated successfully");
      } else {
        await createAsset(payload);
        alert("Asset created successfully");
      }
      navigate("/assets");
    } catch (err: any) {
      alert(err?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (loading && isEdit) {
    return <EmptyState title="Loading…" />;
  }

  return (
    <section className="card" style={{ maxWidth: 500 }}>
      <h2>{isEdit ? "Edit Asset" : "New Asset"}</h2>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <label>
          <div>Asset Number</div>
          <input
            className="input"
            name="assetNumber"
            value={form.assetNumber ?? ""}
            onChange={handleChange}
          />
        </label>
        <label>
          <div>Name *</div>
          <input
            className="input"
            name="name"
            value={form.name ?? ""}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          <div>Description</div>
          <textarea
            className="input"
            name="description"
            value={form.description ?? ""}
            onChange={handleChange}
          />
        </label>
        <label>
          <div>Assigned To</div>
          <input
            className="input"
            name="assignedTo"
            value={form.assignedTo ?? ""}
            onChange={handleChange}
          />
        </label>

        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save"}
        </button>
      </form>
    </section>
  );
}
