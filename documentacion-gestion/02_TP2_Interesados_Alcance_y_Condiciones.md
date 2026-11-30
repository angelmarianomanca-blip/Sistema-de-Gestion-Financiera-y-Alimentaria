# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 3 · Alcance, interesados y condiciones del proyecto**

# TRABAJO PRÁCTICO N.º 2
## Interesados, Alcance y Condiciones del Proyecto

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF) |
| **Fecha** | Noviembre de 2026 |

| PUNTO DE PARTIDA · TP N.º 1 |
| :--- |
| **Objetivo general:** lograr que el grupo familiar administre de manera integrada, trazable y previsible sus finanzas mensuales y su abastecimiento alimentario mediante una aplicación web instalable en el celular (PWA) y accesible desde computadora.<br>**Objetivos específicos:** **OE1** Finanzas, tarjetas (cierre día 28), cuotas, ahorros y roles · **OE2** Facturas mensuales y Variable de Mercadería (sobrante a Ahorro / exceso con alerta de descuento) · **OE3** Stock por unidades, consumo rápido y ajuste de alacena · **OE4** Modo Súper con último precio de referencia e imputación Contado vs. Crédito · **OE5** Calendario, alertas visuales in-app, diseño híbrido PWA y disponibilidad. |

---

## 1. Registro de interesados

| Interesado | Rol en el proyecto | Expectativa concreta | Objetivos |
| :--- | :--- | :--- | :--- |
| **Titular / Patrocinador Familiar (Administrador Principal)** | Define las reglas económicas del hogar, valida el alcance, configura presupuestos y emite/anula la factura mensual. | Tener control claro de ingresos, gastos fijos/varios, resúmenes de tarjetas (cierre día 28), ahorros, sobrante y cierre automático de mercadería, con alertas claras al ingresar a la app. | OE1 a OE5 |
| **Co-gestor / Adultos del Grupo Familiar** | Usuarios activos que registran compras en el supermercado, cargan gastos/ingresos y revisan el calendario familiar. | Cargar rápido cantidades y precios desde el celular viendo el último precio de referencia y el total en vivo, y consultar cumpleaños y fechas de pago. | OE1, OE2, OE4, OE5 |
| **Integrantes del Hogar (Usuarios de Consumo y Stock)** | Consumen alimentos e insumos cotidianamente y consultan qué hay disponible en casa. | Una pantalla muy simple desde el ícono del celular con botones táctiles grandes (`+`/`-`) para descontar por unidad lo que se consumió sin lidiar con pantallas contables. | OE3, OE5 |
| **Desarrollador / Equipo de Desarrollo** | Diseña la arquitectura, construye los módulos, valida reglas contables y despliega la aplicación. | Contar con reglas de negocio sin ambigüedades (sin dependencias de mensajería paga) y lineamientos claros de UI/UX para PC y móvil. | OE1 a OE5 |

### Matriz de poder e interés

| | **INTERÉS BAJO** | **INTERÉS ALTO** |
| :--- | :--- | :--- |
| **PODER ALTO** | **Mantener satisfecho**<br>*Sin interesados en este cuadrante*<br>Al tratarse de un sistema familiar a medida, quienes deciden las reglas financieras también utilizan activamente la herramienta todos los meses. | **Gestionar de cerca**<br>*Titular / Administrador Principal · Co-gestor Familiar · Equipo de Desarrollo*<br>Definen y validan el funcionamiento exacto de las facturas mensuales, cierre de tarjetas el día 28, Variable de Mercadería y diseño móvil/escritorio. |
| **PODER BAJO** | **Monitorear**<br>*Proveedores externos de infraestructura (Hosting Cloud)*<br>Solo se monitorea la estabilidad del servicio y el cumplimiento de cuotas gratuitas (uptime y backups). | **Mantener informados**<br>*Integrantes del Hogar (rol Consumo/Consulta)*<br>Se los involucra en pruebas de usabilidad móvil para garantizar que descontar una unidad consumida sea inmediato y se sostenga el hábito diario. |

