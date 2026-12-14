"use client";


import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeCheck,
  BellRing,
  ClipboardCheck,
  ClipboardList,
  Dot,
  FolderKanban,
  GraduationCap,
  Globe,
  Lock,
  Menu,
  LogOut,
  LayoutDashboard,
  Mail,
  MessageSquareText,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Users,
  HandCoins,
} from "lucide-react";

import type { AppSession } from "@/lib/app-session";
import { getRoleDefaultPath } from "@/lib/app-access";
import { getAppRoleLabel } from "@/lib/app-role";
import { authClient } from "@/lib/auth/auth-client";
import { resolvePpcHref } from "@/lib/ppc-navigation";
import {
  getLogicalPpcShellPath,
  getVisiblePpcShellNavItems,
  isPpcShellNavItemActive,
  isStudentLevelNavItemActive,
  type PpcShellIcon,
  type PpcShellNavItem,
  type PpcStudentLevelNavItem,
} from "@/lib/ppc-shell";
import {
  parseSidebarCollapsedState,
  PPC_SIDEBAR_STORAGE_KEY,
  serializeSidebarCollapsedState,
} from "@/lib/ppc-shell-state";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { PpcRouteLoadingSkeleton } from "@/components/ppc/route-loading-skeleton";
import adminStyles from "./admin-shell-v3.module.css";

type PpcShellProps = {
  children: React.ReactNode;
  session: AppSession;
  studentLevelNavItems?: PpcStudentLevelNavItem[];
  pathnameOverride?: string;
  churchRole?: string | null;
};

type SidebarNavigationProps = {
  items: PpcShellNavItem[];
  pathname: string;
  logicalPathname: string;
  collapsed: boolean;
  onNavigate?: (href: string) => void;
};

const iconMap: Record<PpcShellIcon, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  admin: BadgeCheck,
  content: FolderKanban,
  staff: Users,
  students: Users,
  review: ClipboardCheck,
  qa: MessageSquareText,
  contact: Mail,
  notifications: BellRing,
  learning: NotebookPen,
  waitlist: ClipboardList,
  pastors: Users,
  giving: HandCoins,
};

const PREFETCHED_ADMIN_PATHS = new Set([
  "/",
  "/platform",
  "/sogp",
  "/staff",
  "/students",
  "/review",
  "/qa",
  "/contact",
  "/notifications",
]);

const AdminDashboardPreview = dynamic(
  () =>
    import("@/components/ppc/admin-dashboard-client").then(
      (module) => module.AdminDashboardClient,
    ),
  { ssr: false },
);
const AdminPlatformPreview = dynamic(
  () =>
    import("@/components/ppc/admin-platform-client").then(
      (module) => module.AdminPlatformClient,
    ),
  { ssr: false },
);
const AdminSogpPreview = dynamic(
  () =>
    import("@/components/ppc/admin-sogp-page").then(
      (module) => module.AdminSogpPage,
    ),
  { ssr: false },
);
const AdminStaffPreview = dynamic(
  () =>
    import("@/components/ppc/admin-staff-page-client").then(
      (module) => module.AdminStaffPageClient,
    ),
  { ssr: false },
);
const AdminRegistrantsPreview = dynamic(
  () =>
    import("@/components/ppc/admin-registrant-list-cached").then(
      (module) => module.AdminRegistrantListCached,
    ),
  { ssr: false },
);
const AdminReviewPreview = dynamic(
  () =>
    import("@/components/ppc/admin-review-page-client").then(
      (module) => module.AdminReviewPageClient,
    ),
  { ssr: false },
);
const AdminQaPreview = dynamic(
  () =>
    import("@/components/ppc/admin-qa-page-client").then(
      (module) => module.AdminQaPageClient,
    ),
  { ssr: false },
);

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function getSignOutHref(pathname: string): string {
  if (pathname.startsWith("/admin")) {
    return "/admin";
  }

  return "/ppc";
}

function shouldStartNavigation(event: MouseEvent<HTMLAnchorElement>) {
  return !(
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.altKey ||
    event.ctrlKey ||
    event.shiftKey
  );
}

