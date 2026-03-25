// frontend/src/components/assets/AssetDetail.tsx
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getAsset } from "../../api/assets.api";
import type { AssetItem } from "../../types/assets";

export default function AssetDetail() {
  const { id } = useParams<{ id: string }>();
  const [asset, setAsset] = useState<AssetItem | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    getAsset(id)
      .then((data) => setAsset(data))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="card">Loading asset details…</div>;
  }

  if (!asset) {
    return (
      <div className="card">
        <h2>Asset not found</h2>
        <Link to="/assets" className="btn">
          Back to Assets
        </Link>
      </div>
    );
  }

  return (
    <section className="card">
      <h2>{asset.name}</h2>
      <p>
        <strong>Asset Number:</strong> {asset.assetNumber ?? "—"}
      </p>
      <p>
        <strong>Description:</strong> {asset.description || "—"}
      </p>
      <p>
        <strong>Assigned To:</strong> {asset.assignedTo || "Unassigned"}
      </p>
      <p>
        <strong>Status:</strong> {asset.status || "—"}
      </p>

      <div style={{ marginTop: 16, display: "flex", gap: 10 }}>
        <Link to={`/assets/${asset._id}/edit`} className="btn">
          Edit
        </Link>
        <Link to="/assets" className="btn" style={{ background: "#293241" }}>
          Back
        </Link>
      </div>
    </section>
  );
}
