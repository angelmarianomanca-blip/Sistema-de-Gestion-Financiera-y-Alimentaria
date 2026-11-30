import { requireCurrentUser } from "@/lib/session";
import { obtenerConfiguracionFamiliar } from "@/services/usuarios.service";
import { PerfilClient } from "@/components/perfil-client";

export const metadata = {
  title: "Mi Perfil y PWA"
};

export default async function PerfilPage() {
  const user = await requireCurrentUser();
  const cfg = await obtenerConfiguracionFamiliar(user);
  return <PerfilClient user={user} nombreHogar={cfg.nombreHogar} />;
}
