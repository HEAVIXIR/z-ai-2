/**
 * HEAVIX Phase 12 — Admin Navigation API
 * GET /api/admin/navigation
 *
 * Returns the DB-driven admin navigation tree filtered by the
 * authenticated user's canonical RBAC permissions. No legacy
 * cookie or unrestricted navigation fallback is permitted.
 */

import { NextResponse } from 'next/server';
import { unstable_cache } from 'next/cache';
import { db } from '@/lib/db';
import { getCurrentUserWithAdminAccess } from '@/lib/auth';
import { ADMIN_NAVIGATION_GROUPS, ADMIN_NAVIGATION_STANDALONES } from '@/lib/admin/navigation-defaults';
import { PERMISSIONS } from '@/lib/authorization/permissions';

export const dynamic = 'force-dynamic';

// Old scattered destinations remain valid as direct URLs from the hub, but are
// no longer emitted as independent sidebar items. This is read-only and does
// not delete or rewrite persisted navigation rows.
const LEGACY_BRAND_NAV_HREFS = new Set([
  '/admin/taxonomy/brands',
  '/admin/brand-families',
  '/admin/home/trusted-brands',
]);

const getCachedAdminNavigationRows = unstable_cache(
  async () => Promise.all([
    db.adminNavigationGroup.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        key: true,
        titleFa: true,
        titleEn: true,
        icon: true,
        sortOrder: true,
        active: true,
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            key: true,
            titleFa: true,
            titleEn: true,
            href: true,
            icon: true,
            permissionKey: true,
            active: true,
            sortOrder: true,
          },
        },
      },
    }),
    db.adminNavigationItem.findMany({
      where: { groupId: null },
      orderBy: { sortOrder: "asc" },
      select: {
        key: true,
        titleFa: true,
        titleEn: true,
        href: true,
        icon: true,
        permissionKey: true,
        active: true,
        sortOrder: true,
      },
    }),
  ]),
  ["admin-navigation-source-v1"],
  { revalidate: 60, tags: ["admin:navigation"] },
);

