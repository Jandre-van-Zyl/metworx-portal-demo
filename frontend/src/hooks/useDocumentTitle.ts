// frontend/src/hooks/useDocumentTitle.ts
import { useEffect, useRef } from "react";

export default function useDocumentTitle(title: string, restoreOnUnmount = true) {
  const previous = useRef<string | undefined>(undefined);

  useEffect(() => {
    previous.current = document.title;
    document.title = title;

    return () => {
      if (restoreOnUnmount && previous.current) {
        document.title = previous.current;
      }
    };
  }, [title, restoreOnUnmount]);
}
