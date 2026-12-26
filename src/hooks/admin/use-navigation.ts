"use client";

import { useQuery } from "@tanstack/react-query";

export type AdminNavigationItem = {
  key: string;
  titleFa: string;
  titleEn?: string | null;
  href: string;
  icon?: string | null;
  permissionKey?: string | null;
};

export type AdminNavigationGroup = {
  key: string;
  titleFa: string;
  titleEn?: string | null;
  icon?: string | null;
  sortOrder: number;
  items: AdminNavigationItem[];
};

export type AdminNavigationData = {
  groups: AdminNavigationGroup[];
  standalone: AdminNavigationItem[];
  mode: string;
};

type AdminNavigationResponse = {
  ok?: boolean;
  data?: Partial<AdminNavigationData>;
};

/**
 * Shared React Query cache for the admin navigation tree.
 * Sidebar and dashboard quick access consume the same authorized API response,
 * so mounting both components produces one network request, not two.
 */
export function useAdminNavigation() {
  return useQuery<AdminNavigationData>({
    queryKey: ["admin-navigation"],
    queryFn: async () => {
      const response = await fetch("/api/admin/navigation", {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const payload = (await response.json()) as AdminNavigationResponse;
      if (
        !payload.ok ||
        !Array.isArray(payload.data?.groups) ||
        !Array.isArray(payload.data?.standalone)
      ) {
        throw new Error("Invalid admin navigation response");
      }

      return payload.data as AdminNavigationData;
    },
    staleTime: 30_000,
    retry: false,
  });
}
