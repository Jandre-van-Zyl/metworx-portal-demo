// frontend/src/pages/focus/FocusCreatePage.tsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import IntervieweeForm from "../../components/focus/IntervieweeForm";
import { createInterviewee } from "../../api/focus.api";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { useToast } from "../../providers/ToastProvider";
import type { CreateIntervieweeInput, UpdateIntervieweeInput } from "../../types/focus";

export default function FocusCreatePage() {
  useDocumentTitle("Create Interviewee");

  const navigate = useNavigate();
  const { push } = useToast();
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (payload: CreateIntervieweeInput | UpdateIntervieweeInput) => {
    setSaving(true);
    try {
      const created = await createInterviewee(payload as CreateIntervieweeInput);
      push({ kind: "success", message: "Interviewee created" });
      navigate(`/focus/${created._id}`);
    } catch (err: any) {
      const message =
        err?.response?.data?.message || err?.message || "Failed to create interviewee";
      push({ kind: "error", message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "grid", gap: 8 }}>
        <h2 style={{ margin: 0 }}>Create Interviewee</h2>
        <p style={{ color: "var(--muted)", margin: 0 }}>
          Fill in the details below. You can upload a profile photo after saving.
        </p>
      </div>

      <IntervieweeForm submitLabel="Create" loading={saving} onSubmit={handleSubmit} />
    </section>
  );
}
