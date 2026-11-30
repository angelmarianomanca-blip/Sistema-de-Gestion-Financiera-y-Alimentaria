CREATE TABLE `ahorros_movimientos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`periodo` text NOT NULL,
	`fecha` text NOT NULL,
	`tipo` text NOT NULL,
	`importe` integer NOT NULL,
	`descripcion` text NOT NULL,
	`factura_id` integer,
	`usuario_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`factura_id`) REFERENCES `facturas_mensuales`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_ahorros_periodo` ON `ahorros_movimientos` (`periodo`);--> statement-breakpoint
CREATE TABLE `categorias` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`orden` integer DEFAULT 1 NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `categorias_nombre_unique` ON `categorias` (`nombre`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_categorias_nombre` ON `categorias` (`nombre`);--> statement-breakpoint
CREATE TABLE `cierres_mercaderia` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`periodo` text NOT NULL,
	`factura_id` integer NOT NULL,
	`presupuesto` integer NOT NULL,
	`gastado_contado` integer NOT NULL,
	`gastado_credito_informativo` integer DEFAULT 0 NOT NULL,
	`diferencia` integer NOT NULL,
	`resultado` text NOT NULL,
	`alerta_aplicada_en_factura_id` integer,
	`fecha_cierre` text NOT NULL,
	`usuario_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`factura_id`) REFERENCES `facturas_mensuales`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`alerta_aplicada_en_factura_id`) REFERENCES `facturas_mensuales`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cierres_mercaderia_periodo_unique` ON `cierres_mercaderia` (`periodo`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_cierres_periodo` ON `cierres_mercaderia` (`periodo`);--> statement-breakpoint
CREATE TABLE `compra_super_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`compra_super_id` integer NOT NULL,
	`producto_id` integer NOT NULL,
	`descripcion` text NOT NULL,
	`cantidad` integer NOT NULL,
	`precio_unitario` integer NOT NULL,
	`subtotal` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`compra_super_id`) REFERENCES `compras_super`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_compra_items_compra` ON `compra_super_items` (`compra_super_id`);--> statement-breakpoint
CREATE TABLE `compras_super` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`numero` integer NOT NULL,
	`numero_formateado` text NOT NULL,
	`periodo` text NOT NULL,
	`fecha` text NOT NULL,
	`comercio` text NOT NULL,
	`total` integer NOT NULL,
	`modalidad_pago` text NOT NULL,
	`medio_contado` text,
	`tarjeta_id` integer,
	`cantidad_cuotas` integer DEFAULT 1 NOT NULL,
	`estado` text DEFAULT 'confirmada' NOT NULL,
	`motivo_anulacion` text,
	`usuario_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`tarjeta_id`) REFERENCES `tarjetas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `compras_super_numero_unique` ON `compras_super` (`numero`);--> statement-breakpoint
CREATE UNIQUE INDEX `compras_super_numero_formateado_unique` ON `compras_super` (`numero_formateado`);--> statement-breakpoint
CREATE INDEX `idx_compras_super_periodo` ON `compras_super` (`periodo`);--> statement-breakpoint
CREATE INDEX `idx_compras_super_estado` ON `compras_super` (`estado`);--> statement-breakpoint
CREATE TABLE `configuracion_familiar` (
	`id` integer PRIMARY KEY NOT NULL,
	`nombre_hogar` text DEFAULT 'Familia Manca' NOT NULL,
	`dia_administracion` integer DEFAULT 5 NOT NULL,
	`presupuesto_mercaderia_default` integer DEFAULT 42000000 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `cuotas_tarjeta` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tarjeta_id` integer NOT NULL,
	`gasto_vario_id` integer NOT NULL,
	`numero_cuota` integer NOT NULL,
	`total_cuotas` integer NOT NULL,
	`periodo_resumen` text NOT NULL,
	`importe_cuota` integer NOT NULL,
	`descripcion` text NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`tarjeta_id`) REFERENCES `tarjetas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`gasto_vario_id`) REFERENCES `gastos_varios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_cuotas_tarjeta_periodo` ON `cuotas_tarjeta` (`tarjeta_id`,`periodo_resumen`);--> statement-breakpoint
CREATE INDEX `idx_cuotas_gasto_vario` ON `cuotas_tarjeta` (`gasto_vario_id`);--> statement-breakpoint
CREATE TABLE `eventos_calendario` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`titulo` text NOT NULL,
	`tipo` text NOT NULL,
	`dia` integer NOT NULL,
	`mes` integer NOT NULL,
	`anio` integer,
	`monto_estimado` integer,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_eventos_mes` ON `eventos_calendario` (`mes`);--> statement-breakpoint
