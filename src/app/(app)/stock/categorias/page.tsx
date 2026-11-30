import { requireCurrentUser } from "@/lib/session";
import { listarCategorias } from "@/services/categorias.service";
import { ForbiddenView } from "@/components/primitives";
import { CategoriasClient } from "@/components/categorias-client";

export const metadata = {
  title: "Categorías de Stock"
};

export default async function CategoriasPage() {
  const user = await requireCurrentUser();
  if (user.rol === "integrante") {
    return (
      <ForbiddenView
        modulo="Categorías de Stock"
        rolesRequeridos="Administrador y Co-gestor"
      />
    );
  }

  const categorias = await listarCategorias(user, false);
  return <CategoriasClient categorias={categorias} />;
}
