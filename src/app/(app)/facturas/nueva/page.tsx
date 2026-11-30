import { getPeriodoActualAR } from "@/lib/format";
import { requireCurrentUser } from "@/lib/session";
import { obtenerInsumosNuevaFactura } from "@/services/facturas.service";
import { obtenerConfiguracionFamiliar } from "@/services/usuarios.service";
import { ForbiddenView } from "@/components/primitives";
import { NuevaFacturaClient } from "@/components/nueva-factura-client";

export const metadata = {
  title: "Nueva Factura Mensual"
};

export default async function NuevaFacturaPage({
  searchParams
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const user = await requireCurrentUser();
  if (user.rol !== "admin") {
    return (
      <ForbiddenView
        modulo="Emisión de Factura Mensual"
        rolesRequeridos="Administrador"
      />
    );
  }

  const sp = await searchParams;
  const periodo =
    sp.periodo && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.periodo)
      ? sp.periodo
      : getPeriodoActualAR();

  const [insumos, cfg] = await Promise.all([
    obtenerInsumosNuevaFactura(user, periodo),
    obtenerConfiguracionFamiliar(user)
  ]);

  return (
    <NuevaFacturaClient
      initialData={insumos}
      nombreHogar={cfg.nombreHogar}
    />
  );
}
