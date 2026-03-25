// frontend/src/utils/csv.ts

export type CsvRow = Record<string, unknown>;

export interface CsvOptions {
  filename?: string;
  headers?: string[];
}

export function toCSV(rows: CsvRow[], headers?: string[]): string {
  if (!rows.length) {
    return "";
  }

  const keys = headers?.length ? headers : Object.keys(rows[0]);
  const lines = rows.map((row) =>
    keys
      .map((key) => formatCsvCell(row[key]))
      .join(",")
  );

  return [keys.join(","), ...lines].join("\n");
}

export function downloadCSV(csv: string, filename = "export.csv") {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function formatCsvCell(value: unknown): string {
  if (value == null) return "";
  const stringified = String(value).replaceAll('"', '""');
  return /[",\n]/.test(stringified) ? `"${stringified}"` : stringified;
}