function PendingAdminRoute({ pathname }: { pathname: string }) {
  switch (pathname) {
    case "/admin":
      return <AdminDashboardPreview />;
    case "/admin/platform":
      return <AdminPlatformPreview />;
    case "/admin/sogp":
      return <AdminSogpPreview />;
    case "/admin/staff":
      return <AdminStaffPreview />;
    case "/admin/students":
      return <AdminRegistrantsPreview />;
    case "/admin/review":
      return <AdminReviewPreview />;
    case "/admin/qa":
      return <AdminQaPreview />;
    default:
      return <PpcRouteLoadingSkeleton />;
  }
}

function SidebarNavigation({
  items,
  pathname,
  logicalPathname,
  collapsed,
  onNavigate,
}: SidebarNavigationProps) {
  return (
    <nav className="grid gap-1 px-3 py-4">
      {items.map((item) => {
        const href = resolvePpcHref(pathname, item.path);
        const isActive = isPpcShellNavItemActive(item.path, logicalPathname);
        const Icon = iconMap[item.icon];
        const hideIcon = item.path === "/student" && !collapsed;

        return (
          <Link
            key={item.label}
            href={href}
            title={collapsed ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            onClick={(event) => {
              if (shouldStartNavigation(event)) {
                onNavigate?.(href);
              }
            }}
            className={cn(
              "group relative flex min-h-11 items-center rounded-sm border text-sm font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/70",
              collapsed ? "justify-center px-0" : "gap-3 px-3.5 py-2.5",
              isActive
                ? "border-blue-200 bg-blue-50 text-[var(--color-brand-blue)] shadow-sm visited:text-[var(--color-brand-blue)] [&_span]:text-[var(--color-brand-blue)] [&_svg]:text-[var(--color-brand-blue)]"
                : "border-transparent text-zinc-500 hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900 active:bg-zinc-100",
            )}
          >
            {!hideIcon ? <Icon className="size-4 shrink-0" /> : null}
            {collapsed ? <span className="sr-only">{item.label}</span> : <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

type StudentLevelNavigationProps = {
  items: PpcStudentLevelNavItem[];
  logicalPathname: string;
  pathname: string;
  collapsed: boolean;
  onNavigate?: (href: string) => void;
};

function StudentLevelNavigation({
  items,
  logicalPathname,
  pathname,
  collapsed,
  onNavigate,
}: StudentLevelNavigationProps) {
  return (
    <div className={cn("px-3", collapsed ? "pb-3" : "pb-4")}>
      {!collapsed ? (
        <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
          Levels
        </p>
      ) : null}
      <div className="mt-2 grid gap-1.5">
        {items.map((item) => {
          const isActive = isStudentLevelNavItemActive(item.id, logicalPathname);
          const href = item.href ? resolvePpcHref(pathname, item.href) : undefined;

          const badge = (
            <span
              className={cn(
                "flex shrink-0 items-center justify-center rounded-[4px] border text-[10px] font-semibold transition-colors",
                collapsed ? "size-10" : "size-8",
                item.state === "completed"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : isActive
                    ? "border-blue-800 bg-blue-800 text-white"
                  : item.state === "current"
                    ? "border-blue-800 bg-blue-800 text-white"
                    : "border-zinc-200 bg-zinc-50 text-zinc-400",
              )}
            >
              {item.state === "locked" ? <Lock className="size-3.5" /> : `L${item.id}`}
            </span>
          );

          if (!href) {
            return (
              <div
                key={item.id}
                title={collapsed ? `${item.label} locked` : undefined}
                className={cn(
                  "group relative flex min-h-11 items-center rounded-[4px] border border-zinc-100 bg-zinc-50 text-zinc-400",
                  collapsed ? "justify-center px-0" : "gap-3 px-2.5 py-2",
                )}
              >
                {badge}
                {!collapsed ? (
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-zinc-400">
                      {item.label}
                    </span>
                    <span className="block truncate text-[11px] text-zinc-400">
                      {item.description}
                    </span>
                  </span>
                ) : (
                  <span className="sr-only">{item.label} locked</span>
                )}
              </div>
            );
          }

          return (
            <Link
              key={item.id}
              href={href}
              title={collapsed ? item.label : undefined}
              aria-current={isActive ? "page" : undefined}
              onClick={(event) => {
                if (shouldStartNavigation(event)) {
                  onNavigate?.(href);
                }
              }}
              className={cn(
                "group relative flex min-h-11 items-center rounded-[4px] border transition-[background-color,border-color,color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/70",
                collapsed ? "justify-center px-0" : "gap-3 px-2.5 py-2",
                isActive
                  ? "border-blue-200 bg-blue-50 text-[var(--color-brand-blue)] shadow-sm"
                  : item.state === "current"
                    ? "border-zinc-200 bg-zinc-50 text-zinc-900 hover:bg-zinc-100"
                    : "border-transparent bg-transparent text-zinc-600 hover:border-zinc-200 hover:bg-zinc-50 hover:text-zinc-900",
              )}
            >
              {badge}
              {!collapsed ? (
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block text-xs font-medium",
                      isActive ? "text-zinc-950" : "text-zinc-900",
                    )}
                  >
                    {item.label}
                  </span>
                  <span
                    className={cn(
                      "block truncate text-[11px]",
                      isActive ? "text-zinc-600" : "text-zinc-500",
                    )}
                  >
                    {item.description}
                  </span>
                </span>
              ) : (
                <span className="sr-only">{item.label}</span>
              )}
              {!collapsed && item.state === "completed" ? (
                <span
                  className="ml-auto inline-flex size-7 shrink-0 items-center justify-center rounded-[4px] border border-emerald-200 bg-emerald-50 text-emerald-700"
                  title={`${item.label} completed`}
                >
                  <BadgeCheck className="size-3.5" aria-hidden="true" />
                  <span className="sr-only">{item.label} completed</span>
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

type SidebarFooterProps = {
  collapsed: boolean;
  session: AppSession;
  signOutHref: string;
};

function SidebarFooter({ collapsed, session, signOutHref }: SidebarFooterProps) {
  const roleLabel = getAppRoleLabel(session.user.role);

  return (
    <div className={cn("mt-auto border-t border-zinc-100", collapsed ? "px-2 py-3" : "px-3 py-3")}>
      {collapsed ? (
        <div className="grid justify-items-center gap-2">
          <div
            title={`${session.user.name} (${roleLabel})`}
            className="flex size-10 items-center justify-center rounded-sm border border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-700"
          >
            {getInitials(session.user.name)}
          </div>
          <Link
            href="/"
            title="Visit site"
            className="inline-flex size-10 items-center justify-center rounded-sm border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
          >
            <Globe className="size-4" />
            <span className="sr-only">Visit site</span>
          </Link>
          <button
            type="button"
            title="Sign out"
            onClick={async () => {
              await authClient.signOut();
              window.location.href = signOutHref;
            }}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-sm border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900"
          >
            <LogOut className="size-4" />
            <span className="sr-only">Sign out</span>
          </button>
        </div>
      ) : (
        <div className="rounded-sm border border-zinc-200 bg-zinc-50 p-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-sm border border-zinc-200 bg-white text-xs font-semibold text-zinc-700">
              {getInitials(session.user.name)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-zinc-900">
                {session.user.name}
              </p>
              <p className="text-[11px] text-zinc-500">
                {roleLabel}
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[4px] border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <Globe className="size-3.5" />
              Visit site
            </Link>
            <button
              type="button"
              onClick={async () => {
                await authClient.signOut();
                window.location.href = signOutHref;
              }}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100"
            >
              <LogOut className="size-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type SidebarShellProps = {
  pathname: string;
  logicalPathname: string;
  shellTitle: string;
  collapsed: boolean;
  session: AppSession;
  studentLevelNavItems?: PpcStudentLevelNavItem[];
  onNavigate?: (href: string) => void;
  onToggleCollapse?: () => void;
  signOutHref: string;
  churchRole?: string | null;
};

function SidebarShell({
  pathname,
  logicalPathname,
  shellTitle,
  collapsed,
  session,
  studentLevelNavItems,
  onNavigate,
  onToggleCollapse,
  signOutHref,
  churchRole,
}: SidebarShellProps) {
  const visibleNavItems = getVisiblePpcShellNavItems(session.user.role, churchRole);
  const homeHref = getRoleDefaultPath(session.user.role);

  return (
    <div className="flex h-full flex-col">
      <div className={cn("border-b border-zinc-100", collapsed ? "px-2 py-3" : "px-3 py-3")}>
        <div className={cn("flex items-center", collapsed ? "justify-center" : "justify-between gap-3")}>
          <Link
            href={homeHref}
            onClick={(event) => {
              if (shouldStartNavigation(event)) {
                onNavigate?.(homeHref);
              }
            }}
            className={cn(
              "group flex min-w-0 rounded-sm transition-colors hover:bg-zinc-50",
              collapsed ? "hidden" : "items-center p-1.5",
            )}
            title={collapsed ? shellTitle : undefined}
          >
            {!collapsed ? (
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                  {shellTitle}
                </span>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-zinc-900">
                  {session.user.role === "student" ? "Learning workspace" : "Admin workspace"}
                  <Dot className="size-3 text-zinc-300" />
                </span>
              </span>
            ) : null}
          </Link>

          {onToggleCollapse ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              className={cn(
                "hidden shrink-0 rounded-sm border border-zinc-200 bg-white text-zinc-500 transition-colors hover:bg-zinc-50 hover:text-zinc-900 lg:inline-flex",
                collapsed ? "size-10 items-center justify-center" : "size-10 items-center justify-center",
              )}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      <SidebarNavigation
        items={visibleNavItems}
        pathname={pathname}
        logicalPathname={logicalPathname}
        collapsed={collapsed}
        onNavigate={onNavigate}
      />

      {session.user.role === "student" && studentLevelNavItems?.length ? (
        <StudentLevelNavigation
          items={studentLevelNavItems}
          pathname={pathname}
          logicalPathname={logicalPathname}
          collapsed={collapsed}
          onNavigate={onNavigate}
        />
      ) : null}

      <SidebarFooter
        collapsed={collapsed}
        session={session}
        signOutHref={signOutHref}
      />
    </div>
  );
}

// The sidebar's collapsed preference lives in localStorage. Reading it through
// an external store keeps the server render (null: not loaded yet) and the
// client render consistent without a mount effect. If storage fails, the
// preference is kept in memory for the session.
const sidebarListeners = new Set<() => void>();
let sidebarMemoryValue: boolean | null = null;

function subscribeSidebarPreference(listener: () => void) {
  sidebarListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    sidebarListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function getSidebarPreference(): boolean {
  if (sidebarMemoryValue !== null) {
    return sidebarMemoryValue;
  }
  try {
    return parseSidebarCollapsedState(
      window.localStorage.getItem(PPC_SIDEBAR_STORAGE_KEY),
    );
  } catch {
    return false;
  }
}

function getServerSidebarPreference(): boolean | null {
  return null;
}

function setSidebarPreference(collapsed: boolean) {
  try {
    window.localStorage.setItem(
      PPC_SIDEBAR_STORAGE_KEY,
      serializeSidebarCollapsedState(collapsed),
    );
    sidebarMemoryValue = null;
  } catch {
    // Ignore storage errors and keep the in-memory preference.
    sidebarMemoryValue = collapsed;
  }
  sidebarListeners.forEach((listener) => listener());
}

export function PpcShell({
  children,
  session,
  studentLevelNavItems,
  pathnameOverride,
  churchRole,
}: PpcShellProps) {
  const router = useRouter();
  const currentPathname = usePathname();
  const pathname = pathnameOverride ?? currentPathname;
  const signOutHref = getSignOutHref(pathname);
  const roleLabel = getAppRoleLabel(session.user.role);
  const shellTitle = pathname.startsWith("/admin")
    ? "Pleros Admin"
    : "Pleros Perfecting Course";
  const sidebarPreference = useSyncExternalStore<boolean | null>(
    subscribeSidebarPreference,
    getSidebarPreference,
    getServerSidebarPreference,
  );
  const hasLoadedSidebarPreference = sidebarPreference !== null;
  const isSidebarCollapsed = sidebarPreference ?? false;
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [pendingPathname, setPendingPathname] = useState<string | null>(null);
  const isNavigating = pendingPathname !== null && pendingPathname !== pathname;
  const navigationPathname = pendingPathname ?? pathname;
  const navigationLogicalPathname = getLogicalPpcShellPath(navigationPathname);
  const isAdminShell = pathname.startsWith("/admin");

  // A finished navigation clears the pending path, during render rather than
  // in an effect.
  const [settledPathname, setSettledPathname] = useState(pathname);
  if (pathname !== settledPathname) {
    setSettledPathname(pathname);
    setPendingPathname(null);
  }

  useEffect(() => {
    if (!pathname.startsWith("/admin")) {
      return;
    }

    const prefetchRoutes = () => {
      getVisiblePpcShellNavItems(session.user.role, churchRole)
        .filter((item) => PREFETCHED_ADMIN_PATHS.has(item.path))
        .forEach((item) => {
          router.prefetch(resolvePpcHref(pathname, item.path));
        });
    };

    const idleCallback = window.requestIdleCallback?.(prefetchRoutes);
    if (idleCallback !== undefined) {
      return () => window.cancelIdleCallback(idleCallback);
    }

    const timeoutId = window.setTimeout(prefetchRoutes, 0);
    return () => window.clearTimeout(timeoutId);
  }, [churchRole, pathname, router, session.user.role]);


  return (
    <div
      className={cn(
        "ppc-theme min-h-screen overflow-x-hidden bg-zinc-100/80 text-zinc-900",
        isAdminShell && adminStyles.root,
      )}
    >
      <div
        className={cn(
          "mx-auto min-h-screen w-full max-w-[1520px] grid-cols-1 gap-3 px-3 pb-3 sm:px-4 lg:grid lg:gap-4 lg:p-4",
          isAdminShell && adminStyles.shellGrid,
          isSidebarCollapsed
            ? "lg:grid-cols-[92px_minmax(0,1fr)]"
            : "lg:grid-cols-[282px_minmax(0,1fr)]",
        )}
      >
        <aside
          className={cn(
            "hidden lg:flex",
            hasLoadedSidebarPreference ? "opacity-100" : "opacity-0",
            isAdminShell && adminStyles.sidebarColumn,
          )}
        >
          <div className={cn("sticky top-4 h-[calc(100vh-2rem)] w-full", isAdminShell && adminStyles.sidebarSticky)}>
            <div className={cn("flex h-full flex-col rounded-none border border-zinc-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,40,0.04),0_12px_28px_rgba(15,23,40,0.06)]", isAdminShell && adminStyles.sidebarCard)}>
              <SidebarShell
                pathname={pathname}
                logicalPathname={navigationLogicalPathname}
                shellTitle={shellTitle}
                collapsed={isSidebarCollapsed}
                session={session}
                studentLevelNavItems={studentLevelNavItems}
                signOutHref={signOutHref}
                churchRole={churchRole}
                onToggleCollapse={() => setSidebarPreference(!isSidebarCollapsed)}
                onNavigate={setPendingPathname}
              />
            </div>
          </div>
        </aside>

        <div className={cn("flex min-w-0 flex-1 flex-col gap-3", isAdminShell && adminStyles.contentColumn)}>
          <header className={cn("sticky top-0 z-20 -mx-3 flex min-h-14 items-center justify-between border-b border-[var(--color-brand-blue)] bg-[var(--color-brand-blue)] px-4 py-2 text-white shadow-sm sm:-mx-4 sm:px-6 lg:top-0", isAdminShell && adminStyles.topbar)}>
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileNavOpen(true)}
                className={cn("inline-flex size-10 items-center justify-center rounded-sm border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/15 lg:hidden", isAdminShell && adminStyles.menuButton)}
                aria-label="Open sidebar"
              >
                <Menu className="size-4" />
              </button>
              <div className="min-w-0">
                <p className={cn("ppc-heading truncate text-base font-semibold tracking-[-0.025em] text-white sm:text-lg", isAdminShell && adminStyles.topbarTitle)}>
                  {shellTitle}
                </p>
              </div>
            </div>
            <div className={cn("hidden items-center gap-2 text-[11px] text-white/75 lg:flex", isAdminShell && adminStyles.role)}>
              <GraduationCap className={cn("size-3.5 text-white/60", isAdminShell && adminStyles.roleIcon)} />
              <span>{roleLabel}</span>
            </div>
          </header>

          <main className={cn("min-w-0 flex-1 px-1 pb-4 sm:px-2", isAdminShell && adminStyles.main)}>
            {isNavigating ? <PendingAdminRoute pathname={pendingPathname} /> : children}
          </main>
        </div>
      </div>

      <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
        <SheetContent
          side="left"
          className="ppc-theme w-[88vw] max-w-[320px] rounded-none p-0"
          showCloseButton
        >
          <SidebarShell
            pathname={pathname}
            logicalPathname={navigationLogicalPathname}
            shellTitle={shellTitle}
            collapsed={false}
            session={session}
            studentLevelNavItems={studentLevelNavItems}
            signOutHref={signOutHref}
            churchRole={churchRole}
            onNavigate={(href) => {
              setPendingPathname(href);
              setIsMobileNavOpen(false);
            }}
          />
        </SheetContent>
      </Sheet>
    </div>
  );
}
