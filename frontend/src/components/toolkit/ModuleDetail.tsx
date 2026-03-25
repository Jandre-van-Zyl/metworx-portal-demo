// frontend/src/components/toolkit/ModuleDetail.tsx
import type { ToolkitModule } from "../../types/toolkit";

type Props = {
  module: ToolkitModule;
};

export default function ModuleDetail({ module }: Props) {
  return (
    <div
      style={{
        display: "grid",
        gap: 12,
        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      }}
    >
      <Field label="Code" value={module.code || "—"} />
      <Field label="Name" value={module.name || "—"} />
      <Field label="Type" value={module.type || "—"} />
      <Field
        label="Category"
        value={(module as any).documentCategoryName || "—"}
      />
      <Field label="Site" value={(module as any).siteName || "—"} />
      <Field
        label="Keywords"
        value={module.keywords?.length ? module.keywords.join(", ") : "—"}
      />
      <Field
        label="Created"
        value={
          module.createdAt
            ? new Date(module.createdAt).toLocaleString()
            : "—"
        }
      />
      <Field
        label="Updated"
        value={
          module.updatedAt
            ? new Date(module.updatedAt).toLocaleString()
            : "—"
        }
      />

      <div style={{ gridColumn: "1 / -1" }}>
        <div
          style={{
            fontSize: 12,
            color: "var(--muted)",
            marginBottom: 6,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: 0.4,
          }}
        >
          Description
        </div>
        <div
          style={{
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: 12,
            background: "var(--panel)",
            minHeight: 56,
            whiteSpace: "pre-wrap",
          }}
        >
          {module.description || "—"}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div
        style={{
          fontSize: 12,
          color: "var(--muted)",
          marginBottom: 6,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: 0.4,
        }}
      >
        {label}
      </div>
      <div
        style={{
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: "8px 10px",
          background: "var(--panel)",
        }}
      >
        {value}
      </div>
    </div>
  );
}
