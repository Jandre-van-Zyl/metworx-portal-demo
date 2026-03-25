import React, { ReactNode, useEffect, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  extras?: ReactNode;
};

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  extras,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmBtnRef = useRef<HTMLButtonElement>(null);

  // Open/close dialog programmatically
  useEffect(() => {
    if (!dialogRef.current) return;
    if (open && !dialogRef.current.open) {
      dialogRef.current.showModal();
      // Focus confirm button on open
      setTimeout(() => confirmBtnRef.current?.focus(), 0);
    }
    if (!open && dialogRef.current.open) dialogRef.current.close();
  }, [open]);

  // Close on ESC key manually for browsers without native <dialog> support
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && open) {
        e.preventDefault();
        onCancel();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onCancel]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      aria-describedby={description ? "confirm-dialog-description" : undefined}
      style={{
        border: "1px solid var(--border)",
        borderRadius: 12,
        background: "var(--panel)",
        color: "var(--text)",
        minWidth: 360,
        maxWidth: "90%",
        padding: 0,
      }}
      onClose={onCancel}
    >
      <div style={{ padding: 16, display: "grid", gap: 12 }}>
        <div
          id="confirm-dialog-title"
          style={{ fontWeight: 600, fontSize: "1.1rem" }}
        >
          {title}
        </div>

        {description && (
          <div
            id="confirm-dialog-description"
            style={{ color: "var(--muted)", fontSize: 14 }}
          >
            {description}
          </div>
        )}

        {extras && <div>{extras}</div>}

        <div style={{ display: "flex", gap: 8, justifyContent: "end" }}>
          <button
            className="btn"
            style={{ background: "#293241" }}
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button
            className="btn"
            ref={confirmBtnRef}
            onClick={onConfirm}
            autoFocus
          >
            {confirmText}
          </button>
        </div>
      </div>
    </dialog>
  );
}
