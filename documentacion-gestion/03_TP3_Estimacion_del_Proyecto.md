# TRABAJO PRÁCTICO N.º 3
## ESTIMACIÓN DEL PROYECTO
### Sistema Integral de Gestión Financiera y Alimentaria Familiar (SIGFAF — Versión 1.0)
**Materia / Metodología:** Gestión de Desarrollo de Software

---

## 0. Restricciones del Proyecto (insumo del TP N.º 2)

Las estimaciones se realizaron considerando las siguientes restricciones del alcance:

| N.º | Restricción |
| :--- | :--- |
| **R1** | El desarrollo de la versión 1.0 debe completarse dentro de un horizonte de **10 semanas** de trabajo neto. |
| **R2** | Proyecto de ámbito privado familiar sin gastos de mensajería externa: se priorizan herramientas Open Source y alojamiento cloud de costo nulo o mínimo (*Free Tier*). |
| **R3** | Toda la información financiera y familiar debe permanecer 100 % privada bajo autenticación segura y control de roles (RBAC). |
| **R4** | Única base de código web con diseño híbrido adaptativo (Dashboard analítico PC + Mobile-First táctil en PWA instalable con ícono directo). |

---

## 1. Estructura de Descomposición del Trabajo (WBS / EDT)

Se desglosó el alcance de la versión 1.0 en **8 paquetes de trabajo (Nivel 1)** y **26 tareas estimables (Nivel 2)**:

| ID | Paquete / Tarea | Restricción |
| :--- | :--- | :--- |
| **1** | **Plataforma Web Base, Diseño Híbrido, Roles y PWA (Ícono Móvil)** | **R1, R3, R4** |
| 1.1 | Configuración de entorno, repositorio, base de datos y arquitectura base | R1, R2 |
| 1.2 | Diseño UI/UX híbrido (Mobile-First operativo con Bottom Bar + Dashboard PC Bento Grid) | R4 |
| 1.3 | Maquetación responsive adaptativa y configuración PWA (manifiesto, ícono móvil, caché) | R4 |
| 1.4 | Módulo de autenticación segura, sesiones y control de roles familiares (RBAC) | R3 |
| 1.5 | Libro diario auditable de movimientos (trazabilidad global de operaciones) | R3 |
| **2** | **Administración Financiera, Tarjetas (Cierre Día 28), Cuotas y Ahorros (OE1)** | **R3** |
| 2.1 | Backend: Modelo de datos y API de ingresos, gastos fijos, gastos varios y ahorros | R3 |
| 2.2 | Motor de tarjetas de crédito: cierre por defecto día 28, vencimientos, resúmenes y cuotas | R3 |
| 2.3 | Frontend: Panel financiero mensual, alta de movimientos y resúmenes por tarjeta | R4 |
| **3** | **Facturación Mensual Familiar y Cierre de Variable de Mercadería (OE2)** | **R3** |
| 3.1 | Motor de emisión y anulación de facturas mensuales con numeración y motivo auditable | R3 |
| 3.2 | Lógica de Variable de Mercadería aislada, pase automático de sobrante a Ahorro y alerta de descuento por exceso | R3 |
| 3.3 | Frontend: Vista dividida de factura mensual, cálculo de sobrante y comparativa histórica | R4 |
| **4** | **Stock Familiar por Unidades, Consumo Ágil y Ajuste de Alacena (OE3)** | **R4** |
| 4.1 | Backend: CRUD de categorías, productos por unidad/envase, último precio y stock mínimo | R2 |
| 4.2 | Frontend: Panel de alacena/stock con semáforo de faltantes y botón de Ajuste rápido sin dinero | R4 |
| 4.3 | Sección táctil de consumo diario (`+`/`-` en 2 toques) y carga de catálogo inicial | R4 |
| **5** | **Modo Supermercado con Precio de Referencia e Imputación Contado/Crédito (OE4)** | **R4** |
| 5.1 | Generador automático de lista (habituales + faltantes + último precio de referencia + extras) | R4 |
| 5.2 | Interfaz móvil «Modo Súper» con Sticky Bar (total en vivo y barra de progreso de mercadería) | R4 |
| 5.3 | Checkout integrado: suma stock, actualiza precios e imputa Contado (Mercadería) o Crédito (Cuotas día 28) | R3 |
| **6** | **Calendario Familiar, Cumpleaños y Alertas Visuales In-App (OE5)** | **R2, R4** |
| 6.1 | Calendario interactivo (cumpleaños con previsión extra, cierre día 28 y día de administración) | R4 |
| 6.2 | Centro de alertas visuales in-app (faltantes de stock, recordatorio de pago y exceso de mercadería) | R2, R4 |
| 6.3 | Configuración de preferencias del calendario, umbrales visuales y verificación en pantalla | R3, R4 |
| **7** | **Calidad, Testing Integral y Puesta en Producción (OE5)** | **R1, R2, R4** |
| 7.1 | Pruebas funcionales E2E (conciliación contable, cierre día 28, ahorro automático y stock) | R3 |
| 7.2 | Pruebas de usabilidad móvil (instalación PWA, Modo Súper, alto contraste) y ajustes responsive | R4 |
| 7.3 | Despliegue en servidor cloud con SSL/TLS, backups automáticos y monitoreo de uptime | R2 |
| **8** | **Gestión del Proyecto, Documentación y Puesta en Marcha** | **R1** |
| 8.1 | Documentación de gestión y trazabilidad metodológica (TP 1 a TP 5) | R1 |
| 8.2 | Documentación técnica (SAD, DER, API) y Manual Breve de Uso Familiar | R1 |
| 8.3 | Puesta en marcha asistida y capacitación del grupo familiar | R1 |

