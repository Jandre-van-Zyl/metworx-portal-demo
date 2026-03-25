// frontend/src/router/appRoutes.tsx
import {
  Navigate,
  Outlet,
  createBrowserRouter,
} from "react-router-dom";

import AppShell from "../components/layout/AppShell";

import Home from "../pages/Home";
import Dashboard from "../pages/Dashboard";
import Login from "../pages/Login";
import SitesListPage from "../pages/sites/SitesListPage";
import LibraryListPage from "../pages/library/LibraryListPage";
import ItemForm from "../components/library/ItemForm";
import ItemDetail from "../components/library/ItemDetail";
import AssetsListPage from "../pages/assets/AssetsListPage";
import AssetForm from "../components/assets/AssetForm";
import AssetDetail from "../components/assets/AssetDetail";
import ModuleListPage from "../pages/toolkit/ModuleListPage";
import ModuleCreatePage from "../pages/toolkit/ModuleCreatePage";
import ModuleDetailPage from "../pages/toolkit/ModuleDetailPage";
import ModuleEditPage from "../pages/toolkit/ModuleEditPage";
import UploadListPage from "../pages/toolkit/UploadListPage";
import FocusListPage from "../pages/focus/FocusListPage";
import FocusCreatePage from "../pages/focus/FocusCreatePage";
import FocusDetailPage from "../pages/focus/FocusDetailPage";
import FocusEditPage from "../pages/focus/FocusEditPage";
import FocusReportsPage from "../pages/focus/FocusReportsPage";
import MonthSetupPage from "../pages/planning/MonthSetupPage";
import UserMonthSetupPage from "../pages/planning/UserMonthSetupPage";
import FuelPage from "../pages/planning/FuelPage";
import AllowancePage from "../pages/planning/AllowancePage";
import OtherTxnPage from "../pages/planning/OtherTxnPage";
import PlanningReportsPage from "../pages/planning/PlanningReportsPage";
import UsersPage from "../pages/users/UsersPage";
import CategoriesPage from "../pages/categories/CategoriesPage";
import { useAuth } from "../providers/AuthProvider";

function ProtectedLayout() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="card">Restoring session...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/",
    element: <ProtectedLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: "dashboard", element: <Dashboard /> },

      // Sites
      { path: "sites", element: <SitesListPage /> },

      // Toolkit
      { path: "toolkit", element: <ModuleListPage /> },
      { path: "toolkit/create", element: <ModuleCreatePage /> },
      { path: "toolkit/uploads", element: <UploadListPage /> },
      { path: "toolkit/:id", element: <ModuleDetailPage /> },
      { path: "toolkit/:id/edit", element: <ModuleEditPage /> },

      // Focus Interviewees
      { path: "focus", element: <FocusListPage /> },
      { path: "focus/create", element: <FocusCreatePage /> },
      { path: "focus/reports", element: <FocusReportsPage /> },
      { path: "focus/:id/edit", element: <FocusEditPage /> },
      { path: "focus/:id", element: <FocusDetailPage /> },

      // Library
      { path: "library", element: <LibraryListPage /> },
      { path: "library/new", element: <ItemForm /> },
      { path: "library/:id", element: <ItemDetail /> },
      { path: "library/:id/edit", element: <ItemForm /> },

      // Assets
      { path: "assets", element: <AssetsListPage /> },
      { path: "assets/new", element: <AssetForm /> },
      { path: "assets/:id", element: <AssetDetail /> },
      { path: "assets/:id/edit", element: <AssetForm /> },

      // Administration
      { path: "users", element: <UsersPage /> },
      { path: "categories", element: <CategoriesPage /> },

      // Planning
      { path: "planning/months", element: <MonthSetupPage /> },
      { path: "planning/users", element: <UserMonthSetupPage /> },
      { path: "planning/fuel", element: <FuelPage /> },
      { path: "planning/allowance", element: <AllowancePage /> },
      { path: "planning/other", element: <OtherTxnPage /> },
      { path: "planning/reports", element: <PlanningReportsPage /> },
      { path: "planning", element: <Navigate to="/planning/fuel" replace /> },

      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);

export default router;
