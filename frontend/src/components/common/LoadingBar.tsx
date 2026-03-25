import { useIsFetching } from "@tanstack/react-query";
import { useEffect, useState } from "react";

/** Thin top bar that appears while any query is fetching */
export default function LoadingBar() {
  const isFetching = useIsFetching();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isFetching > 0) {
      setVisible(true);
      return;
    }

    const timer = setTimeout(() => setVisible(false), 200);
    return () => clearTimeout(timer);
  }, [isFetching]);

  if (!visible) return null;
  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        background: "linear-gradient(90deg,#3b82f6,#22c55e)",
        zIndex: 10000,
      }}
    />
  );
}