---

## 2. Estimación por Dos Técnicas (PERT y Juicio de Expertos)

**Capacidad estimada del equipo de trabajo:** 52,5 hs brutas/semana (equivalente a una célula de 3 roles o dedicación concentrada) con un factor de productividad real del 85 % $\implies$ **44,6 hs netas/semana**.

**Fórmulas PERT:** $E_{\text{PERT}} = \dfrac{O + 4M + P}{6}$  |  Desviación estándar por tarea: $\sigma = \dfrac{P - O}{6}$  |  Global: $\sigma_{\text{total}} = \sqrt{\sum \sigma_i^2}$

| ID | Paquete / Tarea | $O$ | $M$ | $P$ | $E_{\text{PERT}}$ | $\sigma$ | Juicio Exp. |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **1** | **Plataforma Web Base, Diseño Híbrido, Roles y PWA** | — | — | — | **81.0** | **6.2** | **87.0** |
| 1.1 | Configuración entorno, repo, BD y arquitectura | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| 1.2 | Diseño UI/UX híbrido (Mobile-First + Dashboard PC) | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 1.3 | Maquetación responsive y configuración PWA | 12 | 18 | 30 | 19.0 | 3.0 | 20.0 |
| 1.4 | Autenticación, sesiones y roles familiares (RBAC) | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| 1.5 | Libro diario auditable de movimientos | 8 | 12 | 22 | 13.0 | 2.3 | 14.0 |
| **2** | **Administración Financiera, Tarjetas (Día 28) y Ahorros** | — | — | — | **63.0** | **5.6** | **68.0** |
| 2.1 | Backend ingresos, gastos fijos/varios y ahorros | 12 | 18 | 30 | 19.0 | 3.0 | 20.0 |
| 2.2 | Motor de tarjetas (cierre día 28), resúmenes y cuotas | 14 | 22 | 36 | 23.0 | 3.7 | 25.0 |
| 2.3 | Frontend panel financiero y resúmenes | 14 | 20 | 32 | 21.0 | 3.0 | 23.0 |
| **3** | **Facturación Mensual y Cierre Variable Mercadería** | — | — | — | **57.0** | **5.6** | **62.0** |
| 3.1 | Motor de emisión y anulación de facturas mensuales | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 3.2 | Variable Mercadería, pase a Ahorro y alerta descuento | 12 | 20 | 34 | 21.0 | 3.7 | 23.0 |
| 3.3 | Frontend vista dividida factura, sobrante y comparativa | 10 | 16 | 28 | 17.0 | 3.0 | 18.0 |
| **4** | **Stock Familiar por Unidades y Ajuste de Alacena** | — | — | — | **47.0** | **4.4** | **50.0** |
| 4.1 | Backend categorías, unidades, último precio y mínimos | 10 | 15 | 26 | 16.0 | 2.7 | 17.0 |
| 4.2 | Frontend alacena/stock y botón Ajuste rápido | 10 | 16 | 26 | 16.7 | 2.7 | 18.0 |
| 4.3 | Descuento táctil por consumo y carga inicial | 8 | 14 | 22 | 14.3 | 2.3 | 15.0 |
| **5** | **Modo Supermercado e Imputación Contado/Crédito** | — | — | — | **56.0** | **5.0** | **61.0** |
| 5.1 | Generador de lista, último precio de ref. y extras | 10 | 16 | 26 | 16.7 | 2.7 | 18.0 |
| 5.2 | Interfaz móvil «Modo Súper» con Sticky Bar en vivo | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 5.3 | Checkout integrado (stock + Contado / Crédito día 28) | 12 | 20 | 30 | 20.3 | 3.0 | 22.0 |
| **6** | **Calendario Familiar y Alertas Visuales In-App** | — | — | — | **39.0** | **3.5** | **43.0** |
| 6.1 | Calendario de cumpleaños, cierre día 28 y día de pago | 10 | 16 | 26 | 16.7 | 2.7 | 18.0 |
| 6.2 | Centro de alertas visuales in-app (faltantes/pago/exceso) | 8 | 13 | 20 | 13.3 | 2.0 | 15.0 |
| 6.3 | Preferencias de calendario y verificación visual | 6 | 9 | 12 | 9.0 | 1.0 | 10.0 |
| **7** | **Calidad, Testing y Despliegue Cloud** | — | — | — | **45.0** | **4.5** | **51.0** |
| 7.1 | Pruebas funcionales E2E contables y de stock | 12 | 18 | 30 | 19.0 | 3.0 | 21.0 |
| 7.2 | Pruebas de usabilidad móvil (PWA / Súper) | 8 | 12 | 22 | 13.0 | 2.3 | 15.0 |
| 7.3 | Despliegue cloud con SSL, backups y uptime | 8 | 12 | 22 | 13.0 | 2.3 | 15.0 |
| **8** | **Gestión, Documentación y Puesta en Marcha** | — | — | — | **31.0** | **2.2** | **34.0** |
| 8.1 | Documentación de gestión (TP 1 a TP 5) | 8 | 12 | 16 | 12.0 | 1.3 | 13.0 |
| 8.2 | Documentación técnica y Manual Familiar | 8 | 13 | 18 | 13.0 | 1.7 | 14.0 |
| 8.3 | Puesta en marcha y capacitación familiar | 4 | 6 | 8 | 6.0 | 0.7 | 7.0 |
| | **TOTAL DEL PROYECTO (26 TAREAS)** | — | — | — | **419.0 hs** | **13.5 hs** | **456.0 hs** |

