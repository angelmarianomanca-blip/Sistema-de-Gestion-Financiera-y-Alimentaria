import { requireCurrentUser } from "@/lib/session";
import {
  listarUsuarios,
  obtenerConfiguracionFamiliar
} from "@/services/usuarios.service";
import { ForbiddenView } from "@/components/primitives";
import { UsuariosClient } from "@/components/usuarios-client";

export const metadata = {
  title: "Familia y Usuarios"
};

export default async function UsuariosPage() {
  const user = await requireCurrentUser();
  if (user.rol !== "admin") {
    return (
      <ForbiddenView
        modulo="Gestión de Usuarios y Configuración"
        rolesRequeridos="Administrador"
      />
    );
  }

  const [usuarios, configuracion] = await Promise.all([
    listarUsuarios(user),
    obtenerConfiguracionFamiliar(user)
  ]);

  return (
    <UsuariosClient
      usuarios={usuarios}
      configuracion={configuracion}
      currentUserId={user.id}
    />
  );
}
