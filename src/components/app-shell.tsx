"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home,
  Wallet,
  CreditCard,
  ReceiptText,
  Package,
  ShoppingCart,
  CalendarDays,
  BookOpen,
  Users,
  UserCircle,
  Bell,
  Menu,
  X,
  Sun,
  Moon,
  LogOut,
  Smartphone,
  Palette,
  Check,
  Plus
} from "lucide-react";
import type { AuthUser } from "@/lib/session";
import {
  applyDarkMode,
  applyThemePalette,
  getStoredDarkMode,
  getStoredPalette,
  SIGFAF_THEMES,
  THEME_CHANGE_EVENT,
  type ThemePaletteId
} from "@/lib/themes";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { FamilyLogo, StatusBadge } from "./primitives";

interface NavItem {
  href: string;
  label: string;
  section: "Cuentas" | "Despensa" | "Hogar";
  icon: React.ComponentType<{ className?: string }>;
  roles: Array<AuthUser["rol"]>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", section: "Cuentas", icon: Home, roles: ["admin", "cogestor", "integrante"] },
  { href: "/finanzas", label: "Finanzas", section: "Cuentas", icon: Wallet, roles: ["admin", "cogestor"] },
  { href: "/tarjetas", label: "Tarjetas", section: "Cuentas", icon: CreditCard, roles: ["admin", "cogestor"] },
  { href: "/facturas", label: "Facturas", section: "Cuentas", icon: ReceiptText, roles: ["admin", "cogestor"] },
  { href: "/movimientos", label: "Movimientos", section: "Cuentas", icon: BookOpen, roles: ["admin", "cogestor"] },
  { href: "/stock", label: "Alacena", section: "Despensa", icon: Package, roles: ["admin", "cogestor", "integrante"] },
  { href: "/supermercado", label: "Modo Súper", section: "Despensa", icon: ShoppingCart, roles: ["admin", "cogestor", "integrante"] },
  { href: "/calendario", label: "Calendario", section: "Hogar", icon: CalendarDays, roles: ["admin", "cogestor", "integrante"] },
  { href: "/usuarios", label: "Familia", section: "Hogar", icon: Users, roles: ["admin"] },
  { href: "/perfil", label: "Perfil y PWA", section: "Hogar", icon: UserCircle, roles: ["admin", "cogestor", "integrante"] }
];

const MOBILE_BOTTOM_ITEMS_GESTION = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/finanzas", label: "Finanzas", icon: Wallet },
  { href: "/stock", label: "Stock", icon: Package },
  { href: "/calendario", label: "Calendario", icon: CalendarDays }
];

const MOBILE_BOTTOM_ITEMS_INTEGRANTE = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/stock", label: "Stock", icon: Package },
  { href: "/supermercado", label: "Súper", icon: ShoppingCart },
  { href: "/calendario", label: "Calendario", icon: CalendarDays }
];

function isNavActive(href: string, activePath: string): boolean {
  if (href === "/") return activePath === "/";
  return activePath === href || activePath.startsWith(`${href}/`);
}

function getRolLabel(rol: AuthUser["rol"]): { label: string; tone: "teal" | "warm" | "neutral" } {
  if (rol === "admin") return { label: "Admin", tone: "teal" };
  if (rol === "cogestor") return { label: "Co-gestor", tone: "warm" };
  return { label: "Integrante", tone: "neutral" };
}

