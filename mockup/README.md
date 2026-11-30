# Mockup Interactivo Completo — SIGFAF v1.0 (17 Pantallas)

Prototipo web autocontenido construido para validar visual y funcionalmente todas las pantallas, flujos, permisos por rol y diseño adaptativo de **SIGFAF v1.0** antes de ejecutar `PROMPT_MAESTRO_SIGFAF.md`, sin ensuciar la raíz del repositorio.

## Cómo abrirlo

1. **Doble clic directo (sin servidor):** abrí `mockup/index.html` en Chrome, Edge o Firefox.
2. **Barra superior del Estudio de Mockup (`MOCKUP SIGFAF · 17 PANTALLAS`):**
   - Saltá en 1 clic a cualquiera de las **17 pantallas** de Next.js App Router.
   - Alterná entre **Escritorio (`>= 1024px` con Sidebar y vista dividida)** y **Celular PWA (`390×812px` con Bottom Bar de 4 accesos + Menú)**.
   - Cambiá en caliente entre los **3 roles familiares** (`admin`, `cogestor`, `integrante`) para comprobar permisos `403 SIN_PERMISO` y adaptación de vistas.
   - Probá **Modo Claro de Alto Contraste** (pensado para góndola de supermercado) y **Modo Oscuro**.

## Mapa de las 17 pantallas incluidas

1. `/login` — Inicio de sesión + ingreso rápido en 1 clic con los 3 roles del `seed`.
2. `/` — Tablero Bento Grid (4 KPIs), Centro de Alertas Visuales In-App (4 tipos) y 2 gráficos Canvas (`RF-T1..3`), o Vista Doméstica para `integrante`.
3. `/finanzas` — Pestañas de Ingresos, Gastos Fijos, Gastos Varios (Contado/Crédito) y Fondo de Ahorros (`RF-F1..4`).
4. `/tarjetas` — Tarjetas familiares con regla de cierre día 28 y validación de últimos 4 dígitos (`RF-TC1..2`).
5. `/tarjetas/[id]` — Resumen mensual detallado y proyección de cuotas comparando compras el día `28/11` vs `29/11` (`RF-TC3`).
6. `/facturas` — Listado histórico de liquidaciones mensuales y estado de mercadería.
7. `/facturas/nueva` — Vista dividida en 2 columnas con cálculo en vivo del Sobrante Neto y aplicación de alertas (`RF-FM1..2`).
8. `/facturas/[id]` — Comprobante A4 imprimible / descargable en PDF (`CR-01`), Cierre de Variable de Mercadería (`RF-FM4`) y Anulación con motivo (`RF-FM6`).
9. `/stock` — Inventario por unidades con semáforo, botones táctiles `-`/`+` de `44×44 px` y Ajuste Rápido de Alacena sin impacto financiero (`RF-S1..5`).
10. `/stock/[id]` — Ficha del producto e historial auditable de `movimientos_stock` (`RF-S6`).
11. `/stock/categorias` — CRUD de categorías con protección `409 CATEGORIA_EN_USO`.
12. `/supermercado` — Modo Súper con faltantes arriba, `ultimoPrecio` editable, alta de producto extra, **Sticky Bar** cromática y Checkout Contado/Crédito (`RF-SM1..4`).
13. `/supermercado/historial` — Tickets con precios congelados y anulación atómica (`RF-SM5`).
14. `/calendario` — Grilla mensual unificada (Cumpleaños, Día 5 Administración, Día 28 Cierres y Vencimientos `RF-CAL1..2`).
15. `/movimientos` — Libro Diario Auditable inmutable con filtros (`RF-F5`).
16. `/usuarios` — Gestión RBAC familiar exclusiva de `admin` con bloqueo `422 OPERACION_SOBRE_SI_MISMO` (`RF-U4..5`).
17. `/perfil` — Cambio de contraseña propia y guía paso a paso de instalación PWA en Android e iOS.