CREATE TABLE `factura_renglones` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`factura_id` integer NOT NULL,
	`grupo` text NOT NULL,
	`descripcion` text NOT NULL,
	`importe` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`factura_id`) REFERENCES `facturas_mensuales`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_factura_renglones_factura` ON `factura_renglones` (`factura_id`);--> statement-breakpoint
CREATE TABLE `facturas_mensuales` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`punto_venta` integer DEFAULT 1 NOT NULL,
	`numero` integer NOT NULL,
	`numero_formateado` text NOT NULL,
	`periodo` text NOT NULL,
	`fecha_emision` text NOT NULL,
	`total_ingresos` integer NOT NULL,
	`total_gastos_fijos` integer NOT NULL,
	`total_tarjetas_y_varios` integer NOT NULL,
	`total_cumpleanos` integer DEFAULT 0 NOT NULL,
	`presupuesto_mercaderia` integer NOT NULL,
	`descuento_exceso_anterior` integer DEFAULT 0 NOT NULL,
	`ahorro_planificado` integer DEFAULT 0 NOT NULL,
	`sobrante_neto` integer NOT NULL,
	`estado` text DEFAULT 'emitida' NOT NULL,
	`cierre_mercaderia_estado` text DEFAULT 'abierto' NOT NULL,
	`motivo_anulacion` text,
	`usuario_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `facturas_mensuales_numero_unique` ON `facturas_mensuales` (`numero`);--> statement-breakpoint
CREATE UNIQUE INDEX `facturas_mensuales_numero_formateado_unique` ON `facturas_mensuales` (`numero_formateado`);--> statement-breakpoint
CREATE INDEX `idx_facturas_periodo_estado` ON `facturas_mensuales` (`periodo`,`estado`);--> statement-breakpoint
CREATE TABLE `gastos_fijos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`categoria` text NOT NULL,
	`importe_base` integer NOT NULL,
	`dia_vencimiento` integer DEFAULT 10 NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `gastos_varios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`periodo` text NOT NULL,
	`fecha` text NOT NULL,
	`descripcion` text NOT NULL,
	`importe` integer NOT NULL,
	`modalidad_pago` text NOT NULL,
	`medio_contado` text,
	`tarjeta_id` integer,
	`cantidad_cuotas` integer DEFAULT 1 NOT NULL,
	`compra_super_id` integer,
	`usuario_id` integer NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`tarjeta_id`) REFERENCES `tarjetas`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`compra_super_id`) REFERENCES `compras_super`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_gastos_varios_periodo` ON `gastos_varios` (`periodo`);--> statement-breakpoint
CREATE TABLE `ingresos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`periodo` text NOT NULL,
	`fecha` text NOT NULL,
	`descripcion` text NOT NULL,
	`fuente` text NOT NULL,
	`importe` integer NOT NULL,
	`usuario_id` integer NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_ingresos_periodo` ON `ingresos` (`periodo`);--> statement-breakpoint
CREATE TABLE `libro_movimientos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`fecha` text NOT NULL,
	`periodo` text NOT NULL,
	`modulo` text NOT NULL,
	`tipo` text NOT NULL,
	`descripcion` text NOT NULL,
	`importe` integer NOT NULL,
	`referencia_tipo` text NOT NULL,
	`referencia_id` integer,
	`usuario_id` integer NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_libro_periodo` ON `libro_movimientos` (`periodo`);--> statement-breakpoint
CREATE INDEX `idx_libro_modulo` ON `libro_movimientos` (`modulo`);--> statement-breakpoint
CREATE INDEX `idx_libro_fecha` ON `libro_movimientos` (`fecha`);--> statement-breakpoint
CREATE TABLE `movimientos_stock` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`producto_id` integer NOT NULL,
	`tipo` text NOT NULL,
	`cantidad` integer NOT NULL,
	`existencia_resultante` integer NOT NULL,
	`motivo` text NOT NULL,
	`compra_super_id` integer,
	`usuario_id` integer NOT NULL,
	`fecha` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`producto_id`) REFERENCES `productos`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`compra_super_id`) REFERENCES `compras_super`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `idx_mov_stock_producto` ON `movimientos_stock` (`producto_id`);--> statement-breakpoint
CREATE INDEX `idx_mov_stock_fecha` ON `movimientos_stock` (`fecha`);--> statement-breakpoint
CREATE TABLE `productos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`codigo` text NOT NULL,
	`nombre` text NOT NULL,
	`categoria_id` integer NOT NULL,
	`existencia` integer DEFAULT 0 NOT NULL,
	`stock_minimo` integer DEFAULT 1 NOT NULL,
	`ultimo_precio` integer DEFAULT 0 NOT NULL,
	`habitual_super` integer DEFAULT true NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`categoria_id`) REFERENCES `categorias`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `productos_codigo_unique` ON `productos` (`codigo`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_productos_codigo` ON `productos` (`codigo`);--> statement-breakpoint
CREATE INDEX `idx_productos_categoria` ON `productos` (`categoria_id`);--> statement-breakpoint
CREATE INDEX `idx_productos_activo` ON `productos` (`activo`);--> statement-breakpoint
CREATE TABLE `tarjetas` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`nombre` text NOT NULL,
	`marca` text NOT NULL,
	`ultimos_4` text,
	`dia_cierre` integer DEFAULT 28 NOT NULL,
	`dia_vencimiento` integer DEFAULT 8 NOT NULL,
	`activa` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `usuarios` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`nombre` text NOT NULL,
	`password_hash` text NOT NULL,
	`rol` text NOT NULL,
	`activo` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usuarios_email_unique` ON `usuarios` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_usuarios_email` ON `usuarios` (`email`);