// frontend/src/pages/focus/FocusReportsPage.tsx
import { useEffect, useMemo, useState } from "react";

import ReportsFilter from "../../components/focus/ReportsFilter";
import EmptyState from "../../components/common/EmptyState";
import { listSites } from "../../api/sites.api";
import { reportBirthdays, reportPhotos } from "../../api/focus.api";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { useToast } from "../../providers/ToastProvider";
import type { BirthdayReportItem, PhotoOrientation, PhotoReportItem } from "../../types/focus";
import type { Site } from "../../types/sites";

export default function FocusReportsPage() {
  useDocumentTitle("Focus Reports");

  const { push } = useToast();
  const [mode, setMode] = useState<"birthday" | "photo">("birthday");

  const [siteOptions, setSiteOptions] = useState<Site[]>([]);
  const [siteId, setSiteId] = useState<string | undefined>(undefined);
  const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
  const [orientation, setOrientation] = useState<PhotoOrientation>("portrait");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [birthdayResults, setBirthdayResults] = useState<BirthdayReportItem[]>([]);
  const [photoResults, setPhotoResults] = useState<PhotoReportItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await listSites({ active: true, limit: 200 });
        if (!cancelled) setSiteOptions(res.data ?? []);
      } catch (err) {
        console.warn("Failed to load sites", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        if (mode === "birthday") {
          const data = await reportBirthdays({
            siteId,
            month,
          });
          setBirthdayResults(data ?? []);
        } else {
          const data = await reportPhotos({
            siteId,
            orientation,
          });
          setPhotoResults(data ?? []);
        }
      } catch (err: any) {
        const message =
          err?.response?.data?.message || err?.message || "Failed to load report";
        setError(message);
        push({ kind: "error", message });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [mode, siteId, month, orientation, push]);

  const tableRows = useMemo(() => {
    if (mode === "birthday") return birthdayResults;
    return photoResults;
  }, [mode, birthdayResults, photoResults]);

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "grid", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <h2 style={{ margin: 0 }}>Focus Interview Reports</h2>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn"
              type="button"
              style={mode === "birthday" ? undefined : { background: "#293241" }}
              onClick={() => setMode("birthday")}
            >
              Birthday Report
            </button>
            <button
              className="btn"
              type="button"
              style={mode === "photo" ? undefined : { background: "#293241" }}
              onClick={() => setMode("photo")}
            >
              Photo Report
            </button>
          </div>
        </div>
        <p style={{ color: "var(--muted)", margin: 0 }}>
          Use the filters below to preview data and open a branded print view.
          Individual profiles can be printed from the interviewee detail page.
        </p>
      </div>

      {mode === "birthday" ? (
        <ReportsFilter
          mode="birthday"
          month={month}
          onChangeMonth={(value: number) => setMonth(value)}
          siteId={siteId}
          siteOptions={siteOptions}
          onChangeSite={(value) => setSiteId(value || undefined)}
          loading={loading}
        />
      ) : (
        <ReportsFilter
          mode="photo"
          orientation={orientation}
          onChangeOrientation={(value: PhotoOrientation) => setOrientation(value)}
          siteId={siteId}
          siteOptions={siteOptions}
          onChangeSite={(value) => setSiteId(value || undefined)}
          loading={loading}
        />
      )}

      <div className="card" style={{ display: "grid", gap: 12 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>Preview</h3>
          {loading && <span style={{ color: "var(--muted)" }}>Loading…</span>}
        </header>

        {error && (
          <div style={{ color: "#b91c1c" }}>{error}</div>
        )}

        {!loading && !tableRows.length && !error && (
          <EmptyState
            title="No data"
            description="Adjust your filters to see report content."
          />
        )}

        {!loading && tableRows.length > 0 && mode === "birthday" && (
          <table className="table">
            <thead>
              <tr>
                <th>Day</th>
                <th>Name</th>
                <th>Site</th>
                <th>Contact</th>
              </tr>
            </thead>
            <tbody>
              {birthdayResults.map((item) => (
                <tr key={`${item.intervieweeId}-${item.day}`}>
                  <td>{item.day}</td>
                  <td>{item.name}</td>
                  <td>{item.siteName || "—"}</td>
                  <td>{item.phone || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {!loading && tableRows.length > 0 && mode === "photo" && (
          <div
            style={{
              display: "grid",
              gap: 12,
              gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
            }}
          >
            {photoResults.map((item) => (
              <figure key={item.intervieweeId} style={{ margin: 0 }}>
                <div
                  style={{
                    width: "100%",
                    aspectRatio: orientation === "portrait" ? "3 / 4" : "4 / 3",
                    borderRadius: 12,
                    overflow: "hidden",
                    background: "#0f172a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#cbd5f5",
                    fontWeight: 600,
                  }}
                >
                  {item.photoUrl ? (
                    <img
                      src={item.photoUrl}
                      alt={item.name}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    item.name
                      .split(" ")
                      .map((part) => part[0])
                      .join("") || "?"
                  )}
                </div>
                <figcaption style={{ marginTop: 6, fontSize: 14 }}>
                  <div style={{ fontWeight: 600 }}>{item.name}</div>
                  <div style={{ color: "var(--muted)" }}>{item.siteName || "—"}</div>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
