# GESTIÓN DE DESARROLLO DE SOFTWARE
**Unidad N.º 2 · Del problema a la propuesta de proyecto**

# TRABAJO PRÁCTICO N.º 1
## Problema, Propuesta y Objetivos

| Campo | Detalle |
| :--- | :--- |
| **Proyecto / TFI** | Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF) |
| **Área de Aplicación** | Administración Económica del Hogar, Abastecimiento y Control de Stock Alimentario |
| **Fecha de Inicio Documental** | Noviembre de 2026 |

---

## 1. Análisis del problema u oportunidad

En la economía doméstica cotidiana, las familias gestionan simultáneamente múltiples fuentes de ingresos, compromisos fijos mensuales, gastos variables, resúmenes de tarjetas de crédito con compras en cuotas, metas de ahorro, eventos especiales (como cumpleaños) y el abastecimiento continuo de alimentos e insumos del hogar. Sin embargo, en la práctica esta administración suele llevarse de forma fragmentada: anotaciones sueltas, planillas desconectadas, mensajes de chat para recordar qué falta comprar y cálculos mentales al momento de ir al supermercado o pagar las cuentas del mes.

El síntoma visible es la pérdida de trazabilidad del dinero disponible («no saber en qué se fue la plata de mercadería»), compras duplicadas u olvidos de productos básicos en el supermercado, recargos o sorpresas al cierre de las tarjetas de crédito (día 28 de cada mes) y falta de previsión en meses con gastos extraordinarios (cumpleaños o celebraciones). La **causa de fondo** es que hoy **no existe un vínculo operativo y en tiempo real entre el presupuesto mensual emitido en la administración familiar y el consumo/reposición diaria de alimentos del hogar**, ni un tablero centralizado de alertas visuales que ordene el hábito mensual de sentarse a liquidar cuentas y reponer faltantes.

* **A quién afecta:** A los responsables de la administración económica del hogar, que deben reconstruir gastos a fin de mes, conciliar resúmenes de tarjetas y calcular manualmente cuánto margen queda para mercadería; y a todos los integrantes del grupo familiar, que consumen productos del hogar sin un registro unificado de faltantes ni visibilidad clara de las prioridades de compra.
* **Resultados esperados:** Que la familia pueda registrar todos sus movimientos (ingresos, gastos fijos, gastos varios, cuotas de tarjetas con cierre el día 28 y ahorros), emitir todos los meses una **liquidación/factura familiar** con lo que hay que pagar, el sobrante y una **Variable de Mercadería** aislada como referencia para compras al **Contado** (efectivo, débito, transferencia o billeteras virtuales); descontar automáticamente del stock por unidades lo que se consume en casa; generar al instante la lista del supermercado con **último precio de referencia** calculando el total en vivo e imputando el gasto según el medio de pago elegido; trasladar automáticamente a **Ahorro** el sobrante de mercadería o emitir una **alerta de descuento** en el resumen siguiente si se gastó de más; y contar con alertas visuales dentro de la app accediendo directamente desde un ícono en el celular.
* **Beneficios de fondo:** Previsibilidad financiera mes a mes, protección y crecimiento automático del ahorro familiar, eliminación de quiebres de stock o compras innecesarias en el supermercado, referencia instantánea de precios en las compras y hábito ordenado de gestión familiar con auditoría completa de cada movimiento.

---

## 2. Objetivo general

Lograr que el grupo familiar administre de manera integrada, trazable y previsible sus finanzas mensuales y su abastecimiento alimentario mediante una aplicación web instalable en el celular (PWA) y accesible desde computadora, que permita gestionar ingresos, gastos fijos y variables, tarjetas en cuotas con cierre mensual el día 28, ahorros, calendario de cumpleaños y vencimientos, emisión/anulación de facturas mensuales de liquidación, control ágil de stock del hogar por unidades, compras de supermercado con último precio de referencia vinculadas al presupuesto y alertas visuales centralizadas dentro de la plataforma.

---

## 3. Objetivos específicos SMART

Los plazos «al momento del lanzamiento», «primer mes de uso» y «primeros 3 meses en funcionamiento» se contabilizan a partir de la puesta en producción de la versión 1.0 al cierre de la Semana 10 del proyecto.