---

## 2. Documento de alcance

El proyecto entrega la versión 1.0 completamente funcional del sistema SIGFAF, cubriendo de punta a punta los cinco objetivos específicos establecidos en el TP N.º 1.

### 2.1 Inclusiones

| Entregable | Qué incluye la primera versión (v1.0) | Objetivos |
| :--- | :--- | :--- |
| **Aplicación Web Híbrida Adaptativa + PWA (Ícono Móvil)** | Una única base de código instalable en pantalla de inicio móvil (PWA), con **vista móvil operativa** (barra inferior fija de 4 accesos, controles táctiles grandes, tarjetas de alto contraste) y **vista escritorio analítica** (barra lateral fija, grilla KPI Bento Grid, tablas filtrables y vista dividida de factura). Incluye inicio de sesión seguro y roles familiares (*Administrador*, *Co-gestor*, *Integrante de Stock*). | OE1, OE5 |
| **Módulo de Administración Financiera y Ahorros** | Registro de ingresos mensuales, gastos fijos recurrentes, gastos varios, fondo/metas de **Ahorros** (incluyendo ingresos automáticos por sobrante de mercadería) y **libro diario auditable** donde queda asentado cada movimiento con fecha, usuario y tipo de operación. | OE1, OE2 |
| **Submódulo de Tarjetas de Crédito (Cierre Día 28) y Cuotas** | Alta de tarjetas con **día de cierre 28 por defecto** (editable por tarjeta) y fecha de vencimiento. Toda compra realizada hasta el día 28 inclusive entra en el resumen del mes actual; del 29 en adelante pasa automáticamente al resumen siguiente. Soporta 1 o $N$ cuotas con proyección mensual. | OE1, OE5 |
| **Motor de Facturas Mensuales y Cierre de Variable de Mercadería** | Emisión de la **Factura / Liquidación Mensual Familiar** (y opción de **anularla** con motivo trazado), consolidando compromisos del mes, ahorro, **sobrante** y la **Variable de Mercadería**. Durante el mes, las compras al Contado descuentan únicamente esa referencia sin alterar otros rubros. Al cierre del mes: **si sobra dinero, pasa automáticamente a Ahorro**; **si se gasta de más, dispara una alerta de descuento** visible en la emisión de la factura del mes siguiente. | OE2 |
| **Calendario Familiar y Centro de Alertas Visuales In-App** | Calendario mensual con cumpleaños familiares (aviso temprano para prever dinero extra), cierre de tarjetas (día 28), vencimientos y día programado de administración/pago. Centro de **alertas visuales dentro de la app** (sin SMS ni mensajería externa) mostrando faltantes de stock, recordatorio de día de pago y alertas de descuento por exceso de mercadería. | OE1, OE2, OE5 |
| **Inventario del Hogar por Unidades y Ajuste Rápido** | Catálogo por categorías gestionado por **unidades/envases**, existencias actuales, umbral configurable de **stock mínimo/bajo** (semáforo visual rojo/amarillo/verde), pantalla táctil rápida (`+`/`-`) para descontar consumo diario y botón de **Ajuste rápido de alacena** para corregir inventario antes de comprar sin generar movimientos de dinero. | OE3 |
| **Modo Supermercado con Último Precio de Referencia** | Generador automático de lista con todos los productos habituales (resaltando faltantes arriba) + alta de productos nuevos/ocasionales; muestra el **último precio unitario pagado** como referencia; barra fija con **total en vivo** y progreso de la Variable de Mercadería. Al confirmar la compra, suma al stock, actualiza los precios de referencia e imputa según medio de pago: **Contado** (efectivo, débito, transferencia/billetera $\to$ *Variable de Mercadería*) o **Crédito** (tarjeta en 1 o $N$ cuotas con corte día 28 $\to$ *Gastos Varios / Tarjetas*). | OE2, OE3, OE4 |

