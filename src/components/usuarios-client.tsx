"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  KeyRound,
  Power,
  Settings2,
  AlertCircle,
  CheckCircle2,
  Shield
} from "lucide-react";
import {
  actualizarConfiguracionAction,
  actualizarUsuarioAction,
  crearUsuarioAction,
  resetPasswordUsuarioAction
} from "@/actions/sigfaf.actions";
import type { UsuarioDTO } from "@/services/usuarios.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  MoneyInput,
  PageHeader,
  Stack,
  StatusBadge
} from "@/components/primitives";

interface ConfigDTO {
  id: number;
  nombreHogar: string;
  diaAdministracion: number;
  presupuestoMercaderiaDefault: number;
}

export function UsuariosClient({
  usuarios,
  configuracion,
  currentUserId
}: {
  usuarios: UsuarioDTO[];
  configuracion: ConfigDTO;
  currentUserId: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Modal Nuevo Usuario
  const [openNew, setOpenNew] = React.useState(false);
  const [nombre, setNombre] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rol, setRol] = React.useState<"admin" | "cogestor" | "integrante">("integrante");

  // Modal Reset Password
  const [resetTarget, setResetTarget] = React.useState<UsuarioDTO | null>(null);
  const [passwordNueva, setPasswordNueva] = React.useState("");

  // Form Configuración Familiar
  const [nombreHogar, setNombreHogar] = React.useState(configuracion.nombreHogar);
  const [diaAdministracion, setDiaAdministracion] = React.useState(configuracion.diaAdministracion);
  const [presupuestoDefault, setPresupuestoDefault] = React.useState(
    configuracion.presupuestoMercaderiaDefault
  );

  async function handleCrearUsuario(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await crearUsuarioAction({ nombre, email, password, rol });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setNombre("");
    setEmail("");
    setPassword("");
    setOpenNew(false);
    setFeedback({ type: "ok", text: `Integrante "${res.data.nombre}" creado correctamente.` });
    router.refresh();
  }

  async function handleCambiarRol(u: UsuarioDTO, nuevoRol: "admin" | "cogestor" | "integrante") {
    setBusy(true);
    setFeedback(null);
    const res = await actualizarUsuarioAction(u.id, { rol: nuevoRol });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({ type: "ok", text: `Rol de ${u.nombre} actualizado a ${nuevoRol}.` });
    router.refresh();
  }

  async function handleToggleActivo(u: UsuarioDTO) {
    setBusy(true);
    setFeedback(null);
    const res = await actualizarUsuarioAction(u.id, { activo: !u.activo });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({
      type: "ok",
      text: u.activo ? `Cuenta de ${u.nombre} desactivada.` : `Cuenta de ${u.nombre} reactivada.`
    });
    router.refresh();
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    setFeedback(null);
    const res = await resetPasswordUsuarioAction(resetTarget.id, { passwordNueva });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    const targetName = resetTarget.nombre;
    setResetTarget(null);
    setPasswordNueva("");
    setFeedback({
      type: "ok",
      text: `Contraseña de ${targetName} restablecida correctamente.`
    });
  }

  async function handleGuardarConfig(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await actualizarConfiguracionAction({
      nombreHogar,
      diaAdministracion: Number(diaAdministracion),
      presupuestoMercaderiaDefault: presupuestoDefault
    });
    setBusy(false);
    if (!res.ok) {
      setFeedback({ type: "err", text: res.error.message });
      return;
    }
    setFeedback({ type: "ok", text: "Configuración familiar guardada." });
    router.refresh();
  }

  return (
    <Stack gap="lg">
      <PageHeader
        title="Familia, Usuarios y Configuración"
        description="Administrá los integrantes del hogar, sus roles de acceso y los parámetros globales de la casa."
        actions={
          <Button onClick={() => setOpenNew(true)}>
            <UserPlus className="h-4 w-4" /> Nuevo Integrante
          </Button>
        }
      />

      {feedback ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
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

      {/* TABLA USUARIOS */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <CardTitle>Integrantes Registrados ({usuarios.length})</CardTitle>
          </div>
          <CardDescription>
            El administrador no puede desactivarse a sí mismo ni quitarse el rol de administrador.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-y border-border bg-secondary/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-bold">Nombre</th>
                <th className="px-4 py-3 text-left font-bold">Email</th>
                <th className="px-4 py-3 text-left font-bold">Rol</th>
                <th className="px-4 py-3 text-left font-bold">Estado</th>
                <th className="px-4 py-3 text-right font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {usuarios.map((u) => {
                const esYo = u.id === currentUserId;
                return (
                  <tr key={u.id} className={!u.activo ? "opacity-60" : undefined}>
                    <td className="px-4 py-3 font-bold">
                      {u.nombre}
                      {esYo ? (
                        <StatusBadge tone="teal" className="ml-2 text-[10px]">
                          Vos
                        </StatusBadge>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">
                      {u.email}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Rol de ${u.nombre}`}
                        value={u.rol}
                        disabled={busy}
                        onChange={(e) =>
                          void handleCambiarRol(
                            u,
                            e.target.value as "admin" | "cogestor" | "integrante"
                          )
                        }
                        className="h-8 rounded-lg border border-input bg-background px-2 text-xs font-semibold"
                      >
                        <option value="admin">Administrador</option>
                        <option value="cogestor">Co-gestor</option>
                        <option value="integrante">Integrante</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={u.activo ? "green" : "red"}>
                        {u.activo ? "Activo" : "Inactivo"}
                      </StatusBadge>
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setResetTarget(u)}
                      >
                        <KeyRound className="h-3.5 w-3.5" /> Resetear Clave
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => void handleToggleActivo(u)}
                      >
                        <Power className="h-3.5 w-3.5" />{" "}
                        {u.activo ? "Desactivar" : "Activar"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* CONFIGURACIÓN GLOBAL DEL HOGAR */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-primary" />
            <CardTitle>Parámetros del Hogar</CardTitle>
          </div>
          <CardDescription>
            Nombre mostrado en comprobantes, día mensual de cuentas del calendario y tope base de mercadería.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGuardarConfig} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <Label htmlFor="cfg-nom">Nombre del hogar</Label>
              <Input
                id="cfg-nom"
                required
                value={nombreHogar}
                onChange={(e) => setNombreHogar(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cfg-dia">Día de administración mensual (1-28)</Label>
              <Input
                id="cfg-dia"
                type="number"
                min={1}
                max={28}
                required
                value={diaAdministracion}
                onChange={(e) => setDiaAdministracion(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cfg-merc">Presupuesto base Mercadería (ARS)</Label>
              <MoneyInput
                id="cfg-merc"
                valueCentavos={presupuestoDefault}
                onChangeCentavos={setPresupuestoDefault}
              />
            </div>
            <div className="md:col-span-3 flex justify-end">
              <Button type="submit" disabled={busy}>
                {busy ? "Guardando..." : "Guardar Configuración"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* MODAL NUEVO INTEGRANTE */}
      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Cuenta de Integrante</DialogTitle>
            <DialogDescription>
              La contraseña debe tener al menos 8 caracteres y se almacena cifrada con bcrypt.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCrearUsuario} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="u-nom">Nombre completo</Label>
              <Input
                id="u-nom"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Sofía Manca"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="u-mail">Correo electrónico</Label>
              <Input
                id="u-mail"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sofia@familia.test"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="u-pass">Contraseña inicial</Label>
                <Input
                  id="u-pass"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-rol">Rol</Label>
                <select
                  id="u-rol"
                  value={rol}
                  onChange={(e) =>
                    setRol(e.target.value as "admin" | "cogestor" | "integrante")
                  }
                  className="flex h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="integrante">Integrante</option>
                  <option value="cogestor">Co-gestor</option>
                  <option value="admin">Administrador</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpenNew(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Crear Cuenta
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL RESET PASSWORD */}
      <Dialog open={Boolean(resetTarget)} onOpenChange={(o) => !o && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Restablecer contraseña de {resetTarget?.nombre}</DialogTitle>
            <DialogDescription>
              Definí una nueva contraseña temporal de al menos 8 caracteres.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rp-new">Nueva contraseña</Label>
              <Input
                id="rp-new"
                type="password"
                required
                minLength={8}
                value={passwordNueva}
                onChange={(e) => setPasswordNueva(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResetTarget(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={busy}>
                Restablecer Contraseña
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}
