// frontend/src/hooks/usePagination.ts
import { useState } from "react";

type Options = {
  initialPage?: number;
  initialPageSize?: number;
};

export function usePagination({ initialPage = 1, initialPageSize = 10 }: Options = {}) {
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);

  return { page, pageSize, setPage, setPageSize };
}

export default usePagination;