### 2.2 Lineamientos de Diseño UI/UX (Móvil vs. Computadora)

Para responder a los dos contextos reales de uso familiar, la interfaz adopta un enfoque **híbrido adaptativo**:

* **Vista Celular (Mobile-First operativo — Cocina y Supermercado):**
  * *Navegación inferior fija (Bottom Bar):* 4 accesos directos al alcance del pulgar (*Inicio*, *Stock*, *Súper*, *Calendario*).
  * *Modo Súper con barra fija (Sticky Bar):* Muestra siempre el total en vivo del carrito y una barra de progreso de la Variable de Mercadería (verde, amarilla $> 80\%$, roja si hay exceso).
  * *Ergonomía táctil y legibilidad:* Botones `+` y `-` de $\ge 44 \times 44\text{ px}$ para descontar unidades en 2 toques, tarjetas limpias sin scroll horizontal, chips deslizables por categoría y modo claro de alto contraste pensado para iluminación intensa de supermercados.
* **Vista Computadora (Dashboard analítico — Día de Administración):**
  * *Barra lateral izquierda fija (Sidebar):* Acceso directo a todos los módulos (*Resumen*, *Ingresos y Gastos*, *Tarjetas y Cuotas*, *Facturas Mensuales*, *Stock*, *Calendario*, *Libro de Movimientos* y *Configuración*).
  * *Grilla tipo Bento Grid:* 4 tarjetas KPI superiores (*Ingresos*, *Total a pagar*, *Ahorro*, *Sobrante / Mercadería*), tablas completas con filtros avanzados y **vista dividida para la Factura Mensual** (rubros y alertas de descuento a la izquierda; vista previa lista para emitir a la derecha).

### 2.3 Exclusiones explícitas

*Exclusión definitiva:* descartada porque no aplica o genera costos innecesarios en un sistema familiar. *Exclusión pospuesta (Futuro Alcance):* no se incluye en v1.0 para cuidar los tiempos, pero queda documentada para v1.1 / v2.0.

| Qué NO incluye | Tipo | Aclaración |
| :--- | :--- | :--- |
| **Envío de notificaciones externas (SMS, WhatsApp API, Telegram o Push)** | Definitiva | Descartado por decisión del patrocinador para mantener costo \$0 y simplicidad operativa. Todas las alertas son visuales dentro de la aplicación. |
| **Facturación fiscal electrónica ante ARCA / AFIP** | Definitiva | Las «facturas» que emite y anula el sistema son **liquidaciones internas de administración familiar**, sin validez impositiva. |
| **Conexión directa con Home Banking o débito automático bancario** | Definitiva | El sistema registra y calcula pagos, resúmenes y saldos, pero no mueve dinero real ni almacena claves bancarias ni números completos de tarjetas. |
| **Publicación paga en tiendas Google Play / App Store** | Pospuesta | El ícono directo en el celular se resuelve mediante tecnología **PWA instalable** desde el navegador sin costos de tienda. |
| **Lectura automática de tickets por foto con IA (OCR) y lector de código de barras** | Pospuesta | En v1.0 las cantidades y precios se ingresan ágilmente en Modo Súper apoyados en el último precio de referencia. Queda para v1.1 / v2.0. |
| **Planificador de recetas semanales con descuento por ingredientes** | Pospuesta | En v1.0 el descuento de stock se realiza por unidad/envase consumido. El recetario inteligente queda como futuro alcance. |
| **Control de lotes y fechas de vencimiento por envase de alimento** | Pospuesta | En v1.0 se controla cantidad en stock y límite mínimo de reposición, no el vencimiento individual por envase. |
| **Comparador histórico de inflación por supermercado** | Pospuesta | Aunque la BD guarda el historial de precios pagados para mostrar el último precio de referencia, los tableros de inflación por comercio quedan para v1.1. |

---

## 3. Criterios de aceptación

