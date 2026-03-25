// frontend/src/pages/focus/FocusDetailPage.tsx
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import FileUpload from "../../components/common/FileUpload";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import {
  getInterviewee,
  uploadIntervieweePhoto,
  deleteInterviewee,
  buildProfileReportUrl,
} from "../../api/focus.api";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { useToast } from "../../providers/ToastProvider";
import type { Interviewee } from "../../types/focus";

export default function FocusDetailPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { push } = useToast();

  const [item, setItem] = useState<Interviewee | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useDocumentTitle(item ? `Interviewee · ${displayName(item)}` : "Interviewee");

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

  const handlePhotoUpload = async (files: File[]) => {
    const file = files[0];
    if (!file) return;

    try {
      setUploading(true);
      const updated = await uploadIntervieweePhoto(id, file);
      setItem(updated);
      push({ kind: "success", message: "Photo updated" });
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || err?.message || "Failed to upload photo",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteInterviewee(id);
      push({ kind: "success", message: "Interviewee deleted" });
      navigate("/focus", { replace: true });
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || err?.message || "Failed to delete interviewee",
      });
    } finally {
      setConfirmOpen(false);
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

  const photoInitials = useMemo(() => {
    const first = item.firstName?.[0] ?? "?";
    const last = item.lastName?.[0] ?? "";
    return `${first}${last}`.toUpperCase();
  }, [item.firstName, item.lastName]);

  const name = displayName(item);

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div
        className="card"
        style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}
      >
        <div
          style={{
            width: 140,
            height: 140,
            borderRadius: 12,
            overflow: "hidden",
            background: "#0f172a",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#cbd5f5",
            fontWeight: 700,
            fontSize: 32,
            flexShrink: 0,
          }}
        >
          {item.photo?.url ? (
            <img
              src={item.photo.url}
              alt={name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            photoInitials
          )}
        </div>

        <div style={{ flex: 1, minWidth: 240, display: "grid", gap: 8 }}>
          <h2 style={{ margin: 0 }}>{name}</h2>
          <div style={{ color: "var(--muted)" }}>
            {item.jobDescription || "—"}
            {item.siteName ? ` • ${item.siteName}` : ""}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn" to={`/focus/${item._id}/edit`}>
              Edit
            </Link>
            <a className="btn" href={buildProfileReportUrl(item._id)} target="_blank" rel="noreferrer">
              Print Profile
            </a>
            <button
              className="btn"
              type="button"
              style={{ background: "#293241" }}
              onClick={() => setConfirmOpen(true)}
            >
              Delete
            </button>
          </div>
        </div>

        <div style={{ minWidth: 200 }}>
          <FileUpload
            label={uploading ? "Uploading…" : item.photo?.url ? "Replace Photo" : "Upload Photo"}
            onFilesSelected={handlePhotoUpload}
            disabled={uploading}
          />
        </div>
      </div>

      <Section title="Personal Info">
        <InfoGrid
          rows={[
            ["Preferred Name", item.preferredName || "—"],
            ["Initials", item.initials || "—"],
            ["Language", item.language || "—"],
            ["Job Description", item.jobDescription || "—"],
            [
              "Employment Date",
              item.employmentDate
                ? new Date(item.employmentDate).toLocaleDateString()
                : "—",
            ],
            [
              "Email",
              item.email ? (
                <a className="link" href={`mailto:${item.email}`}>
                  {item.email}
                </a>
              ) : (
                "—"
              ),
            ],
            ["Mobile", item.mobile || "—"],
          ]}
        />
      </Section>

      <Section title="Family & Children">
        <div style={{ marginTop: 10 }}>
          <strong>Family Members</strong>
          {item.familyMembers?.length ? (
            <ul style={{ marginTop: 6 }}>
              {item.familyMembers.map((member, index) => (
                <li key={index}>
                  {member.name || "Unnamed"}
                  {member.relationship ? ` (${member.relationship})` : ""}
                  {member.age ? ` — born ${member.age}` : ""}
                  {member.occupation ? ` — ${member.occupation}` : ""}
                </li>
              ))}
            </ul>
          ) : (
            <div style={{ color: "var(--muted)", marginTop: 4 }}>None</div>
          )}
        </div>
      </Section>

      <Section title="Education & Qualifications">
        {item.education?.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Qualification</th>
                <th>Institution</th>
                <th>Year Completed</th>
              </tr>
            </thead>
            <tbody>
              {item.education.map((edu, index) => (
                <tr key={index}>
                  <td>{edu.qualification}</td>
                  <td>{edu.institution || "—"}</td>
                  <td>{edu.yearCompleted || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ color: "var(--muted)" }}>None</div>
        )}
      </Section>

      <Section title="Physical Characteristics">
        <InfoGrid
          rows={[
            ["Height", item.physicalCharacteristics?.height || "—"],
            ["Build", item.physicalCharacteristics?.build || "—"],
            ["Distinguishing Features", item.physicalCharacteristics?.distinguishingFeatures?.join(", ") || "—"],
          ]}
        />
      </Section>

      <Section title="Interesting Facts">
        <ListOrDash list={item.facts} />
      </Section>

      <Section title="Observed Behaviours">
        <TagRow tags={item.behaviors?.map((behaviour) => behaviour.replaceAll("_", " ")) ?? []} />
      </Section>

      <Section title="Passions">
        <TagRow tags={item.passions ?? []} />
      </Section>

      <Section title="Employment History">
        {item.employmentHistory?.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Employer</th>
                <th>Role</th>
                <th>Period</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              {item.employmentHistory.map((role, index) => (
                <tr key={index}>
                  <td>{role.employer}</td>
                  <td>{role.position || "—"}</td>
                  <td>
                    {role.startDate
                      ? new Date(role.startDate).toLocaleDateString()
                      : "—"}
                    {" — "}
                    {role.endDate
                      ? new Date(role.endDate).toLocaleDateString()
                      : "Present"}
                  </td>
                  <td>{role.description || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div style={{ color: "var(--muted)" }}>None</div>
        )}
      </Section>

      <Section title="Interview">
        <InfoGrid
          rows={[
            [
              "Interviewed Date",
              item.interviewedDate
                ? new Date(item.interviewedDate).toLocaleDateString()
                : "—",
            ],
            [
              "Interviewed By",
              typeof item.interviewedBy === "string"
                ? item.interviewedBy
                : (item.interviewedBy as any)?.name || (item.interviewedBy as any)?._id || "—",
            ],
          ]}
        />
      </Section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete interviewee?"
        description="This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card" style={{ display: "grid", gap: 12 }}>
      <h3 style={{ margin: 0 }}>{title}</h3>
      {children}
    </div>
  );
}

function InfoGrid({ rows }: { rows: Array<[string, React.ReactNode]> }) {
  return (
    <div className="grid-3" style={{ gap: 12 }}>
      {rows.map(([label, value]) => (
        <InfoRow key={label} label={label} value={value} />
      ))}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <div style={{ color: "var(--muted)", fontSize: 12 }}>{label}</div>
      <div>{value}</div>
    </div>
  );
}

function ListOrDash({ list }: { list?: string[] }) {
  if (!list?.length) {
    return <div style={{ color: "var(--muted)" }}>—</div>;
  }
  return (
    <ul style={{ marginTop: 6 }}>
      {list.map((value, index) => (
        <li key={index}>{value}</li>
      ))}
    </ul>
  );
}

function TagRow({ tags }: { tags: string[] }) {
  if (!tags.length) {
    return <div style={{ color: "var(--muted)" }}>—</div>;
  }
  return (
    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
      {tags.map((tag, index) => (
        <span key={index} className="badge">
          {tag}
        </span>
      ))}
    </div>
  );
}

function displayName(interviewee: Interviewee): string {
  return (
    interviewee.preferredName?.trim() ||
    [interviewee.firstName, interviewee.lastName].filter(Boolean).join(" ") ||
    "Interviewee"
  );
}
