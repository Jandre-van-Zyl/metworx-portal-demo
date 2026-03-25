// frontend/src/pages/assets/AssetsListPage.tsx
import { useEffect, useState, useCallback, useMemo } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import CheckoutDialog from "../../components/assets/CheckoutDialog";
import { AssetsAPI } from "../../api/assets.api";
import { CategoriesAPI } from "../../api/categories.api";
import type { AssetItem, AssetFilters, AssetStatus } from "../../types/assets";
import type { Category } from "../../types/common";
import { useToast } from "../../providers/ToastProvider";
import { useAuth } from "../../providers/AuthProvider";
import { useDownload } from "../../hooks/useDownload";
import { formatDate, formatCurrency, formatCheckoutStatus } from "../../utils/format";
import { canDelete, canEdit, canCheckout } from "../../utils/rbac";

export default function AssetsListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { push } = useToast();
  const { user } = useAuth();
  const { downloadCsv, downloadPdf, isLoading: downloadLoading } = useDownload();

  // State
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<Category[]>([]);
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<AssetItem | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 1,
    hasNext: false,
    hasPrev: false,
  });

  // Filters from URL params (memoized to prevent infinite re-renders)
  const filters: AssetFilters = useMemo(() => ({
    q: searchParams.get("q") || "",
    siteId: searchParams.get("siteId") || "",
    categoryId: searchParams.get("categoryId") || "",
    status: (searchParams.get("status") as AssetStatus) || "",
    manufacturer: searchParams.get("manufacturer") || "",
    model: searchParams.get("model") || "",
    serialNumber: searchParams.get("serialNumber") || "",
    page: parseInt(searchParams.get("page") || "1"),
    limit: parseInt(searchParams.get("limit") || "20"),
    sort: searchParams.get("sort") || "-createdAt",
  }), [searchParams]);

  // Update URL params
  const updateFilters = useCallback((updates: Partial<AssetFilters>) => {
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
      const response = await AssetsAPI.list(filters);
      setAssets(response.data);
      setPagination(response.pagination);
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to load assets",
      });
    } finally {
      setLoading(false);
    }
  }, [filters, push]);

  // Load categories
  const loadCategories = useCallback(async () => {
    try {
      const response = await CategoriesAPI.list({ type: "asset" });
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
  const handleOpenCheckout = useCallback((asset: AssetItem) => {
    setSelectedAsset(asset);
    setCheckoutDialogOpen(true);
  }, []);

  const handleCheckout = useCallback(async (borrowerId: string, dueDate?: string, notes?: string) => {
    if (!selectedAsset) return;
    
    try {
      await AssetsAPI.checkout(selectedAsset._id, {
        borrowerId,
        siteId: selectedAsset.siteId,
        dueDate: dueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 2 weeks
        notes,
      });
      push({ kind: "success", message: "Asset checked out successfully" });
      setCheckoutDialogOpen(false);
      setSelectedAsset(null);
      loadData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to checkout asset",
      });
    }
  }, [selectedAsset, push, loadData]);

  // Handle return
  const handleReturn = useCallback(async (asset: AssetItem, conditionNotes?: string) => {
    try {
      await AssetsAPI.return(asset._id, { conditionNotes });
      push({ kind: "success", message: "Asset returned successfully" });
      loadData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to return asset",
      });
    }
  }, [push, loadData]);

  // Handle delete
  const handleDelete = useCallback(async (asset: AssetItem) => {
    if (!confirm(`Delete asset "${asset.name}"? This cannot be undone.`)) return;
    
    try {
      await AssetsAPI.remove(asset._id);
      push({ kind: "success", message: "Asset deleted successfully" });
      loadData();
    } catch (err: any) {
      push({
        kind: "error",
        message: err?.response?.data?.message || "Failed to delete asset",
      });
    }
  }, [push, loadData]);

  // Export functions
  const handleExportCsv = useCallback(() => {
    const url = AssetsAPI.buildCsvUrl(filters);
    downloadCsv(url, `assets-export-${new Date().toISOString().split('T')[0]}.csv`);
  }, [filters, downloadCsv]);

  const handleExportPdf = useCallback(() => {
    const url = AssetsAPI.buildPdfUrl(filters);
    downloadPdf(url, `assets-export-${new Date().toISOString().split('T')[0]}.pdf`);
  }, [filters, downloadPdf]);

  return (
    <section style={{ display: "grid", gap: 16 }}>
      {/* Header with actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h2 style={{ margin: 0 }}>Assets</h2>
        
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
            <Link to="/assets/new" className="btn">
              + Add Asset
            </Link>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
          <input
            className="input"
            placeholder="Search name, serial number, description..."
            value={filters.q}
            onChange={(e) => updateFilters({ q: e.target.value })}
          />
          
          <select
            className="input"
            value={filters.status}
            onChange={(e) => updateFilters({ status: e.target.value as AssetStatus })}
          >
            <option value="">All Status</option>
            <option value="available">Available</option>
            <option value="checked_out">Checked Out</option>
            <option value="archived">Archived</option>
          </select>
          
          <input
            className="input"
            placeholder="Filter by manufacturer..."
            value={filters.manufacturer}
            onChange={(e) => updateFilters({ manufacturer: e.target.value })}
          />
          
          <input
            className="input"
            placeholder="Filter by model..."
            value={filters.model}
            onChange={(e) => updateFilters({ model: e.target.value })}
          />
          
          <input
            className="input"
            placeholder="Filter by serial number..."
            value={filters.serialNumber}
            onChange={(e) => updateFilters({ serialNumber: e.target.value })}
          />
          
          <select
            className="input"
            value={filters.sort}
            onChange={(e) => updateFilters({ sort: e.target.value })}
          >
            <option value="-createdAt">Newest First</option>
            <option value="createdAt">Oldest First</option>
            <option value="name">Name A-Z</option>
            <option value="-name">Name Z-A</option>
            <option value="manufacturer">Manufacturer A-Z</option>
            <option value="model">Model A-Z</option>
          </select>
        </div>
        
        {/* Clear filters */}
        {(filters.q || filters.status || filters.manufacturer || filters.model || filters.serialNumber) && (
          <button
            className="btn"
            onClick={() => updateFilters({ 
              q: "", 
              status: undefined, 
              manufacturer: "", 
              model: "", 
              serialNumber: "" 
            })}
            style={{ marginTop: 12, background: "#6b7280" }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Data table */}
      <div className="card">
        <DataTable<AssetItem>
          columns={[
            {
              key: "assetNumber",
              header: "Asset #",
              render: (value) => (value as string) || "—",
            },
            {
              key: "name",
              header: "Name / Description",
              render: (_value, row) => (
                <div>
                  <Link to={`/assets/${row._id}`} style={{ fontWeight: 600 }}>
                    {row.name}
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
              key: "manufacturer",
              header: "Manufacturer",
              render: (value) => (value as string) || "—",
            },
            {
              key: "model",
              header: "Model",
              render: (value) => (value as string) || "—",
            },
            {
              key: "serialNumber",
              header: "Serial #",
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
                  {formatCheckoutStatus(row.status || "available", row.inCareOf as string, row.dueDate)}
                </span>
              ),
            },
            {
              key: "insuredValue",
              header: "Insured Value",
              render: (value, row) => row.insured ? formatCurrency(value as number) : "—",
            },
            {
              key: "actions" as any,
              header: "Actions",
              render: (_value, row) => (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button 
                    className="btn" 
                    onClick={() => navigate(`/assets/${row._id}`)}
                    style={{ background: "#374151", fontSize: "12px" }}
                  >
                    View
                  </button>
                  
                  {canEdit(user, row) && (
                    <button 
                      className="btn" 
                      onClick={() => navigate(`/assets/${row._id}/edit`)}
                      style={{ background: "#1d4ed8", fontSize: "12px" }}
                    >
                      Edit
                    </button>
                  )}
                  
                  {row.status === "available" && canCheckout(user, row) && (
                    <button 
                      className="btn" 
                      onClick={() => handleOpenCheckout(row)}
                      style={{ background: "#059669", fontSize: "12px" }}
                    >
                      Checkout
                    </button>
                  )}
                  
                  {row.status === "checked_out" && row.inCareOf === user?.id && (
                    <button 
                      className="btn" 
                      onClick={() => {
                        const notes = prompt("Return condition notes (optional):");
                        handleReturn(row, notes || undefined);
                      }}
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
          data={assets}
          loading={loading}
          emptyView={
            <EmptyState
              title={loading ? "Loading…" : "No assets"}
              description={loading ? "Fetching assets..." : 
                           filters.q || filters.status || filters.manufacturer || filters.model || filters.serialNumber
                             ? "No assets match your filters" 
                             : "Add your first asset"
              }
              action={!loading && !filters.q && !filters.status && !filters.manufacturer &&
                      (user?.role === "admin" || user?.role === "siteManager") && 
                      <Link to="/assets/new" className="btn">Add Asset</Link>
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
              {pagination.total} assets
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

      {/* Checkout Dialog */}
      {selectedAsset && (
        <CheckoutDialog
          asset={selectedAsset}
          open={checkoutDialogOpen}
          onClose={() => {
            setCheckoutDialogOpen(false);
            setSelectedAsset(null);
          }}
          onConfirm={handleCheckout}
        />
      )}
    </section>
  );
}
