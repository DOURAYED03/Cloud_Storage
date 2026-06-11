import { Toaster } from "sonner";
import { AppProvider, useApp } from "./context/AppContext";
import { LoginPage } from "./pages/LoginPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { UserManagement } from "./pages/UserManagement";
import { FolderExplorer } from "./pages/FolderExplorer";
import { FilesPage } from "./pages/FilesPage";
import { PermissionManagement } from "./pages/PermissionManagement";
import { ActivityLogs } from "./pages/ActivityLogs";
import { EmployeeDashboard } from "./pages/EmployeeDashboard";
import { ClientPortal } from "./pages/ClientPortal";
import { SettingsPage } from "./pages/SettingsPage";
import { UnauthorizedPage, ErrorPage } from "./components/shared/UnauthorizedPage";

/* MARKER-MAKE-KIT-INVOKED */

function Router() {
  const { currentPage } = useApp();

  switch (currentPage) {
    case "login":
      return <LoginPage />;
    case "admin-dashboard":
      return <AdminDashboard />;
    case "admin-users":
      return <UserManagement />;
    case "admin-folders":
      return <FolderExplorer />;
    case "admin-files":
      return <FilesPage />;
    case "admin-permissions":
      return <PermissionManagement />;
    case "admin-logs":
      return <ActivityLogs />;
    case "admin-settings":
      return <SettingsPage />;
    case "employee-dashboard":
      return <EmployeeDashboard />;
    case "client-portal":
      return <ClientPortal />;
    case "unauthorized":
      return <UnauthorizedPage />;
    case "error":
      return <ErrorPage />;
    default:
      return <LoginPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <div className="size-full">
        <Router />
        <Toaster
          position="top-right"
          richColors
          toastOptions={{
            style: {
              background: "var(--card)",
              border: "1px solid var(--border)",
              color: "var(--foreground)",
              fontSize: "13px",
              borderRadius: "12px",
              boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
            },
          }}
        />
      </div>
    </AppProvider>
  );
}
