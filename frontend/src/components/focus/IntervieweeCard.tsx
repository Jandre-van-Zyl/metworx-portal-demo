// frontend/src/components/focus/IntervieweeCard.tsx
import { Link } from "react-router-dom";
import type { Interviewee } from "../../types/focus";

interface Props {
  item: Interviewee;
  onEdit?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export default function IntervieweeCard({ item, onEdit, onDelete }: Props) {
  const name =
    item.preferredName?.trim() ||
    [item.firstName, item.lastName].filter(Boolean).join(" ");

  const initials =
    (item.firstName?.[0] || "?").toUpperCase() +
    (item.lastName?.[0]?.toUpperCase() || "");

  return (
    <article
      className="card"
      style={{
        display: "grid",
        gridTemplateColumns: "88px 1fr",
        gap: 12,
        alignItems: "center",
      }}
    >
      <div
        style={{
          width: 88,
          height: 88,
          borderRadius: 12,
          overflow: "hidden",
          background: "#0f172a",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#cbd5f5",
          fontWeight: 600,
          fontSize: 24,
        }}
      >
        {item.photo?.url ? (
          <img
            src={item.photo.url}
            alt={name}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          initials
        )}
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
          <Link to={`/focus/${item._id}`} className="link" style={{ fontWeight: 600 }}>
            {name || "Unnamed"}
          </Link>
          {item.siteName && (
            <span className="badge" title="Site">
              {item.siteName}
            </span>
          )}
        </div>

        <div style={{ color: "var(--muted)", fontSize: 14 }}>
          {item.jobDescription || "Role not specified"}
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 16,
            color: "var(--muted)",
            fontSize: 13,
          }}
        >
          <span>
            📞 {item.mobile || "Not provided"}
          </span>
          <span>
            ✉️{" "}
            {item.email ? (
              <a className="link" href={`mailto:${item.email}`}>
                {item.email}
              </a>
            ) : (
              "Not provided"
            )}
          </span>
          {item.updatedAt && (
            <span title={new Date(item.updatedAt).toLocaleString()}>
              Last updated: {new Date(item.updatedAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Link className="btn" to={`/focus/${item._id}`}>
            View
          </Link>
          {onEdit && (
            <button className="btn" type="button" onClick={() => onEdit(item._id)}>
              Edit
            </button>
          )}
          {onDelete && (
            <button
              className="btn"
              type="button"
              style={{ background: "#293241" }}
              onClick={() => onDelete(item._id)}
            >
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
