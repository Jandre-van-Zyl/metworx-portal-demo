// frontend/src/pages/focus/FocusListPage.tsx
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import IntervieweeCard from "../../components/focus/IntervieweeCard";
import EmptyState from "../../components/common/EmptyState";
import SelectSite from "../../components/common/SelectSite";
import SearchBar from "../../components/common/SearchBar";
import { listInterviewees, deleteInterviewee } from "../../api/focus.api";
import { listSites } from "../../api/sites.api";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { useToast } from "../../providers/ToastProvider";
import type { Interviewee } from "../../types/focus";
import type { Site } from "../../types/sites";

const PAGE_SIZE = 12;

export default function FocusListPage() {
  useDocumentTitle("Focus Interviewees");

  const navigate = useNavigate();
  const { push } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<Interviewee[]>([]);
  const [total, setTotal] = useState(0);
  const [sites, setSites] = useState<Site[]>([]);

  const q = searchParams.get("q") ?? "";
  const siteId = searchParams.get("siteId") ?? "";
  const page = Number(searchParams.get("page") ?? "1");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const res = await listSites({ active: true, limit: 200 });
        if (!cancelled) setSites(res.data ?? []);
      } catch (err) {
        console.warn("Failed to load sites", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const fetchInterviewees = useCallback(async () => {
    setLoading(true);
    try {
      const response = await listInterviewees({
        q: q || undefined,
        site: siteId || undefined,
        page,
        limit: PAGE_SIZE,
        sort: "-updatedAt",
      });
      setItems(response.results ?? []);
      setTotal(response.total ?? 0);
    } catch (err: any) {
      console.error(err);
      push({
        kind: "error",
        message:
          err?.response?.data?.message || err?.message || "Failed to load interviewees",
      });
    } finally {
      setLoading(false);
    }
  }, [page, q, siteId, push]);

  useEffect(() => {
    fetchInterviewees();
  }, [fetchInterviewees]);

  const pages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  const setParam = (key: string, value?: string | number | null) => {
    const next = new URLSearchParams(searchParams);
    if (value === undefined || value === null || value === "") next.delete(key);
    else next.set(key, String(value));
    if (key !== "page") next.set("page", "1");
    setSearchParams(next);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this interviewee?")) return;
    try {
      await deleteInterviewee(id);
      push({ kind: "success", message: "Interviewee removed" });
      setItems((prev) => prev.filter((item) => item._id !== id));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err: any) {
      push({
        kind: "error",
        message:
          err?.response?.data?.message || err?.message || "Failed to delete interviewee",
      });
    }
  };

  return (
    <section style={{ display: "grid", gap: 16 }}>
      <div className="card" style={{ display: "grid", gap: 12 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <h2 style={{ margin: 0 }}>Focus Interviewees</h2>
          <Link className="btn" to="/focus/create">
            Create Interviewee
          </Link>
        </div>

        <div className="grid-3" style={{ gap: 12 }}>
          <SearchBar
            placeholder="Search name, job, passions…"
            defaultQuery={q}
            onSearch={(term) => setParam("q", term)}
          />

          <label style={{ display: "grid", gap: 4 }}>
            <span>Site</span>
            <SelectSite
              value={siteId}
              onChange={(value) => setParam("siteId", value || undefined)}
              options={sites}
              placeholder="All sites"
            />
          </label>

          <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <button className="btn" onClick={() => setSearchParams(new URLSearchParams())}>
              Reset
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gap: 12,
          gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))",
        }}
      >
        {!loading && !items.length && (
          <EmptyState
            title="No interviewees"
            description="Try adjusting your search or filters."
            action={<Link className="btn" to="/focus/create">Create Interviewee</Link>}
          />
        )}

        {items.map((item) => (
          <IntervieweeCard
            key={item._id}
            item={item}
            onEdit={(id) => navigate(`/focus/${id}/edit`)}
            onDelete={handleDelete}
          />
        ))}
      </div>

      {pages > 1 && (
        <div className="card" style={{ display: "flex", gap: 8, justifyContent: "center" }}>
          <button
            className="btn"
            disabled={page <= 1}
            onClick={() => setParam("page", Math.max(1, page - 1))}
          >
            Prev
          </button>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            Page {page} / {pages}
          </div>
          <button
            className="btn"
            disabled={page >= pages}
            onClick={() => setParam("page", Math.min(pages, page + 1))}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
