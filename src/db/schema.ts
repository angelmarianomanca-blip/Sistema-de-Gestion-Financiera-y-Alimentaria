import {
  sqliteTable,
  integer,
  text,
  index,
  uniqueIndex
} from "drizzle-orm/sqlite-core";

// ============================================================================
// SIGFAF v2.0 — Esquema Relacional Multi-Hogar Drizzle ORM (19 Tablas · SQLite / Turso)
// Todos los montos monetarios se almacenan como INTEGER en centavos exactos.
// Cada cuenta/espacio familiar queda completamente aislado mediante `hogar_id`.
// ============================================================================

const nowIso = () => new Date().toISOString();

// 1. Configuración / Espacio del Hogar (1 fila por hogar o usuario independiente)
export const configuracionFamiliar = sqliteTable("configuracion_familiar", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nombreHogar: text("nombre_hogar").notNull().default("Mi Hogar"),
  diaAdministracion: integer("dia_administracion").notNull().default(5),
  presupuestoMercaderiaDefault: integer("presupuesto_mercaderia_default")
    .notNull()
    .default(42000000),
  createdAt: text("created_at").notNull().$defaultFn(nowIso)
});

// 2. Usuarios y Roles por Hogar (RF-U1..5 + auto-registro independiente)
export const usuarios = sqliteTable(
  "usuarios",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    email: text("email").notNull().unique(),
    nombre: text("nombre").notNull(),
    passwordHash: text("password_hash").notNull(),
    rol: text("rol", { enum: ["admin", "cogestor", "integrante"] }).notNull(),
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    uniqueIndex("idx_usuarios_email").on(t.email),
    index("idx_usuarios_hogar").on(t.hogarId)
  ]
);

// 3. Categorías de Productos (RF-S6, aisladas por hogar)
export const categorias = sqliteTable(
  "categorias",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    nombre: text("nombre").notNull(),
    orden: integer("orden").notNull().default(1),
    activa: integer("activa", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    uniqueIndex("idx_categorias_hogar_nombre").on(t.hogarId, t.nombre),
    index("idx_categorias_hogar").on(t.hogarId)
  ]
);

// 4. Productos de Alacena por Unidades (RF-S1..S3, aislados por hogar)
export const productos = sqliteTable(
  "productos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    codigo: text("codigo").notNull(),
    nombre: text("nombre").notNull(),
    categoriaId: integer("categoria_id")
      .notNull()
      .references(() => categorias.id),
    existencia: integer("existencia").notNull().default(0),
    stockMinimo: integer("stock_minimo").notNull().default(1),
    ultimoPrecio: integer("ultimo_precio").notNull().default(0),
    habitualSuper: integer("habitual_super", { mode: "boolean" })
      .notNull()
      .default(true),
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    uniqueIndex("idx_productos_hogar_codigo").on(t.hogarId, t.codigo),
    index("idx_productos_hogar").on(t.hogarId),
    index("idx_productos_categoria").on(t.categoriaId),
    index("idx_productos_activo").on(t.activo)
  ]
);

// 5. Tarjetas de Crédito (RF-TC1 — Nunca guarda PAN completo ni CVV)
export const tarjetas = sqliteTable(
  "tarjetas",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    nombre: text("nombre").notNull(),
    marca: text("marca", {
      enum: ["Visa", "Mastercard", "Amex", "Naranja", "Otra"]
    }).notNull(),
    ultimos4: text("ultimos_4"),
    diaCierre: integer("dia_cierre").notNull().default(28),
    diaVencimiento: integer("dia_vencimiento").notNull().default(8),
    activa: integer("activa", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [index("idx_tarjetas_hogar").on(t.hogarId)]
);

// 6. Compras de Supermercado (RF-SM4..5)
export const comprasSuper = sqliteTable(
  "compras_super",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    numero: integer("numero").notNull(),
    numeroFormateado: text("numero_formateado").notNull(),
    periodo: text("periodo").notNull(), // AAAA-MM
    fecha: text("fecha").notNull(), // ISO 8601 UTC
    comercio: text("comercio").notNull(),
    total: integer("total").notNull(), // centavos
    modalidadPago: text("modalidad_pago", {
      enum: ["contado", "credito"]
    }).notNull(),
    medioContado: text("medio_contado", {
      enum: ["efectivo", "debito", "transferencia", "billetera_virtual"]
    }),
    tarjetaId: integer("tarjeta_id").references(() => tarjetas.id),
    cantidadCuotas: integer("cantidad_cuotas").notNull().default(1),
    estado: text("estado", { enum: ["confirmada", "anulada"] })
      .notNull()
      .default("confirmada"),
    motivoAnulacion: text("motivo_anulacion"),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    uniqueIndex("idx_compras_super_hogar_numero").on(t.hogarId, t.numero),
    uniqueIndex("idx_compras_super_hogar_numfmt").on(
      t.hogarId,
      t.numeroFormateado
    ),
    index("idx_compras_super_hogar").on(t.hogarId),
    index("idx_compras_super_periodo").on(t.periodo),
    index("idx_compras_super_estado").on(t.estado)
  ]
);

