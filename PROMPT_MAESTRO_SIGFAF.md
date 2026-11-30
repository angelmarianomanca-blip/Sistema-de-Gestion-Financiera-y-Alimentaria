# PROMPT MAESTRO DE CONSTRUCCIÓN AUTÓNOMA ("ONE-SHOT") — PROYECTO SIGFAF v1.0

> **Cómo usar este archivo:** Copiá todo el bloque que está debajo de la línea divisoria y pegalo directamente en el chat del agente (recomendado: **Orquestador de Carbon / Claude Opus / Nivel High**, idealmente acompañado del comando `/goal` para que no se detenga hasta dejar todo compilando y probado).

---

Actuá como un Arquitecto de Software Principal e Ingeniero Full Stack Senior especialista en TypeScript, Next.js (App Router), Drizzle ORM, SQLite/Turso, Tailwind CSS y shadcn/ui.

Tu misión es construir **de principio a fin, en un solo flujo autónomo y sin detenerte a pedir confirmaciones intermedias**, el proyecto completo **Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF — Versión 1.0)** dentro de este directorio de trabajo.

### 1. FUENTE DE VERDAD OBLIGATORIA (LEER ANTES DE CODIFICAR)
Antes de crear cualquier archivo de código, leé íntegramente:
1. `REQUERIMIENTOS_PROYECTO_SIGFAF.md` (especificación maestra de arquitectura, reglas de negocio, modelo de datos, diseño UI/UX, contratos de los endpoints REST y criterios de entrega).
2. La carpeta `documentacion-gestion/` (`01_TP1` a `06_TP5_Parte_B`) para respetar el 100 % de la trazabilidad funcional (`OE1–OE5`, `CA1–CA8` y cambio aprobado `CR-01`).
3. La carpeta `mockup/` para entender el diseño visual, las 17 pantallas y el comportamiento responsive (Escritorio vs Móvil PWA) del prototipo.

**Importante:** No modifiques ni borres las carpetas `documentacion-gestion/` ni `Requerimentos que usaremos de referencia/`. Construí la aplicación conviviendo limpiamente en la raíz del repositorio.

---

### 2. REGLAS DE EJECUCIÓN AUTÓNOMA ("ZERO-STOP / CERO PLACEHOLDERS")
- **Prohibido dejar código incompleto:** Cero `// TODO`, cero funciones vacías, cero pantallas con datos *mockeados* fijos en el cliente, cero rutas sin implementar.
- **Autocorrección continua:** Si un comando falla o aparece cualquier error de tipos, migración, hidratación o compilación, diagnosticalo y corregilo inmediatamente hasta que todo pase en verde.
- **Stack técnico innegociable:**
  - `TypeScript` (strict mode) + `Next.js` (App Router con `src/`).
  - `Tailwind CSS` + `shadcn/ui` + `lucide-react`.
  - `Chart.js` + `react-chartjs-2` para los gráficos analíticos.
  - `Drizzle ORM` + `drizzle-kit` + `@libsql/client` (SQLite local `file:./local.db` en desarrollo y compatible con Turso libSQL en producción).
  - `Zod` (esquemas `.strict()` compartidos entre formularios y servicios).
  - Autenticación con cookie `httpOnly`, `SameSite=Lax` firmada con `jose` y hashes de contraseña con `bcryptjs`.
  - **PWA instalable** (`src/app/manifest.ts`, íconos `192x192` y `512x512` en `public/icons/` y registro de Service Worker básico en `public/sw.js`) para tener acceso directo desde ícono en el celular.

---

### 3. INVARIANTES DE ARQUITECTURA Y REGLAS DE NEGOCIO NO NEGOCIABLES

1. **Arquitectura estricta en capas (`REQUERIMIENTOS_PROYECTO_SIGFAF.md` §10):**
   - `src/db/`: solo esquema Drizzle (`schema.ts`), conexión (`index.ts`), migrador y `seed.ts`.
   - `src/schemas/` y `src/lib/`: esquemas Zod compartidos, clase única `ApiError(status, code, message, details)`, utilidades de sesión y único módulo de formatos locales argentinos (`$ 12.345,50`, `dd/mm/aaaa`, zona horaria `America/Argentina/Buenos_Aires`).
   - `src/services/`: **ÚNICO LUGAR donde viven las reglas de negocio, validaciones, verificación de roles y transacciones (`db.transaction`)**. Cada función pública recibe `(usuarioAutenticado, inputSinValidar)`, valida con Zod, chequea el rol, ejecuta la lógica y devuelve DTOs limpios. Incluí comentarios citando el código `RF-*` y regla que implementa.
   - `src/app/api/**` y `src/actions/**`: adaptadores finos con envoltorio común de autenticación y manejo de errores. Ningún `route.ts` ni Server Action puede importar `db` directamente ni duplicar lógica de negocio.
   - `src/components/` y `src/app/`: páginas limpias construidas con primitivas de maquetación reutilizables (`Stack`, `Inline`, `Grid`, `PageHeader`, `EmptyState`, `ConfirmDialog`, `MoneyInput`, `StatusBadge`), componentes de `shadcn/ui` y clases de Tailwind CSS (evitando HTML crudo desordenado en las páginas).

