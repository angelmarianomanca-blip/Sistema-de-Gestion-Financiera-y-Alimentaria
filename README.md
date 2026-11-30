# SIGFAF v1.0 — Sistema Integral de Gestión Financiera y Alimentaria Familiar

Aplicación web full-stack híbrida (**PC + Móvil PWA instalable**) diseñada para la administración integral de las cuentas, tarjetas, factura mensual familiar, alacena con semáforo de stock y modo supermercado de **Familia Manca**.

---

## Arquitectura en Capas

```text
src/
├── app/
│   ├── manifest.ts                  # Web App Manifest PWA (íconos 192/512 + standalone)
│   ├── login/                       # Pantalla pública de inicio de sesión
│   ├── (app)/                       # 16 pantallas protegidas (AppShell PC Sidebar + Móvil BottomNav)
│   └── api/                         # 31 Route Handlers REST (adaptadores finos con withAuthApi)
├── actions/
│   └── sigfaf.actions.ts            # Server Actions finas con revalidación de rutas
├── services/                        # ÚNICA capa de lógica de negocio y acceso transaccional a DB (12 servicios)
├── schemas/                         # Validación estricta Zod (.strict()) por dominio
├── lib/                             # Errores tipados, formatos AR ($ y dd/mm/aaaa), sesión JWT/HttpOnly
├── components/                      # Primitivas reutilizables, shadcn/ui, gráficos Chart.js y vistas interactivas
└── db/                              # Esquema Drizzle (18 tablas SQLite/Turso), migraciones, seed e invariantes
```

### Garantías Arquitectónicas Verificadas
- **Separación estricta de capas:** Ni `src/app/**` ni `src/actions/**` importan `@/db`; todo fluye por `src/services/*`.
- **Dinero exacto en centavos enteros:** Sin errores de punto flotante (`$ 420.000,00` = `42000000`).
- **Puerta única de stock (`moverStock(tx, ...)`):** Toda variación de existencias pasa por una única función transaccional atómica (`WHERE id = ? AND existencia >= ?`). Para todo producto se garantiza `Σ movimientos_stock.cantidad === productos.existencia ≥ 0`.
- **Regla de Corte Día 28 (Hora Argentina):** Compras con tarjeta realizadas hasta el día 28 inclusive ingresan Cuota 1 en el período actual; del día 29 en adelante difieren automáticamente al período siguiente, asignando el resto de centavos a Cuota 1.
- **Privacidad financiera:** Las tarjetas solo admiten alias y últimos 4 dígitos opcionales (`.strict()` rechaza PAN completo o CVV).
- **Seguridad y RBAC:** Cookies `HttpOnly` + `SameSite=Lax` firmadas con `jose` (HS256), validación en vivo de cuenta activa y 3 roles (`admin`, `cogestor`, `integrante`).
- **Baja lógica y auditoría:** Sin borrados físicos destructivos; todos los movimientos financieros impactan en `libro_movimientos` y las anulaciones exigen motivo obligatorio.

---

## Stack Tecnológico

