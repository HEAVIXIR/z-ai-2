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
  initialNav = null,
  initialError = null,
}: {
  children: ReactNode;
  initialNav?: AdminNavResponse | null;
  initialError?: string | null;
}) {
  const [nav, setNav] = useState<AdminNavResponse | null>(initialNav);
  const [loading, setLoading] = useState(!initialNav && !initialError);
  const [error, setError] = useState<string | null>(initialError);

  useEffect(() => {
    // The server already knows when the authenticated ADMIN role lacks the
    // navigation grant. Do not issue a guaranteed-403 API request or leave
    // the sidebar in a loading state while repeating the same RBAC lookup.
    if (initialError) {
      setLoading(false);
      setError(initialError);
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8_000);

    fetch("/api/admin/navigation", {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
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
        setError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : "";
        setError(
          message.includes("HTTP 403")
            ? "مجوز admin.navigation.read برای این حساب فعال نیست. دسترسی‌های نقش مدیر باید با Seed استاندارد RBAC همگام شود."
            : "بارگذاری منوی کنترل پنل ناموفق بود؛ دوباره تلاش کنید.",
        );
      })
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [initialNav, initialError]);

  return (
    <AdminNavigationContext.Provider value={{ nav, loading, error }}>
      {children}
    </AdminNavigationContext.Provider>
  );
}
