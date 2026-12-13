import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUserWithAdminAccess } from "@/lib/auth";
import LogoutButton from "./LogoutButton";
import AdminSidebarNav from "@/components/admin/AdminSidebarNav";
import AdminNavigationProvider from "@/components/admin/AdminNavigationProvider";
import { ReactQueryProvider } from "@/components/admin/react-query-provider";
import { buildCanonicalAdminNavigation } from "@/lib/admin/navigation-defaults";

/* =========================================================
   ADMIN LAYOUT — Aria-style RTL sidebar + topbar.
   STEP 03: Legacy AdminSession path REMOVED.
   Access rules (hardened RBAC):
     • user session cookie with ADMIN UserRole (RBAC)       → allowed
     • user session cookie with non-admin role              → /dashboard
     • not authenticated at all                             → /login
========================================================= */

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // STEP 03: RBAC-only path — no more AdminSession cookie fallback.
  const access = await getCurrentUserWithAdminAccess();
  if (!access) redirect("/login");
  if (!access.isAdmin) redirect("/dashboard");
  const hasNavigationRead = access.permissions.includes("admin.navigation.read");
  const initialNav = hasNavigationRead
    ? buildCanonicalAdminNavigation(access.permissions)
    : null;
  const initialNavError = hasNavigationRead
    ? null
    : "مجوز admin.navigation.read برای این حساب فعال نیست. دسترسی‌های نقش مدیر باید با Seed استاندارد RBAC همگام شود.";

  return (
    <ReactQueryProvider>
      <AdminNavigationProvider initialNav={initialNav} initialError={initialNavError}>
      <div
        dir="rtl"
        className="min-h-screen bg-zinc-100 text-zinc-900"
      >
      {/* Sidebar */}
      <aside
        data-admin-sidebar
        className="fixed inset-y-0 right-0 z-[100] flex flex-col bg-zinc-950 text-white shadow-2xl"
        style={{ width: "var(--admin-sidebar-width, 18rem)" }}
      >
        {/* Logo */}
        <div className="shrink-0 border-b border-zinc-800 px-5 py-5">
          <div className="flex items-center justify-center gap-3">
            { }
            <img
              src="/logos/heavix-logo.svg"
              alt="HEAVIX"
              className="h-9 w-auto max-w-full object-contain"
            />
          </div>
        </div>

        {/* Navigation */}
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <AdminSidebarNav />
        </nav>

        {/* Logout */}
        <div className="shrink-0 border-t border-zinc-800 p-3">
          <LogoutButton />
        </div>
      </aside>

      {/* Main area */}
      <div
        className="flex min-h-screen min-w-0 flex-col"
        style={{ marginRight: "var(--admin-sidebar-width, 18rem)" }}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-40 flex min-h-20 shrink-0 items-center justify-between border-b border-zinc-200 bg-white/95 px-6 shadow-sm backdrop-blur lg:px-8">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-black text-zinc-900">
              پنل مدیریت هویکس
            </h2>
            <p className="mt-1 truncate text-xs text-zinc-500">
              مدیریت آگهی‌ها، برندها و کاربران مارکت‌پلیس صنعتی
            </p>
          </div>
          <div className="mr-4 flex shrink-0 items-center gap-3">
            <Link href="/account/security" className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-[#F58220] hover:text-[#F58220]">پروفایل و امنیت</Link>
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:border-[#F58220] hover:text-[#F58220]"
            >
              مشاهده سایت
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="min-w-0 flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
      </div>
      </AdminNavigationProvider>
    </ReactQueryProvider>
  );
}