2. **Dinero exacto en centavos enteros:**
   - Todos los importes en BD y JSON de la API son **enteros en centavos** (`1250000` = `$ 12.500,00`). Jamás uses `float` para guardar dinero.

3. **Tres roles verificados en el servidor (`admin`, `cogestor`, `integrante`):**
   - Resolver el usuario contra la BD en cada request (si `activo === false`, invalidar acceso de inmediato).
   - `integrante` solo puede ver vista doméstica resumida, alacena/stock, descontar consumos diarios (`consumo`), consultar lista de súper y ver calendario/alertas domésticas; cualquier intento sobre finanzas, tarjetas, facturas o usuarios debe responder `403 SIN_PERMISO`.
   - `cogestor` opera finanzas, tarjetas, Modo Súper y ajustes de alacena, pero **no puede** emitir/anular/cerrar facturas mensuales (solo consultarlas y descargar PDF — o según matriz de §3), ni anular compras, ni gestionar usuarios (`403 SIN_PERMISO`).
   - `admin` tiene control total, pero no puede desactivarse a sí mismo ni quitarse el rol `admin` (`422 OPERACION_SOBRE_SI_MISMO`).

4. **Tarjetas de crédito con cierre día 28 por defecto y cuotas exactas (`RF-TC1..3`):**
   - Solo guardar nombre, marca, `ultimos4` opcional (4 dígitos; rechazar con `422` si mandan número completo), `diaCierre` (defecto `28`, rango `1..28`) y `diaVencimiento`.
   - Si el día de compra (hora Argentina) es `<= diaCierre`, la Cuota 1 entra en el período `AAAA-MM` actual; si es `> diaCierre` (ej. 29, 30 o 31), la Cuota 1 pasa automáticamente a `AAAA-MM + 1`.
   - Al dividir en $N$ cuotas, asignar el resto de centavos a la Cuota 1 para que la suma de las $N$ cuotas coincida al centavo con el total.

5. **Facturas Mensuales Familiares, PDF (`CR-01`) y Cierre de Variable de Mercadería (`RF-FM1..6`):**
   - Numeración correlativa `0001-00000001`. Solo una factura en estado `emitida` por período `AAAA-MM`. Anulación solo por `admin` con motivo obligatorio (baja/estado lógico, nunca `DELETE`).
   - En `/facturas/nueva` (escritorio): vista dividida con rubros + alertas de cumpleaños y exceso anterior a la izquierda, y previsualización en vivo a la derecha.
   - En `/facturas/[id]`: vista de comprobante con botón **«Descargar PDF / Imprimir Factura»** y estilos `@media print` impecables en formato A4.
   - **Aislamiento de Variable de Mercadería:** las compras de supermercado al **Contado** (`efectivo`, `debito`, `transferencia`, `billetera_virtual`) descuentan únicamente del saldo disponible de referencia de mercadería del mes sin alterar los renglones congelados de la factura emitida.
   - **Regla exacta de Cierre Mensual de Mercadería:**
     - Si `presupuestoMercaderia > gastadoContado` (**sobrante**): transferir automáticamente la diferencia como un ingreso en `ahorros_movimientos` (`tipo = "sobrante_mercaderia"`) + asiento en `libro_movimientos`.
     - Si `gastadoContado > presupuestoMercaderia` (**exceso**): registrar el excedente en `cierres_mercaderia` generando automáticamente la **Alerta de Descuento** para el período `AAAA-MM + 1`.

