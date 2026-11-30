import { requireCurrentUser } from "@/lib/session";
import { listarComprasSuper } from "@/services/supermercado.service";
import { ForbiddenView } from "@/components/primitives";
import { SuperHistorialClient } from "@/components/super-historial-client";

export const metadata = {
  title: "Historial de Compras Súper"
};

export default async function SuperHistorialPage() {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Historial de Compras de Supermercado"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const compras = await listarComprasSuper(user);
  return (
    <SuperHistorialClient compras={compras} esAdmin={user.rol === "admin"} />
  );
}
