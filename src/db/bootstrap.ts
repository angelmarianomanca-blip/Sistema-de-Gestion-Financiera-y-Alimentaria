import { client } from "./index";

let schemaReadyPromise: Promise<void> | null = null;

async function execSafe(sqlText: string): Promise<void> {
  try {
    await client.execute(sqlText);
  } catch (err) {
    const msg = String(err instanceof Error ? err.message : err).toLowerCase();
    // Ignorar errores esperables en migraciones idempotentes (columna/índice ya existente)
    if (
      msg.includes("duplicate column") ||
      msg.includes("already exists") ||
      msg.includes("no such index")
    ) {
      return;
    }
    throw err;
  }
}

const TENANT_TABLES = [
  "usuarios",
  "categorias",
  "productos",
  "tarjetas",
  "compras_super",
  "movimientos_stock",
  "ingresos",
  "gastos_fijos",
  "gastos_varios",
  "cuotas_tarjeta",
  "facturas_mensuales",
  "ahorros_movimientos",
  "cierres_mercaderia",
  "eventos_calendario",
  "libro_movimientos"
] as const;

async function runSchemaUpgrade(): Promise<void> {
  // Fast-path: verificar si el esquema v2 (hogar_id + objetivos_ahorro + objetivo_id) ya existe
  try {
    await client.execute("SELECT hogar_id FROM usuarios LIMIT 1");
    await client.execute("SELECT id, hogar_id FROM objetivos_ahorro LIMIT 1");
    await client.execute("SELECT objetivo_id FROM ahorros_movimientos LIMIT 1");
    await client.execute("SELECT objetivo_ahorro_id FROM facturas_mensuales LIMIT 1");
    return;
  } catch {
    // Falta aplicar migración incremental v2 -> continuar abajo
  }

  // 1. Asegurar fila hogar #1 para todos los datos preexistentes
  await execSafe(
    `INSERT OR IGNORE INTO configuracion_familiar (id, nombre_hogar, dia_administracion, presupuesto_mercaderia_default, created_at)
     VALUES (1, 'Familia Manca', 5, 42000000, '${new Date().toISOString()}')`
  );

  // 2. Crear tabla objetivos_ahorro si no existe
  await execSafe(`
    CREATE TABLE IF NOT EXISTS objetivos_ahorro (
      id integer PRIMARY KEY AUTOINCREMENT NOT NULL,
      hogar_id integer DEFAULT 1 NOT NULL REFERENCES configuracion_familiar(id),
      nombre text NOT NULL,
      descripcion text,
      icono text DEFAULT 'target' NOT NULL,
      color text DEFAULT 'emerald' NOT NULL,
      monto_objetivo integer NOT NULL,
      fecha_limite text,
      activo integer DEFAULT 1 NOT NULL,
      created_at text NOT NULL
    )
  `);
  await execSafe(
    `CREATE INDEX IF NOT EXISTS idx_objetivos_hogar ON objetivos_ahorro (hogar_id)`
  );

  // 3. Agregar hogar_id DEFAULT 1 a cada tabla de dominio existente (0 pérdida de datos)
  for (const tbl of TENANT_TABLES) {
    await execSafe(
      `ALTER TABLE ${tbl} ADD COLUMN hogar_id integer DEFAULT 1 NOT NULL`
    );
    await execSafe(
      `CREATE INDEX IF NOT EXISTS idx_${tbl}_hogar_v2 ON ${tbl} (hogar_id)`
    );
  }

  // 4. Columnas de enlace a Objetivos de Ahorro
  await execSafe(
    `ALTER TABLE ahorros_movimientos ADD COLUMN objetivo_id integer REFERENCES objetivos_ahorro(id)`
  );
  await execSafe(
    `CREATE INDEX IF NOT EXISTS idx_ahorros_objetivo ON ahorros_movimientos (objetivo_id)`
  );
  await execSafe(
    `ALTER TABLE facturas_mensuales ADD COLUMN objetivo_ahorro_id integer REFERENCES objetivos_ahorro(id)`
  );

  // 5. Reemplazar índices únicos globales antiguos por índices únicos compuestos por hogar
  const oldUniqueIndexes = [
    "categorias_nombre_unique",
    "idx_categorias_nombre",
    "productos_codigo_unique",
    "idx_productos_codigo",
    "compras_super_numero_unique",
    "compras_super_numero_formateado_unique",
    "facturas_mensuales_numero_unique",
    "facturas_mensuales_numero_formateado_unique",
    "cierres_mercaderia_periodo_unique",
    "idx_cierres_periodo"
  ];
  for (const idx of oldUniqueIndexes) {
    await execSafe(`DROP INDEX IF EXISTS ${idx}`);
  }

  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_categorias_hogar_nombre ON categorias (hogar_id, nombre)`
  );
  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_productos_hogar_codigo ON productos (hogar_id, codigo)`
  );
  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_compras_super_hogar_numero ON compras_super (hogar_id, numero)`
  );
  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_compras_super_hogar_numfmt ON compras_super (hogar_id, numero_formateado)`
  );
  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_facturas_hogar_numero ON facturas_mensuales (hogar_id, numero)`
  );
  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_facturas_hogar_numfmt ON facturas_mensuales (hogar_id, numero_formateado)`
  );
  await execSafe(
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_cierres_hogar_periodo ON cierres_mercaderia (hogar_id, periodo)`
  );
}

/**
 * Garantiza una única vez por instancia de servidor que el esquema multi-hogar v2
 * y la tabla `objetivos_ahorro` estén aplicados en SQLite/Turso sin pérdida de datos.
 */
export function ensureSchemaReady(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = runSchemaUpgrade().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}
