// frontend/src/components/library/ItemDetail.tsx
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useToast } from "../../providers/ToastProvider";
import { LibraryAPI } from "../../api/library.api";
import type { LibraryItem, LibraryCheckoutPayload } from "../../types/library";
import EmptyState from "../common/EmptyState";

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { push } = useToast();

  const [item, setItem] = useState<LibraryItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const data = await LibraryAPI.get(id);
        setItem(data);
      } catch (err: any) {
        push({
          kind: "error",
          message: err?.response?.data?.message || "Failed to load item",
        });
      } finally {
        setLoading(false);
      }
    })();
  }, [id, push]);

  const remove = async () => {
    if (!id) return;
    if (!window.confirm("Delete this library item? This cannot be undone.")) return;
    try {
      await LibraryAPI.remove(id);
      push({ kind: "success", message: "Item deleted" });
      navigate("/library");
    } catch (err: any) {
      push({ kind: "error", message: err?.message || "Delete failed" });
    }
  };

  const checkout = async () => {
    if (!id || !item) return;
    const borrowerId = window.prompt("Borrower user ID?");
    const dueDate = window.prompt("Due date (YYYY-MM-DD)?") || "";
    if (!borrowerId) return;

    const payload: LibraryCheckoutPayload = {
      borrowerId,
      siteId: item.siteId,
      dueDate: dueDate || undefined,
    };

    try {
      await LibraryAPI.checkout(id, payload);
      push({ kind: "success", message: "Item checked out" });
      const data = await LibraryAPI.get(id);
      setItem(data);
    } catch (err: any) {
      push({ kind: "error", message: err?.message || "Checkout failed" });
    }
  };

  const returnItem = async () => {
    if (!id) return;
    const conditionNotes = window.prompt("Condition/return notes?") || "";
    try {
      await LibraryAPI.returnItem(id, { conditionNotes });
      push({ kind: "success", message: "Item returned" });
      const data = await LibraryAPI.get(id);
      setItem(data);
    } catch (err: any) {
      push({ kind: "error", message: err?.message || "Return failed" });
    }
  };

  if (loading) {
    return <EmptyState title="Loading…" description="Fetching library item details…" />;
  }

  if (!item) {
    return (
      <EmptyState
        title="Item not found"
        description="This item may have been deleted."
        action={
          <Link to="/library" className="btn">
            Back to Library
          </Link>
        }
      />
    );
  }

  return (
    <section className="card" style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0 }}>
          {item.title}{" "}
          <span style={{ color: "var(--muted)", fontWeight: 400 }}>
            {item.itemNumber ? `• #${item.itemNumber}` : ""}
          </span>
        </h2>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button className="btn" style={{ background: "#293241" }} onClick={() => navigate(`/library/${item._id}/edit`)}>
            Edit
          </button>
          <button className="btn" style={{ background: "#7f1d1d", borderColor: "#991b1b" }} onClick={remove}>
            Delete
          </button>
          {item.status !== "checked_out" ? (
            <button className="btn" onClick={checkout}>
              Check-out
            </button>
          ) : (
            <button className="btn" onClick={returnItem}>
              Return
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <RowGrid>
          <Field label="Description" value={item.description} />
        </RowGrid>

        <RowGrid>
          <Field label="Author" value={item.author} />
          <Field label="Status" value={item.status} />
          <Field label="Notes" value={item.notes} />
        </RowGrid>

        <RowGrid>
          <Field label="Publication Date" value={fmt(item.publicationDate)} />
          <Field label="Price" value={item.price != null ? `R${Number(item.price).toFixed(2)}` : undefined} />
          <Field label="Borrower" value={item.inCareOf} />
        </RowGrid>
      </div>

      <div>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>History</div>
        {!item.history?.length ? (
          <div style={{ color: "var(--muted)" }}>No history</div>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {item.history!.map((h, i) => (
              <li key={i}>
                <span style={{ fontWeight: 600 }}>{h.action}</span> by {h.actorId} on {fmt(h.at)}
                {h.notes ? ` • ${h.notes}` : ""}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function RowGrid({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
      {children}
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <div style={{ color: "var(--muted)", fontSize: 12 }}>{label}</div>
      <div>{value ?? "—"}</div>
    </div>
  );
}

function fmt(value?: string | null) {
  if (!value) return undefined;
  try {
    return new Date(value).toLocaleDateString();
  } catch {
    return value;
  }
}