// 7. Ítems Congelados de Compras de Supermercado (RF-SM4)
export const compraSuperItems = sqliteTable(
  "compra_super_items",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    compraSuperId: integer("compra_super_id")
      .notNull()
      .references(() => comprasSuper.id),
    productoId: integer("producto_id")
      .notNull()
      .references(() => productos.id),
    descripcion: text("descripcion").notNull(),
    cantidad: integer("cantidad").notNull(),
    precioUnitario: integer("precio_unitario").notNull(), // centavos congelados
    subtotal: integer("subtotal").notNull(), // centavos
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [index("idx_compra_items_compra").on(t.compraSuperId)]
);

// 8. Movimientos de Stock (RF-S4..S6 — Suma algebraica == productos.existencia)
export const movimientosStock = sqliteTable(
  "movimientos_stock",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    productoId: integer("producto_id")
      .notNull()
      .references(() => productos.id),
    tipo: text("tipo", {
      enum: [
        "stock_inicial",
        "consumo",
        "compra_super",
        "anulacion_compra",
        "ajuste_alacena"
      ]
    }).notNull(),
    cantidad: integer("cantidad").notNull(), // con signo (+ ingreso / - egreso)
    existenciaResultante: integer("existencia_resultante").notNull(),
    motivo: text("motivo").notNull(),
    compraSuperId: integer("compra_super_id").references(() => comprasSuper.id),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    fecha: text("fecha").notNull().$defaultFn(nowIso),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_mov_stock_hogar").on(t.hogarId),
    index("idx_mov_stock_producto").on(t.productoId),
    index("idx_mov_stock_fecha").on(t.fecha)
  ]
);

// 9. Ingresos Mensuales (RF-F1)
export const ingresos = sqliteTable(
  "ingresos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    periodo: text("periodo").notNull(),
    fecha: text("fecha").notNull(),
    descripcion: text("descripcion").notNull(),
    fuente: text("fuente").notNull(),
    importe: integer("importe").notNull(), // centavos > 0
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_ingresos_hogar").on(t.hogarId),
    index("idx_ingresos_periodo").on(t.periodo)
  ]
);

// 10. Gastos Fijos Recurrentes (RF-F2)
export const gastosFijos = sqliteTable(
  "gastos_fijos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    nombre: text("nombre").notNull(),
    categoria: text("categoria").notNull(),
    importeBase: integer("importe_base").notNull(), // centavos >= 0
    diaVencimiento: integer("dia_vencimiento").notNull().default(10),
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [index("idx_gastos_fijos_hogar").on(t.hogarId)]
);

// 11. Gastos Varios (RF-F3)
export const gastosVarios = sqliteTable(
  "gastos_varios",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    periodo: text("periodo").notNull(),
    fecha: text("fecha").notNull(),
    descripcion: text("descripcion").notNull(),
    importe: integer("importe").notNull(),
    modalidadPago: text("modalidad_pago", {
      enum: ["contado", "credito"]
    }).notNull(),
    medioContado: text("medio_contado", {
      enum: ["efectivo", "debito", "transferencia", "billetera_virtual"]
    }),
    tarjetaId: integer("tarjeta_id").references(() => tarjetas.id),
    cantidadCuotas: integer("cantidad_cuotas").notNull().default(1),
    compraSuperId: integer("compra_super_id").references(() => comprasSuper.id),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_gastos_varios_hogar").on(t.hogarId),
    index("idx_gastos_varios_periodo").on(t.periodo)
  ]
);

