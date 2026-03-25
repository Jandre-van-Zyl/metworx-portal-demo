// frontend/src/components/categories/CategoryTable.tsx
import DataTable from "../common/DataTable";
import type { Category } from "../../types/common";

type Props = {
  data: Category[];
  page: number;
  pageSize: number;
  total: number;
  loading?: boolean;
  onPageChange: (p: number) => void;
  onPageSizeChange: (s: number) => void;
  onEdit: (row: Category) => void;
  onDelete: (id: string) => void;
  onToggleActive: (id: string, active: boolean) => void;
};

export default function CategoryTable({
  data,
  page,
  pageSize,
  total,
  loading = false,
  onPageChange,
  onPageSizeChange,
  onEdit,
  onDelete,
  onToggleActive,
}: Props) {
  return (
    <DataTable<Category>
      columns={[
        { key: "name", header: "Name" },
        { key: "type", header: "Type" },
        {
          key: "description",
          header: "Description",
          render: (val) => (
            <div style={{ color: "var(--muted)" }}>{val as string || "—"}</div>
          ),
        },
        {
          key: "active",
          header: "Active",
          render: (_: any, row) => (
            <label style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={!!row.active}
                onChange={(e) => onToggleActive(row._id, e.target.checked)}
              />
              <span>{row.active ? "Yes" : "No"}</span>
            </label>
          ),
        },
        {
          key: "actions" as any,
          header: "Actions",
          render: (_: any, row) => (
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" style={{ background: "#293241" }} onClick={() => onEdit(row)}>
                Edit
              </button>
              <button
                className="btn"
                style={{ background: "#7f1d1d", borderColor: "#991b1b" }}
                onClick={() => onDelete(row._id)}
              >
                Delete
              </button>
            </div>
          ),
        },
      ]}
      data={data}
      page={page}
      pageSize={pageSize}
      total={total}
      loading={loading}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
    />
  );
}
