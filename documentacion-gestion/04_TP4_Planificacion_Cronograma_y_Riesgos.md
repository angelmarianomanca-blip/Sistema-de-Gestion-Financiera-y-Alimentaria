# GESTIÓN DE DESARROLLO DE SOFTWARE
# TRABAJO PRÁCTICO N.º 4
## Planificación, Cronograma, Dependencias y Riesgos

**Proyecto:** Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF)

---

## 1. Cronograma de Tareas (Diagrama de Gantt)

Distribución de los **8 paquetes de trabajo** a lo largo de las **10 semanas** de capacidad neta calculadas en el TP N.º 3 (44,6 hs netas/semana, línea base adoptada: 437,5 hs), orientadas a entregar la versión 1.0 completamente operativa.

| Paquete de Trabajo | S1 | S2 | S3 | S4 | S5 | S6 | S7 | S8 | S9 | S10 |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1. Plataforma Base, Diseño Híbrido, Roles y PWA** | ■ | ■ | | | | | | | | |
| **2. Finanzas, Tarjetas (Día 28), Cuotas y Ahorros** | | ■ | ■ | | | | | | | |
| **3. Facturación Mensual y Cierre Var. Mercadería** | | | | ■ | ■ | | | | | |
| **4. Stock por Unidades y Ajuste de Alacena** | | | | | ■ | ■ | | | | |
| **5. Modo Supermercado e Imputación Contado/Crédito** | | | | | | ■ | ■ | | | |
| **6. Calendario y Alertas Visuales In-App** | | | | | | | ■ | ■ | | |
| **7. Calidad, Testing y Deploy Cloud** | | | | | | | | ■ | ■ | |
| **8. Gestión, Documentación y Cierre** | | | | | | | | | ■ | ■ |
| **Hitos de Control** | | ◆ **H1** | | | ◆ **H2** | | ◆ **H3** | | | ◆ **H4** |

*Leyenda:* ◆ Hito (H1 a H4) · ■ Paquetes de desarrollo, integración y puesta en producción.

---

## 2. Hitos del Proyecto

Se definen cuatro puntos de control objetivos alineados con los objetivos específicos (TP N.º 1) y la priorización MVP (TP N.º 3):

* **H1 — Arquitectura, Diseño Híbrido (PC + Móvil), Roles y PWA Base Aprobados (Fin Semana 2):** Entorno configurado, base de datos inicializada, diseño adaptativo (Bottom Bar móvil + Dashboard PC Bento Grid) aprobado, sesiones/roles funcionando y manifiesto PWA instalable validado (Paquete 1 cerrado).
* **H2 — MVP Administración Financiera, Tarjetas (Día 28) y Facturación Mensual (Fin Semana 5):** Ingresos, gastos fijos/varios, tarjetas con corte día 28 y cuotas, ahorros, libro de movimientos y motor de emisión/anulación de facturas con cierre de *Variable de Mercadería* (sobrante a Ahorro / exceso con alerta de descuento) 100 % operativos (Cubre **OE1** y **OE2**).
* **H3 — Integración Total Stock por Unidades + Modo Supermercado (Fin Semana 7):** Inventario familiar por unidades con semáforo de mínimos, consumo táctil (`+`/`-`), *Ajuste rápido de alacena* y Modo Supermercado con último precio de referencia conectado al checkout financiero (Contado $\to$ Mercadería / Crédito $\to$ Tarjetas día 28) operando sin errores (Cubre **OE3** y **OE4**).
* **H4 — Pase a Producción, Alertas Visuales Activas y Cierre (Fin Semana 10):** Calendario de cumpleaños/vencimientos y centro de alertas visuales in-app verificados, pruebas E2E aprobadas, despliegue cloud con SSL, backups automáticos, monitoreo de uptime ($\ge 99,5\%$) y manual familiar entregados (Cubre **OE5**).

---

## 3. Mapa de Dependencias

| Tarea / Módulo | Depende de... | Tipo de Dependencia | Justificación |
| :--- | :--- | :--- | :--- |
| **1.3 Maquetación responsive y PWA** | 1.2 Diseño UI/UX híbrido | Técnica | Requiere aprobar la ergonomía móvil (Modo Súper/Stock) y el dashboard de escritorio (Finanzas) antes de codificar vistas. |
| **2.1 Backend Finanzas y 2.2 Tarjetas** | 1.1 Arquitectura base y 1.5 Libro de movimientos | Técnica | Cada ingreso, gasto o cuota (con corte día 28) debe asentarse automáticamente en el libro diario auditable. |
| **3.1 Facturas y 3.2 Cierre Mercadería** | 2.1 Finanzas/Ahorros y 2.2 Motor de Tarjetas | Técnica | La factura mensual consolida fijos, resúmenes de tarjetas y ejecuta el traslado de sobrante a Ahorro o alerta de descuento. |
| **4.3 Carga catálogo inicial de alimentos** | Listado base familiar de productos y mínimos (S3 del TP 2) | Gestión (externa) | Requiere que el administrador familiar defina los ~40 productos habituales por unidad y sus umbrales antes de S5. |
| **5.3 Checkout Súper Integrado** | 2.2 Tarjetas (día 28), 3.2 Variable Mercadería y 4.1 Stock/Precios | Técnica | Al confirmar la compra debe sumar stock, actualizar último precio de referencia e imputar a Contado o Crédito. |
| **6.2 Centro de Alertas Visuales In-App** | 3.2 Exceso Mercadería, 4.1 Faltantes y 6.1 Calendario | Técnica | El tablero de alertas consolida visualmente faltantes de stock, recordatorio de día de pago y descuentos por exceso. |
| **7.1 Pruebas funcionales E2E** | Paquetes 1 al 6 completos | Técnica | La conciliación de punta a punta exige que todos los módulos estén integrados. |

