import React from "react";

type Props = {
  title: string;
  description?: string;
  action?: React.ReactNode;
  /** Optional: an icon or emoji to show above the title */
  icon?: React.ReactNode;
};

export default function EmptyState({ title, description, action, icon }: Props) {
  return (
    <div
      role="status"
      style={{
        padding: 24,
        border: "1px dashed var(--border)",
        borderRadius: 12,
        textAlign: "center",
        color: "var(--muted)",
        backgroundColor: "rgba(15, 24, 41, 0.35)",
      }}
    >
      {icon && <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>}
      <div style={{ fontWeight: 600, color: "var(--text)" }}>{title}</div>
      {description && (
        <div style={{ marginTop: 6, fontSize: "0.9rem" }}>{description}</div>
      )}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}
