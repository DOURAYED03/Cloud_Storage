import { Toaster } from "sonner";
import { AppProvider, useApp } from "./context/AppContext";
import { LanguageProvider } from "./context/LanguageContext";

import { LoginPage } from "./pages/LoginPage";
import { AdminDashboard } from "./pages/AdminDashboard";
import { UserManagement } from "./pages/UserManagement";
import { FolderExplorer } from "./pages/FolderExplorer";
import { FilesPage } from "./pages/FilesPage";
import { PermissionManagement } from "./pages/PermissionManagement";
import { ActivityLogs } from "./pages/ActivityLogs";
import { SettingsPage } from "./pages/SettingsPage";
import { EmployeeDashboard } from "./pages/EmployeeDashboard";
import { ClientPortal } from "./pages/ClientPortal";
import { ClientFolderPage } from "./pages/ClientFolderPage";
import { ChatPage } from "./pages/ChatPage";
import { CreateClient } from "./pages/CreateClient";


import { UnauthorizedPage, ErrorPage } from "./components/shared/UnauthorizedPage";

import React, { useEffect } from "react";
import { createBrowserRouter, Navigate, RouterProvider, useLocation, useNavigate } from "react-router-dom";
// Component to handle login redirection after router is ready
function LocationRedirect() {
  const { currentPage, currentUser } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    if (location.pathname === '/login' && currentUser) {
      const target = currentPage
        ? (currentPage.startsWith('/') ? currentPage : `/${currentPage}`)
        : (currentUser.role === 'admin'
            ? '/admin/dashboard'
            : currentUser.role === 'employee'
            ? '/employee/dashboard'
            : '/client/portal');
      navigate(target);
    }
  }, [currentUser, currentPage, location.pathname, navigate]);
  return null;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();

  if (!currentUser) {
    // Avoid useLocation() here to prevent router-context crashes during initialization.
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}


function RequireRole({ roles, children }: { roles: Array<string>; children: React.ReactNode }) {
  const { currentUser } = useApp();

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(currentUser.role)) {
    return <UnauthorizedPage />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { currentUser } = useApp();
  const router = React.useMemo(
    () =>
      createBrowserRouter([

        {
          path: "/",
          element: <Navigate to="/admin/dashboard" replace />,
        },
        {
          path: "/login",
          element: <LoginPage />,
        },
        {
          path: "/admin/dashboard",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin", "employee"]}>
                <AdminDashboard />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/admin/files",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin", "employee"]}>
                <FilesPage />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/admin/logs",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin"]}>
                <ActivityLogs />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/admin/users",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin"]}>
                <UserManagement />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/admin/settings",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin", "employee", "client"]}>
                <SettingsPage />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/admin/folders",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin", "employee"]}>
                <FolderExplorer />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/admin/clients/create",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin"]}>
                <CreateClient />
              </RequireRole>
            </RequireAuth>
          ),
        },

        {
          path: "/admin/permissions",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin"]}>
                <PermissionManagement />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/employee/dashboard",
          element: (
            <RequireAuth>
              <RequireRole roles={["employee"]}>
                <EmployeeDashboard />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/client/portal",
          element: (
            <RequireAuth>
              <RequireRole roles={["client"]}>
                <ClientPortal />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/client/folder",
          element: (
            <RequireAuth>
              <RequireRole roles={["client"]}>
                <ClientFolderPage />
              </RequireRole>
            </RequireAuth>
          ),
        },
        {
          path: "/chat",
          element: (
            <RequireAuth>
              <ChatPage />
            </RequireAuth>
          ),
        },
        {
          path: "/unauthorized",
          element: <UnauthorizedPage />,

        },
        {
          path: "/error",
          element: <ErrorPage />,
        },
        {
          path: "*",
          element: <Navigate to="/login" replace />,
        },
      ]),
    [],
  );

  // If the user is on /login while already authenticated, bounce them to their default section.


  return (
    <RouterProvider router={router}>
      <LocationRedirect />
    </RouterProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <LanguageProvider>
        <div className="size-full">
          <AppRoutes />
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
      </LanguageProvider>
    </AppProvider>
  );
}

