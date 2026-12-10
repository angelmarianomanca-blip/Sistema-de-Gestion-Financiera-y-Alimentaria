"use client";

import * as React from "react";
import {
  KeyRound,
  Smartphone,
  Download,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Share,
  MoreVertical,
  Palette,
  Sun,
  Moon,
  Check
} from "lucide-react";
import { cambiarPasswordPropiaAction } from "@/actions/sigfaf.actions";
import { MODULE_BANNERS } from "@/lib/mercaderia-media";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  FamilyLogo,
  Grid,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PerfilClient({
  user,
  nombreHogar
}: {
  user: AuthUser;
  nombreHogar: string;
}) {
  const [passwordActual, setPasswordActual] = React.useState("");
  const [passwordNueva, setPasswordNueva] = React.useState("");
  const [passwordConfirm, setPasswordConfirm] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = React.useState(false);
  const [palette, setPalette] = React.useState<ThemePaletteId>("bosque");
  const [dark, setDark] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      setPalette(getStoredPalette());
      setDark(getStoredDarkMode());
    };
    sync();
    window.addEventListener(THEME_CHANGE_EVENT, sync);
    return () => window.removeEventListener(THEME_CHANGE_EVENT, sync);
  }, []);

  React.useEffect(() => {
    setIsStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((window.navigator as unknown as { standalone?: boolean }).standalone)
    );

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  async function handleInstallPwa() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
      setIsStandalone(true);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (passwordNueva !== passwordConfirm) {
      setFeedback({ type: "err", text: "La confirmación no coincide con la nueva contraseña." });
      return;
    }
    setBusy(true);
    const res = await cambiarPasswordPropiaAction({
      passwordActual,
      passwordNueva
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setPasswordActual("");
    setPasswordNueva("");
    setPasswordConfirm("");
    setFeedback({ type: "ok", text: "Tu contraseña se actualizó correctamente." });
  }

  return (
    <Stack gap="lg">
      <PageHeader
        image={MODULE_BANNERS.perfil.src}
        imageAlt={MODULE_BANNERS.perfil.alt}
        eyebrow={`CUENTA PERSONAL · ${nombreHogar.toUpperCase()}`}
        title="Mi Perfil y App Móvil (PWA)"
        description="Administrá tu contraseña personal, elegí la temática de colores e instalá SIGFAF en el celular."
      />

      {/* SELECTOR VISUAL DE TEMÁTICAS DE COLORES */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" />
                <CardTitle>Temática y Colores de la App</CardTitle>
              </div>
              <CardDescription className="mt-1">
                Elegí la paleta que más te guste. Se guarda en este dispositivo y combina con modo Claro u Oscuro.
              </CardDescription>
            </div>
            <div className="inline-flex rounded-xl border border-border bg-secondary/50 p-1">
              <button
                type="button"
                onClick={() => applyDarkMode(false)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  !dark
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sun className="h-3.5 w-3.5" /> Claro
              </button>
              <button
                type="button"
                onClick={() => applyDarkMode(true)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  dark
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Moon className="h-3.5 w-3.5" /> Oscuro
              </button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {SIGFAF_THEMES.map((t) => {
              const active = palette === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyThemePalette(t.id)}
                  className={`rounded-2xl border p-3.5 text-left transition-all space-y-2 ${
                    active
                      ? "border-2 border-primary bg-primary/5 shadow-sm"
                      : "border-border bg-background hover:bg-secondary/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-6 w-6 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: t.primaryHex }}
                      />
                      <span
                        className="h-5 w-5 rounded-full border border-black/10 shadow-sm"
                        style={{ backgroundColor: t.warmHex }}
                      />
                      <span
                        className="h-4 w-4 rounded-full border border-black/15"
                        style={{ backgroundColor: t.bgHex }}
                      />
                    </div>
                    {active ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                        <Check className="h-3 w-3" /> Activa
                      </span>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-foreground">{t.nombre}</p>
                    <p className="text-[11px] text-muted-foreground">{t.descripcion}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Grid cols={2}>
        {/* CAMBIO DE CONTRASEÑA PROPIA */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-primary" />
              <CardTitle>Tu Cuenta Familiar</CardTitle>
            </div>
            <CardDescription>
              {user.nombre} · {user.email} · Hogar {nombreHogar}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2 rounded-xl bg-secondary/50 px-3 py-2.5 text-xs">
              <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
              <span>
                Rol asignado:{" "}
                <strong className="uppercase">{user.rol}</strong> · Sesión protegida mediante cookie HttpOnly.
              </span>
            </div>

            {feedback ? (
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                  feedback.type === "ok"
                    ? "border-emerald-300 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                {feedback.type === "ok" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <form onSubmit={handleChangePassword} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="pw-curr">Contraseña actual</Label>
                <Input
                  id="pw-curr"
                  type="password"
                  required
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pw-new">Nueva contraseña (mín. 8 caracteres)</Label>
                <Input
                  id="pw-new"
                  type="password"
                  required
                  minLength={8}
                  value={passwordNueva}
                  onChange={(e) => setPasswordNueva(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pw-conf">Confirmar nueva contraseña</Label>
                <Input
                  id="pw-conf"
                  type="password"
                  required
                  minLength={8}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Actualizando..." : "Cambiar mi contraseña"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* INSTALACIÓN PWA MÓVIL */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-warm" />
                <CardTitle>Instalar App en el Celular (PWA)</CardTitle>
              </div>
              <StatusBadge tone={isStandalone ? "green" : "teal"}>
                {isStandalone ? "Instalada" : "Lista para instalar"}
              </StatusBadge>
            </div>
            <CardDescription>
              Accedé con ícono propio desde la pantalla de inicio, en pantalla completa y con el Modo Súper a un toque.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-border bg-secondary/40 p-3.5">
              <FamilyLogo size={46} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-extrabold">{nombreHogar} · SIGFAF</p>
                <p className="text-xs text-muted-foreground">
                  Web App Progresiva · Manifest + Service Worker activos
                </p>
              </div>
              {deferredPrompt ? (
                <Button size="sm" onClick={() => void handleInstallPwa()}>
                  <Download className="h-4 w-4" /> Instalar
                </Button>
              ) : null}
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl border border-border p-3 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <MoreVertical className="h-3.5 w-3.5 text-primary" />
                  Android (Google Chrome / Edge)
                </p>
                <ol className="list-decimal list-inside text-muted-foreground space-y-0.5">
                  <li>Abrí esta dirección en Chrome desde tu teléfono.</li>
                  <li>Tocá el menú de 3 puntos arriba a la derecha.</li>
                  <li>Elegí <strong>«Instalar aplicación»</strong> o <strong>«Agregar a la pantalla principal»</strong>.</li>
                </ol>
              </div>

              <div className="rounded-xl border border-border p-3 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Share className="h-3.5 w-3.5 text-warm" />
                  iPhone / iPad (Safari)
                </p>
                <ol className="list-decimal list-inside text-muted-foreground space-y-0.5">
                  <li>Abrí la app en Safari.</li>
                  <li>Tocá el botón <strong>Compartir</strong> en la barra inferior.</li>
                  <li>Seleccioná <strong>«Agregar a inicio»</strong> y confirmá.</li>
                </ol>
              </div>
            </div>
          </CardContent>
        </Card>
      </Grid>
    </Stack>
  );
}
