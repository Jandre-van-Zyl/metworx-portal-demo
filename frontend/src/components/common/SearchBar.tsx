import React, { useState } from "react";

interface Props {
  placeholder?: string;
  defaultQuery?: string;
  onSearch: (query: string) => void;
  /** Optional: called when query input changes (live) */
  onChange?: (query: string) => void;
}

export default function SearchBar({
  placeholder = "Search…",
  defaultQuery = "",
  onSearch,
  onChange,
}: Props) {
  const [q, setQ] = useState(defaultQuery);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearch(q.trim());
  }

  return (
    <form
      onSubmit={handleSubmit}
      style={{ display: "flex", gap: 8, alignItems: "center" }}
    >
      <input
        className="input"
        type="search"
        value={q}
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          onChange?.(e.target.value);
        }}
        aria-label="Search"
      />
      <button className="btn" type="submit">
        Search
      </button>
    </form>
  );
}