- **Frontend / Full-stack:** Next.js 15+ (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS, shadcn/ui, `lucide-react`
- **Visualización:** Chart.js + `react-chartjs-2`
- **Base de Datos:** Drizzle ORM + `@libsql/client` (SQLite local `file:./local.db` en desarrollo · Turso libSQL en producción)
- **Validación y Seguridad:** Zod (`.strict()`), `jose` (JWT), `bcryptjs`
- **PWA:** `src/app/manifest.ts`, `public/sw.js`, íconos PNG 192×192 y 512×512 en `public/icons/`

---

## Puesta en Marcha Local

### Requisitos
- Node.js 20+
- `pnpm` 9+ (probado con pnpm 12)

### Instalación y Ejecución
```bash
# 1. Instalar dependencias
pnpm install

# 2. Copiar variables de entorno (ya incluido .env de desarrollo)
cp .env.example .env

# 3. Aplicar migraciones SQLite en ./local.db
pnpm run db:migrate

# 4. Poblar datos iniciales idempotentes (vía servicios de dominio)
pnpm run db:seed

# 5. Ejecutar suite de invariantes de negocio y seguridad
pnpm run verify

# 6. Iniciar servidor de desarrollo
pnpm run dev
```

Abrir en el navegador: **http://localhost:3000**

---

## Credenciales de Prueba (Seed)

Todas las cuentas de prueba utilizan la contraseña **`Familia2026!`**:

| Usuario | Email | Rol | Permisos clave |
| :--- | :--- | :--- | :--- |
| **Carlos Manca** | `admin@familia.test` | `admin` | Acceso total: emitir/anular facturas, cerrar Variable de Mercadería, gestionar tarjetas y usuarios |
| **Laura Manca** | `cogestor@familia.test` | `cogestor` | Finanzas, gastos, tarjetas (consulta), alacena (consumos + ajustes), Modo Súper y calendario |
| **Lucas Manca** | `integrante@familia.test` | `integrante` | Vista doméstica sin datos salariales/tarjetas: alacena (consumos diarios), lista de súper (consulta) y calendario |

---

## Despliegue en Producción (Vercel + Turso)

1. Crear una base de datos en **Turso** (`turso db create sigfaf-familia`) y generar un token (`turso db tokens create sigfaf-familia`).
2. Configurar en **Vercel → Environment Variables**:
   - `DATABASE_URL`: `libsql://<tu-db>.turso.io`
   - `DATABASE_AUTH_TOKEN`: `<token-turso>`
   - `AUTH_SECRET`: secreto aleatorio de al menos 32 bytes (`openssl rand -hex 32`)
   - `NODE_ENV`: `production`
3. Ejecutar las migraciones (y opcionalmente el seed inicial) apuntando a Turso:
   ```bash
   DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." pnpm run db:migrate
   DATABASE_URL="libsql://..." DATABASE_AUTH_TOKEN="..." pnpm run db:seed
   ```
4. Conectar el repositorio en Vercel con build command `pnpm run build` e instalar la PWA en los celulares familiares desde `/perfil`.

---

## Matriz de Trazabilidad de Requerimientos

| Código | Descripción | Módulo / Implementación |
| :--- | :--- | :--- |
| **RF-U1..U5** | Autenticación, 3 roles RBAC, gestión de usuarios, cambio/reseteo de clave y auto-protección admin | `src/lib/session.ts`, `auth.service.ts`, `usuarios.service.ts`, `/login`, `/usuarios`, `/perfil` |
| **RF-F1..F5** | Ingresos, gastos fijos, gastos varios Contado/Crédito, Fondo de Ahorros y Libro Diario Auditable | `finanzas.service.ts`, `/finanzas`, `/movimientos` |
| **RF-TC1..TC3** | Tarjetas sin PAN/CVV, regla corte día 28 en hora Argentina, prorrateo de cuotas y proyección 6 meses | `tarjetas.service.ts`, `/tarjetas`, `/tarjetas/[id]` |
| **RF-FM1..FM6** | Emisión factura mensual (Split View), renglones congelados, Variable de Mercadería aislada, cierre automático sobrante/exceso, PDF imprimible (**CR-01**) y anulación con motivo | `facturas.service.ts`, `/facturas`, `/facturas/nueva`, `/facturas/[id]` |
| **RF-S1..S6** | Alacena con semáforo, puerta única de stock, consumos táctiles 44×44, Ajuste Rápido sin impacto financiero y CRUD categorías protegido | `productos.service.ts`, `stock.service.ts`, `categorias.service.ts`, `/stock`, `/stock/[id]`, `/stock/categorias` |
| **RF-SM1..SM5** | Modo Supermercado móvil, barra en vivo de Mercadería, alta rápida sin perder carrito, checkout atómico Contado/Crédito, historial y anulación con reversión | `supermercado.service.ts`, `/supermercado`, `/supermercado/historial` |
| **RF-CAL1..CAL2** | Calendario familiar 12 meses + multi-año, regla estricta sin fechas pasadas (`422 FECHA_PASADA`), cumpleaños, día de administración y vencimientos | `calendario.service.ts`, `/calendario` |
| **RF-T1..T3** | Tablero Bento Grid 4 KPIs, Centro de Alertas Visuales In-App (100% interno) y gráficos Chart.js 6 meses + distribución | `tablero.service.ts`, `alertas.service.ts`, `dashboard-charts.tsx`, `/` |
| **OE1–OE5 / CA1–CA8** | Reducción de tiempo operativo, trazabilidad total, ahorro automático de sobrantes, control de faltantes y PWA instalable | Validado de punta a punta por `pnpm run verify` y `pnpm run build` |
