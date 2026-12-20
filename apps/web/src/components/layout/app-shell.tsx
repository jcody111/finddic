"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import {
  BookMarked,
  FilePenLine,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  Languages,
  Layers,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Sun,
  User,
} from "lucide-react";
import { useLexoraStore } from "@/store/use-lexora-store";
import { cn, getInitials } from "@/lib/utils";
import { QuickAddModal } from "@/components/quick-add/quick-add-modal";
import { GlobalSearchModal } from "@/components/layout/global-search-modal";
import { ToastViewport } from "@/components/ui/toast-viewport";

export function LexoraMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-xs font-bold text-sm tracking-tight select-none",
        className,
      )}
    >
      L
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  const tBrand = useTranslations("brand");
  const tSearch = useTranslations("search");
  const { resolvedTheme, setTheme } = useTheme();

  const hydrated = useLexoraStore((s) => s.hydrated);
  const locale = useLexoraStore((s) => s.locale);
  const setLocale = useLexoraStore((s) => s.setLocale);
  const sidebarCollapsed = useLexoraStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useLexoraStore((s) => s.toggleSidebar);
  const openQuickAdd = useLexoraStore((s) => s.openQuickAdd);
  const setSearchOpen = useLexoraStore((s) => s.setSearchOpen);
  const profile = useLexoraStore((s) => s.snapshot.profile);

  const primaryNav = [
    { href: "/dashboard", label: t("dashboard"), icon: Home },
    { href: "/collections", label: t("collections"), icon: FolderOpen },
    { href: "/vocabulary", label: t("vocabulary"), icon: BookMarked },
    { href: "/sources", label: t("sources"), icon: Layers },
    { href: "/review", label: t("review"), icon: GraduationCap },
    { href: "/reader", label: t("reader"), icon: FileText },
    { href: "/editor", label: t("editor"), icon: FilePenLine },
  ];

  const secondaryNav = [
    { href: "/profile", label: t("profile"), icon: User },
    { href: "/settings", label: t("settings"), icon: Settings },
  ];

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/" || pathname === "/dashboard";
    if (href === "/vocabulary") return pathname.startsWith("/vocabulary") || pathname.startsWith("/words/");
    return pathname.startsWith(href);
  };

  const toggleLocale = () => setLocale(locale === "en" ? "fa" : "en");
  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      {/* Desktop collapsible sidebar */}
      <aside
        className={cn(
          "hidden md:flex flex-col shrink-0 border-e border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 sticky top-0 h-screen z-20",
          sidebarCollapsed ? "w-[68px]" : "w-[244px]",
        )}
      >
        <div
          className={cn(
            "flex h-15 items-center border-b border-[var(--border-subtle)] px-3.5",
            sidebarCollapsed ? "justify-center" : "justify-between",
          )}
        >
          <Link href="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <LexoraMark />
            {!sidebarCollapsed ? (
              <div className="min-w-0">
                <p className="ltr-text text-sm font-bold tracking-tight text-[var(--fg)] leading-none">
                  {tBrand("name")}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)] leading-tight">
                  {tBrand("tagline")}
                </p>
              </div>
            ) : null}
          </Link>
        </div>

        {/* Quick actions */}
        <div className="p-2.5 space-y-1.5">
          <button
            type="button"
            onClick={() => openQuickAdd()}
            className={cn(
              "flex w-full items-center gap-2 rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors shadow-xs h-9.5 text-sm font-medium cursor-pointer",
              sidebarCollapsed ? "justify-center px-0" : "px-3",
            )}
            title={t("quickAdd")}
          >
            <Plus className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed ? <span className="truncate">{t("quickAdd")}</span> : null}
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className={cn(
              "flex w-full items-center rounded-lg border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors h-9 text-xs cursor-pointer",
              sidebarCollapsed ? "justify-center px-0" : "justify-between px-2.5",
            )}
            title={t("search")}
          >
            <span className="flex items-center gap-2 min-w-0">
              <Search className="h-3.5 w-3.5 shrink-0" />
              {!sidebarCollapsed ? <span className="truncate">{t("search")}</span> : null}
            </span>
            {!sidebarCollapsed ? (
              <kbd className="ltr-text rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px]">
                ⌘K
              </kbd>
            ) : null}
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-2.5 py-1 space-y-0.5">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg h-9.5 text-sm font-medium transition-colors",
                  sidebarCollapsed ? "justify-center px-0" : "px-2.5",
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)]",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!sidebarCollapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}

          <div className="my-3 border-t border-[var(--border-subtle)]" />

          {secondaryNav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg h-9.5 text-sm font-medium transition-colors",
                  sidebarCollapsed ? "justify-center px-0" : "px-2.5",
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)]",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!sidebarCollapsed ? <span className="truncate">{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>

        {/* Bottom controls */}
        <div className="border-t border-[var(--border-subtle)] p-2.5 space-y-1.5">
          <div
            className={cn(
              "flex items-center gap-1",
              sidebarCollapsed ? "flex-col" : "justify-between",
            )}
          >
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              title="Toggle theme"
              aria-label="Toggle theme"
            >
              <Sun className="h-4 w-4 hidden dark:block" />
              <Moon className="h-4 w-4 block dark:hidden" />
            </button>

            <button
              type="button"
              onClick={toggleLocale}
              className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              title="Switch language"
            >
              <Languages className="h-3.5 w-3.5" />
              {!sidebarCollapsed ? (
                <span>{locale === "en" ? "فارسی" : "EN"}</span>
              ) : null}
            </button>

            <button
              type="button"
              onClick={toggleSidebar}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
              title={sidebarCollapsed ? t("expandSidebar") : t("collapseSidebar")}
              aria-label={sidebarCollapsed ? t("expandSidebar") : t("collapseSidebar")}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4 rtl:rotate-180" />
              ) : (
                <PanelLeftClose className="h-4 w-4 rtl:rotate-180" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Mobile top header */}
        <header className="sticky top-0 z-20 flex md:hidden h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur px-4">
          <Link href="/dashboard" className="flex items-center gap-2">
            <LexoraMark className="h-7 w-7 text-xs" />
            <span className="ltr-text text-sm font-bold tracking-tight">
              {tBrand("name")}
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
              aria-label={tSearch("title")}
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
            <button
              type="button"
              onClick={toggleLocale}
              className="flex h-9 items-center justify-center rounded-lg px-2 text-xs font-semibold text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
              aria-label="Switch language"
            >
              {locale === "en" ? "FA" : "EN"}
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)] cursor-pointer"
              aria-label="Toggle theme"
            >
              <Sun className="h-[18px] w-[18px] hidden dark:block" />
              <Moon className="h-[18px] w-[18px] block dark:hidden" />
            </button>
            <Link
              href="/settings"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--fg-secondary)] hover:bg-[var(--surface-muted)]"
              aria-label={t("settings")}
            >
              <Settings className="h-[18px] w-[18px]" />
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 md:pb-10">
          {!hydrated ? (
            <div className="flex min-h-[50vh] items-center justify-center">
              <div className="flex flex-col items-center gap-3 text-[var(--fg-muted)]">
                <LexoraMark className="h-10 w-10 text-base animate-pulse" />
                <p className="text-xs">LEXORA</p>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Mobile 5-item bottom navigation with prominent central Add button */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          <Link
            href="/dashboard"
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors",
              isActive("/dashboard")
                ? "text-[var(--accent)]"
                : "text-[var(--fg-muted)]",
            )}
          >
            <Home className="h-5 w-5" />
            <span className="truncate max-w-[64px]">{t("dashboard")}</span>
          </Link>

          <Link
            href="/collections"
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors",
              isActive("/collections")
                ? "text-[var(--accent)]"
                : "text-[var(--fg-muted)]",
            )}
          >
            <FolderOpen className="h-5 w-5" />
            <span className="truncate max-w-[64px]">{t("collections")}</span>
          </Link>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openQuickAdd()}
              aria-label={t("quickAdd")}
              className="-mt-6 flex h-13 w-13 items-center justify-center rounded-2xl bg-[var(--accent)] text-white shadow-lg shadow-[var(--accent)]/30 hover:bg-[var(--accent-hover)] active:scale-95 transition-all cursor-pointer border-4 border-[var(--bg)]"
            >
              <Plus className="h-6 w-6" />
            </button>
          </div>

          <Link
            href="/vocabulary"
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors",
              isActive("/vocabulary")
                ? "text-[var(--accent)]"
                : "text-[var(--fg-muted)]",
            )}
          >
            <BookMarked className="h-5 w-5" />
            <span className="truncate max-w-[64px]">{t("vocabulary")}</span>
          </Link>

          <Link
            href="/profile"
            className={cn(
              "flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors",
              isActive("/profile")
                ? "text-[var(--accent)]"
                : "text-[var(--fg-muted)]",
            )}
          >
            {profile?.avatar ? (
              <img
                src={profile.avatar}
                alt={profile.displayName}
                className="h-5 w-5 rounded-full object-cover"
              />
            ) : (
              <span
                className={cn(
                  "flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold border",
                  isActive("/profile")
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--fg-secondary)]",
                )}
              >
                {getInitials(profile?.displayName)}
              </span>
            )}
            <span className="truncate max-w-[64px]">{t("profile")}</span>
          </Link>
        </div>
      </nav>

      {/* Global modals & toasts */}
      <QuickAddModal />
      <GlobalSearchModal />
      <ToastViewport />
    </div>
  );
}
