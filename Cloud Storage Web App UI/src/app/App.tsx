import { Toaster } from "sonner";
import { AppProvider, useApp } from "./context/AppContext";
import { LanguageProvider } from "./context/LanguageContext";

import { UnauthorizedPage, ErrorPage } from "./components/shared/UnauthorizedPage";

import React, { Suspense, useEffect } from "react";

// Lazy-loaded pages (code-splitting). These are named exports, hence the
// `.then(m => ({ default: m.X }))` wrapper required by React.lazy.
const LoginPage = React.lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const AdminDashboard = React.lazy(() => import("./pages/AdminDashboard").then((m) => ({ default: m.AdminDashboard })));
const UserManagement = React.lazy(() => import("./pages/UserManagement").then((m) => ({ default: m.UserManagement })));
const FolderExplorer = React.lazy(() => import("./pages/FolderExplorer").then((m) => ({ default: m.FolderExplorer })));
const FilesPage = React.lazy(() => import("./pages/FilesPage").then((m) => ({ default: m.FilesPage })));
const PermissionManagement = React.lazy(() => import("./pages/PermissionManagement").then((m) => ({ default: m.PermissionManagement })));
const ActivityLogs = React.lazy(() => import("./pages/ActivityLogs").then((m) => ({ default: m.ActivityLogs })));
const SettingsPage = React.lazy(() => import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const EmployeeDashboard = React.lazy(() => import("./pages/EmployeeDashboard").then((m) => ({ default: m.EmployeeDashboard })));
const ClientPortal = React.lazy(() => import("./pages/ClientPortal").then((m) => ({ default: m.ClientPortal })));
const ClientFolderPage = React.lazy(() => import("./pages/ClientFolderPage").then((m) => ({ default: m.ClientFolderPage })));
const ChatPage = React.lazy(() => import("./pages/ChatPage").then((m) => ({ default: m.ChatPage })));
const CreateClient = React.lazy(() => import("./pages/CreateClient").then((m) => ({ default: m.CreateClient })));
const FolderTemplateManagement = React.lazy(() => import("./pages/FolderTemplateManagement").then((m) => ({ default: m.FolderTemplateManagement })));
import { createBrowserRouter, Navigate, RouterProvider, useLocation, useNavigate } from "react-router-dom";
// Component to handle login redirection after router is ready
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
            : '/client/folder'); // redirect clients to folder page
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
          path: "/admin/folder-templates",
          element: (
            <RequireAuth>
              <RequireRole roles={["admin"]}>
                <FolderTemplateManagement />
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
    <Suspense
      fallback={
        <div className="flex h-screen items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
        </div>
      }
    >
      <RouterProvider router={router}>
        <LocationRedirect />
      </RouterProvider>
    </Suspense>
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

