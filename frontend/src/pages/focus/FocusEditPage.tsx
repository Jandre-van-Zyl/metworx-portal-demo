// frontend/src/pages/focus/FocusEditPage.tsx
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import IntervieweeForm from "../../components/focus/IntervieweeForm";
import { getInterviewee, updateInterviewee } from "../../api/focus.api";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { useToast } from "../../providers/ToastProvider";
import type { Interviewee, UpdateIntervieweeInput } from "../../types/focus";

export default function FocusEditPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [item, setItem] = useState<Interviewee | null>(null);

  useDocumentTitle(item ? `Edit Interviewee · ${item.firstName}` : "Edit Interviewee");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const data = await getInterviewee(id);
        if (!cancelled) setItem(data);
      } catch (err: any) {
        if (!cancelled) {
          push({
            kind: "error",
            message:
              err?.response?.data?.message || err?.message || "Failed to load interviewee",
          });
          navigate("/focus", { replace: true });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [id, navigate, push]);

  const handleSubmit = async (payload: UpdateIntervieweeInput) => {
    setSaving(true);
    try {
      const updated = await updateInterviewee(id, payload);
      push({ kind: "success", message: "Interviewee updated" });
      navigate(`/focus/${updated._id ?? id}`);
    } catch (err: any) {
      push({
        kind: "error",
        message:
          err?.response?.data?.message || err?.message || "Failed to update interviewee",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="card">
        <div style={{ color: "var(--muted)" }}>Loading…</div>
      </section>
    );
  }

  if (!item) {
    return (
      <section className="card">
        <div style={{ color: "var(--muted)" }}>Interviewee not found.</div>
        <div style={{ marginTop: 12 }}>
          <Link className="btn" to="/focus">
            Back to list
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Edit Interviewee</h2>
        <p style={{ color: "var(--muted)", margin: 0 }}>
          Update the details below. Use the profile page to manage the photo.
        </p>
      </div>

      <IntervieweeForm
        initial={item}
        submitLabel="Save Changes"
        loading={saving}
        onSubmit={handleSubmit}
      />
    </section>
  );
}
