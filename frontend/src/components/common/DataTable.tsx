// frontend/src/components/common/DataTable.tsx
import React from "react";
import EmptyState from "./EmptyState";

type Column<T extends object> = {
  key: keyof T;
  header: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
};

type BaseProps<T extends object> = {
  columns: Column<T>[];
  data: T[];
  emptyView?: React.ReactNode;
  loading?: boolean;
};

type PaginationProps = {
  /** 1-based page index */
  page?: number;
  /** page size; `limit` kept for backward compatibility */
  pageSize?: number;
  limit?: number;
  /** total number of rows across all pages */
  total?: number;
  /** called with new 1-based page value */
  onPageChange?: (page: number) => void;
  /** called with new page size */
  onPageSizeChange?: (size: number) => void;
};

type Props<T extends object> = BaseProps<T> & PaginationProps;

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

export default function DataTable<T extends object>({
  columns,
  data,
  emptyView,
  loading = false,
  page,
  pageSize,
  limit,
  total,
  onPageChange,
  onPageSizeChange,
}: Props<T>) {
  const effectivePageSize = pageSize ?? limit;

  if (!data.length && !loading) {
    return (
      emptyView ?? (
        <EmptyState title="No data" description="There is nothing to show yet." />
      )
    );
  }

  const hasPagination =
    typeof page === "number" &&
    typeof effectivePageSize === "number" &&
    typeof total === "number" &&
    !!onPageChange;

  const totalPages =
    hasPagination && effectivePageSize! > 0
      ? Math.max(1, Math.ceil(total! / effectivePageSize!))
      : 1;

  const canPrev = hasPagination ? page! > 1 : false;
  const canNext = hasPagination ? page! < totalPages : false;

  return (
    <div style={{ overflowX: "auto" }}>
      <table className="table" style={{ width: "100%" }}>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={String(c.key)}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading && (
            <tr>
              <td colSpan={columns.length} style={{ textAlign: "center", padding: 16 }}>
                Loading...
              </td>
            </tr>
          )}
          {!loading &&
            data.map((row, idx) => {
              const maybeRecord = row as Record<string, unknown>;
              const rowKey =
                ("_id" in maybeRecord && maybeRecord._id) ||
                ("id" in maybeRecord && maybeRecord.id) ||
                idx;
              return (
                <tr key={String(rowKey)}>
                  {columns.map((c) => {
                    const value = (row as any)[c.key] as T[keyof T];
                    return (
                      <td key={String(c.key)}>
                        {c.render ? c.render(value, row) : (value as any)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
        </tbody>
      </table>

      {hasPagination && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: 8,
            marginTop: 8,
            fontSize: "0.9rem",
          }}
        >
          <button
            className="btn"
            disabled={!canPrev}
            onClick={() => canPrev && onPageChange!(page! - 1)}
          >
            Prev
          </button>
          <span style={{ color: "var(--muted)" }}>
            Page {page} of {totalPages} • {total} total
          </span>
          <button
            className="btn"
            disabled={!canNext}
            onClick={() => canNext && onPageChange!(page! + 1)}
          >
            Next
          </button>
          {onPageSizeChange && (
            <select
              className="input"
              value={effectivePageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{ width: "auto" }}
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
