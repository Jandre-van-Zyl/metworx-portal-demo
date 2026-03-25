// frontend/src/pages/library/LibraryListPage.tsx
import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import { LibraryAPI } from "../../api/library.api";
import { CategoriesAPI } from "../../api/categories.api";
import type { LibraryItem, LibraryFilters, LibraryStatus } from "../../types/library";
import type { Category } from "../../types/common";
import { useToast } from "../../providers/ToastProvider";
import { useAuth } from "../../providers/AuthProvider";
import { useDownload } from "../../hooks/useDownload";
import { formatDate, formatCurrency, formatCheckoutStatus } from "../../utils/format";
import { canDelete, canEdit, canCheckout } from "../../utils/rbac";

export default function LibraryListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { push } = useToast();
  const { user } = useAuth();
  const { downloadCsv, downloadPdf, isLoading: downloadLoading } = useDownload();

  // State
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // Filters from URL params (memoized to prevent infinite re-renders)
  const filters: LibraryFilters = useMemo(() => ({
    q: searchParams.get("q") || "",
    siteId: searchParams.get("siteId") || "",
    categoryId: searchParams.get("categoryId") || "",
    type: searchParams.get("type") || "",
    status: (searchParams.get("status") as LibraryStatus) || "",
    author: searchParams.get("author") || "",
    page: parseInt(searchParams.get("page") || "1"),
    limit: parseInt(searchParams.get("limit") || "20"),
    sort: searchParams.get("sort") || "-createdAt",
  }), [searchParams]);

  // Update URL params
  const updateFilters = useCallback((updates: Partial<LibraryFilters>) => {
    const newParams = new URLSearchParams(searchParams);
    
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        newParams.set(key, String(value));
      } else {
        newParams.delete(key);
      }
    });
    
    // Reset to page 1 when filters change (except when page is explicitly set)
    if (!updates.hasOwnProperty('page')) {
      newParams.set('page', '1');
    }
    
    setSearchParams(newParams);
  }, [searchParams, setSearchParams]);

  // Load data
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await LibraryAPI.list(filters);
      setItems(response.data);
      setPagination(response.pagination);
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to load library items",
      });
    } finally {
      setLoading(false);
    }
  }, [filters, push]);

  // Load categories
  const loadCategories = useCallback(async () => {
    try {
      const response = await CategoriesAPI.list({ type: "library" });
      setCategories(response.data);
    } catch (err) {
      console.error("Failed to load categories:", err);
    }
  }, []);

  useEffect(() => {
    loadData();
    loadCategories();
  }, [loadData, loadCategories]);

  // Handle checkout
  const handleCheckout = useCallback(async (item: LibraryItem) => {
    try {
      await LibraryAPI.checkout(item._id, {
        borrowerId: user!.id,
        siteId: item.siteId,
        dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks
      });
      push({ kind: "success", message: "Item checked out successfully" });
      loadData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to checkout item",
      });
    }
  }, [user, push, loadData]);

  // Handle return
  const handleReturn = useCallback(async (item: LibraryItem) => {
    try {
      await LibraryAPI.returnItem(item._id);
      push({ kind: "success", message: "Item returned successfully" });
      loadData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to return item",
      });
    }
  }, [push, loadData]);

  // Handle delete
  const handleDelete = useCallback(async (item: LibraryItem) => {
    if (!confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    
    try {
      await LibraryAPI.remove(item._id);
      push({ kind: "success", message: "Item deleted successfully" });
      loadData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to delete item",
      });
    }
  }, [push, loadData]);

  // Export functions
  const handleExportCsv = useCallback(() => {
    const url = LibraryAPI.buildCsvUrl(filters);
    downloadCsv(url, `library-export-${new Date().toISOString().split('T')[0]}.csv`);
  }, [filters, downloadCsv]);

  const handleExportPdf = useCallback(() => {
    const url = LibraryAPI.buildPdfUrl(filters);
    downloadPdf(url, `library-export-${new Date().toISOString().split('T')[0]}.pdf`);
  }, [filters, downloadPdf]);

  return (
    <section style={{ display: "grid", gap: 16 }}>
      {/* Header with actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0 }}>Library Items</h2>
        
        <div style={{ display: "flex", gap: 8 }}>
          {/* Export buttons */}
          <button
            className="btn"
            onClick={handleExportCsv}
            disabled={downloadLoading}
            style={{ background: "#059669" }}
          >
            Export CSV
          </button>
          <button
            className="btn"
            onClick={handleExportPdf}
            disabled={downloadLoading}
            style={{ background: "#dc2626" }}
          >
            Export PDF
          </button>
          
          {/* Add button - only for admins/site managers */}
          {(user?.role === "admin" || user?.role === "siteManager") && (
            <Link to="/library/new" className="btn">
              + Add Item
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
          <input
            className="input"
            placeholder="Search title, author, description..."
            value={filters.q}
            onChange={(e) => updateFilters({ q: e.target.value })}
          />
          
          <select
            className="input"
            value={filters.status}
            onChange={(e) => updateFilters({ status: e.target.value as LibraryStatus })}
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="checked_out">Checked Out</option>
            <option value="archived">Archived</option>
          </select>
          
          <input
            className="input"
            placeholder="Filter by author..."
            value={filters.author}
            onChange={(e) => updateFilters({ author: e.target.value })}
          />
          
          <select
            className="input"
            value={filters.sort}
            onChange={(e) => updateFilters({ sort: e.target.value })}
          >
            <option value="-createdAt">Newest First</option>
            <option value="createdAt">Oldest First</option>
            <option value="title">Title A-Z</option>
            <option value="-title">Title Z-A</option>
            <option value="author">Author A-Z</option>
            <option value="-author">Author Z-A</option>
          </select>
        </div>
        
        {/* Clear filters */}
        {(filters.q || filters.status || filters.author) && (
          <button
            className="btn"
            onClick={() => updateFilters({ q: "", status: undefined, author: "" })}
            style={{ marginTop: 12, background: "#6b7280" }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Data table */}
      <div className="card">
        <DataTable<LibraryItem>
          columns={[
            {
              key: "itemNumber",
              header: "Item #",
              render: (value) => (value as string) || "—",
            },
            {
              key: "title",
              header: "Title / Description",
              render: (_value, row) => (
                <div>
                  <Link to={`/library/${row._id}`} style={{ fontWeight: 600 }}>
                    {row.title}
                  </Link>
                  {row.description && (
                    <div style={{ color: "var(--muted)", fontSize: 12, marginTop: 4 }}>
                      {row.description.length > 80 
                        ? `${row.description.substring(0, 80)}...` 
                        : row.description
                      }
                    </div>
                  )}
                </div>
              ),
            },
            { 
              key: "author", 
              header: "Author",
              render: (value) => (value as string) || "—",
            },
            {
              key: "status",
              header: "Status",
              render: (_value, row) => (
                <span 
                  className={`status status-${row.status}`}
                  style={{ 
                    padding: "4px 8px", 
                    borderRadius: "4px", 
                    fontSize: "12px",
                    backgroundColor: row.status === "available" ? "#dcfce7" : 
                                   row.status === "checked_out" ? "#fef3c7" : "#f3f4f6",
                    color: row.status === "available" ? "#166534" :
                           row.status === "checked_out" ? "#92400e" : "#374151",
                  }}
                >
                  {formatCheckoutStatus(row.status, row.inCareOf as string, row.dueDate)}
                </span>
              ),
            },
            {
              key: "price",
              header: "Price",
              render: (value) => formatCurrency(value as number),
            },
            {
              key: "actions" as any,
              header: "Actions",
              render: (_value, row) => (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button 
                    className="btn" 
                    onClick={() => navigate(`/library/${row._id}`)}
                    style={{ background: "#374151", fontSize: "12px" }}
                  >
                    View
                  </button>
                  
                  {canEdit(user, row) && (
                    <button 
                      className="btn" 
                      onClick={() => navigate(`/library/${row._id}/edit`)}
                      style={{ background: "#1d4ed8", fontSize: "12px" }}
                    >
                      Edit
                    </button>
                  )}
                  
                  {row.status === "available" && canCheckout(user, row) && (
                    <button 
                      className="btn" 
                      onClick={() => handleCheckout(row)}
                      style={{ background: "#059669", fontSize: "12px" }}
                    >
                      Checkout
                    </button>
                  )}
                  
                  {row.status === "checked_out" && row.inCareOf === user?.id && (
                    <button 
                      className="btn" 
                      onClick={() => handleReturn(row)}
                      style={{ background: "#ea580c", fontSize: "12px" }}
                    >
                      Return
                    </button>
                  )}
                  
                  {canDelete(user, row) && (
                    <button 
                      className="btn" 
                      onClick={() => handleDelete(row)}
                      style={{ background: "#dc2626", fontSize: "12px" }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              ),
            },
          ]}
          data={items}
          loading={loading}
          emptyView={
            <EmptyState
              title={loading ? "Loading…" : "No library items"}
              description={loading ? "Fetching library items..." : 
                           filters.q || filters.status || filters.author 
                             ? "No items match your filters" 
                             : "Add your first library item"
              }
              action={!loading && !filters.q && !filters.status && !filters.author && 
                      (user?.role === "admin" || user?.role === "siteManager") && 
                      <Link to="/library/new" className="btn">Add Item</Link>
              }
            />
          }
        />
        
        {/* Pagination */}
        {pagination.pages > 1 && (
          <div style={{ 
            display: "flex", 
            justifyContent: "space-between", 
            alignItems: "center", 
            padding: "16px",
            borderTop: "1px solid var(--border)" 
          }}>
            <div style={{ fontSize: "14px", color: "var(--muted)" }}>
              Showing {((pagination.page - 1) * pagination.limit) + 1} to{" "}
              {Math.min(pagination.page * pagination.limit, pagination.total)} of{" "}
              {pagination.total} items
            </div>
            
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn"
                disabled={!pagination.hasPrev}
                onClick={() => updateFilters({ page: Math.max(1, pagination.page - 1) })}
                style={{ background: "#6b7280" }}
              >
                Previous
              </button>
              
              <span style={{ 
                display: "flex", 
                alignItems: "center", 
                padding: "0 12px", 
                fontSize: "14px" 
              }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              
              <button
                className="btn"
                disabled={!pagination.hasNext}
                onClick={() => updateFilters({ page: pagination.page + 1 })}
                style={{ background: "#6b7280" }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
