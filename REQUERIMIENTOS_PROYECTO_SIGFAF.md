# Especificación Integral de Ingeniería · Desarrollo Web Full Stack
## Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF — v1.0)

> **Documentos base de trazabilidad:** `documentacion-gestion/01_TP1` a `06_TP5_Parte_B` (Objetivos `OE1–OE5`, Criterios de Aceptación `CA1–CA8`, Cambio aprobado `CR-01`).

Este documento reúne el enunciado funcional completo (secciones 1 a 9), las pautas arquitectónicas obligatorias (sección 10), la especificación de la API REST (sección 11) y los entregables y criterios de verificación (sección 12).

---

## 1. Objetivo

Desarrollar y publicar **SIGFAF (Versión 1.0)**, un sistema integral privado para administrar de forma unificada las finanzas mensuales de un grupo familiar y el abastecimiento/stock alimentario del hogar. La aplicación vincula en tiempo real la **Factura (Liquidación) Mensual Familiar** y su **Variable de Mercadería** con el consumo diario de alacena y las compras en el supermercado.

El sistema se construye con el siguiente stack obligatorio: interfaz con [React](https://react.dev/), [shadcn/ui](https://ui.shadcn.com/) para los componentes, [Tailwind CSS](https://tailwindcss.com/) para el diseño híbrido adaptativo (Escritorio Analítico + Móvil Operativo PWA), gráficos con [Chart.js](https://www.chartjs.org/) (`react-chartjs-2`), lógica de servidor y API REST con [Next.js](https://nextjs.org/) (App Router), base de datos relacional con [Drizzle ORM](https://orm.drizzle.team/), SQLite local en desarrollo y [Turso](https://turso.tech/) (libSQL) en producción, desplegado en [Vercel](https://vercel.com/).

Al finalizar, el sistema debe garantizar que:
- El dominio financiero y alimentario esté modelado en tablas relacionales donde **el stock, las cuotas de tarjetas, los ahorros y los saldos siempre cuadran matemáticamente**.
- Exista autenticación real y control estricto de permisos en el servidor para **3 roles familiares** (`admin`, `cogestor`, `integrante`).
- Las operaciones compuestas (confirmar una compra de supermercado, emitir/anular una factura mensual o ejecutar el cierre mensual de mercadería) se resuelvan en **transacciones atómicas**.
- Opere con **Diseño Híbrido Adaptativo** (Dashboard Bento Grid en PC + Barra Inferior y controles táctiles grandes en celular) y sea instalable mediante **ícono directo en la pantalla de inicio del móvil (PWA)**.
- Concentre todas las notificaciones en un **Centro de Alertas Visuales In-App** sin depender de servicios pagos de SMS o mensajería externa.

---

## 2. Descripción general y alcance

El sistema acompaña los dos momentos reales de la vida doméstica:
1. **El día mensual de administración (habitualmente desde computadora):** el administrador carga los ingresos del mes, revisa gastos fijos, gastos varios, resúmenes de tarjetas de crédito (con **cierre por defecto el día 28**), cumpleaños del calendario y eventuales alertas de exceso del mes anterior, define el ahorro y la **Variable de Mercadería**, y emite la **Factura Mensual Familiar** (descargable/imprimible en PDF).
2. **La operación diaria en cocina y supermercado (desde el ícono PWA del celular):** cualquier integrante descuenta en 2 toques las unidades consumidas en casa (o aplica un **Ajuste rápido de alacena** antes de salir). En el supermercado, el **Modo Súper** arma automáticamente la lista con todos los productos habituales (destacando faltantes arriba y mostrando el **último precio pagado** como referencia), calcula el total en vivo y, al confirmar la compra, suma las unidades al stock e imputa el gasto según cómo se pague: **Contado** (descuenta de la *Variable de Mercadería*) o **Crédito** (va a *Gastos Varios / Tarjeta en $N$ cuotas* respetando el corte del día 28). Al cerrar el mes, si sobró plata de mercadería pasa automáticamente a **Ahorro**; si se gastó de más, genera una **alerta de descuento** para la factura del mes siguiente.

### Dentro del alcance (v1.0 + CR-01)
- Administración de ingresos, gastos fijos recurrentes, gastos varios, fondo de **Ahorros** y **Libro Diario Auditable** global.
- Gestión de tarjetas de crédito con **día de cierre 28 por defecto** (editable por tarjeta), fecha de vencimiento, compras en $1..N$ cuotas y resúmenes mensuales.
- Emisión y anulación (con motivo obligatorio) de **Facturas Mensuales Familiares**, cálculo de sobrante, seguimiento aislado de la **Variable de Mercadería**, cierre mensual automático (sobrante $\to$ Ahorro / exceso $\to$ Alerta de Descuento) y **exportación/impresión en PDF (CR-01)**.
- Catálogo e inventario del hogar por **unidades/envases**, categorías, umbral de stock mínimo, semáforo visual, descuento táctil de consumo diario y **Ajuste rápido de alacena** sin impacto financiero.
- **Modo Supermercado** con lista automática de habituales + faltantes, alta rápida de productos extra, último precio de referencia, Sticky Bar con total en vivo y checkout atómico (**Contado** vs. **Crédito**).
- **Calendario Familiar** (cumpleaños con previsión presupuestaria, cierres día 28, vencimientos y día de pago) y **Centro de Alertas Visuales In-App**.
- Usuarios con 3 roles familiares, sesiones seguras y configuración **PWA instalable**.

### Fuera del alcance
- **Envío de notificaciones externas (SMS, WhatsApp API, Telegram o Push externas):** descartado definitivamente para mantener costo \$0; todas las alertas son visuales dentro de la app.
- **Facturación electrónica fiscal ante ARCA/AFIP:** las facturas son liquidaciones internas familiares sin validez impositiva.
- **Conexión con Home Banking o cobros reales:** nunca se piden claves bancarias ni números completos de tarjetas.
- **Lector OCR de tickets con IA, escáner de código de barras, recetario semanal y vencimiento por lote:** pospuestos para v1.1 / v2.0.

---

## 3. Usuarios y roles

El sistema implementa tres roles familiares (`admin`, `cogestor`, `integrante`). Los permisos se verifican obligatoriamente en la capa de servicios del servidor, respondiendo `403 SIN_PERMISO` ante accesos no autorizados.

| Acción | Administrador (`admin`) | Co-gestor (`cogestor`) | Integrante (`integrante`) |
| :--- | :---: | :---: | :---: |
| Ver tablero financiero completo y gráficos | Sí | Sí | No *(ve vista resumida de stock/calendario)* |
| Ver Centro de Alertas Visuales In-App | Sí *(todas)* | Sí *(todas)* | Sí *(solo faltantes y cumpleaños)* |
| Registrar ingresos, gastos fijos, gastos varios y ahorros | Sí | Sí | No |
| Gestionar tarjetas de crédito (alta, cierre día 28, edición) | Sí | Sí *(consulta y uso)* | No |
| Emitir Factura Mensual Familiar y descargar PDF | Sí | Sí *(consulta y PDF)* | No |
| Cerrar Variable de Mercadería del mes | Sí | No | No |
| Anular Facturas Mensuales o Compras de Súper | Sí | No | No |
| Consultar alacena/stock y descontar consumo diario (`-`) | Sí | Sí | Sí |
| Realizar «Ajuste rápido de alacena» y alta/edición de productos | Sí | Sí | No |
| Operar Modo Supermercado y confirmar compra | Sí | Sí | No *(solo consulta lista)* |
| Gestionar eventos y cumpleaños en Calendario | Sí | Sí | Consulta |
| Ver Libro Diario Auditable de movimientos | Sí | Sí | No |
| Gestionar usuarios familiares y restablecer contraseñas | Sí | No | No |

---

## 4. Estructura de la aplicación e Interfaz Híbrida Adaptativa

La aplicación utiliza el App Router de Next.js con una única base de código que adapta su navegación y densidad de información según el dispositivo:
- **En Computadora (`>= 1024px` — Dashboard Analítico):** barra lateral izquierda fija (*Sidebar*) con todos los módulos habilitados para el rol, barra superior con período activo (`AAAA-MM`), contador de alertas visuales, usuario conectado y cierre de sesión.
- **En Celular (`< 1024px`, desde `360px` — Mobile-First Operativo + PWA):** barra de navegación inferior fija (*Bottom Bar*) al alcance del pulgar con **4 accesos principales** (*Inicio*, *Stock*, *Súper*, *Calendario*) más botón *Menú* desplegable para acceder al resto de los módulos según rol.

| Módulo | Pantallas y Funcionalidades | Ruta sugerida | Roles con acceso |
| :--- | :--- | :--- | :--- |
| **Inicio** | Bento Grid KPI, Centro de Alertas Visuales In-App y Gráficos (o panel doméstico para `integrante`) | `/` | Todos |
| **Finanzas** | Ingresos · Gastos Fijos · Gastos Varios · Fondo de Ahorros | `/finanzas` | `admin`, `cogestor` |
| **Tarjetas** | Tarjetas configuradas (cierre día 28) · Resúmenes por período · Proyección de cuotas | `/tarjetas`, `/tarjetas/[id]` | `admin`, `cogestor` |
| **Facturas** | Listado mensual · Vista dividida Nueva Factura · Detalle y vista imprimible/PDF · Cierre Mercadería | `/facturas`, `/facturas/nueva`, `/facturas/[id]` | `admin`, `cogestor` *(emisión/anulación/cierre: `admin`)* |
| **Stock (Alacena)** | Inventario por unidades con semáforo · Consumo táctil (`+`/`-`) · Ajuste rápido · Ficha e historial · Categorías | `/stock`, `/stock/[id]`, `/stock/categorias` | Todos *(edición/ajuste: `admin`, `cogestor`)* |
| **Supermercado** | Modo Súper con Sticky Bar y último precio · Checkout Contado/Crédito · Historial de compras | `/supermercado`, `/supermercado/historial` | Todos *(confirmar compra: `admin`, `cogestor`)* |
| **Calendario** | Calendario mensual interactivo (cumpleaños, cierres día 28, vencimientos y día de pago) | `/calendario` | Todos |
| **Movimientos** | Libro Diario Auditable global con filtros por fecha, módulo, tipo y usuario | `/movimientos` | `admin`, `cogestor` |
| **Usuarios** | Listado · Alta, edición de rol/estado y reseteo de contraseña | `/usuarios` | `admin` |

Además: `/login` como única página pública (fuera del layout principal) y `/perfil` para cambio de contraseña propia e instrucciones de instalación del ícono PWA.

---

## 5. Requerimientos funcionales

Cada requerimiento posee un código único para trazabilidad en servicios, comentarios de código y README.

### Tablero y Centro de Alertas Visuales In-App (`OE5`)
- **RF-T1 Bento Grid de Indicadores (`admin`/`cogestor`).** Cuatro tarjetas KPI superiores para el período seleccionado (`AAAA-MM`): (1) *Ingresos Totales del Mes*, (2) *Total Compromisos Factura Mensual*, (3) *Fondo Acumulado de Ahorros*, y (4) *Disponible Variable de Mercadería* (con barra porcentual y estado). Para el rol `integrante`, muestra cantidad de productos faltantes, próximos cumpleaños y accesos rápidos a Stock y Lista de Súper.
- **RF-T2 Centro de Alertas Visuales In-App.** Panel destacado y badge en barra superior (100 % interno, sin SMS ni APIs externas) que genera dinámicamente cuatro tipos de alertas activas:
  1. *Faltantes de Stock:* productos activos con `existencia <= stockMinimo`.
  2. *Día de Administración y Pago:* aviso visual cuando se acerca (dentro de 3 días) o llega el día mensual configurado para sentarse a emitir la factura y pagar cuentas, o el vencimiento de una tarjeta.
  3. *Cumpleaños del Mes:* recordatorio de cumpleaños/eventos cargados en el mes actual o siguiente para prever partida extra de dinero.
  4. *Alerta de Descuento por Exceso de Mercadería:* alerta generada automáticamente si el cierre de la Variable de Mercadería del mes anterior resultó deficitario, indicando el monto exacto a descontar/contemplar en la factura del mes actual.
- **RF-T3 Gráficos Analíticos (Chart.js).** Dos gráficos en el tablero financiero: (1) *Evolución últimos 6 meses* (barras comparativas de Ingresos vs. Gastos Totales vs. Ahorro neto), y (2) *Distribución del Mes Actual* (dona/barras por rubro: Gastos Fijos, Tarjetas/Cuotas, Mercadería al Contado, Gastos Varios y Ahorro).

### Administración Financiera y Ahorros (`OE1`)
- **RF-F1 Ingresos Mensuales.** Alta, listado por período (`AAAA-MM`) y anulación/baja lógica de ingresos familiares (sueldo, ingreso extra, reintegro), indicando descripción, fecha, categoría/fuente e importe.
- **RF-F2 Gastos Fijos Recurrentes.** Catálogo de compromisos fijos mensuales (alquiler, luz, gas, internet, colegio, expensas, etc.) con importe base actualizable, día estimado de vencimiento y estado activo/inactivo, para precargarlos al emitir cada factura mensual.
- **RF-F3 Gastos Varios.** Registro de gastos eventuales no alimentarios (regalos, indumentaria, salud, salidas, reparaciones) indicando fecha, descripción, importe y medio de pago: **Contado** (efectivo, débito o transferencia) o **Crédito** (seleccionando tarjeta y cantidad de cuotas $1..N$, lo cual genera automáticamente las cuotas según el corte del día 28).
- **RF-F4 Fondo de Ahorros.** Registro de aportes manuales de ahorro, retiros eventuales con motivo y **acreditaciones automáticas por sobrante de Variable de Mercadería** al cerrar un mes. Muestra el saldo histórico acumulado de ahorro familiar.
- **RF-F5 Libro Diario Auditable.** Todo ingreso, gasto vario, emisión/anulación de factura, cierre de mercadería, movimiento de ahorro y compra/anulación de supermercado deja un registro inmutable con fecha/hora, usuario, tipo, descripción, importe y referencia a la entidad origen.

### Tarjetas de Crédito y Cuotas (`OE1`)
- **RF-TC1 Gestión de Tarjetas.** Alta y edición de tarjetas familiares: nombre/alias, marca (`Visa`, `Mastercard`, `Amex`, `Naranja`, `Otra`), últimos 4 dígitos opcionales (exactamente 4 dígitos numéricos; **se rechaza cualquier intento de enviar el número completo**), **día de cierre** (por defecto `28`, editable entre `1` y `28`) y **día de vencimiento** (`1` a `31`). Baja lógica.
- **RF-TC2 Regla de Corte Día 28 y Prorrateo en Cuotas.** Al registrar cualquier compra con tarjeta de crédito (desde Gastos Varios o desde Modo Supermercado) en $N$ cuotas ($N \ge 1$):
  - Si el día de la fecha de compra (en hora de Argentina) es **menor o igual al `diaCierre`** de esa tarjeta (ej. día $\le 28$), la **Cuota 1** se asigna al período `AAAA-MM` de la compra.
  - Si el día de compra es **mayor al `diaCierre`** (ej. días `29`, `30` o `31`), la **Cuota 1** pasa automáticamente al período `AAAA-MM` inmediato siguiente.
  - Las cuotas $2..N$ se asignan correlativamente a los meses subsiguientes. La división de centavos en $N$ cuotas reparte el resto de centavos en la primera cuota para que la suma de las $N$ cuotas sea **exactamente igual** al total de la compra sin perder ni ganar un centavo.
- **RF-TC3 Resumen Mensual por Tarjeta.** Vista por período `AAAA-MM` que detalla todas las cuotas vigentes que vencen en ese mes para cada tarjeta (indicando ej. *Cuota 2/6 — Supermercado / Gasto Vario*) y el total exacto del resumen a incluir en la Factura Mensual.

### Facturas Mensuales Familiares y Variable de Mercadería (`OE2`, `CR-01`)
- **RF-FM1 Vista Dividida de Nueva Factura Mensual.** En escritorio muestra a la izquierda los rubros editables/confirmables del período `AAAA-MM` y alertas activas (cumpleaños del mes y eventual *Alerta de Descuento por exceso de mercadería del mes anterior*), y a la derecha la vista previa en vivo de la liquidación:
  - (+) Total Ingresos del período.
  - (−) Gastos Fijos seleccionados/ajustados para ese mes.
  - (−) Resúmenes de Tarjetas de Crédito del período (cuotas que caen en `AAAA-MM`) + Gastos Varios al contado del período.
  - (−) Partida extra opcional por Cumpleaños / Eventos del mes.
  - (−) **Variable de Mercadería** asignada para el mes (presupuesto para compras al Contado).
  - (−) Descuento aplicado por exceso de mercadería del mes anterior (si existía alerta pendiente).
  - (−) Ahorro planificado del mes.
  - (=) **Sobrante Neto Disponible del Mes**.
- **RF-FM2 Emisión e Unicidad Activa por Período.** Solo puede existir **una factura en estado `emitida` por cada período `AAAA-MM`**. Al confirmar, se asigna número correlativo (`0001-00000001`), se congelan los renglones liquidados, se inicializa/vincula el presupuesto de la *Variable de Mercadería* de ese mes y se registra en el Libro Diario. Si había un aporte de ahorro planificado en la factura, se acredita en el Fondo de Ahorros.
- **RF-FM3 Aislamiento Operativo de la Variable de Mercadería.** Durante el transcurso del mes, cada compra de supermercado pagada al **Contado** (efectivo, débito, transferencia o billetera virtual) descuenta únicamente del saldo disponible de referencia de la *Variable de Mercadería* de ese período (`disponible = presupuesto - gastadoContado`), **sin modificar ni recalcular los renglones ni el sobrante base de la factura ya emitida**.
- **RF-FM4 Cierre Mensual Automático de la Variable de Mercadería.** Al finalizar el período (acción de cierre ejecutada por `admin` sobre la factura emitida del mes):
  1. Si `gastadoContado < presupuestoMercaderia` (**hubo sobrante**): la diferencia exacta (`presupuesto - gastadoContado`) se transfiere **automáticamente como un ingreso al Fondo de Ahorros** con concepto *"Sobrante Variable de Mercadería YYYY-MM"* y asiento en el Libro Diario.
  2. Si `gastadoContado > presupuestoMercaderia` (**hubo exceso**): se registra el cierre con excedente y se crea automáticamente una **Alerta de Descuento Pendiente** por `gastadoContado - presupuesto` para el período siguiente (`YYYY-MM + 1`), visible en el Centro de Alertas y precargada al emitir la próxima factura.
  3. Si `gastadoContado == presupuestoMercaderia`: cierra equilibrado sin ajuste adicional.
  4. El resumen de cierre exhibe además como dato analítico informativo el *Gasto Total en Alimentos del Mes (Contado + Tarjeta de Crédito)*.
- **RF-FM5 Comprobante y Exportación PDF (`CR-01`).** Vista limpia de factura mensual con todos sus renglones, numeración, estado, resumen de tarjetas y estado de Variable de Mercadería, preparada para **impresión limpia (`@media print`) y descarga directa en PDF** desde el navegador/aplicación para archivar o compartir en el grupo familiar.
- **RF-FM6 Anulación de Factura Mensual.** Solo `admin`, con motivo obligatorio. Marca la factura como `anulada` (nunca se borra), revierte en la misma transacción el ahorro planificado acreditado al emitirla (si no tenía cierre definitivo consumido) y habilita emitir una nueva factura corregida para ese período `AAAA-MM`.

### Stock Familiar por Unidades y Alacena (`OE3`)
- **RF-S1 Inventario por Unidades y Semáforo.** Listado con búsqueda por nombre/código, chips deslizables por categoría y filtro de *Solo Faltantes*. Cada producto se gestiona en **unidades/envases enteros** y muestra `existencia`, `stockMinimo`, `ultimoPrecio` de referencia y semáforo visual:
  - **Rojo (`Faltante`):** `existencia <= stockMinimo`.
  - **Amarillo (`Próximo al mínimo`):** `existencia > stockMinimo` y `existencia <= stockMinimo + 1`.
  - **Verde (`OK`):** `existencia > stockMinimo + 1`.
- **RF-S2 Alta y Edición de Producto.** Nombre/descripción, código corto opcional (o autogenerado), categoría, `stockMinimo` ($\ge 0$), `ultimoPrecio` referencial ($\ge 0$), flag `habitualSuper` (por defecto `true` para incluirlo automáticamente en Modo Súper) y `stockInicial` opcional al crear. `existencia` nunca se edita directamente en `PATCH`.
- **RF-S3 Baja Lógica.** El producto inactivo conserva su historial pero deja de aparecer en alacena activa y en Modo Súper.
- **RF-S4 Consumo Diario Táctil (`+`/`-`).** Botones táctiles de al menos `44 × 44 px` que permiten a cualquier rol (`admin`, `cogestor`, `integrante`) descontar 1 o más unidades consumidas en $\le 2$ toques, llamando a `moverStock()` con tipo `consumo`. Nunca permite dejar `existencia < 0`.
- **RF-S5 Ajuste Rápido de Alacena (Sin Impacto Financiero).** Acción exclusiva de `admin` y `cogestor` para sincerar la cantidad real física en casa antes de ir al súper (ingresando la nueva cantidad real o la diferencia con motivo *Ajuste rápido de alacena*). Genera el movimiento `ajuste_alacena` en `movimientos_stock` pero **no toca la Variable de Mercadería, ni tarjetas, ni el Libro Diario financiero**.
- **RF-S6 Historial de Movimientos y Categorías.** Ficha del producto con historial paginado de todos sus movimientos de stock (`stock_inicial`, `consumo`, `compra_super`, `anulacion_compra`, `ajuste_alacena`) y CRUD de categorías (no permite desactivar una categoría con productos activos).

### Modo Supermercado e Imputación Contado vs. Crédito (`OE4`)
- **RF-SM1 Generador Automático de Lista + Productos Extra.** Al abrir `/supermercado`, carga automáticamente todos los productos activos con `habitualSuper = true`, **ordenando primero los que están en estado `Faltante` (rojo)**, luego los amarillos y luego el resto por categoría. Incluye un botón/modal de **«Agregar producto nuevo / ocasional»** que da de alta el producto y lo incorpora a la lista en curso sin perder lo cargado.
- **RF-SM2 Último Precio de Referencia y Selección Ágil.** Cada ítem permite activar/sumar la cantidad que se está poniendo en el changuito (`cantidad >= 1`) y trae precargado su `ultimoPrecio` unitario pagado como referencia editable en el acto.
- **RF-SM3 Sticky Bar en Vivo (Móvil y PC).** Barra inferior fija siempre visible en Modo Súper que recalcula instantáneamente el **Total del Carrito** ($\sum \text{cantidad} \times \text{precioUnitario}$) y muestra una barra de progreso comparando contra el disponible actual de la *Variable de Mercadería* del mes (verde $< 80\%$, amarilla $80\%–100\%$, roja $> 100\%$ advirtiendo exceso si se paga al contado).
- **RF-SM4 Checkout Transaccional Atómico (Contado vs. Crédito).** Al confirmar la compra se elige comercio/observación opcional, fecha y **Medio de Pago**:
  - **Contado** (`subtipo`: `efectivo`, `debito`, `transferencia` o `billetera_virtual`): impacta sobre el acumulado `gastadoContado` de la *Variable de Mercadería* del período de la compra.
  - **Crédito** (`tarjetaId` + `cuotas` $\ge 1$): crea automáticamente el registro en *Gastos Varios / Compras con Tarjeta* y genera sus $N$ cuotas aplicando estrictamente la regla de cierre del día 28 (`RF-TC2`), **sin descontar del efectivo de la Variable de Mercadería**.
  En **una única transacción de base de datos**, el servidor: (1) asigna número correlativo de compra, (2) guarda cabecera e ítems con precios congelados, (3) incrementa el stock de cada producto vía `moverStock()` (`tipo = compra_super`), (4) actualiza `ultimoPrecio` de cada producto comprado en la tabla `productos`, (5) registra el impacto financiero (Contado en Mercadería o Crédito en Tarjeta/Cuotas), y (6) asienta la operación en el Libro Diario Auditable.
- **RF-SM5 Anulación de Compra de Supermercado.** Solo `admin`, con motivo obligatorio. En una transacción atómica revierte el stock ingresado (verificando que la existencia actual alcance; si ya se consumió y quedaría negativa, informa `409 STOCK_INSUFICIENTE`), revierte la imputación en Variable de Mercadería o anula las cuotas de tarjeta generadas, y deja asiento en el Libro Diario.

### Calendario Familiar y Usuarios (`OE1`, `OE5`)
- **RF-CAL1 Eventos y Cumpleaños Familiares.** Alta, edición y baja lógica de cumpleaños (recurrentes cada año en `mes` y `dia`) y eventos puntuales, con `montoEstimado` opcional para que ese mes aparezca como recordatorio presupuestario al armar la Factura Mensual.
- **RF-CAL2 Vista Mensual Unificada.** El calendario combina en una sola vista los cumpleaños/eventos, el día mensual configurado de administración/pago de cuentas (`configuracion_familiar.diaAdministracion`), los cierres de tarjetas (día 28 por defecto) y los vencimientos de tarjetas activas.
- **RF-U1 a RF-U5 Usuarios y Seguridad.** Login con email y contraseña (`cookie httpOnly`), cierre de sesión, protección global salvo `/login`, creación de los 3 usuarios iniciales en `db:seed`, CRUD de usuarios/roles por `admin` (impidiendo auto-desactivarse o quitarse el propio rol `admin`) y cambio/reseteo de contraseñas.

---

## 6. Reglas de negocio (invariantes del servidor)

Todas estas reglas viven y se validan en la **capa de servicios** del servidor; la interfaz las anticipa para mejorar la experiencia de usuario pero jamás las reemplaza:

1. **La existencia nunca es negativa.** Ningún consumo, ajuste ni anulación de compra puede dejar `productos.existencia < 0`. Se valida con actualización condicional atómica (`WHERE id = ? AND existencia >= ?`).
2. **Única puerta de cambio de stock (`moverStock()`).** Toda variación de existencias (`stock_inicial`, `consumo`, `compra_super`, `anulacion_compra`, `ajuste_alacena`) pasa exclusivamente por `moverStock()` dentro de una transacción, actualizando `productos.existencia` y grabando el renglón en `movimientos_stock`. La suma algebraica de `movimientos_stock.cantidad` de un producto coincide siempre con su `existencia` actual.
3. **Ajuste rápido de alacena neutro en finanzas.** Un movimiento `ajuste_alacena` corrige cantidades físicas en `productos` y `movimientos_stock`, pero tiene prohibido generar cargos en Variable de Mercadería, tarjetas o movimientos monetarios.
4. **Precio congelado en compra + actualización de referencia.** Cada renglón de `compra_super_items` congela el `precioUnitario` real pagado en ese ticket, mientras actualiza `productos.ultimoPrecio` para servir de referencia en la próxima ida al súper.
5. **Importes exactos en centavos enteros.** Todos los montos monetarios se almacenan, procesan y transmiten en la API como **enteros en centavos** (`1250000` equivale a `$ 12.500,00`). Queda prohibido usar coma flotante para almacenar dinero.
6. **Agrupación Contado vs. Crédito.** Efectivo, débito, transferencia y billeteras virtuales pertenecen al grupo **Contado** e imputan en compras de súper a la *Variable de Mercadería* del mes. Solo las compras con **Tarjeta de Crédito** ($1..N$ cuotas) viajan a *Gastos Varios / Resumen de Tarjetas*.
7. **Corte estricto de tarjeta (día 28 por defecto).** Si `diaCompra <= tarjeta.diaCierre`, la cuota 1 entra en el período `AAAA-MM` de la compra; si `diaCompra > tarjeta.diaCierre`, la cuota 1 entra en `AAAA-MM + 1`. La suma exacta en centavos de todas las cuotas generadas debe igualar el importe total de la compra.
8. **Aislamiento de la Variable de Mercadería.** Gastar al contado en el supermercado actualiza el indicador de ejecución de mercadería del período, pero no altera los gastos fijos, tarjetas ni renglones congelados de la Factura Mensual ya emitida.
9. **Regla de cierre mensual de mercadería.** Al cerrar un período `AAAA-MM`: si `presupuesto > gastadoContado`, el sobrante exacto ingresa automáticamente al **Fondo de Ahorros**; si `gastadoContado > presupuesto`, el excedente genera una **Alerta de Descuento** vinculada al período `AAAA-MM + 1`. Un período no puede cerrarse dos veces.
10. **Una sola Factura Mensual activa por período.** No se permite emitir dos facturas en estado `emitida` para el mismo `periodo` (`AAAA-MM`); para corregirla, primero debe anularse la vigente con motivo obligatorio.
11. **Privacidad de datos de tarjeta.** Solo se aceptan nombre, marca, tipo y opcionalmente `ultimos4` (4 dígitos). Enviar un campo con PAN/número completo de tarjeta o CVV responde `422 VALIDACION`.
12. **Trazabilidad y bajas lógicas.** Ninguna entidad con historial (usuarios, categorías, productos, tarjetas, facturas, compras, movimientos) se elimina físicamente con `DELETE`: se desactiva con `activo = false` o se anula conservando usuario, fecha/hora y motivo.

---

## 7. Modelo de datos mínimo (Drizzle ORM — SQLite / Turso)

Todas las tablas incluyen `id` entero autoincremental y `createdAt` (ISO 8601 UTC). Todos los campos monetarios son `integer` en centavos.

| Tabla | Campos principales | Relaciones y notas |
| :--- | :--- | :--- |
| `usuarios` | `email` (único), `nombre`, `passwordHash`, `rol` (`admin` \| `cogestor` \| `integrante`), `activo` | Control RBAC en cada request |
| `configuracion_familiar` | `nombreHogar`, `diaAdministracion` (1–28, ej. `5`), `presupuestoMercaderiaDefault` | Fila única (`id = 1`) editable por `admin` |
| `categorias` | `nombre` (único), `orden`, `activa` | Ej. Almacén, Lácteos, Carnes, Verdulería, Limpieza |
| `productos` | `codigo` (único), `nombre`, `categoriaId`, `existencia`, `stockMinimo`, `ultimoPrecio`, `habitualSuper`, `activo` | Existencia en unidades enteras $\ge 0$ |
| `movimientos_stock` | `productoId`, `tipo`, `cantidad` (con signo), `existenciaResultante`, `motivo`, `compraSuperId` (opc.), `usuarioId`, `fecha` | Tipos: `stock_inicial`, `consumo`, `compra_super`, `anulacion_compra`, `ajuste_alacena` |
| `tarjetas` | `nombre`, `marca`, `ultimos4` (opc.), `diaCierre` (def. `28`), `diaVencimiento`, `activa` | Nunca guarda número completo |
| `ingresos` | `periodo` (`AAAA-MM`), `fecha`, `descripcion`, `fuente`, `importe`, `usuarioId`, `activo` | Ingresos familiares del mes |
| `gastos_fijos` | `nombre`, `categoria`, `importeBase`, `diaVencimiento`, `activo` | Plantilla recurrente para facturas mensuales |
| `gastos_varios` | `periodo` (`AAAA-MM`), `fecha`, `descripcion`, `importe`, `modalidadPago` (`contado` \| `credito`), `medioContado` (opc.), `tarjetaId` (opc.), `cantidadCuotas`, `compraSuperId` (opc.), `usuarioId`, `activo` | Si es `credito`, origina $N$ filas en `cuotas_tarjeta` |
| `cuotas_tarjeta` | `tarjetaId`, `gastoVarioId`, `numeroCuota`, `totalCuotas`, `periodoResumen` (`AAAA-MM`), `importeCuota`, `descripcion`, `activa` | Calculada con regla de corte día 28 |
| `ahorros_movimientos` | `periodo` (`AAAA-MM`), `fecha`, `tipo` (`aporte_manual` \| `aporte_factura` \| `sobrante_mercaderia` \| `retiro`), `importe` (con signo), `descripcion`, `facturaId` (opc.), `usuarioId` | La suma da el Fondo Total de Ahorros |
| `facturas_mensuales` | `puntoVenta`, `numero`, `numeroFormateado`, `periodo` (`AAAA-MM`), `fechaEmision`, `totalIngresos`, `totalGastosFijos`, `totalTarjetasYVarios`, `totalCumpleanos`, `presupuestoMercaderia`, `descuentoExcesoAnterior`, `ahorroPlanificado`, `sobranteNeto`, `estado` (`emitida` \| `anulada`), `cierreMercaderiaEstado` (`abierto` \| `cerrado`), `motivoAnulacion`, `usuarioId` | Solo una `emitida` por `periodo` |
| `factura_renglones` | `facturaId`, `grupo` (`ingreso` \| `gasto_fijo` \| `tarjeta` \| `gasto_vario` \| `cumpleanos` \| `mercaderia` \| `descuento_exceso` \| `ahorro`), `descripcion`, `importe` | Snapshot congelado para vista e impresión PDF |
| `cierres_mercaderia` | `periodo` (`AAAA-MM`, único), `facturaId`, `presupuesto`, `gastadoContado`, `gastadoCreditoInformativo`, `diferencia`, `resultado` (`sobrante_a_ahorro` \| `exceso_alerta` \| `equilibrado`), `alertaAplicadaEnFacturaId` (opc.), `fechaCierre`, `usuarioId` | Fuente de alertas de descuento para el mes siguiente |
| `compras_super` | `numero`, `numeroFormateado`, `periodo` (`AAAA-MM`), `fecha`, `comercio`, `total`, `modalidadPago` (`contado` \| `credito`), `medioContado` (opc.), `tarjetaId` (opc.), `cantidadCuotas`, `estado` (`confirmada` \| `anulada`), `motivoAnulacion`, `usuarioId` | Vincula stock + precios + finanzas |
| `compra_super_items` | `compraSuperId`, `productoId`, `descripcion`, `cantidad`, `precioUnitario`, `subtotal` | Congela descripción y precio pagado |
| `eventos_calendario` | `titulo`, `tipo` (`cumpleanos` \| `evento_familiar` \| `recordatorio`), `dia`, `mes`, `anio` (nulo si es anual recurrente), `montoEstimado` (opc.), `activo` | Alimenta calendario y alertas del mes |
| `libro_movimientos` | `fecha`, `periodo` (`AAAA-MM`), `modulo`, `tipo`, `descripcion`, `importe`, `referenciaTipo`, `referenciaId`, `usuarioId` | Auditoría inmutable de cada operación |

---

## 8. Requerimientos de interfaz, PWA y calidad

- **Diseño Híbrido Adaptativo real (shadcn/ui + Tailwind CSS):**
  - *Móvil (`< 1024px`):* `BottomNav` fijo con 4 accesos (*Inicio*, *Stock*, *Súper*, *Calendario*) + *Menú*; controles `+` y `-` de $\ge 44 \times 44\text{ px}$; tarjetas verticales limpias sin tablas con scroll horizontal forzado; **Sticky Bar** inferior en `/supermercado` mostrando el total en vivo y barra de progreso cromática de la Variable de Mercadería.
  - *Escritorio (`>= 1024px`):* `Sidebar` izquierdo fijo con módulo activo resaltado; Bento Grid de 4 KPIs; tablas ricas con filtros en URL y paginación; vista dividida en dos columnas en `/facturas/nueva`.
  - *Contraste y temas:* Modo Claro de alto contraste por defecto (óptimo bajo luces fuertes de supermercado) y selector de Modo Oscuro opcional.
- **PWA Instalable (Ícono en el Celular):** archivo `app/manifest.ts` completo (`name`, `short_name: "SIGFAF"`, `display: "standalone"`, `start_url: "/"`, `theme_color`, íconos `192x192` y `512x512` generados en `public/icons/`) y Service Worker liviano de registro para habilitar «Agregar a pantalla de inicio» en Android (Chrome) e iOS (Safari).
- **Exportación PDF / Impresión de Factura Mensual (`CR-01`):** en `/facturas/[id]` incluir botón **«Descargar PDF / Imprimir Factura»** con hoja de estilos `@media print` dedicada (oculta navegación/botones y formatea membrete familiar, tabla de rubros, resumen de tarjetas, estado de mercadería y sobrante en formato A4 limpio).
- **Estados completos y confirmaciones:** toda pantalla contempla carga (*skeletons*), estado vacío ilustrado y manejo de error; acciones sensibles (anular factura, anular compra, cerrar mercadería del mes, desactivar usuario/producto) exigen diálogo de confirmación (`AlertDialog` de shadcn/ui).
- **Formatos locales argentinos centralizados:** moneda `$ 12.345,50`, fechas `dd/mm/aaaa`, períodos `Noviembre 2026 (2026-11)` y zona horaria `America/Argentina/Buenos_Aires`.
- **Seguridad:** contraseñas con hash (`bcryptjs` o `argon2`), sesión en cookie `httpOnly` firmada (HMAC/JWT con `AUTH_SECRET`), permisos validados en el servidor y secretos solo en `.env`.
- **Datos iniciales ricos (`pnpm run db:seed`):** crea al menos **3 usuarios** (uno por cada rol: `admin`, `cogestor`, `integrante`), configuración del hogar (día de pago `5`, cierre tarjetas `28`), **6 categorías**, **42 productos habituales** del hogar (con ~7 en estado `Faltante` bajo el mínimo y `ultimoPrecio` realista en pesos argentinos), **2 tarjetas de crédito** (`Visa` y `Mastercard` con cierre día `28`), **6 gastos fijos**, **6 cumpleaños familiares** repartidos en el año, y operaciones completas de **2 períodos mensuales cerrados + el mes actual en curso** (incluyendo un cierre con sobrante transferido a Ahorro, un cierre con exceso mostrando alerta o historial, compras en cuotas antes y después del día 28, compras de súper al Contado y con Tarjeta, y consumos de stock) para que el tablero, las alertas y los gráficos muestren información real desde el primer arranque.

---

## 9. Requerimientos técnicos

| Capa | Tecnología | Carácter |
| :--- | :--- | :--- |
| Lenguaje | TypeScript (strict mode) | Obligatorio |
| Framework Full Stack | Next.js (App Router, enrutamiento basado en archivos) | Obligatorio |
| API | REST bajo `/api/**` con Route Handlers de Next.js | Obligatorio |
| Estilos | Tailwind CSS | Obligatorio |
| Componentes UI | shadcn/ui + iconos `lucide-react` | Obligatorio |
| Gráficos | Chart.js (con `react-chartjs-2`) | Obligatorio |
| Base de datos | SQLite local (`file:./local.db`) en desarrollo; libSQL remota (Turso) en producción (`@libsql/client`) | Obligatorio |
| ORM y Migraciones | Drizzle ORM + `drizzle-kit` | Obligatorio |
| Validación | Zod (esquemas `.strict()` compartidos cliente/servidor) | Obligatorio |
| Autenticación | Sesión propia firmada en cookie `httpOnly` (`jose` + `bcryptjs`) | Obligatorio |
| PWA | Web App Manifest (`app/manifest.ts`) + íconos + Service Worker básico | Obligatorio |
| Hosting | Vercel + Turso | Obligatorio |

**Puesta en marcha local sin pasos manuales extra:**

```bash
pnpm install
cp .env.example .env
pnpm run db:migrate
pnpm run db:seed
pnpm run dev
```

---

## 10. Pautas arquitectónicas

El principio rector es único: **toda regla de negocio vive exclusivamente en la capa de servicios (`src/services/`).** Ni los Route Handlers, ni las Server Actions, ni los componentes React calculan cuotas, ni modifican stock, ni deciden permisos por su cuenta.

### 10.1 Capas y responsabilidades

| Capa | Ubicación | Qué hace | Qué NO hace |
| :--- | :--- | :--- | :--- |
| **Acceso a datos** | `src/db/` | Esquema Drizzle (`schema.ts`), conexión (`index.ts`) y migraciones | No contiene reglas de negocio ni validaciones |
| **Esquemas y Formatos** | `src/schemas/`, `src/lib/` | Esquemas Zod compartidos, clase `ApiError`, formateadores AR (moneda, fechas, períodos) y sesión | No ejecuta consultas de negocio |
| **Servicios de Dominio** | `src/services/` | Valida con Zod, verifica rol (`requireRole`), ejecuta reglas e invariantes dentro de transacciones `db.transaction(...)` y devuelve DTOs limpios | No conoce `NextRequest`, `NextResponse`, cookies ni JSX |
| **Adaptadores** | `src/app/api/`, `src/actions/` | Resuelven el usuario autenticado, leen parámetros/body, invocan un servicio y formatean respuesta HTTP o `{ ok, data/error }` | No repiten reglas ni tocan `db` directamente |
| **Interfaz (UI)** | `src/app/`, `src/components/` | Server Components para lectura, Client Components chicos para interacción, primitivas de layout + shadcn/ui | No reemplaza controles del servidor |

### 10.2 Módulos de Servicios e Invariantes Centralizadas

Se organiza un módulo por subdominio dentro de `src/services/`: `auth.service.ts`, `usuarios.service.ts`, `categorias.service.ts`, `productos.service.ts`, `stock.service.ts`, `supermercado.service.ts`, `tarjetas.service.ts`, `finanzas.service.ts`, `facturas.service.ts`, `calendario.service.ts`, `alertas.service.ts` y `tablero.service.ts`.

Funciones transversales obligatorias invocadas dentro de transacciones:
- `moverStock(tx, { productoId, tipo, cantidadConSigno, motivo, usuarioId, compraSuperId? })`: única función autorizada a tocar `productos.existencia`. Para egresos usa `UPDATE productos SET existencia = existencia - ? WHERE id = ? AND existencia >= ?`; si no afecta filas, lanza `ApiError(409, "STOCK_INSUFICIENTE", ...)`.
- `calcularPeriodosCuotas(fechaCompraISO, diaCierre, cantidadCuotas, importeTotalCentavos)`: aplica la regla del día 28 (`dia <= diaCierre` $\to$ mes actual; `dia > diaCierre` $\to$ mes siguiente) y reparte centavos sin error de redondeo.
- `registrarLibroMovimiento(tx, datos)`: graba el asiento inmutable en `libro_movimientos` en la misma transacción de cualquier operación financiera o de compra.
- Cada función pública de servicio incluye un comentario JSDoc citando el requerimiento y regla que implementa (ej. `// Implementa RF-SM4 y Reglas 1, 2, 4, 6, 7`).

### 10.3 Sesión, Validación y Semilla
- **Verificación en BD en cada request:** el helper de sesión lee la cookie firmada y consulta `usuarios` en BD; si el usuario fue desactivado (`activo = false`) o cambió su rol, el cambio aplica en el acto.
- **Esquemas Zod estrictos:** las entradas de creación/edición rechazan campos prohibidos (ej. `existencia` en `PATCH /api/productos/[id]` o `numeroTarjeta` completo).
- **Seed a través de servicios:** `src/db/seed.ts` invoca las mismas funciones de `src/services/*` para crear productos, consumos, compras de súper, tarjetas, facturas mensuales y cierres de mercadería, garantizando consistencia total y sirviendo como test integral de los servicios.

### 10.4 Lista de control arquitectónica
1. Ningún `route.ts` ni Server Action importa `db` ni tablas de Drizzle directamente: solo llaman a `src/services/*`.
2. Un usuario con rol `integrante` que llama a `GET /api/finanzas` o `POST /api/facturas` recibe `403 SIN_PERMISO`.
3. Un `cogestor` que intenta llamar a `POST /api/facturas/[id]/anulacion` o `GET /api/usuarios` recibe `403 SIN_PERMISO`.
4. Un fallo en mitad de `POST /api/supermercado/compras` hace rollback completo (ni cambia stock, ni cambia `ultimoPrecio`, ni crea cuotas).
5. La existencia de cada producto es igual a la suma de sus filas en `movimientos_stock`.
6. Una compra con tarjeta el día `28/11/2026` (con `diaCierre = 28`) impacta Cuota 1 en `2026-11`; una compra el `29/11/2026` impacta Cuota 1 en `2026-12`.
7. Cerrar mercadería con sobrante incrementa exactamente el saldo del Fondo de Ahorros; cerrar con exceso genera la alerta de descuento en el período siguiente.

---

## 11. API REST

### 11.1 Convenciones
- **Base:** `/api`, JSON en `camelCase`.
- **Importes:** enteros en centavos (`35000000` = `$ 350.000,00`). Jamás decimales.
- **Períodos y fechas:** períodos mensuales en formato `AAAA-MM`; timestamps en ISO 8601 UTC; cálculos de día de compra/calendario en zona horaria `America/Argentina/Buenos_Aires`.
- **Paginación estándar:** `{ data, page, pageSize, total }`.
- **Formato uniforme de error:**
  ```json
  {
    "error": {
      "code": "VALIDACION",
      "message": "Hay campos con errores.",
      "details": [{ "campo": "stockMinimo", "mensaje": "Debe ser mayor o igual a 0." }]
    }
  }
  ```

### 11.2 Resumen de los 34 endpoints

| Método | Ruta | Roles permitidos | Requerimiento |
| :--- | :--- | :--- | :--- |
| POST | `/api/auth/login` | Público | RF-U1 |
| POST | `/api/auth/logout` | Todos | RF-U1 |
| GET | `/api/auth/me` | Todos | RF-U2 |
| PUT | `/api/auth/password` | Todos | RF-U5 |
| GET | `/api/usuarios` | `admin` | RF-U4 |
| POST | `/api/usuarios` | `admin` | RF-U4 |
| PATCH | `/api/usuarios/{id}` | `admin` | RF-U4 |
| POST | `/api/usuarios/{id}/reset-password` | `admin` | RF-U5 |
| GET | `/api/categorias` | Todos | RF-S6 |
| POST | `/api/categorias` | `admin`, `cogestor` | RF-S6 |
| PATCH | `/api/categorias/{id}` | `admin`, `cogestor` | RF-S6 |
| GET | `/api/productos` | Todos | RF-S1, RF-SM1 |
| GET | `/api/productos/{id}` | Todos | RF-S1, RF-S6 |
| POST | `/api/productos` | `admin`, `cogestor` | RF-S2, RF-SM1 |
| PATCH | `/api/productos/{id}` | `admin`, `cogestor` | RF-S2, RF-S3 |
| POST | `/api/productos/{id}/movimientos` | Todos *(consumo)* / `admin`,`cogestor` *(ajuste/ingreso)* | RF-S4, RF-S5 |
| GET | `/api/movimientos-stock` | Todos | RF-S6 |
| GET | `/api/supermercado/estado` | Todos | RF-SM1, RF-SM3 |
| GET | `/api/supermercado/compras` | `admin`, `cogestor` | RF-SM4 |
| GET | `/api/supermercado/compras/{id}` | `admin`, `cogestor` | RF-SM4 |
| POST | `/api/supermercado/compras` | `admin`, `cogestor` | RF-SM2 a RF-SM4 |
| POST | `/api/supermercado/compras/{id}/anulacion` | `admin` | RF-SM5 |
| GET | `/api/tarjetas` | `admin`, `cogestor` | RF-TC1, RF-TC3 |
| POST | `/api/tarjetas` | `admin` | RF-TC1 |
| PATCH | `/api/tarjetas/{id}` | `admin` | RF-TC1 |
| GET | `/api/finanzas` | `admin`, `cogestor` | RF-F1 a RF-F4 |
| POST | `/api/finanzas` | `admin`, `cogestor` | RF-F1 a RF-F4 |
| PATCH | `/api/finanzas/{id}` | `admin`, `cogestor` | RF-F1 a RF-F3 |
| GET | `/api/facturas` | `admin`, `cogestor` | RF-FM1, RF-FM5 |
| POST | `/api/facturas` | `admin` | RF-FM1, RF-FM2 |
| GET | `/api/facturas/{id}` | `admin`, `cogestor` | RF-FM5 |
| POST | `/api/facturas/{id}/anulacion` | `admin` | RF-FM6 |
| POST | `/api/facturas/{id}/cierre-mercaderia` | `admin` | RF-FM4 |
| GET / POST / PATCH | `/api/calendario` y `/api/calendario/{id}` *(+ `/api/tablero` y `/api/movimientos`)* | Según rol (ver 11.3–11.7) | RF-CAL1–2, RF-T1–3, RF-F5 |

*(Nota de organización en `app/api`: se incluyen además `GET /api/tablero` para Inicio + Alertas Visuales In-App, `GET /api/movimientos` para el Libro Diario Auditable y `GET/PATCH /api/configuracion` para parámetros del hogar).*

### 11.3 Contratos detallados de operaciones críticas

#### A. `POST /api/productos/{id}/movimientos` (Consumo táctil y Ajuste rápido de alacena)
```json
{
  "tipo": "consumo",
  "cantidad": 1,
  "motivo": "Consumo diario en cocina"
}
```
O para ajuste rápido sin impacto financiero (`admin` / `cogestor`):
```json
{
  "tipo": "ajuste_alacena",
  "nuevaExistenciaReal": 4,
  "motivo": "Recuento físico antes de ir al súper"
}
```
- En `consumo`, resta `cantidad` ($\ge 1$); si `existencia < cantidad`, responde `409 STOCK_INSUFICIENTE`.
- En `ajuste_alacena`, calcula `diferencia = nuevaExistenciaReal - existenciaActual` (si es `0`, rechaza con `422 SIN_CAMBIOS`) y registra el movimiento en `movimientos_stock` sin crear ningún asiento monetario.

#### B. `POST /api/supermercado/compras` (Checkout Modo Supermercado)
```json
{
  "fecha": "2026-11-29T18:30:00Z",
  "comercio": "Supermercado Vea",
  "items": [
    { "productoId": 3, "cantidad": 2, "precioUnitario": 185000 },
    { "productoId": 12, "cantidad": 1, "precioUnitario": 420000 }
  ],
  "pago": {
    "modalidad": "contado",
    "medioContado": "debito"
  }
}
```
O pagando con tarjeta de crédito en cuotas:
```json
{
  "fecha": "2026-11-29T18:30:00Z",
  "comercio": "Mayorista",
  "items": [
    { "productoId": 5, "cantidad": 6, "precioUnitario": 150000 }
  ],
  "pago": {
    "modalidad": "credito",
    "tarjetaId": 1,
    "cuotas": 3
  }
}
```
- El servidor calcula subtotales y `total` en centavos, incrementa existencias con `moverStock()`, actualiza `productos.ultimoPrecio` con el `precioUnitario` informado en cada renglón, e imputa el pago:
  - Si `modalidad === "contado"` (`efectivo`, `debito`, `transferencia`, `billetera_virtual`): se acumula en el gasto al contado de mercadería del `periodo` de la compra y devuelve el nuevo estado `{ presupuestoMercaderia, gastadoContado, disponibleMercaderia, porcentajeUso }`.
  - Si `modalidad === "credito"`: verifica que `tarjetaId` exista y esté activa, crea el `gasto_vario` vinculado a `compraSuperId` y genera las `cuotas` aplicando el corte del `diaCierre` (ej. como `29 > 28`, la Cuota 1 entra en `2026-12`).

#### C. `POST /api/facturas` (Emisión de Factura Mensual Familiar)
```json
{
  "periodo": "2026-11",
  "gastosFijos": [
    { "gastoFijoId": 1, "descripcion": "Alquiler", "importe": 45000000 },
    { "gastoFijoId": 2, "descripcion": "Luz e Internet", "importe": 6500000 }
  ],
  "partidaCumpleanos": 4000000,
  "presupuestoMercaderia": 32000000,
  "aplicarDescuentoExcesoAnterior": true,
  "ahorroPlanificado": 15000000
}
```
- Consolida automáticamente los ingresos activos del `periodo`, las cuotas de tarjetas con `periodoResumen == periodo` y gastos varios al contado del mes, verifica que no exista otra factura `emitida` para `2026-11` (`409 FACTURA_PERIODO_EXISTENTE`), calcula `sobranteNeto`, guarda la factura con sus `factura_renglones`, acredita `ahorroPlanificado` en `ahorros_movimientos` (si $> 0$), marca como aplicada la alerta de exceso anterior (si existía) y graba en `libro_movimientos`.

#### D. `POST /api/facturas/{id}/cierre-mercaderia` (Cierre Mensual de Variable de Mercadería)
- Calcula `gastadoContado` sumando todas las `compras_super` confirmadas con `modalidadPago = "contado"` del `periodo` de la factura:
  - Si `presupuestoMercaderia > gastadoContado`: inserta en `ahorros_movimientos` un ingreso positivo tipo `sobrante_mercaderia` por la diferencia y cierra con `resultado = "sobrante_a_ahorro"`.
  - Si `gastadoContado > presupuestoMercaderia`: registra `cierres_mercaderia` con `resultado = "exceso_alerta"` y `diferencia` negativa, activando inmediatamente la alerta visual y el descuento sugerido para la factura del mes `periodo + 1`.

#### E. `GET /api/tablero?periodo=2026-11`
- Devuelve en una única llamada los KPIs del Bento Grid, el arreglo completo de `alertasVisuales` (`faltantesStock`, `recordatorioPago`, `cumpleanosMes`, `excesoMercaderiaPendiente`), el estado de la Variable de Mercadería del mes y las series listas para `Chart.js` (`evolucionSeisMeses` sin huecos y `distribucionMes`).

### 11.4 Tabla de códigos de error (`ApiError`)

| HTTP | `code` | Significado |
| :---: | :--- | :--- |
| 400 | `JSON_INVALIDO` | El cuerpo de la petición no es JSON válido |
| 401 | `NO_AUTENTICADO` | Falta cookie de sesión o expiró |
| 401 | `CREDENCIALES_INVALIDAS` | Email inexistente, contraseña incorrecta o usuario inactivo |
| 403 | `SIN_PERMISO` | El rol del usuario no tiene permiso para esta operación |
| 404 | `NO_ENCONTRADO` | El recurso solicitado no existe |
| 409 | `CODIGO_DUPLICADO` | Código de producto repetido |
| 409 | `EMAIL_DUPLICADO` | Email de usuario repetido |
| 409 | `NOMBRE_DUPLICADO` | Nombre de categoría repetido |
| 409 | `CATEGORIA_EN_USO` | Intento de desactivar categoría con productos activos |
| 409 | `STOCK_INSUFICIENTE` | Consumo o anulación que dejaría existencia negativa |
| 409 | `FACTURA_PERIODO_EXISTENTE` | Ya existe una factura `emitida` para ese período `AAAA-MM` |
| 409 | `FACTURA_ANULADA` | La factura ya se encuentra anulada |
| 409 | `CIERRE_YA_EJECUTADO` | La Variable de Mercadería de ese período ya fue cerrada |
| 409 | `COMPRA_ANULADA` | La compra de supermercado ya estaba anulada |
| 422 | `VALIDACION` | Error de esquema Zod o datos prohibidos (ej. PAN completo de tarjeta o `existencia` en PATCH) |
| 422 | `PRODUCTO_INACTIVO` | Operación sobre un producto dado de baja |
| 422 | `TARJETA_INACTIVA` | Compra con una tarjeta desactivada |
| 422 | `SIN_CAMBIOS` | Ajuste rápido de alacena igual a la existencia actual |
| 422 | `CONTRASENA_ACTUAL_INCORRECTA` | Fallo al cambiar contraseña propia |
| 422 | `OPERACION_SOBRE_SI_MISMO` | Un `admin` intenta desactivarse o quitarse el rol `admin` |
| 500 | `ERROR_INTERNO` | Error inesperado registrado en servidor sin exponer detalles internos |

### 11.5 Estructura de rutas en `src/app/api`

```text
src/app/api/
├── auth/
│   ├── login/route.ts
│   ├── logout/route.ts
│   ├── me/route.ts
│   └── password/route.ts
├── usuarios/
│   ├── route.ts
│   └── [id]/
│       ├── route.ts
│       └── reset-password/route.ts
├── configuracion/route.ts
├── categorias/
│   ├── route.ts
│   └── [id]/route.ts
├── productos/
│   ├── route.ts
│   └── [id]/
│       ├── route.ts
│       └── movimientos/route.ts
├── movimientos-stock/route.ts
├── supermercado/
│   ├── estado/route.ts
│   └── compras/
│       ├── route.ts
│       └── [id]/
│           ├── route.ts
│           └── anulacion/route.ts
├── tarjetas/
│   ├── route.ts
│   └── [id]/route.ts
├── finanzas/
│   ├── route.ts
│   └── [id]/route.ts
├── facturas/
│   ├── route.ts
│   └── [id]/
│       ├── route.ts
│       ├── anulacion/route.ts
│       └── cierre-mercaderia/route.ts
├── calendario/
│   ├── route.ts
│   └── [id]/route.ts
├── movimientos/route.ts
└── tablero/route.ts
```

---

## 12. Entregables, hitos de construcción y verificación final

El sistema se valida en cuatro hitos acumulativos trazados al TP N.º 4:
1. **H1 — Base, Roles, Diseño Híbrido y PWA:** esquema Drizzle migrado, autenticación `httpOnly`, 3 roles verificados en servidor, layout dual (Sidebar PC + Bottom Bar móvil), PWA instalable y Libro Diario Auditable.
2. **H2 — Núcleo Financiero, Tarjetas (Día 28) y Facturas Mensuales:** ingresos, gastos fijos/varios, ahorros, motor de cuotas con corte día 28, emisión/anulación de Factura Mensual, vista imprimible/PDF (`CR-01`) y cierre automático de Variable de Mercadería (sobrante $\to$ Ahorro / exceso $\to$ Alerta de Descuento).
3. **H3 — Stock por Unidades y Modo Supermercado Integrado:** catálogo con semáforo de mínimos, consumo táctil (`+`/`-`), ajuste rápido de alacena sin dinero, Modo Súper con último precio de referencia, Sticky Bar y checkout atómico Contado vs. Crédito.
4. **H4 — Calendario, Alertas Visuales In-App, Tablero Chart.js y Seed Completo:** calendario familiar de cumpleaños/vencimientos, Centro de Alertas Visuales, gráficos de 6 meses, datos semilla realistas y compilación de producción limpia (`pnpm run build`).

**Entregables obligatorios en el repositorio:**
- Código fuente completo compilando con `0` errores de TypeScript (`pnpm exec tsc --noEmit` y `pnpm run build`).
- `.env.example` documentado (`DATABASE_URL`, `DATABASE_AUTH_TOKEN`, `AUTH_SECRET`).
- Script `pnpm run db:migrate` y `pnpm run db:seed` operativos sin intervención manual.
- `README.md` detallando descripción funcional, arquitectura en capas, pasos de instalación local, despliegue en Vercel + Turso, tabla de trazabilidad de requerimientos (`RF-*`) y credenciales de prueba para los 3 roles (`admin`, `cogestor`, `integrante`).
