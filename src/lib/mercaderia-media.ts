/**
 * Catálogo visual editorial para Mercadería y Módulos SIGFAF.
 * Asigna automáticamente una fotografía editorial de alta coherencia a cada producto
 * (por nombre o rubro) y a cada pantalla del sistema sin requerir carga manual.
 */

export interface MediaAsset {
  src: string;
  alt: string;
  label: string;
}

export const MERCADERIA_MEDIA = {
  carnes: {
    src: "/images/mercaderia/carnes.jpg",
    alt: "Carnes, pollo y cortes frescos",
    label: "Carnes y Pollo"
  },
  frutasVerduras: {
    src: "/images/mercaderia/frutas-verduras.jpg",
    alt: "Frutas y verduras frescas de estación",
    label: "Frutas y Verduras"
  },
  lacteos: {
    src: "/images/mercaderia/lacteos.jpg",
    alt: "Lácteos, quesos, huevos y frescos",
    label: "Lácteos y Frescos"
  },
  noPerecederos: {
    src: "/images/mercaderia/no-perecederos.jpg",
    alt: "Harinas, yerba, pastas, arroz y aceites de alacena",
    label: "Alacena Seca"
  },
  limpieza: {
    src: "/images/mercaderia/limpieza.jpg",
    alt: "Artículos de limpieza y cuidado del hogar",
    label: "Limpieza Hogar"
  },
  higiene: {
    src: "/images/mercaderia/higiene.jpg",
    alt: "Higiene personal y baño",
    label: "Higiene Personal"
  },
  bebidasPanaderia: {
    src: "/images/mercaderia/bebidas-panaderia.jpg",
    alt: "Panadería, café y bebidas familiares",
    label: "Panadería y Bebidas"
  },
  despensaGeneral: {
    src: "/images/scenes/scene-02.jpg",
    alt: "Alacena familiar organizada",
    label: "Despensa Familiar"
  }
} as const satisfies Record<string, MediaAsset>;

export const MODULE_BANNERS = {
  inicio: {
    src: "/images/scenes/scene-01.jpg",
    alt: "Mesa familiar nocturna y administración del hogar"
  },
  finanzas: {
    src: "/images/scenes/scene-01.jpg",
    alt: "Administración mensual de ingresos, gastos y ahorros"
  },
  tarjetas: {
    src: "/images/scenes/scene-04.jpg",
    alt: "Escritorio nocturno de resúmenes y tarjetas de crédito"
  },
  facturas: {
    src: "/images/scenes/scene-04.jpg",
    alt: "Emisión y archivo de facturas mensuales familiares"
  },
  movimientos: {
    src: "/images/scenes/scene-01.jpg",
    alt: "Libro diario auditable del hogar"
  },
  alacena: {
    src: "/images/scenes/scene-02.jpg",
    alt: "Alacena ordenada con frascos iluminados"
  },
  categorias: {
    src: "/images/mercaderia/no-perecederos.jpg",
    alt: "Rubros y categorías de mercadería familiar"
  },
  supermercado: {
    src: "/images/scenes/scene-03.jpg",
    alt: "Canasta de mercadería y compras de supermercado"
  },
  historialSuper: {
    src: "/images/mercaderia/frutas-verduras.jpg",
    alt: "Historial de compras y tickets de supermercado"
  },
  calendario: {
    src: "/images/scenes/scene-06-calendario.jpg",
    alt: "Agenda y celebraciones familiares"
  },
  familia: {
    src: "/images/scenes/scene-05.jpg",
    alt: "Santuario familiar al atardecer"
  },
  perfil: {
    src: "/images/scenes/scene-05.jpg",
    alt: "Perfil, temáticas visuales y aplicación móvil"
  }
} as const;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const KEYWORD_RULES: Array<{ words: string[]; asset: MediaAsset }> = [
  {
    words: [
      "carne", "pollo", "milanesa", "asado", "picada", "cerdo", "vaca",
      "bife", "nalga", "peceto", "pescado", "atun", "merluza", "jamon",
      "salame", "salchicha", "hamburguesa", "chorizo", "pechuga", "pata"
    ],
    asset: MERCADERIA_MEDIA.carnes
  },
  {
    words: [
      "leche", "queso", "manteca", "yogur", "yogurt", "crema", "huevo",
      "ricota", "dulce de leche", "margarina", "lacteo", "fresco", "fiambre"
    ],
    asset: MERCADERIA_MEDIA.lacteos
  },
  {
    words: [
      "fruta", "verdura", "tomate", "lechuga", "papa", "cebolla", "zanahoria",
      "manzana", "banana", "naranja", "limon", "palta", "zapallo", "morron",
      "ajo", "acelga", "espinaca", "rucula", "pera", "uva", "mandarina", "ensalada"
    ],
    asset: MERCADERIA_MEDIA.frutasVerduras
  },
  {
    words: [
      "pan", "factura", "medialuna", "galletita", "bizcocho", "tostada",
      "budin", "cafe", "agua", "gaseosa", "soda", "jugo", "vino", "cerveza",
      "bebida", "te ", "cacao", "chocolate", "panaderia"
    ],
    asset: MERCADERIA_MEDIA.bebidasPanaderia
  },
  {
    words: [
      "limpieza", "detergente", "lavandina", "cloro", "esponja", "trapo",
      "desodorante piso", "suavizante", "jabon liquido", "jabon ropa",
      "servilleta", "rollo cocina", "bolsa residuo", "insecticida", "lustra", "cif", "ayudin"
    ],
    asset: MERCADERIA_MEDIA.limpieza
  },
  {
    words: [
      "higiene", "shampoo", "champu", "acondicionador", "pasta dental",
      "dentifrico", "cepillo", "desodorante", "jabon tocador", "papel higienico",
      "algodon", "crema corporal", "perfume", "pañal", "panal", "toallita", "afeitar"
    ],
    asset: MERCADERIA_MEDIA.higiene
  },
  {
    words: [
      "harina", "yerba", "fideo", "pasta", "arroz", "aceite", "azucar",
      "sal ", "lenteja", "poroto", "garbanzo", "polenta", "avena", "pure",
      "salsa", "mayonesa", "ketchup", "mostaza", "vinagre", "conserva",
      "mermelada", "miel", "no perecedero", "alacena", "seco", "grano"
    ],
    asset: MERCADERIA_MEDIA.noPerecederos
  }
];

export function getMercaderiaMedia(
  nombreProducto?: string | null,
  categoriaNombre?: string | null
): MediaAsset {
  const prod = normalizeText(nombreProducto || "");
  if (prod) {
    for (const rule of KEYWORD_RULES) {
      if (rule.words.some((w) => prod.includes(w))) {
        return rule.asset;
      }
    }
  }

  const cat = normalizeText(categoriaNombre || "");
  if (cat) {
    for (const rule of KEYWORD_RULES) {
      if (rule.words.some((w) => cat.includes(w))) {
        return rule.asset;
      }
    }
  }

  return MERCADERIA_MEDIA.despensaGeneral;
}