---

## 4. Iteraciones (Sprints)

| Iteración 1: Núcleo Financiero (Semanas 1–5) | Iteración 2: Alacena y Supermercado (Semanas 6–7) | Iteración 3: Calendario, Calidad y Cierre (Semanas 8–10) |
| :--- | :--- | :--- |
| **[Prioridad: Crítica]** | **[Prioridad: Alta]** | **[Prioridad: Complementaria / Estabilización]** |
| **Objetivo:** Habilitar diseño híbrido, roles, PWA base, administración financiera, tarjetas con cierre día 28 y facturas con cierre de Variable de Mercadería (OE1 y OE2). | **Objetivo:** Conectar el consumo diario por unidades, el ajuste rápido de alacena y el Modo Supermercado (con último precio) con el presupuesto y las tarjetas (OE3 y OE4). | **Objetivo:** Incorporar calendario de cumpleaños, centro de alertas visuales in-app, pruebas integrales, despliegue cloud y manuales (OE5). |
| **Tareas:** Paquetes 1, 2, 3 e inicio de Paquete 4 (tareas 4.1 y 4.2). Cierra con **H1** (S2) y **H2** (S5). | **Tareas:** Cierre de Paquete 4 (4.3), Paquete 5 completo e inicio de Paquete 6 (6.1). Cierra con **H3** (S7). | **Tareas:** Cierre de Paquete 6 (6.2–6.3), Paquete 7 (testing y deploy) y Paquete 8 (documentación y puesta en marcha). Cierra con **H4** (S10). |

---

## 5. Registro Formal de Riesgos

### Matriz de Probabilidad e Impacto

| | **IMPACTO BAJO** | **IMPACTO MEDIO** | **IMPACTO ALTO** |
| :--- | :--- | :--- | :--- |
| **ALTA PROB.** | | **RI1** (Desfase de stock real) | **RI2** (Desborde de alcance) |
| **MEDIA PROB.** | | **RI4** (Fricción UI en móvil) | **RI3** (Errores día 28 / Mercadería) |
| **BAJA PROB.** | | | **RI5** (Caída hosting / sin señal en súper) |

### Plan de Respuesta a Riesgos (Mitigación y Contingencia)

| ID | Descripción del Riesgo | Respuesta Prevista (Mitigación / Contingencia) |
| :--- | :--- | :--- |
| **RI1** | Integrantes consumen productos del hogar y olvidan descontarlos en la app, desfasando el stock real. | **Mitigar:** Gestionar el stock por unidades/envases con botones táctiles grandes (`+`/`-`) en $\le 2$ toques desde el ícono móvil.<br>**Contingencia:** Botón de **Ajuste rápido de alacena** antes de ir al súper para corregir cantidades sin generar asientos de dinero. |
| **RI2** | Desborde del alcance (*scope creep*) por incorporación de pedidos avanzados durante el desarrollo (OCR de tickets con IA, código de barras, recetas). | **Mitigar:** Mantener cerrada la lista de Exclusiones Pospuestas del TP N.º 2 y evaluar cualquier pedido formalmente.<br>**Contingencia:** Todo pedido nuevo solo entra si se particiona en un entregable menor que no supere el techo de 456,0 hs o se difiere a v1.1. |
| **RI3** | Errores en el prorrateo de compras con tarjeta realizadas a partir del día 29 o en el cierre automático de la Variable de Mercadería (pase a Ahorro vs. alerta de descuento). | **Mitigar:** Modelar explícitamente el cierre el día 28 (editable) y ejecutar 20 casos de prueba contables automatizados cubriendo ambos escenarios de cierre mensual.<br>**Contingencia:** Permitir anular y reemitir la factura mensual dejando trazabilidad completa de la corrección. |
| **RI4** | Fricción de usabilidad en pantalla móvil dentro del supermercado (controles chicos, scroll horizontal o bajo contraste con luz fuerte). | **Mitigar:** Aplicar estrictamente el diseño híbrido Mobile-First (Bottom Bar de 4 íconos, Sticky Bar de total en vivo, tarjetas limpias y modo claro de alto contraste).<br>**Contingencia:** Ejecutar pruebas de campo reales en Semana 8 (Tarea 7.2) y ajustar tamaños táctiles antes del pase a producción. |
| **RI5** | Caída del servidor cloud o mala señal de datos móviles dentro del supermercado. | **Mitigar:** Configurar Service Worker PWA para lectura en caché de la lista de compras y monitoreo externo de uptime ($\ge 99,5\%$).<br>**Contingencia:** Al recuperar conexión, sincronizar el carrito o permitir carga diferida del ticket completo al llegar a casa. |