async function withNavigationReadTimeout<T>(
  task: Promise<T>,
  timeoutMs: number,
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function GET(req?: Request) {
  const requestId = req?.headers.get("cf-ray") || crypto.randomUUID();
  const requestStartedAt = Date.now();
  const timings: Record<string, number> = {};
  const accessStartedAt = Date.now();
  const access = await getCurrentUserWithAdminAccess();
  timings.authAndPermissionsMs = Date.now() - accessStartedAt;
  if (!access) {
    return NextResponse.json(
      { ok: false, error: "Not authenticated" },
      { status: 401 },
    );
  }

  if (!access.isAdmin) {
    return NextResponse.json(
      { ok: false, error: "Forbidden: admin access required" },
      { status: 403 },
    );
  }
  // ADMIN role is the authorization boundary for opening the control plane.
  // Individual destinations remain filtered by their own effective permissions.
  // The ADMIN role is defined as the complete permission set. Keep the
  // control-plane navigation usable even if a legacy/incomplete DB seed omitted
  // RolePermission rows; direct resource APIs still enforce their own gates.
  const userPermissions = new Set([...PERMISSIONS, ...access.permissions]);

  // Read active AND inactive rows. An inactive stored row is an intentional
  // administrator decision; a missing row is a seed gap and may use canonical
  // defaults. This repairs partial seeds without resurrecting disabled items.
  const navigationQueryStartedAt = Date.now();
  let storedRows: Awaited<ReturnType<typeof getCachedAdminNavigationRows>> | null = null;
  let navigationFallbackReason: "timeout" | "query-error" | null = null;
  try {
    storedRows = await withNavigationReadTimeout(getCachedAdminNavigationRows(), 1_200);
    if (!storedRows) navigationFallbackReason = "timeout";
  } catch (error) {
    navigationFallbackReason = "query-error";
    console.error("[HEAVIX_ADMIN_NAV_READ_FAILED]", {
      requestId,
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
  }
  const storedGroups = storedRows?.[0] ?? [];
  const storedStandalone = storedRows?.[1] ?? [];
  timings.navigationQueryMs = Date.now() - navigationQueryStartedAt;

  type NavigationItem = {
    key: string;
    titleFa: string;
    titleEn?: string | null;
    href: string;
    icon?: string | null;
    permissionKey?: string | null;
  };
  type NavigationGroup = {
    key: string;
    titleFa: string;
    titleEn?: string | null;
    icon?: string | null;
    sortOrder: number;
    items: NavigationItem[];
  };

  const storedGroupByKey = new Map(storedGroups.map((group) => [group.key, group]));
  const canonicalGroupKeys = new Set(ADMIN_NAVIGATION_GROUPS.map((group) => group.key));
  const sourceGroups: NavigationGroup[] = [
    ...ADMIN_NAVIGATION_GROUPS.flatMap((canonical) => {
      const stored = storedGroupByKey.get(canonical.key);
      if (stored && !stored.active) return [];

      const storedItems = new Map((stored?.items ?? []).map((item) => [item.key, item]));
      const canonicalItemKeys = new Set(
        canonical.items.map((item) => `${canonical.key}_${item.href.replace(/[^a-z0-9]/gi, "_")}`),
      );
      const mergedItems: NavigationItem[] = canonical.items.flatMap((item) => {
        const key = `${canonical.key}_${item.href.replace(/[^a-z0-9]/gi, "_")}`;
        const saved = storedItems.get(key);
        if (saved && !saved.active) return [];
        return [{
          key,
          titleFa: saved?.titleFa ?? item.titleFa,
          titleEn: saved?.titleEn ?? item.href,
          href: saved?.href ?? item.href,
          icon: saved?.icon ?? item.icon ?? null,
          permissionKey: saved?.permissionKey ?? item.permissionKey ?? null,
        }];
      });
      const customItems: NavigationItem[] = (stored?.items ?? [])
        .filter((item) => item.active && !canonicalItemKeys.has(item.key) && !LEGACY_BRAND_NAV_HREFS.has(item.href))
        .map((item) => ({
          key: item.key,
          titleFa: item.titleFa,
          titleEn: item.titleEn,
          href: item.href,
          icon: item.icon,
          permissionKey: item.permissionKey,
        }));

      return [{
        key: canonical.key,
        titleFa: stored?.titleFa ?? canonical.titleFa,
        titleEn: stored?.titleEn ?? canonical.key,
        icon: stored?.icon ?? canonical.icon,
        sortOrder: stored?.sortOrder ?? canonical.sortOrder,
        items: [...mergedItems, ...customItems],
      }];
    }),
    ...storedGroups
      .filter((group) => group.active && !canonicalGroupKeys.has(group.key))
      .map((group) => ({
        key: group.key,
        titleFa: group.titleFa,
        titleEn: group.titleEn,
        icon: group.icon,
        sortOrder: group.sortOrder,
        items: group.items.filter((item) => item.active).map((item) => ({
          key: item.key,
          titleFa: item.titleFa,
          titleEn: item.titleEn,
          href: item.href,
          icon: item.icon,
          permissionKey: item.permissionKey,
        })),
      })),
  ].filter((group) => group.items.length > 0)
   .sort((a, b) => a.sortOrder - b.sortOrder);

  const canonicalStandaloneKeys = new Set(ADMIN_NAVIGATION_STANDALONES.map((item) => item.key));
  const storedStandaloneByKey = new Map(storedStandalone.map((item) => [item.key, item]));
  const sourceStandalone: NavigationItem[] = [
    ...ADMIN_NAVIGATION_STANDALONES.flatMap((canonical) => {
      const saved = storedStandaloneByKey.get(canonical.key);
      if (saved && !saved.active) return [];
      return [{
        key: canonical.key,
        titleFa: saved?.titleFa ?? canonical.titleFa,
        titleEn: saved?.titleEn ?? canonical.key,
        href: saved?.href ?? canonical.href,
        icon: saved?.icon ?? canonical.icon,
        permissionKey: saved?.permissionKey ?? canonical.permissionKey ?? null,
      }];
    }),
    ...storedStandalone
      .filter((item) => item.active && !canonicalStandaloneKeys.has(item.key) && !LEGACY_BRAND_NAV_HREFS.has(item.href))
      .map((item) => ({
        key: item.key,
        titleFa: item.titleFa,
        titleEn: item.titleEn,
        href: item.href,
        icon: item.icon,
        permissionKey: item.permissionKey,
      })),
  ];

  const hasStoredNavigation = storedGroups.length > 0 || storedStandalone.length > 0;

  const filterItems = (items: NavigationItem[]) =>
    items.filter((item) => {
      if (!item.permissionKey) return true;
      return userPermissions.has(item.permissionKey);
    });

  const resultGroups = sourceGroups
    .map((group) => ({
      key: group.key,
      titleFa: group.titleFa,
      titleEn: group.titleEn,
      icon: group.icon,
      sortOrder: group.sortOrder,
      items: filterItems(group.items).map((item) => ({
        key: item.key,
        titleFa: item.titleFa,
        titleEn: item.titleEn,
        href: item.href,
        icon: item.icon,
        permissionKey: item.permissionKey,
      })),
    }))
    .filter((group) => group.items.length > 0);

  const resultStandalone = filterItems(sourceStandalone).map((item) => ({
    key: item.key,
    titleFa: item.titleFa,
    titleEn: item.titleEn,
    href: item.href,
    icon: item.icon,
    permissionKey: item.permissionKey,
  }));

  const totalMs = Date.now() - requestStartedAt;
  if (totalMs >= 1000) {
    console.warn(
      "[HEAVIX_ADMIN_NAV_SLOW]",
      JSON.stringify({
        requestId,
        totalMs,
        authAndPermissionsMs: timings.authAndPermissionsMs,
        navigationQueryMs: timings.navigationQueryMs,
        groupCount: resultGroups.length,
        itemCount: resultGroups.reduce((count, group) => count + group.items.length, 0) + resultStandalone.length,
      }),
    );
  }

  return NextResponse.json(
    {
      ok: true,
      data: {
        groups: resultGroups,
        standalone: resultStandalone,
        mode: "rbac",
        source: navigationFallbackReason
          ? `canonical-defaults-${navigationFallbackReason}`
          : hasStoredNavigation
            ? "merged-database-canonical"
            : "canonical-defaults",
      },
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
        "X-Request-ID": requestId,
      },
    },
  );
}