| N.º | Objetivo específico (SMART) | Cómo se mide su cumplimiento |
| :--- | :--- | :--- |
| **OE1** | **Administración financiera, tarjetas (cierre día 28), cuotas y ahorros con trazabilidad total**<br>Disponer, al finalizar las 10 semanas de desarrollo, de un módulo de administración con sesiones y roles familiares que registre ingresos, gastos fijos, gastos varios, tarjetas de crédito (con cierre por defecto el día 28 de cada mes, resúmenes y cuotas) y ahorros, dejando auditoría de cada movimiento con un 100 % de exactitud aritmética en los saldos. | Suite de pruebas funcionales sobre 20 escenarios contables (altas de ingresos, gastos fijos, compras con tarjeta antes y después del día 28 en 1, 3, 6 y 12 cuotas, y separación de ahorro): el 100 % de los cálculos de resúmenes y saldos coincide sin desvíos con la planilla testigo y queda registrado en el historial de movimientos. |
| **OE2** | **Emisión/anulación de facturas mensuales y cierre automático de la Variable de Mercadería**<br>Contar, al cierre del desarrollo, con un motor de emisión y anulación de facturas (liquidaciones mensuales familiares) que consolide el total a pagar del mes, el sobrante y la **Variable de Mercadería**, descontando de esta última las compras al **Contado** como referencia en tiempo real sin alterar los demás rubros, y ejecutando al cierre del mes dos reglas exactas: si sobra dinero, se transfiere automáticamente a **Ahorro**; si se gasta de más, se genera una **alerta de descuento** por el excedente en el resumen/factura del mes siguiente. | Prueba de ciclo completo de 3 meses simulados consecutivos: emisión de factura Mes 1, anulación con motivo y reemisión, escenario con sobrante de mercadería (verificando acreditación exacta en Ahorro) y escenario con exceso de gasto (verificando aparición de la alerta de descuento en la factura del Mes siguiente) en el 100 % de los casos. |
| **OE3** | **Gestión ágil de stock familiar por unidades, descuento automático y ajuste rápido**<br>Implementar, para la primera versión, un inventario del hogar organizado por categorías y gestionado por unidades/envases con umbrales configurables de stock mínimo por producto, una sección táctil de consumo diario que descuente automáticamente en menos de 1 segundo y una función de **Ajuste rápido de alacena** sin impacto financiero. | Carga inicial de al menos 40 productos habituales del hogar distribuidos en 5 categorías con su límite de stock bajo. Prueba con 3 integrantes familiares registrando 15 consumos cotidianos y 5 ajustes rápidos de alacena: el 100 % actualiza existencias en tiempo real y marca como «Faltante / Stock Bajo» todo ítem que iguale o perfore su umbral mínimo. |
| **OE4** | **Modo Supermercado con último precio de referencia e imputación Contado vs. Crédito**<br>Incorporar, al finalizar el proyecto, un generador automático de lista de compras (con todos los productos habituales, destacados de faltantes, **último precio pagado como referencia** y opción de agregar ítems nuevos) que calcule el total en vivo ($\text{cantidad} \times \text{precio}$) y, al cerrar la compra, actualice precios de referencia, sume el stock al hogar e impute automáticamente el gasto a la *Variable de Mercadería* (si es **Contado**: efectivo, débito o transferencia) o a *Gastos Varios / Tarjeta en $N$ cuotas* respetando el cierre del día 28 (si es **Crédito**). | Prueba funcional de 6 compras completas de supermercado (3 al Contado entre efectivo/débito/transferencia y 3 con tarjeta de crédito en distintas cuotas antes y después del día 28): en el 100 % de los casos el stock se incrementa exactamente en las cantidades compradas, se guarda el nuevo precio de referencia y el monto total impacta en el módulo financiero correspondiente. |
| **OE5** | **Calendario familiar, alertas visuales in-app y diseño híbrido PWA con alta disponibilidad**<br>Asegurar un calendario unificado (cumpleaños para previsión de gastos, cierre de tarjetas el día 28, vencimientos y día mensual de administración), un centro de alertas visuales dentro de la aplicación (faltantes de stock, día de pago y excedente de mercadería), diseño adaptativo diferenciado (PC analítico + Celular operativo) e instalación mediante ícono directo móvil (PWA), manteniendo una disponibilidad $\ge 99,5\%$ mensual durante los primeros 3 meses de uso. | Verificación de instalación del ícono PWA en celulares Android/iOS, validación de la interfaz móvil y de escritorio, comprobación del 100 % de las alertas visuales in-app configuradas y reporte de herramienta externa de monitoreo registrando un uptime $\ge 99,5\%$ mensual ($< 3,6\text{ hs}$ de caída/mes). |