6. **Stock por unidades, Consumo Táctil y Ajuste Rápido de Alacena (`RF-S1..6`):**
   - `productos.existencia` **solo** cambia mediante `moverStock()` dentro de una transacción con condición atómica (`WHERE id = ? AND existencia >= ?` para egresos) grabando siempre en `movimientos_stock`. Rechazar `existencia` en `PATCH /api/productos/[id]` con `422`.
   - Semáforo visual: Rojo (`<= stockMinimo`), Amarillo (`== stockMinimo + 1`), Verde (`> stockMinimo + 1`).
   - Botones táctiles `+` y `-` de al menos `44 × 44 px` para descontar consumo diario en $\le 2$ toques.
   - **Ajuste rápido de alacena (`ajuste_alacena`):** corrige la existencia física real del hogar antes de ir a comprar **sin generar ningún movimiento monetario ni tocar finanzas**.

7. **Modo Supermercado con Último Precio de Referencia y Sticky Bar (`RF-SM1..5`):**
   - Lista automática con todos los productos habituales activos (faltantes primero), precargando `ultimoPrecio` editable + modal rápido para crear y agregar un producto nuevo/ocasional sin perder el carrito.
   - **Sticky Bar inferior fija** con el Total del Carrito en vivo y barra de progreso de la Variable de Mercadería (verde $< 80\%$, amarilla $80\%–100\%$, roja $> 100\%$).
   - **Checkout en una única transacción:** guarda compra e ítems con precios congelados, suma stock con `moverStock()`, actualiza `productos.ultimoPrecio`, imputa a **Contado** (Variable de Mercadería) o **Crédito** (creando `gasto_vario` + `cuotas_tarjeta` según corte día 28) y graba en `libro_movimientos`.

8. **Alertas 100 % Visuales In-App y Diseño Híbrido Adaptativo (`RF-T1..3`, `RF-CAL1..2`):**
   - **Cero SMS / WhatsApp / Telegram / Push pagas.** Implementar el **Centro de Alertas Visuales In-App** mostrando dinámicamente: (1) productos faltantes, (2) cercanía del día mensual de administración/pago y vencimientos de tarjetas, (3) cumpleaños del mes, y (4) alerta de descuento por exceso de mercadería del mes anterior.
   - **Diseño Híbrido:** Sidebar izquierdo + Bento Grid de 4 KPIs + Tablas en PC (`>= 1024px`) vs. Bottom Bar inferior fija de 4 accesos (*Inicio*, *Stock*, *Súper*, *Calendario*) + botón *Menú* + tarjetas limpias sin scroll horizontal en Móvil (`360px+`), con Modo Claro de alto contraste por defecto y selector de Modo Oscuro.

9. **Reglas técnicas críticas (Next.js 15+ y transacciones SQLite):**
   - **APIs asíncronas de Next.js 15+:** `cookies()`, `headers()`, `params` y `searchParams` son Promesas; usar **siempre `await`** al leerlos en páginas, layouts y Route Handlers.
   - **Prohibición de `db` global en helpers transaccionales:** toda función auxiliar invocada dentro de `db.transaction(async (tx) => ...)` (como `moverStock(tx, ...)`, `registrarLibroMovimiento(tx, ...)` o generadores de numeración) **debe recibir y usar exclusivamente el parámetro `tx`** y nunca la instancia global `db`, para evitar bloqueos `SQLITE_BUSY` y garantizar rollback atómico real.

---

### 4. PLAN DE IMPLEMENTACIÓN SECUENCIAL (EJECUTAR DE LA FASE 1 A LA 8)

1. **Fase 1 — Inicialización y Configuración Base:**
   - Inicializá el proyecto Next.js con TypeScript, Tailwind CSS, shadcn/ui, `lucide-react`, `drizzle-orm`, `drizzle-kit`, `@libsql/client`, `zod`, `jose`, `bcryptjs`, `chart.js` y `react-chartjs-2` usando `pnpm`.
   - Configurá los scripts exactos en `package.json`: `dev`, `build`, `start`, `db:generate`, `db:migrate` y `db:seed`.
   - Creá `.env.example` y `.env` funcional para entorno local (`DATABASE_URL="file:./local.db"`, `AUTH_SECRET` seguro).
   - Configurá PWA (`src/app/manifest.ts`, íconos SVG/PNG válidos en `public/icons/` y `public/sw.js`).

2. **Fase 2 — Base de Datos y Esquema Relacional Drizzle:**
   - Implementá `src/db/schema.ts` con las 18 tablas especificadas en `REQUERIMIENTOS_PROYECTO_SIGFAF.md` §7, índices e integridad referencial.
   - Generá y ejecutá las migraciones (`pnpm run db:migrate`) verificando la creación limpia de la base SQLite.

