// frontend/src/components/library/ItemForm.tsx
import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { createLibraryItem, getLibraryItem, updateLibraryItem } from "../../api/library.api";
import type { LibraryItem, LibraryPayload } from "../../types/library";
import EmptyState from "../common/EmptyState";

export default function ItemForm() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [form, setForm] = useState<Partial<LibraryItem>>({
    itemNumber: "",
    title: "",
    description: "",
    author: "",
    publicationDate: "",
    price: undefined,
    notes: "",
  });
  const [loading, setLoading] = useState(false);

  const isEdit = Boolean(id);

  useEffect(() => {
    if (!isEdit || !id) return;
    setLoading(true);
    getLibraryItem(id)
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
    if (!form.title?.trim()) {
      alert("Title is required");
      return;
    }

    setLoading(true);
    try {
      const payload: LibraryPayload = {
        itemNumber: form.itemNumber?.trim() || undefined,
        title: form.title.trim(),
        description: form.description?.trim() || undefined,
        author: form.author?.trim() || undefined,
        publicationDate: form.publicationDate || undefined,
        price: form.price != null ? Number(form.price) : undefined,
        notes: (form as any).notes?.trim() || undefined,
        categoryId: form.categoryId || "default-category-id", // TODO: Add category selection
        siteId: form.siteId || "default-site-id", // TODO: Add site selection
      };

      if (isEdit && id) {
        await updateLibraryItem(id, payload);
        alert("Library item updated successfully");
      } else {
        await createLibraryItem(payload);
        alert("Library item created successfully");
      }

      navigate("/library");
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
      <h2>{isEdit ? "Edit Library Item" : "New Library Item"}</h2>
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 12 }}>
        <label>
          <div>Item Number</div>
          <input
            className="input"
            name="itemNumber"
            value={form.itemNumber ?? ""}
            onChange={handleChange}
          />
        </label>
        <label>
          <div>Title *</div>
          <input
            className="input"
            name="title"
            value={form.title ?? ""}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          <div>Author</div>
          <input
            className="input"
            name="author"
            value={form.author ?? ""}
            onChange={handleChange}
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
          <div>Publication Date</div>
          <input
            className="input"
            type="date"
            name="publicationDate"
            value={form.publicationDate ?? ""}
            onChange={handleChange}
          />
        </label>
        <label>
          <div>Price</div>
          <input
            className="input"
            type="number"
            step="0.01"
            name="price"
            value={form.price ?? ""}
            onChange={handleChange}
          />
        </label>
        <label>
          <div>Notes</div>
          <textarea
            className="input"
            name="notes"
            value={(form as any).notes ?? ""}
            onChange={handleChange}
          />
        </label>

        <button className="btn" type="submit" disabled={loading}>
          {loading ? "Saving…" : "Save Item"}
        </button>
      </form>
    </section>
  );
}