| N.º | Criterio de aceptación | Cómo se verifica (dato u observación concreta) | Objetivo |
| :--- | :--- | :--- | :--- |
| **CA1** | El sistema autentica usuarios según su rol familiar, registra ingresos, gastos fijos, gastos varios, ahorros y compras con tarjeta en cuotas respetando el cierre del día 28, y asienta el 100 % de las operaciones en el libro auditable. | Prueba funcional con 3 perfiles distintos y conciliación exacta de 20 movimientos de prueba (incluyendo compras con tarjeta el día 28 y el día 29 en 1, 3, 6 y 12 cuotas). | OE1 |
| **CA2** | Se puede emitir y anular (con motivo y registro histórico) la factura mensual familiar mostrando total a pagar, ahorro, sobrante y *Variable de Mercadería*; al cerrar el mes, el sobrante de mercadería pasa automáticamente a **Ahorro**, y si hubo exceso se muestra una **alerta de descuento** en la factura del mes siguiente. | Simulación completa de 3 cierres mensuales consecutivos: emisión, anulación de factura errónea, cierre con sobrante (verificando incremento exacto en Ahorro) y cierre con exceso (verificando alerta de descuento visible en la factura del mes posterior). | OE2 |
| **CA3** | El inventario gestiona existencias por unidades/envases con semáforo de stock bajo, descuenta instantáneamente cualquier consumo mediante botones táctiles (`+`/`-`) y permite realizar un **Ajuste rápido de alacena** sin alterar saldos financieros. | Catálogo cargado con $\ge 40$ productos en 5 categorías; ejecución de 15 descuentos de consumo y 5 ajustes rápidos desde celular verificando actualización inmediata, activación de alerta «Faltante» y cero asientos contables en ajustes. | OE3 |
| **CA4** | El Modo Supermercado lista productos habituales y faltantes mostrando el **último precio de referencia**, permite sumar ítems nuevos, calcula el total en vivo con barra de progreso de mercadería y, al confirmar, suma al stock, actualiza precios e imputa en **Contado** (*Variable de Mercadería*) o **Crédito** (*Tarjetas/Cuotas* con corte día 28). | Ejecución de 6 compras de prueba (3 al Contado entre efectivo/débito/transferencia y 3 con tarjeta en 1, 3 y 6 cuotas) desde vista móvil: conciliación 100 % exacta en stock, actualización de precios de referencia y asiento financiero generado. | OE4 |
| **CA5** | El calendario exhibe cumpleaños, cierre día 28 y día de pago; el centro de alertas visuales in-app muestra faltantes, pagos y excesos de mercadería; la UI cumple el diseño híbrido (móvil/PC); el ícono PWA instala en celular y el servidor mantiene $\ge 99,5\%$ de uptime mensual. | Instalación real del ícono PWA en celular, recorrido de usabilidad en móvil y escritorio, verificación del 100 % de alertas visuales in-app y reporte de monitoreo externo $\ge 99,5\%$. | OE5 |

---

## 4. Supuestos y restricciones

### 4.1 Supuestos (lo que damos por cierto para planificar)
* **S1.** Los integrantes de la familia cuentan con teléfonos celulares con navegador moderno (Chrome / Safari) y conexión a Internet (datos móviles o Wi-Fi) al momento de registrar compras en el supermercado.
* **S2.** El grupo familiar mantendrá el hábito de descontar unidades consumidas o usar el *Ajuste rápido de alacena* antes de ir a comprar para mantener sincronizado el inventario.
* **S3.** El administrador familiar definirá al inicio un listado base de productos habituales, categorías, umbrales mínimos, tarjetas utilizadas (con cierre por defecto día 28) y fechas de cumpleaños.
* **S4.** Al prescindir de mensajería externa, la familia consultará el panel de inicio / alertas visuales desde el ícono PWA en su celular o PC para revisar faltantes y fechas del calendario.