**Alcance del objetivo general:** OE1 y OE2 resuelven el núcleo de planificación, control presupuestario, tarjetas con cierre el 28, facturación mensual y cierre inteligente de mercadería (ahorro automático o alerta de descuento); OE3 garantiza el control ágil y sin fricción de lo que hay y se consume en casa; OE4 une operativamente el supermercado con el stock, los precios de referencia y las finanzas según el medio de pago; y OE5 asegura la organización visual (calendario, cumpleaños y centro de alertas in-app) junto con una experiencia óptima desde el ícono del celular o la computadora.

---

## 4. Propuesta de proyecto preliminar

### 4.1 Nombre del proyecto
**Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF).**

### 4.2 Antecedentes y justificación
La administración doméstica suele dividirse artificialmente entre «las cuentas del mes» y «las compras de comida y limpieza», cuando en la realidad ambos mundos impactan sobre el mismo ingreso familiar. Cuando no se conectan, las compras diarias al contado desordenan el presupuesto previsto, las cuotas con tarjeta se acumulan sin visibilidad clara del corte del día 28 en los meses con cumpleaños familiares, y las idas al supermercado se hacen sin conocer con exactitud qué queda en la alacena ni cuánto se pagó la última vez por cada producto.

Frente a esta oportunidad de mejora, se propone desarrollar una plataforma web progresiva (PWA) con **diseño híbrido adaptativo**: optimizada para computadora (dashboard analítico el día del mes en que la familia se sienta a emitir su factura/liquidación mensual, revisar tarjetas y pagar cuentas) y para celular mediante ícono directo en pantalla de inicio (operación rápida con una mano en la cocina y en los pasillos del supermercado). El sistema opera sin costos de mensajería externa, concentrando las alertas visualmente dentro de la app, y respeta la lógica doméstica real: agrupa todo pago al contado dentro de la Variable de Mercadería, envía el saldo sobrante automáticamente a Ahorro, avisa con una alerta de descuento en el resumen siguiente si hubo exceso, y prorratea las compras con tarjeta respetando el cierre del día 28.

### 4.3 Objetivo general y objetivos específicos
* **Objetivo general:** el redactado en la sección 2.
* **Objetivos específicos (redacción SMART y forma de medición en la sección 3):**
  * **OE1:** Administración financiera completa (ingresos, gastos fijos/varios, tarjetas en cuotas con cierre día 28, ahorros, roles y trazabilidad de cada movimiento).
  * **OE2:** Emisión y anulación de facturas mensuales familiares con cálculo de sobrante y cierre automático de *Variable de Mercadería* (sobrante $\to$ Ahorro; exceso $\to$ alerta de descuento al mes siguiente).
  * **OE3:** Stock familiar por unidades/envases con límite de stock bajo, descuento automático por consumo y ajuste rápido de alacena.
  * **OE4:** Modo Supermercado con último precio de referencia, cálculo de total en vivo, alta de productos extra e imputación automática a Contado (Mercadería) o Crédito (Tarjetas/Cuotas).
  * **OE5:** Calendario (cumpleaños, cierre día 28 y día de pago), alertas visuales in-app, diseño híbrido PC/Móvil instalable (PWA) y disponibilidad $\ge 99,5\%$ mensual.

---

## 5. Reflexión sobre el uso de IA

Se utilizó inteligencia artificial como apoyo metodológico para estructurar las ideas operativas del proyecto familiar dentro del marco formal de Gestión de Desarrollo de Software y para realizar un análisis crítico temprano de las reglas de negocio. Este análisis permitió detectar puntos de fricción antes de programar: descartar el envío de SMS por costos operativos reemplazándolo por alertas visuales dentro de la aplicación, precisar la regla contable del cierre de la Variable de Mercadería (pase automático del sobrante a Ahorro y alerta de descuento ante exceso), fijar el día 28 como cierre estándar de tarjeta, agrupar los pagos al Contado, simplificar el stock a unidades/envases con ajuste rápido e incorporar el último precio pagado como referencia en el supermercado.