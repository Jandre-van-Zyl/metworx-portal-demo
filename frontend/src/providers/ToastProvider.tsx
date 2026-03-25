import { createContext, useCallback, useContext, useMemo, useState } from "react";

type ToastKind = "success" | "error" | "info";
export type Toast = { id: number; kind: ToastKind; message: string; ttl?: number };

type Ctx = {
  toasts: Toast[];
  push: (t: Omit<Toast, "id">) => void;
  remove: (id: number) => void;
};

const ToastCtx = createContext<Ctx | null>(null);

export default function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const push = useCallback(
    (t: Omit<Toast, "id">) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, ttl: 4000, ...t }]);
      const ttl = t.ttl ?? 4000;
      if (ttl > 0) setTimeout(() => remove(id), ttl);
    },
    [remove]
  );

  const value = useMemo(() => ({ toasts, push, remove }), [toasts, push, remove]);

  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div
        style={{
          position: "fixed",
          right: 16,
          bottom: 16,
          display: "grid",
          gap: 8,
          zIndex: 9999,
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`toast toast-${t.kind}`}
            onClick={() => remove(t.id)}
            style={{
              cursor: "pointer",
              padding: "10px 12px",
              borderRadius: 8,
              minWidth: 240,
              color: "white",
              boxShadow: "0 8px 24px rgba(0,0,0,.25)",
              background:
                t.kind === "success"
                  ? "#16a34a"
                  : t.kind === "error"
                  ? "#dc2626"
                  : "#2563eb",
            }}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastCtx);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