---

## 3. Comparación y Justificación de la Estimación Única

| Paquete | PERT (hs) | Juicio Exp. (hs) | Diferencia | $\Delta\%$ |
| :--- | :---: | :---: | :---: | :---: |
| 1. Plataforma Web Base, Diseño Híbrido, Roles y PWA | 81.0 | 87.0 | +6.0 | +7.4 % |
| 2. Administración Financiera, Tarjetas (Día 28) y Ahorros | 63.0 | 68.0 | +5.0 | +7.9 % |
| 3. Facturación Mensual y Cierre Variable Mercadería | 57.0 | 62.0 | +5.0 | +8.8 % |
| 4. Stock Familiar por Unidades y Ajuste de Alacena | 47.0 | 50.0 | +3.0 | +6.4 % |
| 5. Modo Supermercado e Imputación Contado/Crédito | 56.0 | 61.0 | +5.0 | +8.9 % |
| 6. Calendario Familiar y Alertas Visuales In-App | 39.0 | 43.0 | +4.0 | +10.3 % |
| 7. Calidad, Testing y Despliegue Cloud | 45.0 | 51.0 | +6.0 | +13.3 % |
| 8. Gestión, Documentación y Puesta en Marcha | 31.0 | 34.0 | +3.0 | +9.7 % |
| **TOTAL GENERAL** | **419.0 hs** | **456.0 hs** | **+37.0 hs** | **+8.8 %** |

**Análisis de diferencias:** La brecha global del +8,8 % refleja alta consistencia entre ambos métodos. Al eliminar el envío de mensajes externos en el Paquete 6, se redujeron 8,0 hs en PERT y 9,0 hs en Juicio de Expertos, bajando la incertidumbre externa. Las mayores reservas del Juicio de Expertos se concentran en **Calidad y Testing (+13,3 %)** —para verificar con exactitud matemática el cierre de tarjetas el día 28 y el pase automático a Ahorro / alerta de descuento— y en el **Calendario y Centro de Alertas Visuales (+10,3 %)**.

**Decisión de estimación única (Línea Base Adoptada):** Se adopta el promedio aritmético exacto entre PERT y Juicio de Expertos: $(419,0 + 456,0) / 2 = \mathbf{437,5\text{ horas-persona}}$. Este valor cae holgadamente dentro del intervalo de confianza del 95 % de PERT ($419,0 \pm 2 \times 13,5 \implies [392,0\text{ a }446,0\text{ hs}]$), equilibrando el rigor analítico con el margen preventivo de complejidad real.

---

## 4. Esfuerzo, Duración y Costo

### A. Duración del Proyecto

