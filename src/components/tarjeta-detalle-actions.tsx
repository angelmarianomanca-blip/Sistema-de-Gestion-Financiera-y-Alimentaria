"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { anularGastoTarjetaAction } from "@/actions/sigfaf.actions";
import { Button } from "@/components/ui/button";
import { ConfirmDialog, FormErrorBanner } from "@/components/primitives";
import { GastoTarjetaModal, type TarjetaOpcion } from "./gasto-tarjeta-modal";

export function AgregarGastoEnTarjetaButton({
  tarjeta
}: {
  tarjeta: TarjetaOpcion;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" /> Registrar Gasto en esta Tarjeta
      </Button>
      <GastoTarjetaModal
        open={open}
        onOpenChange={setOpen}
        tarjetasActivas={[tarjeta]}
        defaultTarjetaId={tarjeta.id}
      />
    </>
  );
}

export function EliminarGastoTarjetaButton({
  gastoVarioId,
  tarjetaId,
  descripcion
}: {
  gastoVarioId: number;
  tarjetaId: number;
  descripcion: string;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    const res = await anularGastoTarjetaAction(gastoVarioId, tarjetaId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error.message);
      return;
    }
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-muted-foreground hover:text-destructive"
        title="Dar de baja este gasto y sus cuotas"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title="¿Dar de baja este gasto de tarjeta?"
        description={`Se dará de baja lógicamente "${descripcion}" y se desactivarán todas sus cuotas pendientes (con registro en el Libro Diario).`}
        confirmLabel="Sí, dar de baja"
        destructive
        loading={busy}
        onConfirm={handleConfirm}
      >
        <FormErrorBanner error={error} />
      </ConfirmDialog>
    </>
  );
}
