import React, { createContext, useContext, useState, useEffect } from "react";
import { getMe, logout as apiLogout } from "../services/api";

export type Role = "admin" | "employee" | "client";

export interface User {
  id: number;
  name: string;
  role: Role;
}

export type Page =
  | "login"
  | "admin-dashboard"
  | "admin-users"
  | "admin-folders"
  | "admin-files"
  | "admin-permissions"
  | "admin-logs"
  | "admin-settings"
  | "employee-dashboard"
  | "client-portal"
  | "unauthorized"
  | "error";

interface AppContextType {
  currentUser: User | null;
  setCurrentUser: (user: User | null) => void;
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentPage, setCurrentPage] = useState<Page>("login");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    let mounted = true;
    const checkAuth = async () => {
      try {
        const authUser = await getMe();
        if (mounted) {
          setCurrentUser({
            id: authUser.user_id,
            name: authUser.user_name,
            role: authUser.user_role,
          });
          
          if (authUser.user_role === "admin") setCurrentPage("admin-dashboard");
          else if (authUser.user_role === "employee") setCurrentPage("employee-dashboard");
          else if (authUser.user_role === "client") setCurrentPage("client-portal");
        }
      } catch (err) {
        if (mounted) {
          setCurrentUser(null);
          setCurrentPage("login");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };
    
    checkAuth();
    
    return () => {
      mounted = false;
    };
  }, []);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  const logout = async () => {
    try {
      await apiLogout();
    } catch (e) {
      console.error("Logout failed:", e);
    } finally {
      setCurrentUser(null);
      setCurrentPage("login");
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        currentPage,
        setCurrentPage,
        theme,
        toggleTheme,
        sidebarCollapsed,
        setSidebarCollapsed,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