### 4.2 Restricciones (límites fijos del proyecto)
* **R1. Tiempo:** La primera versión operativa (v1.0) debe completarse en un cronograma acotado de **10 semanas** de desarrollo.
* **R2. Presupuesto:** Proyecto privado familiar de costo cero en mensajería; se priorizan tecnologías Open Source y alojamiento cloud gratuito o de mínimo costo (*Free Tier*).
* **R3. Privacidad y Seguridad:** Al contener información sensible de ingresos y cuentas de la familia, el acceso debe estar 100 % cerrado bajo autenticación privada, sin exposición pública de datos.
* **R4. Multiplataforma con única base de código:** El sistema debe implementar diseño híbrido adaptativo (Dashboard PC + Mobile-First táctil en PWA) sin mantener dos desarrollos separados.

---

## 5. Riesgos identificados de manera informal

| N.º | Situación que complicaría el proyecto | Objetivo afectado |
| :--- | :--- | :--- |
| **RI1** | **Desfase del stock real del hogar:** que algún integrante consuma alimentos en casa y olvide descontarlos en la app, generando diferencias con la alacena física. | OE3, OE4 |
| **RI2** | **Desborde del alcance (*scope creep*):** querer sumar durante el desarrollo funciones avanzadas (lectura de tickets con IA, código de barras, recetas) retrasando el núcleo financiero y de supermercado. | OE1 a OE5 |
| **RI3** | **Confusión contable en el cierre del día 28 y cierre de Variable de Mercadería:** errores al asignar compras del día 29 al mes siguiente o al ejecutar el pase automático a Ahorro / alerta de descuento. | OE1, OE2, OE4 |
| **RI4** | **Fricción de usabilidad en pantalla móvil dentro del supermercado:** botones chicos, tablas con scroll horizontal o mal contraste que dificulten cargar cantidades y precios con una sola mano. | OE3, OE4, OE5 |
| **RI5** | **Pérdida de señal o caída del hosting en pleno supermercado:** dificultad para usar la lista de compras o consultar el saldo de mercadería si falla la conexión. | OE4, OE5 |

---

## 6. Revisión cruzada y validación de reglas de negocio

| Pregunta de la revisión | Qué se observó en el análisis | Qué se ajustó / precisó en este documento |
| :--- | :--- | :--- |
| **¿Cómo evitar costos de SMS/WhatsApp sin perder recordatorios?** | Enviar SMS reales o usar WhatsApp Business API tiene costo por mensaje y complejidad externa innecesaria para un hogar. | Se eliminaron las notificaciones externas (exclusión definitiva) y se centralizaron **alertas visuales in-app** para faltantes, día de pago y excedente de mercadería. |
| **¿Qué ocurre exactamente al cerrar el mes con la Variable de Mercadería?** | Hablar genéricamente de «acumulado» dejaba abierto si un sobrante se sumaba al presupuesto del mes siguiente o al ahorro, y cómo tratar un exceso. | Se cerró la regla exacta en CA2: **sobrante $\to$ pasa automáticamente a Ahorro**; **exceso $\to$ genera alerta de descuento** en el resumen/factura del mes siguiente. |
| **¿Cómo se imputan compras con débito/transferencia y compras con tarjeta a fin de mes?** | Limitarse solo a «efectivo» dejaba afuera pagos cotidianos al contado (débito/billeteras), y faltaba fijar el corte de tarjeta. | Se agruparon pagos en **Contado** (efectivo, débito, transferencia $\to$ Mercadería) vs. **Crédito** (tarjetas con **cierre día 28** $\to$ Gastos Varios/Cuotas). |

---

## 7. Reflexión sobre el uso de IA

En esta instancia documental la inteligencia artificial facilitó la revisión crítica del alcance antes de la etapa de estimación. Gracias a ese contraste se precisaron los lineamientos de diseño híbrido adaptativo (móvil operativo vs. escritorio analítico), se depuró el alcance quitando mensajería externa paga y se cerraron sin ambigüedades las reglas contables de tarjetas (día 28), medios de pago al contado, cierre de mercadería y último precio de referencia.