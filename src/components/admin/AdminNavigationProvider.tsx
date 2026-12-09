"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export type AdminNavItem = {
  key: string;
  titleFa: string;
  titleEn?: string | null;
  href: string;
  icon?: string | null;
  permissionKey?: string | null;
};

export type AdminNavGroup = {
  key: string;
  titleFa: string;
  titleEn?: string | null;
  icon?: string | null;
  sortOrder: number;
  items: AdminNavItem[];
};

export type AdminNavResponse = {
  groups: AdminNavGroup[];
  standalone: AdminNavItem[];
  mode: string;
  source?: string;
};

type AdminNavigationContextValue = {
  nav: AdminNavResponse | null;
  loading: boolean;
  error: string | null;
};

const AdminNavigationContext = createContext<AdminNavigationContextValue>({
  nav: null,
  loading: true,
  error: null,
});

export function useAdminNavigation() {
  return useContext(AdminNavigationContext);
}

/**
 * Fetch the permission-filtered navigation once per authenticated admin layout.
 * Both the sidebar and dashboard quick-access menu consume this shared state.
 */
export default function AdminNavigationProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [nav, setNav] = useState<AdminNavResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetch("/api/admin/navigation", {
      credentials: "include",
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((payload) => {
        if (!active) return;
        if (
          !payload?.ok ||
          !Array.isArray(payload?.data?.groups) ||
          !Array.isArray(payload?.data?.standalone)
        ) {
          throw new Error("Invalid navigation response");
        }
        setNav(payload.data as AdminNavResponse);
      })
      .catch(() => {
        if (active) setError("بارگذاری منوی کنترل پنل ناموفق بود.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminNavigationContext.Provider value={{ nav, loading, error }}>
      {children}
    </AdminNavigationContext.Provider>
  );
}
