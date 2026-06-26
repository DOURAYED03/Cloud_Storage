import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getMe, logout as apiLogout } from "../services/api";

export type Role = "admin" | "employee" | "client";

export interface User {
  id: number;
  name: string;
  role: Role;
}

interface AppContextType {
  currentUser: User | null;
  isLoading: boolean;
  setIsLoading: (v: boolean) => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
  mobileSidebarOpen: boolean;
  toggleMobileSidebar: () => void;
  logout: () => Promise<void>;
  currentPage: string;
  setCurrentPage: (page: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [currentPage, setCurrentPage] = useState<string>('');
  const toggleMobileSidebar = () => setMobileSidebarOpen(prev => !prev);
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
        if (!mounted) return;
        const user = {
          id: authUser.user_id,
          name: authUser.user_name,
          role: authUser.user_role,
        };
        setCurrentUser(user);
        localStorage.setItem('currentUser', JSON.stringify(user));
      } catch {
        if (mounted) {
          setCurrentUser(null);
        localStorage.removeItem('currentUser');
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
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
      localStorage.removeItem('currentUser');
    }
  };

  // IMPORTANT: Never return early before all hooks (rules of hooks).
  // Instead, always render the provider tree, and only gate children.
  const contextValue = useMemo(
    () => ({ 
      currentUser,
      setCurrentUser,
      isLoading,
      setIsLoading,
      theme,
      setTheme,
      toggleTheme,
      sidebarCollapsed,
      setSidebarCollapsed,
      mobileSidebarOpen,
      toggleMobileSidebar,
      logout,
      currentPage,
      setCurrentPage,
    }),
    [currentUser, isLoading, theme, sidebarCollapsed, mobileSidebarOpen, currentPage],
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}