export function AppShell({
  user,
  nombreHogar,
  periodoActual,
  alertasCount,
  faltantesCount,
  children
}: {
  user: AuthUser;
  nombreHogar: string;
  periodoActual: string;
  alertasCount: number;
  faltantesCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [dark, setDark] = React.useState(true);
  const [palette, setPalette] = React.useState<ThemePaletteId>("bosque");
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  // Retroalimentación 0ms al presionar cualquier pestaña antes de que responda el servidor
  const [pendingHref, setPendingHref] = React.useState<string | null>(null);
  const paletteRef = React.useRef<HTMLDivElement | null>(null);

  const allowedNav = React.useMemo(
    () => NAV_ITEMS.filter((i) => i.roles.includes(user.rol)),
    [user.rol]
  );

  // Limpiar estado pendiente ni bien Next.js termina la transición
  React.useEffect(() => {
    setPendingHref(null);
    setMobileMenuOpen(false);
  }, [pathname]);

  // Pre-calentar rutas frecuentes en segundo plano para navegación casi instantánea en celular
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      for (const item of allowedNav) {
        if (item.href !== pathname) {
          router.prefetch(item.href);
        }
      }
    }, 150);
    return () => window.clearTimeout(id);
  }, [allowedNav, pathname, router]);

  React.useEffect(() => {
    const syncTheme = () => {
      const isDark = getStoredDarkMode();
      const savedPalette = getStoredPalette();
      setDark(isDark);
      setPalette(savedPalette);
      document.documentElement.classList.toggle("dark", isDark);
      if (savedPalette === "bosque") {
        document.documentElement.removeAttribute("data-theme");
      } else {
        document.documentElement.setAttribute("data-theme", savedPalette);
      }
    };

    syncTheme();
    window.addEventListener(THEME_CHANGE_EVENT, syncTheme);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, syncTheme);
  }, []);

  React.useEffect(() => {
    if (!paletteOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (paletteRef.current && !paletteRef.current.contains(e.target as Node)) {
        setPaletteOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [paletteOpen]);

  function onNavTap(href: string) {
    if (href !== pathname) {
      setPendingHref(href);
    }
    setMobileMenuOpen(false);
  }

  function toggleTheme() {
    applyDarkMode(!dark);
  }

  function selectPalette(id: ThemePaletteId) {
    applyThemePalette(id);
    setPaletteOpen(false);
  }

  async function handleLogout() {
    setPendingHref("/login");
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const effectivePath = pendingHref ?? pathname;
  const rolMeta = getRolLabel(user.rol);
  const initials = user.nombre
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const sections: Array<"Cuentas" | "Despensa" | "Hogar"> = [
    "Cuentas",
    "Despensa",
    "Hogar"
  ];

  const mobileDockItems =
    user.rol === "integrante"
      ? MOBILE_BOTTOM_ITEMS_INTEGRANTE
      : MOBILE_BOTTOM_ITEMS_GESTION;

  return (
    <div className="relative min-h-screen w-full max-w-[100vw] flex bg-background text-foreground overflow-x-clip">
      {/* BARRA DE PROGRESO INSTANTÁNEA (0ms feedback al tocar cualquier ruta) */}
      {pendingHref ? (
        <div className="no-print fixed top-0 inset-x-0 z-50 h-[2.5px] overflow-hidden bg-primary/20">
          <div className="nav-progress-bar h-full w-1/2 rounded-full bg-gradient-to-r from-primary via-warm to-primary" />
        </div>
      ) : null}

      {/* SIDEBAR ARQUITECTÓNICO ESCRITORIO (>= 1024px) */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border/80 bg-popover z-30">
        <div className="flex flex-col flex-1 overflow-y-auto px-4 py-5 space-y-6">
          <Link
            href="/"
            prefetch={true}
            onClick={() => onNavTap("/")}
            className="flex items-center gap-3 px-1 group"
          >
            <FamilyLogo size={40} />
            <div className="min-w-0">
              <div className="font-editorial text-xl leading-none text-foreground truncate">
                {nombreHogar}
              </div>
              <div className="eyebrow-mono text-muted-foreground mt-1 truncate flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                <span>SIGFAF · {periodoActual}</span>
              </div>
            </div>
          </Link>

          <nav className="space-y-5">
            {sections.map((sec) => {
              const items = allowedNav.filter((i) => i.section === sec);
              if (items.length === 0) return null;
              return (
                <div key={sec} className="space-y-1">
                  <p className="px-3 pb-1 eyebrow-mono text-muted-foreground/80">
                    {sec}
                  </p>
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = isNavActive(item.href, effectivePath);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        prefetch={true}
                        onClick={() => onNavTap(item.href)}
                        className={cn(
                          "flex items-center justify-between rounded-full px-3.5 py-2.5 text-xs font-semibold tracking-wide transition-[transform,background-color,color] duration-75 active:scale-[0.98]",
                          active
                            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20"
                            : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {item.href === "/stock" && faltantesCount > 0 ? (
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold tabular-money",
                              active
                                ? "bg-black/20 text-primary-foreground"
                                : "bg-warm text-warm-foreground"
                            )}
                          >
                            {faltantesCount}
                          </span>
                        ) : active ? (
                          <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground/90 shrink-0" />
                        ) : null}
                      </Link>
                    );
                  })}
                </div>
              );
            })}
          </nav>

          {/* Acción rápida punteada estilo Santuario */}
          <div className="pt-1">
            <Link
              href={user.rol === "integrante" ? "/supermercado" : "/finanzas?tab=varios"}
              prefetch={true}
              onClick={() =>
                onNavTap(
                  user.rol === "integrante" ? "/supermercado" : "/finanzas"
                )
              }
              className="w-full flex items-center justify-center gap-2 rounded-2xl border border-dashed border-warm/45 bg-warm/[0.06] hover:bg-warm/[0.13] px-3.5 py-2.5 text-xs font-semibold text-warm transition-colors active:scale-[0.98]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>
                {user.rol === "integrante"
                  ? "Abrir Modo Súper"
                  : "Registrar gasto"}
              </span>
            </Link>
          </div>
        </div>

        <div className="border-t border-border/80 p-4">
          <div className="flex items-center gap-2.5 rounded-2xl bg-card border border-border/70 p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warm/20 text-warm font-bold text-xs">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-bold">{user.nombre}</div>
              <StatusBadge tone={rolMeta.tone} className="mt-0.5 text-[10px] px-2 py-0">
                {rolMeta.label}
              </StatusBadge>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => void handleLogout()}
              title="Cerrar sesión"
              className="h-8 w-8"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <div className="relative z-10 flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* TOPBAR FLOTANTE LIVIANO (Capa 1 de 2 de blur) */}
        <header className="no-print sticky top-0 z-20 px-3 pt-2.5 pb-1 lg:px-6 lg:pt-3">
          <div className="editorial-pill rounded-full h-12 sm:h-13 px-3 sm:px-4 flex items-center justify-between gap-2 max-w-6xl mx-auto">
            <div className="flex items-center gap-2 min-w-0">
              <Link
                href="/"
                prefetch={true}
                onClick={() => onNavTap("/")}
                className="flex lg:hidden items-center gap-2 min-w-0"
              >
                <FamilyLogo size={30} />
                <div className="min-w-0">
                  <div className="font-editorial text-base leading-none truncate">
                    {nombreHogar}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5 tabular-money truncate">
                    {periodoActual} · {user.nombre.split(" ")[0]}
                  </div>
                </div>
              </Link>
              <div className="hidden lg:flex items-center gap-2.5 text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-warm" />
                <span className="eyebrow-mono text-muted-foreground">
                  PERÍODO ACTIVO
                </span>
                <span className="rounded-full bg-secondary px-2.5 py-0.5 tabular-money font-bold text-foreground">
                  {periodoActual}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Link
                href="/"
                prefetch={true}
                onClick={() => onNavTap("/")}
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 hover:bg-secondary h-8 px-2.5 text-xs font-semibold transition-transform active:scale-95"
                title="Ver avisos del hogar"
              >
                <Bell className="h-3.5 w-3.5 text-warm" />
                <span className="hidden sm:inline">Avisos</span>
                <span className="rounded-full bg-warm px-1.5 text-[10px] font-bold text-warm-foreground tabular-money">
                  {alertasCount}
                </span>
              </Link>

              {/* SELECTOR DE TEMÁTICAS */}
              <div className="relative" ref={paletteRef}>
                <button
                  type="button"
                  onClick={() => setPaletteOpen((v) => !v)}
                  title="Cambiar temática de colores"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 hover:bg-secondary h-8 px-2.5 text-xs font-semibold transition-transform active:scale-95"
                >
                  <Palette className="h-3.5 w-3.5 text-primary" />
                  <span className="hidden sm:inline">Temas</span>
                </button>

                {paletteOpen ? (
                  <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-popover p-2.5 shadow-2xl z-40 space-y-1">
                    <p className="px-2 py-1 eyebrow-mono text-muted-foreground">
                      Temática de colores
                    </p>
                    {SIGFAF_THEMES.map((t) => {
                      const active = palette === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => selectPalette(t.id)}
                          className={cn(
                            "w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors active:scale-[0.98]",
                            active
                              ? "bg-primary/15 text-foreground font-bold"
                              : "hover:bg-secondary text-foreground"
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <span className="flex items-center -space-x-1 shrink-0">
                              <span
                                className="h-4 w-4 rounded-full border border-white/60"
                                style={{ backgroundColor: t.primaryHex }}
                              />
                              <span
                                className="h-4 w-4 rounded-full border border-white/60"
                                style={{ backgroundColor: t.warmHex }}
                              />
                            </span>
                            <span className="truncate text-xs">{t.nombre}</span>
                          </span>
                          {active ? (
                            <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                title="Alternar Claro / Oscuro"
                className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 hover:bg-secondary h-8 px-2.5 text-xs font-semibold transition-transform active:scale-95"
              >
                {dark ? <Sun className="h-3.5 w-3.5 text-warm" /> : <Moon className="h-3.5 w-3.5" />}
                <span className="hidden sm:inline">{dark ? "Claro" : "Oscuro"}</span>
              </button>

              <Link
                href="/perfil"
                prefetch={true}
                onClick={() => onNavTap("/perfil")}
                className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/80 hover:bg-secondary h-8 px-3 text-xs font-semibold transition-transform active:scale-95"
              >
                <Smartphone className="h-3.5 w-3.5 text-primary" />
                <span>App</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleLogout()}
                className="lg:hidden inline-flex items-center justify-center rounded-full border border-border/80 bg-card/80 hover:bg-secondary h-8 w-8 text-muted-foreground active:scale-95"
                title="Cerrar sesión"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </header>

        {/* ÁREA DE PÁGINA (con transición fluida al cambiar de ruta y margen seguro para Dock) */}
        <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto px-3.5 pt-3 pb-28 sm:px-6 sm:pt-5 lg:pb-10 overflow-x-clip">
          <div key={pathname} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>

      {/* CAJÓN DE MENÚ MÓVIL (< 1024px) */}
      {mobileMenuOpen ? (
        <div
          className="no-print fixed inset-0 z-50 bg-black/60 flex flex-col justify-end lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="rounded-t-3xl border-t border-border bg-popover p-5 pb-8 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div className="flex items-center gap-2.5">
                <FamilyLogo size={34} />
                <div>
                  <p className="font-editorial text-lg leading-none">{nombreHogar}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {user.nombre} · {rolMeta.label}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {allowedNav.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item.href, effectivePath);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => onNavTap(item.href)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-xs font-bold transition-transform active:scale-[0.97]",
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-card border-border/80 text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}

      {/* DOCK FLOTANTE ISLA MÓVIL (< 1024px — Capa 2 de 2 de blur, estilo Biblioteca) */}
      <nav
        aria-label="Navegación principal móvil"
        className="no-print fixed bottom-3 inset-x-3 z-30 h-16 rounded-full editorial-pill grid grid-cols-5 px-1.5 lg:hidden"
      >
        {mobileDockItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.href, effectivePath);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={() => onNavTap(item.href)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-bold tracking-wide transition-transform duration-75 active:scale-90",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex items-center justify-center h-8 w-11 rounded-full transition-colors duration-75",
                  active ? "bg-primary/18 text-primary" : "bg-transparent"
                )}
              >
                <Icon className="h-[19px] w-[19px]" />
              </span>
              <span className="leading-none">{item.label}</span>
              {item.href === "/stock" && faltantesCount > 0 ? (
                <span className="absolute top-1 right-2.5 min-w-[16px] h-4 rounded-full bg-warm px-1 text-[9px] font-bold text-warm-foreground flex items-center justify-center tabular-money">
                  {faltantesCount}
                </span>
              ) : null}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-bold tracking-wide transition-transform duration-75 active:scale-90",
            mobileMenuOpen ? "text-primary" : "text-muted-foreground"
          )}
        >
          <span
            className={cn(
              "flex items-center justify-center h-8 w-11 rounded-full transition-colors duration-75",
              mobileMenuOpen ? "bg-primary/18 text-primary" : "bg-transparent"
            )}
          >
            <Menu className="h-[19px] w-[19px]" />
          </span>
          <span className="leading-none">Menú</span>
        </button>
      </nav>
    </div>
  );
}
