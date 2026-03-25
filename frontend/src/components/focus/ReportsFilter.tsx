// frontend/src/components/focus/ReportsFilter.tsx
import { useMemo } from "react";
import SelectSite from "../common/SelectSite";
import {
  buildBirthdayReportUrl,
  buildPhotoReportUrl,
} from "../../api/focus.api";
import type { PhotoOrientation } from "../../types/focus";
import type { Site } from "../../types/sites";

type CommonProps = {
  siteId?: string;
  siteOptions: Site[];
  onChangeSite: (value?: string) => void;
  loading?: boolean;
};

type BirthdayProps = CommonProps & {
  mode: "birthday";
  month: number;
  onChangeMonth: (month: number) => void;
};

type PhotoProps = CommonProps & {
  mode: "photo";
  orientation: PhotoOrientation;
  onChangeOrientation: (orientation: PhotoOrientation) => void;
};

type Props = BirthdayProps | PhotoProps;

export default function ReportsFilter(props: Props) {
  const { siteId, siteOptions, onChangeSite, loading } = props;

  const months = useMemo(
    () => [
      { value: 1, label: "January" },
      { value: 2, label: "February" },
      { value: 3, label: "March" },
      { value: 4, label: "April" },
      { value: 5, label: "May" },
      { value: 6, label: "June" },
      { value: 7, label: "July" },
      { value: 8, label: "August" },
      { value: 9, label: "September" },
      { value: 10, label: "October" },
      { value: 11, label: "November" },
      { value: 12, label: "December" },
    ],
    []
  );

  const printUrl =
    props.mode === "birthday"
      ? buildBirthdayReportUrl({ siteId, month: props.month })
      : buildPhotoReportUrl({ siteId, orientation: props.orientation });

  return (
    <div className="card" style={{ display: "grid", gap: 12 }}>
      <header style={{ fontWeight: 600 }}>
        {props.mode === "birthday" ? "Birthday Report" : "Photo Report"}
      </header>

      <div className="grid-3" style={{ gap: 12 }}>
        <label style={{ display: "grid", gap: 4 }}>
          <span>Site</span>
          <SelectSite
            value={siteId ?? ""}
            onChange={onChangeSite}
            options={siteOptions}
            placeholder="All sites"
            disabled={loading}
          />
        </label>

        {props.mode === "birthday" ? (
          <label style={{ display: "grid", gap: 4 }}>
            <span>Month</span>
            <select
              className="input"
              value={props.month}
              onChange={(event) => props.onChangeMonth(Number(event.target.value))}
              disabled={loading}
            >
              {months.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label style={{ display: "grid", gap: 4 }}>
            <span>Orientation</span>
            <select
              className="input"
              value={props.orientation}
              onChange={(event) =>
                props.onChangeOrientation(event.target.value as PhotoOrientation)
              }
              disabled={loading}
            >
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </label>
        )}

        <div
          style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end" }}
        >
          <a
            className="btn"
            href={printUrl}
            target="_blank"
            rel="noreferrer"
            aria-disabled={loading ? "true" : undefined}
            style={loading ? { pointerEvents: "none", opacity: 0.6 } : undefined}
          >
            Open Print View
          </a>
        </div>
      </div>

      <p style={{ color: "var(--muted)", fontSize: 13, margin: 0 }}>
        • Use the print view to generate branded A4 outputs. For individual profiles,
        open the interviewee detail and use the “Print Profile” action.
      </p>
    </div>
  );
}