// 12. Cuotas de Tarjetas (RF-TC2..3 — Corte Día 28)
export const cuotasTarjeta = sqliteTable(
  "cuotas_tarjeta",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    tarjetaId: integer("tarjeta_id")
      .notNull()
      .references(() => tarjetas.id),
    gastoVarioId: integer("gasto_vario_id")
      .notNull()
      .references(() => gastosVarios.id),
    numeroCuota: integer("numero_cuota").notNull(),
    totalCuotas: integer("total_cuotas").notNull(),
    periodoResumen: text("periodo_resumen").notNull(), // AAAA-MM
    importeCuota: integer("importe_cuota").notNull(), // centavos exactos
    descripcion: text("descripcion").notNull(),
    activa: integer("activa", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_cuotas_hogar").on(t.hogarId),
    index("idx_cuotas_tarjeta_periodo").on(t.tarjetaId, t.periodoResumen),
    index("idx_cuotas_gasto_vario").on(t.gastoVarioId)
  ]
);

// 13. Objetivos de Ahorro (Vacaciones, Auto, Emergencia, etc. — CRUD completo)
export const objetivosAhorro = sqliteTable(
  "objetivos_ahorro",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    nombre: text("nombre").notNull(),
    descripcion: text("descripcion"),
    icono: text("icono").notNull().default("target"),
    color: text("color").notNull().default("emerald"),
    montoObjetivo: integer("monto_objetivo").notNull(), // centavos > 0
    fechaLimite: text("fecha_limite"), // YYYY-MM-DD opcional
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [index("idx_objetivos_hogar").on(t.hogarId)]
);

// 14. Facturas Mensuales Familiares (RF-FM1..6 + CR-01)
export const facturasMensuales = sqliteTable(
  "facturas_mensuales",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    puntoVenta: integer("punto_venta").notNull().default(1),
    numero: integer("numero").notNull(),
    numeroFormateado: text("numero_formateado").notNull(),
    periodo: text("periodo").notNull(),
    fechaEmision: text("fecha_emision").notNull(),
    totalIngresos: integer("total_ingresos").notNull(),
    totalGastosFijos: integer("total_gastos_fijos").notNull(),
    totalTarjetasYVarios: integer("total_tarjetas_y_varios").notNull(),
    totalCumpleanos: integer("total_cumpleanos").notNull().default(0),
    presupuestoMercaderia: integer("presupuesto_mercaderia").notNull(),
    descuentoExcesoAnterior: integer("descuento_exceso_anterior")
      .notNull()
      .default(0),
    ahorroPlanificado: integer("ahorro_planificado").notNull().default(0),
    objetivoAhorroId: integer("objetivo_ahorro_id").references(
      () => objetivosAhorro.id
    ),
    sobranteNeto: integer("sobrante_neto").notNull(),
    estado: text("estado", { enum: ["emitida", "anulada"] })
      .notNull()
      .default("emitida"),
    cierreMercaderiaEstado: text("cierre_mercaderia_estado", {
      enum: ["abierto", "cerrado"]
    })
      .notNull()
      .default("abierto"),
    motivoAnulacion: text("motivo_anulacion"),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    uniqueIndex("idx_facturas_hogar_numero").on(t.hogarId, t.numero),
    uniqueIndex("idx_facturas_hogar_numfmt").on(t.hogarId, t.numeroFormateado),
    index("idx_facturas_hogar").on(t.hogarId),
    index("idx_facturas_periodo_estado").on(t.periodo, t.estado)
  ]
);

// 15. Renglones Congelados de Factura Mensual (RF-FM2 / RF-FM5)
export const facturaRenglones = sqliteTable(
  "factura_renglones",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    facturaId: integer("factura_id")
      .notNull()
      .references(() => facturasMensuales.id),
    grupo: text("grupo", {
      enum: [
        "ingreso",
        "gasto_fijo",
        "tarjeta",
        "gasto_vario",
        "cumpleanos",
        "mercaderia",
        "descuento_exceso",
        "ahorro"
      ]
    }).notNull(),
    descripcion: text("descripcion").notNull(),
    importe: integer("importe").notNull(),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [index("idx_factura_renglones_factura").on(t.facturaId)]
);

