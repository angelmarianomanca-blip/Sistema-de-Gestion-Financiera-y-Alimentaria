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
  MoreVertical
} from "lucide-react";
import { cambiarPasswordPropiaAction } from "@/actions/sigfaf.actions";
import type { AuthUser } from "@/lib/session";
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
        title="Mi Perfil y App Móvil (PWA)"
        description="Administrá tu contraseña personal e instalá SIGFAF en el celular para usarlo en el supermercado y la cocina."
      />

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
