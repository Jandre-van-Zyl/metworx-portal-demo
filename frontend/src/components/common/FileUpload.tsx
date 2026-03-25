// frontend/src/components/common/FileUpload.tsx
import { useCallback, useRef, useState } from "react";

type Props = {
  onFilesSelected: (files: File[]) => void;
  multiple?: boolean;
  accept?: string;
  disabled?: boolean;
  label?: string;
};

export default function FileUpload({
  onFilesSelected,
  multiple = true,
  accept,
  disabled = false,
  label = "Upload files",
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const openPicker = useCallback(() => {
    if (disabled) return;
    inputRef.current?.click();
  }, [disabled]);

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      if (!event.target.files) return;
      const files = Array.from(event.target.files);
      if (!files.length) return;
      onFilesSelected(files);
      // reset so picking the same file again still fires change event
      event.target.value = "";
    },
    [onFilesSelected]
  );

  const handleDrop = useCallback(
    (event: React.DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      event.stopPropagation();
      setIsDragging(false);
      if (disabled) return;
      const files = Array.from(event.dataTransfer?.files ?? []);
      if (files.length) onFilesSelected(files);
    },
    [disabled, onFilesSelected]
  );

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPicker();
      }
    },
    [disabled, openPicker]
  );

  return (
    <div style={{ display: "inline-block" }}>
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        onChange={handleInputChange}
        disabled={disabled}
        style={{ display: "none" }}
      />

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        onClick={openPicker}
        onKeyDown={handleKeyDown}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        style={{
          padding: "10px 14px",
          borderRadius: 8,
          border: `1px dashed ${isDragging ? "var(--accent)" : "var(--border)"}`,
          background: isDragging ? "rgba(34, 197, 94, 0.1)" : "var(--panel)",
          color: disabled ? "var(--muted)" : "var(--text)",
          cursor: disabled ? "not-allowed" : "pointer",
          userSelect: "none",
          transition: "border-color 0.2s ease, background 0.2s ease",
        }}
        title={disabled ? "Uploading disabled" : "Click or drop files"}
      >
        {label}
      </div>
    </div>
  );
}
