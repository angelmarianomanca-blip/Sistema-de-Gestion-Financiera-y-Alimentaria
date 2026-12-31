"use server";

import { revalidatePath } from "next/cache";
import { runAuthAction } from "@/lib/action-helpers";
import { registrarMovimientoStock } from "@/services/stock.service";
import { confirmarCompraSupermercado, anularCompraSupermercado } from "@/services/supermercado.service";
import {
  anularFacturaMensual,
  cerrarVariableMercaderia,
  emitirFacturaMensual
} from "@/services/facturas.service";
import { crearMovimientoFinanciero, actualizarEntidadFinanciera } from "@/services/finanzas.service";
import {
  anularGastoTarjeta,
  crearTarjeta,
  actualizarTarjeta,
  eliminarTarjeta,
  registrarGastoTarjeta
} from "@/services/tarjetas.service";
import { crearProducto, actualizarProducto } from "@/services/productos.service";
import { crearCategoria, actualizarCategoria } from "@/services/categorias.service";
import { crearEventoCalendario, actualizarEventoCalendario } from "@/services/calendario.service";
import {
  actualizarConfiguracionFamiliar,
  actualizarUsuario,
  crearUsuario,
  eliminarUsuario,
  resetearPasswordUsuario
} from "@/services/usuarios.service";
import { cambiarPasswordPropia } from "@/services/auth.service";
import {
  actualizarObjetivoAhorro,
  crearObjetivoAhorro,
  eliminarObjetivoAhorro
} from "@/services/objetivos.service";

// Adaptadores finos de Server Actions: delegan 100% en src/services/* sin importar db (§10.1)

export async function movimientoStockAction(productoId: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await registrarMovimientoStock(user, productoId, payload);
    revalidatePath("/stock");
    revalidatePath(`/stock/${productoId}`);
    revalidatePath("/supermercado");
    revalidatePath("/");
    return res;
  });
}

export async function crearProductoAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearProducto(user, payload);
    revalidatePath("/stock");
    revalidatePath("/supermercado");
    revalidatePath("/");
    return res;
  });
}

export async function actualizarProductoAction(productoId: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarProducto(user, productoId, payload);
    revalidatePath("/stock");
    revalidatePath(`/stock/${productoId}`);
    revalidatePath("/supermercado");
    return res;
  });
}

export async function crearCategoriaAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearCategoria(user, payload);
    revalidatePath("/stock/categorias");
    revalidatePath("/stock");
    return res;
  });
}

export async function actualizarCategoriaAction(categoriaId: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarCategoria(user, categoriaId, payload);
    revalidatePath("/stock/categorias");
    revalidatePath("/stock");
    return res;
  });
}

export async function confirmarCompraSuperAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await confirmarCompraSupermercado(user, payload);
    revalidatePath("/supermercado");
    revalidatePath("/supermercado/historial");
    revalidatePath("/stock");
    revalidatePath("/tarjetas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function anularCompraSuperAction(compraId: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await anularCompraSupermercado(user, compraId, payload);
    revalidatePath("/supermercado/historial");
    revalidatePath("/supermercado");
    revalidatePath("/stock");
    revalidatePath("/tarjetas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function crearFinanzaAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearMovimientoFinanciero(user, payload);
    revalidatePath("/finanzas");
    revalidatePath("/tarjetas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function actualizarFinanzaAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarEntidadFinanciera(user, id, payload);
    revalidatePath("/finanzas");
    revalidatePath("/tarjetas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function crearTarjetaAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearTarjeta(user, payload);
    revalidatePath("/tarjetas");
    revalidatePath("/calendario");
    return res;
  });
}

export async function actualizarTarjetaAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarTarjeta(user, id, payload);
    revalidatePath("/tarjetas");
    revalidatePath(`/tarjetas/${id}`);
    revalidatePath("/calendario");
    return res;
  });
}

export async function eliminarTarjetaAction(id: number) {
  return runAuthAction(async (user) => {
    const res = await eliminarTarjeta(user, id);
    revalidatePath("/tarjetas");
    revalidatePath("/calendario");
    revalidatePath("/supermercado");
    return res;
  });
}

export async function registrarGastoTarjetaAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await registrarGastoTarjeta(user, payload);
    revalidatePath("/tarjetas");
    revalidatePath(`/tarjetas/${res.gasto.tarjetaId}`);
    revalidatePath("/facturas/nueva");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function anularGastoTarjetaAction(
  gastoVarioId: number,
  tarjetaId: number
) {
  return runAuthAction(async (user) => {
    const res = await anularGastoTarjeta(user, gastoVarioId);
    revalidatePath("/tarjetas");
    revalidatePath(`/tarjetas/${tarjetaId}`);
    revalidatePath("/facturas/nueva");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function emitirFacturaAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await emitirFacturaMensual(user, payload);
    revalidatePath("/facturas");
    revalidatePath("/finanzas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function anularFacturaAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await anularFacturaMensual(user, id, payload);
    revalidatePath("/facturas");
    revalidatePath(`/facturas/${id}`);
    revalidatePath("/finanzas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function cerrarMercaderiaAction(
  id: number,
  payload?: { objetivoAhorroId?: number | null }
) {
  return runAuthAction(async (user) => {
    const res = await cerrarVariableMercaderia(user, id, payload ?? {});
    revalidatePath("/facturas");
    revalidatePath(`/facturas/${id}`);
    revalidatePath("/finanzas");
    revalidatePath("/movimientos");
    revalidatePath("/");
    return res;
  });
}

export async function crearObjetivoAhorroAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearObjetivoAhorro(user, payload);
    revalidatePath("/finanzas");
    revalidatePath("/facturas/nueva");
    revalidatePath("/");
    return res;
  });
}

export async function actualizarObjetivoAhorroAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarObjetivoAhorro(user, id, payload);
    revalidatePath("/finanzas");
    revalidatePath("/facturas/nueva");
    revalidatePath("/");
    return res;
  });
}

export async function eliminarObjetivoAhorroAction(id: number) {
  return runAuthAction(async (user) => {
    const res = await eliminarObjetivoAhorro(user, id);
    revalidatePath("/finanzas");
    revalidatePath("/facturas/nueva");
    revalidatePath("/");
    return res;
  });
}

export async function crearEventoCalendarioAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearEventoCalendario(user, payload);
    revalidatePath("/calendario");
    revalidatePath("/");
    return res;
  });
}

export async function actualizarEventoCalendarioAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarEventoCalendario(user, id, payload);
    revalidatePath("/calendario");
    revalidatePath("/");
    return res;
  });
}

export async function crearUsuarioAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await crearUsuario(user, payload);
    revalidatePath("/usuarios");
    return res;
  });
}

export async function actualizarUsuarioAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarUsuario(user, id, payload);
    revalidatePath("/usuarios");
    return res;
  });
}

export async function eliminarUsuarioAction(id: number) {
  return runAuthAction(async (user) => {
    const res = await eliminarUsuario(user, id);
    revalidatePath("/usuarios");
    return res;
  });
}

export async function resetPasswordUsuarioAction(id: number, payload: unknown) {
  return runAuthAction(async (user) => {
    return resetearPasswordUsuario(user, id, payload);
  });
}

export async function actualizarConfiguracionAction(payload: unknown) {
  return runAuthAction(async (user) => {
    const res = await actualizarConfiguracionFamiliar(user, payload);
    revalidatePath("/usuarios");
    revalidatePath("/calendario");
    revalidatePath("/");
    return res;
  });
}

export async function cambiarPasswordPropiaAction(payload: unknown) {
  return runAuthAction(async (user) => {
    return cambiarPasswordPropia(user, payload);
  });
}
