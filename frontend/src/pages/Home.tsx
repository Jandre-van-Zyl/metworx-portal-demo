/**
 * Home — redirects straight to the Dashboard.
 * Keeping this file avoids a dead "/" route while keeping routing clean.
 */
import { Navigate } from "react-router-dom";

export default function Home() {
  return <Navigate to="/dashboard" replace />;
}