| Recurso / Parámetro | Detalle | Valor |
| :--- | :--- | :--- |
| Capacidad Bruta Semanal | Dedicación equivalente de equipo (3 roles / 5 días) | 52,5 hs/semana |
| Factor de Productividad Real | Coordinación, revisiones y pruebas de validación (15 %) | 85 % |
| **Capacidad Neta Semanal** | $52,5\text{ hs} \times 0,85$ | **44,6 hs/semana** |
| **Duración Calculada** | $437,5\text{ hs} / 44,6\text{ hs/semana}$ | **9,8 semanas (~10 semanas)** |

### B. Presupuesto y Costos

Al prescindir de servicios de SMS o mensajería externa (R2), el desembolso efectivo se limita a infraestructura cloud opcional, manteniendo un valor de mercado simulado como referencia de gestión:

| Concepto de Costo | Monto |
| :--- | :--- |
| Hosting Web + Base de Datos Cloud (capas gratuitas / VPS económico 3 meses) | \$0 – \$30 USD |
| Dominio personalizado opcional (.com / .app, 1 año) | \$15 USD |
| Alertas visuales dentro de la aplicación (sin SMS ni APIs pagas) | \$0 USD |
| Certificado SSL/TLS (Let's Encrypt / automático en PaaS) | \$0 USD |
| **TOTAL COSTO REAL DE INFRAESTRUCTURA** | **\$15 – \$45 USD** |
| Costo de Oportunidad Simulado ($437,5\text{ hs} \times \$10\text{ USD/h}$) | \$4.375 USD |
| **PRESUPUESTO TOTAL SIMULADO DE MERCADO** | **\$4.420 USD** |

---

## 5. Análisis de Restricciones y Priorización hacia MVP

| Prioridad | Módulos Incluidos | Esfuerzo Base (PERT) | Tiempo Acum. | Justificación |
| :--- | :--- | :---: | :---: | :--- |
| **Crítica (P1)** | 1. Base/UI Híbrida/PWA + 2. Finanzas/Tarjetas (Día 28) + 3. Facturas y Cierre Mercadería | 201,0 hs | ~4,5 semanas | Núcleo económico familiar indispensable. |
| **Alta (P2)** | + 4. Stock por Unidades y Ajuste Rápido + 5. Modo Súper con Último Precio | 304,0 hs | ~7 semanas | Cierra el circuito completo Finanzas $\leftrightarrow$ Supermercado. |
| **Alta (P3)** | + 6. Calendario Cumpleaños y Alertas Visuales In-App | 343,0 hs | ~8 semanas | Ordena visualmente el hábito mensual de pago y reposición. |
| **Complementaria (P4)** | + 7. Testing Integral/Deploy + 8. Documentación y Capacitación | 419,0 hs | 10 semanas | Garantiza estabilidad, respaldo y adopción familiar. |

---

## 6. Métricas de Software Seleccionadas

1. **Cantidad de Pantallas / Vistas Únicas (14 vistas):** Dashboard Financiero PC (Bento Grid), Ingresos/Gastos, Tarjetas y Cuotas (cierre día 28), Vista Dividida de Factura Mensual, Variable de Mercadería y Cierre, Alacena/Stock por Unidades, Consumo Rápido (`+`/`-`) y Ajuste de Alacena, Lista/Modo Súper Móvil (con Sticky Bar y último precio), Checkout Contado/Crédito, Calendario Familiar, Centro de Alertas Visuales In-App, Libro de Movimientos, Login/Perfil y Panel de Roles.
2. **Endpoints / Operaciones de API (~30 operaciones):** Autenticación/RBAC, CRUDs financieros, motor de prorrateo de cuotas con corte el día 28, emisión/anulación de facturas, cierre mensual de mercadería (pase a Ahorro / alerta de descuento), transacciones atómicas de checkout (stock + precios de referencia + finanzas) y consultas de calendario/alertas visuales.

---

## 7. Cono de Incertidumbre

En fase de especificación de requisitos, el Cono de Incertidumbre se ubica en un rango de $0,67\times$ a $1,50\times$ (entre $293\text{ y }656\text{ hs}$ sobre la base de $437,5\text{ hs}$). Las tareas con mayor variabilidad inicial son el **Motor de tarjetas con cierre día 28 y prorrateo de cuotas (Tarea 2.2, $\sigma = 3,7\text{ hs}$)** y la **Lógica de cierre de Variable de Mercadería con pase a Ahorro y alerta de descuento (Tarea 3.2, $\sigma = 3,7\text{ hs}$)**. Al finalizar la Iteración 1, la incertidumbre se comprimirá al rango $0,85\times$ a $1,15\times$, permitiendo un seguimiento preciso en el TP N.º 4 y TP N.º 5.