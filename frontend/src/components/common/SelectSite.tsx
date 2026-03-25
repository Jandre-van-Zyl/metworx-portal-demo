// frontend/src/components/common/SelectSite.tsx
import type { Site } from "../../types/sites";

interface Props {
  value?: string;
  onChange: (value?: string) => void;
  options: Site[];
  placeholder?: string;
  disabled?: boolean;
}

export default function SelectSite({
  value,
  onChange,
  options,
  placeholder,
  disabled,
}: Props) {
  return (
    <select
      className="input"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || undefined)}
      disabled={disabled}
    >
      <option value="">{placeholder ?? "All sites"}</option>
      {options.map((site) => (
        <option key={site._id} value={site._id}>
          {site.name}
        </option>
      ))}
    </select>
  );
}