// 16. Movimientos del Fondo de Ahorros (RF-F4 / RF-FM4 + destino a Objetivo)
export const ahorrosMovimientos = sqliteTable(
  "ahorros_movimientos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    periodo: text("periodo").notNull(),
    fecha: text("fecha").notNull(),
    tipo: text("tipo", {
      enum: [
        "aporte_manual",
        "aporte_factura",
        "sobrante_mercaderia",
        "retiro"
      ]
    }).notNull(),
    importe: integer("importe").notNull(), // positivo = ingreso, negativo = retiro/reversión
    descripcion: text("descripcion").notNull(),
    facturaId: integer("factura_id").references(() => facturasMensuales.id),
    objetivoId: integer("objetivo_id").references(() => objetivosAhorro.id),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_ahorros_hogar").on(t.hogarId),
    index("idx_ahorros_periodo").on(t.periodo),
    index("idx_ahorros_objetivo").on(t.objetivoId)
  ]
);

// 17. Cierres Mensuales de Variable de Mercadería (RF-FM4)
export const cierresMercaderia = sqliteTable(
  "cierres_mercaderia",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    periodo: text("periodo").notNull(),
    facturaId: integer("factura_id")
      .notNull()
      .references(() => facturasMensuales.id),
    presupuesto: integer("presupuesto").notNull(),
    gastadoContado: integer("gastado_contado").notNull(),
    gastadoCreditoInformativo: integer("gastado_credito_informativo")
      .notNull()
      .default(0),
    diferencia: integer("diferencia").notNull(), // presupuesto - gastadoContado
    resultado: text("resultado", {
      enum: ["sobrante_a_ahorro", "exceso_alerta", "equilibrado"]
    }).notNull(),
    alertaAplicadaEnFacturaId: integer("alerta_aplicada_en_factura_id").references(
      () => facturasMensuales.id
    ),
    fechaCierre: text("fecha_cierre").notNull(),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    uniqueIndex("idx_cierres_hogar_periodo").on(t.hogarId, t.periodo),
    index("idx_cierres_hogar").on(t.hogarId)
  ]
);

// 18. Calendario Familiar: Cumpleaños y Eventos (RF-CAL1..2)
export const eventosCalendario = sqliteTable(
  "eventos_calendario",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    titulo: text("titulo").notNull(),
    tipo: text("tipo", {
      enum: ["cumpleanos", "evento_familiar", "recordatorio"]
    }).notNull(),
    dia: integer("dia").notNull(),
    mes: integer("mes").notNull(),
    anio: integer("anio"), // nulo si es anual recurrente (ej. cumpleaños)
    montoEstimado: integer("monto_estimado"), // centavos opcional
    activo: integer("activo", { mode: "boolean" }).notNull().default(true),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_eventos_hogar").on(t.hogarId),
    index("idx_eventos_mes").on(t.mes)
  ]
);

// 19. Libro Diario Auditable Inmutable (RF-F5)
export const libroMovimientos = sqliteTable(
  "libro_movimientos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    hogarId: integer("hogar_id")
      .notNull()
      .default(1)
      .references(() => configuracionFamiliar.id),
    fecha: text("fecha").notNull(),
    periodo: text("periodo").notNull(),
    modulo: text("modulo").notNull(),
    tipo: text("tipo").notNull(),
    descripcion: text("descripcion").notNull(),
    importe: integer("importe").notNull(),
    referenciaTipo: text("referencia_tipo").notNull(),
    referenciaId: integer("referencia_id"),
    usuarioId: integer("usuario_id")
      .notNull()
      .references(() => usuarios.id),
    createdAt: text("created_at").notNull().$defaultFn(nowIso)
  },
  (t) => [
    index("idx_libro_hogar").on(t.hogarId),
    index("idx_libro_periodo").on(t.periodo),
    index("idx_libro_modulo").on(t.modulo),
    index("idx_libro_fecha").on(t.fecha)
  ]
);

export type UsuarioRow = typeof usuarios.$inferSelect;
export type RolUsuario = UsuarioRow["rol"];
export type ObjetivoAhorroRow = typeof objetivosAhorro.$inferSelect;