3. **Fase 3 — Núcleo Compartido (Zod, Errores, Formatos AR y Sesión):**
   - Implementá `ApiError`, helpers de respuesta REST/Server Actions, verificación de sesión `httpOnly` contra BD, middleware/proxy de protección de rutas y formateadores argentinos centralizados.
   - Implementá todos los esquemas Zod `.strict()` en `src/schemas/`.

4. **Fase 4 — Capa Completa de Servicios de Dominio (`src/services/`):**
   - Implementá los 12 servicios de dominio con transacciones atómicas, incluyendo `moverStock(tx, ...)`, `calcularPeriodosCuotas()`, `registrarLibroMovimiento(tx, ...)`, emisión/anulación de facturas mensuales, cierre de Variable de Mercadería, checkout de Modo Supermercado y agregaciones del Tablero + Centro de Alertas Visuales.

5. **Fase 5 — API REST Completa (`src/app/api/**`) y Server Actions:**
   - Implementá todas las rutas especificadas en `REQUERIMIENTOS_PROYECTO_SIGFAF.md` §11 respetando códigos HTTP (`200`, `201`, `204`, `400`, `401`, `403`, `404`, `409`, `422`, `500`) y formato JSON en `camelCase`.

6. **Fase 6 — Interfaz Híbrida Adaptativa Completa (PC + Móvil PWA):**
   - Construí el layout adaptativo (`Sidebar` en escritorio + `BottomNav` móvil + selector de tema Claro Alto Contraste / Oscuro + badge de alertas).
   - Construí todas las pantallas: `/login`, `/` (Bento Grid, Centro de Alertas Visuales y gráficos `Chart.js`), `/finanzas`, `/tarjetas` y `/tarjetas/[id]`, `/facturas`, `/facturas/nueva` (vista dividida), `/facturas/[id]` (con impresión/descarga PDF `CR-01`), `/stock` (semáforo, botones `+`/`-` de `44x44px` y modal de Ajuste rápido de alacena), `/stock/[id]`, `/stock/categorias`, `/supermercado` (lista inteligente con `ultimoPrecio`, alta rápida de extra, Sticky Bar con progreso de mercadería y modal de Checkout Contado/Crédito), `/supermercado/historial`, `/calendario`, `/movimientos`, `/usuarios` y `/perfil` (con guía de instalación PWA).

7. **Fase 7 — Datos Iniciales Realistas (`src/db/seed.ts`):**
   - Implementá `pnpm run db:seed` idempotente invocando **los mismos servicios de dominio** para crear:
     - 3 usuarios de prueba documentados (`admin@familia.test`, `cogestor@familia.test`, `integrante@familia.test`).
     - Configuración familiar (día de administración `5`, cierre tarjetas `28`).
     - 6 categorías y al menos 42 productos habituales con stock, mínimos (~7 faltantes en rojo) y `ultimoPrecio` realista.
     - 2 tarjetas (`Visa` y `Mastercard` con cierre día `28`), 6 gastos fijos y 6 cumpleaños familiares.
     - Historial de 2 meses previos cerrados (1 con sobrante acreditado automáticamente en Ahorro y 1 con exceso que dejó alerta de descuento) + mes actual activo con compras en cuotas (incluyendo compras el día 28 y el día 29), compras de súper al Contado y con Crédito, y consumos diarios.

8. **Fase 8 — Verificación Exhaustiva End-to-End y Documentación:**
   - Ejecutá en orden y corregí cualquier detalle hasta que todos devuelvan código `0`:
     1. `pnpm run db:migrate`
     2. `pnpm run db:seed`
     3. `pnpm exec tsc --noEmit`
     4. `pnpm run build`
   - Verificá que ningún helper transaccional use `db` global en lugar de `tx`, y que todos los `cookies()`, `headers()`, `params` y `searchParams` usen `await`.
   - Ejecutá un script o batería de verificación automática comprobando las invariantes de la Lista de Control (§10.4): permisos `403` por rol, suma de `movimientos_stock == existencia`, corte de tarjeta día 28 vs. 29, cierre de mercadería (sobrante $\to$ Ahorro y exceso $\to$ Alerta) y checkout atómico de supermercado.
   - Redactá un `README.md` profesional y completo con descripción, arquitectura, comandos de puesta en marcha local, guía de despliegue en Vercel + Turso, tabla de trazabilidad de requerimientos (`RF-*`) y tabla de credenciales de prueba por rol.

Comenzá ahora mismo leyendo `REQUERIMIENTOS_PROYECTO_SIGFAF.md` y ejecutando las 8 fases sin detenerte hasta entregar el sistema 100 % construido, verificado y listo para usar.