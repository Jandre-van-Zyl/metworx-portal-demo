import { useState } from "react";
import type { AssetItem } from "../../types/assets";
import ConfirmDialog from "../common/ConfirmDialog";

type Props = {
  asset: AssetItem;
  open: boolean;
  onClose: () => void;
  onConfirm: (userId: string) => void;
};

export default function CheckoutDialog({ asset, open, onClose, onConfirm }: Props) {
  const [userId, setUserId] = useState("");

  return (
    <ConfirmDialog
      open={open}
      title={`Check out ${asset.name}`}
      description="Assign this asset to a user."
      confirmText="Confirm Checkout"
      cancelText="Cancel"
      onCancel={onClose}
      onConfirm={() => {
        if (!userId) return;
        onConfirm(userId);
        setUserId("");
      }}
      extras={
        <label style={{ display: "grid", gap: 6 }}>
          <span>User ID</span>
          <input
            className="input"
            placeholder="Enter user ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
          />
        </label>
      }
    />
  );
}
