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
  Check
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
  icon: React.ComponentType<{ className?: string }>;
  roles: Array<AuthUser["rol"]>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", icon: Home, roles: ["admin", "cogestor", "integrante"] },
  { href: "/finanzas", label: "Finanzas", icon: Wallet, roles: ["admin", "cogestor"] },
  { href: "/tarjetas", label: "Tarjetas", icon: CreditCard, roles: ["admin", "cogestor"] },
  { href: "/facturas", label: "Facturas", icon: ReceiptText, roles: ["admin", "cogestor"] },
  { href: "/stock", label: "Alacena", icon: Package, roles: ["admin", "cogestor", "integrante"] },
  { href: "/supermercado", label: "Modo Súper", icon: ShoppingCart, roles: ["admin", "cogestor", "integrante"] },
  { href: "/calendario", label: "Calendario", icon: CalendarDays, roles: ["admin", "cogestor", "integrante"] },
  { href: "/movimientos", label: "Movimientos", icon: BookOpen, roles: ["admin", "cogestor"] },
  { href: "/usuarios", label: "Familia", icon: Users, roles: ["admin"] },
  { href: "/perfil", label: "Mi Perfil / PWA", icon: UserCircle, roles: ["admin", "cogestor", "integrante"] }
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

function isNavActive(href: string, pathname: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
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
  const [dark, setDark] = React.useState(false);
  const [palette, setPalette] = React.useState<ThemePaletteId>("bosque");
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const paletteRef = React.useRef<HTMLDivElement | null>(null);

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

  function toggleTheme() {
    applyDarkMode(!dark);
  }

  function selectPalette(id: ThemePaletteId) {
    applyThemePalette(id);
    setPaletteOpen(false);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const allowedNav = NAV_ITEMS.filter((i) => i.roles.includes(user.rol));
  const rolMeta = getRolLabel(user.rol);
  const initials = user.nombre
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative min-h-screen w-full max-w-[100vw] flex bg-background text-foreground overflow-x-hidden">
      {/* FONDO ATMOSFÉRICO GLOBAL (Haces diagonales + anillo luminoso acorde a la temática activa) */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div
          className="absolute -inset-[25%] opacity-20 dark:opacity-45 transition-opacity"
          style={{
            backgroundImage:
              "repeating-linear-gradient(122deg, transparent 0px, transparent 130px, hsl(var(--primary) / 0.06) 131px, hsl(var(--primary) / 0.11) 150px, transparent 210px)"
          }}
        />
        <div className="hidden dark:block absolute -top-40 left-[22%] h-[140%] w-px rotate-[28deg] bg-gradient-to-b from-transparent via-white/15 to-transparent blur-[1px]" />
        <div
          className="absolute -right-36 -top-24 h-[520px] w-[520px] rounded-full blur-3xl opacity-20 dark:opacity-35"
          style={{
            background:
              "radial-gradient(circle, hsl(var(--primary) / 0.55) 0%, hsl(var(--warm) / 0.25) 55%, transparent 75%)"
          }}
        />
        <div
          className="hidden dark:block absolute -right-28 top-1/2 -translate-y-1/2 h-[460px] w-[460px] rounded-full border-[20px]"
          style={{
            borderColor: "hsl(var(--primary) / 0.08)",
            boxShadow:
              "0 0 80px hsl(var(--primary) / 0.14), inset 0 0 60px hsl(var(--warm) / 0.08)"
          }}
        />
      </div>

      {/* SIDEBAR ESCRITORIO (>= 1024px) */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border/75 bg-card/75 backdrop-blur-2xl z-30">
        <div className="flex flex-col flex-1 overflow-y-auto p-4 space-y-5">
          <Link href="/" className="flex items-center gap-3 px-1">
            <FamilyLogo size={40} />
            <div className="min-w-0">
              <div className="font-extrabold text-sm leading-tight truncate">
                {nombreHogar}
              </div>
              <div className="text-[11px] text-muted-foreground truncate">
                Cuentas y Alacena · SIGFAF
              </div>
            </div>
          </Link>

          <nav className="space-y-1">
            {allowedNav.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item.href, pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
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
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-money",
                        active ? "bg-white/25 text-white" : "bg-warm text-white"
                      )}
                    >
                      {faltantesCount}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-border p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warm/15 text-warm font-extrabold text-xs">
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
              onClick={handleLogout}
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      {/* CONTENIDO PRINCIPAL */}
      <div className="relative z-10 flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* TOPBAR ADAPTATIVO */}
        <header className="no-print sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border/75 bg-card/70 backdrop-blur-2xl px-4 lg:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="flex lg:hidden items-center gap-2">
              <FamilyLogo size={32} />
              <div className="min-w-0">
                <div className="text-xs font-extrabold leading-none truncate">
                  {nombreHogar}
                </div>
                <div className="text-[10px] text-muted-foreground mt-0.5 tabular-money">
                  {periodoActual} · {user.nombre.split(" ")[0]}
                </div>
              </div>
            </Link>
            <div className="hidden lg:flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-bold text-foreground">{nombreHogar}</span>
              <span>·</span>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 tabular-money font-semibold text-foreground">
                Período {periodoActual}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/">
                <Bell className="h-3.5 w-3.5 text-warm" />
                <span className="hidden sm:inline">Avisos</span>
                <span className="rounded-full bg-warm px-1.5 py-0.2 text-[11px] font-bold text-white tabular-money">
                  {alertasCount}
                </span>
              </Link>
            </Button>

            {/* SELECTOR DE TEMÁTICAS DE COLOR */}
            <div className="relative" ref={paletteRef}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPaletteOpen((v) => !v)}
                title="Cambiar temática de colores"
                className="gap-1.5"
              >
                <Palette className="h-3.5 w-3.5 text-primary" />
                <span className="hidden sm:inline">Colores</span>
              </Button>

              {paletteOpen ? (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-border bg-card p-2.5 shadow-xl z-40 space-y-1">
                  <p className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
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
                          "w-full flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors",
                          active
                            ? "bg-primary/10 text-foreground font-bold"
                            : "hover:bg-secondary text-foreground"
                        )}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="flex items-center -space-x-1 shrink-0">
                            <span
                              className="h-4 w-4 rounded-full border border-white shadow-sm"
                              style={{ backgroundColor: t.primaryHex }}
                            />
                            <span
                              className="h-4 w-4 rounded-full border border-white shadow-sm"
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

            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              title="Alternar tema Claro Alto Contraste / Oscuro"
              className="gap-1.5"
            >
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{dark ? "Claro" : "Oscuro"}</span>
            </Button>

            <Button asChild variant="outline" size="sm" className="hidden md:inline-flex gap-1.5">
              <Link href="/perfil">
                <Smartphone className="h-3.5 w-3.5" />
                <span>App Móvil</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleLogout}
              className="lg:hidden h-8 w-8"
              title="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {/* ÁREA DE PÁGINA (con espacio inferior en móvil para BottomNav) */}
        <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto p-3.5 sm:p-6 pb-24 lg:pb-10 overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* CAJÓN DE MENÚ MÓVIL (< 1024px) */}
      {mobileMenuOpen ? (
        <div
          className="no-print fixed inset-0 z-50 bg-black/50 flex flex-col justify-end lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="rounded-t-2xl border-t border-border bg-card p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="text-sm font-extrabold">{nombreHogar}</p>
                <p className="text-xs text-muted-foreground">
                  {user.nombre} · {rolMeta.label}
                </p>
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
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border border-border px-3 py-3 text-xs font-bold",
                      isNavActive(item.href, pathname)
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background text-foreground"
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

      {/* BOTTOM BAR MÓVIL FIJA (< 1024px) — 4 accesos + Menú (§4 / §8) */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-30 h-16 border-t border-border/75 bg-card/85 backdrop-blur-2xl grid grid-cols-5 lg:hidden">
        {(user.rol === "integrante"
          ? MOBILE_BOTTOM_ITEMS_INTEGRANTE
          : MOBILE_BOTTOM_ITEMS_GESTION
        ).map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.href, pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold",
                active ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
              {item.href === "/stock" && faltantesCount > 0 ? (
                <span className="absolute top-1.5 right-3 min-w-[16px] h-4 rounded-full bg-warm px-1 text-[10px] font-bold text-white flex items-center justify-center tabular-money">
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
            "flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold",
            mobileMenuOpen ? "text-primary" : "text-muted-foreground"
          )}
        >
          <Menu className="h-5 w-5" />
          <span>Menú</span>
        </button>
      </nav>
    </div>
  );
}
