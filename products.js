// Catálogo de Productos Oficial - Jeydixon Perú Store (Zapatos, Ropa, Perfumes & Cremas)
const PRODUCTS = [
  // ==========================================
  // 1. ZAPATOS / CALZADO
  // ==========================================
  {
    id: "shoe-001",
    sku: "JX-AJ4-2026-OG",
    stock: 14,
    name: "Air Jordan 4 Retro 'Onyx & Gold'",
    brand: "Jordan",
    category: "Zapatos",
    categorySlug: "zapatos",
    subCategory: "Zapatillas Lifestyle & Colección",
    gender: "Unisex / Hombre",
    subtitle: "Zapatilla Urbana de Alta Gama con Detalles Metálicos",
    badge: "Lanzamiento Exclusivo",
    badgeColor: "bg-black text-white",
    price: 1029.90,
    originalPrice: 1199.00,
    rating: 4.9,
    reviewsCount: 412,
    sizes: ["US 7.5 (39)", "US 8 (40)", "US 8.5 (41)", "US 9 (42)", "US 9.5 (42.5)", "US 10 (43)", "US 11 (44)"],
    colors: [
      { name: "Negro Obsidiana / Oro", hex: "#1a1a1a" },
      { name: "Blanco Cumbre / Gris", hex: "#e5e5e5" }
    ],
    image: "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&w=800&q=80",
    description: "Una leyenda del baloncesto y el streetwear mundial. La Air Jordan 4 Retro fusiona cuero genuino flor premium con rejillas laterales de malla transpirable, soporte de talón moldeado y amortiguación visible Air-Sole para máxima comodidad en cada paso.",
    highlights: ["Unidad Air-Sole visible en talón y antepié", "Cuero genuino premium de alta durabilidad", "Soporte de tobillo estructurado", "Suela de caucho con patrón espiga de tracción superior"],
    specs: {
      "Material exterior": "Cuero flor genuino y malla técnica",
      "Amortiguación": "Unidad Air-Sole encapsulada + talón visible",
      "Suela": "Caucho sólido con patrón espiga multidireccional",
      "Ajuste": "Horma estándar (fiel a la talla)",
      "Cierre": "Cordones planos con alas laterales de TPU",
      "Garantía": "6 meses por defectos de fábrica (Equinox SAC)"
    }
  },
  {
    id: "shoe-002",
    name: "Jeydixon Air Force 1 '07 LV8",
    sku: "JX-AF1-07-LV8",
    stock: 28,
    brand: "Jeydixon Sportswear",
    category: "Zapatos",
    categorySlug: "zapatos",
    subCategory: "Zapatillas Clásicas",
    gender: "Hombre / Mujer",
    subtitle: "El Ícono del Básquetbol de los 80 Redefinido",
    badge: "Bestseller",
    badgeColor: "bg-neutral-900 text-white",
    price: 549.90,
    originalPrice: 599.90,
    rating: 4.9,
    reviewsCount: 890,
    sizes: ["US 6 (37.5)", "US 7 (38.5)", "US 8 (40)", "US 8.5 (41)", "US 9 (42)", "US 10 (43)"],
    colors: [
      { name: "Blanco Triple", hex: "#ffffff" },
      { name: "Negro Triple", hex: "#111111" }
    ],
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1600185365926-3a2ce3cdb9eb?auto=format&fit=crop&w=800&q=80",
    description: "La chispa de la gloria sigue viva en el calzado de baloncesto original. Confeccionada con revestimientos cosidos duraderos, acabados impecables y la tecnología de amortiguación Jeydixon Air encapsulada que marcó la historia urbana.",
    highlights: ["Amortiguación Jeydixon Air diseñada para el juego", "Cuero suave de fácil limpieza", "Zona del tobillo acolchada de perfil bajo", "Perforaciones en la puntera para flujo de aire"],
    specs: {
      "Material exterior": "Cuero liso premium con costuras reforzadas",
      "Entresuela": "Espuma EVA con cámara Air encapsulada",
      "Suela": "Goma que no deja marcas con punto de pivote",
      "Perfil": "Caña baja (Low-Top) con cuello acolchado",
      "Ventilación": "Microperforaciones frontales en puntera",
      "Garantía": "6 meses por defectos de fábrica (Equinox SAC)"
    }
  },
  {
    id: "shoe-003",
    sku: "JX-PEG-P2-RUN",
    stock: 19,
    name: "Jeydixon Pegasus Plus 2 Turbo",
    brand: "Jeydixon Running",
    category: "Zapatos",
    categorySlug: "zapatos",
    subCategory: "Zapatillas de Running",
    gender: "Unisex",
    subtitle: "Espuma ZoomX Ultrarreactiva de Máxima Propulsión",
    badge: "Innovación 2026",
    badgeColor: "bg-[#0d5c3a] text-white",
    price: 759.90,
    originalPrice: 849.00,
    rating: 4.8,
    reviewsCount: 310,
    sizes: ["US 7 (38.5)", "US 8 (40)", "US 8.5 (41)", "US 9 (42)", "US 9.5 (42.5)", "US 10 (43)", "US 11 (44)"],
    colors: [
      { name: "Volt / Negro / Platino", hex: "#22c55e" },
      { name: "Azul Racer / Blanco", hex: "#1d4ed8" }
    ],
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=800&q=80",
    description: "Diseñada para corredores de asfalto y maratón. Integra la espuma Jeydixon ZoomX más ligera y reactiva en toda la mediasuela para brindar un retorno de energía sin precedentes y una transición fluida talón-punta.",
    highlights: ["Espuma Jeydixon ZoomX de máxima respuesta", "Parte superior de Flyknit ultratranspirable", "Banda elástica en el mediopié para ajuste seguro", "Suela tipo gofre de alto agarre"],
    specs: {
      "Peso aproximado": "224 g (talla US 9)",
      "Drop talón-punta": "10 mm",
      "Espuma": "ZoomX de longitud completa (retorno 85%)",
      "Upper": "Tejido Flyknit sin costuras de alta ventilación",
      "Superficie recomendada": "Asfalto, pista y maratón",
      "Garantía": "6 meses por defectos de fábrica (Equinox SAC)"
    }
  },
  {
    id: "shoe-004",
    sku: "JX-DNK-OBS-04",
    stock: 22,
    name: "Jeydixon Dunk Low Retro 'Obsidian Grey'",
    brand: "Jeydixon Sportswear",
    category: "Zapatos",
    categorySlug: "zapatos",
    subCategory: "Zapatillas de Colección",
    gender: "Unisex",
    subtitle: "Estilo Clásico de las Canchas Universitarias",
    badge: "Tendencia",
    badgeColor: "bg-[#c5a059] text-black",
    price: 529.90,
    originalPrice: 580.00,
    rating: 5.0,
    reviewsCount: 640,
    sizes: ["US 6.5 (38)", "US 7.5 (39)", "US 8.5 (41)", "US 9 (42)", "US 10 (43)"],
    colors: [
      { name: "Gris Humo / Azul Marino", hex: "#4b5563" },
      { name: "Blanco / Negro", hex: "#111111" }
    ],
    image: "https://images.unsplash.com/photo-1515955656352-a1fa3ffcd111?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1579338559194-a162d19bf842?auto=format&fit=crop&w=800&q=80",
    description: "Creado para la cancha pero adoptado por la cultura de la calle, el ícono del básquetbol de los 80 regresa con revestimientos de cuero reluciente y los bloques de color universitarios originales.",
    highlights: ["Parte superior de cuero flor que mejora con el uso", "Mediasuela de espuma que ofrece amortiguación liviana", "Cuello acolchado de perfil bajo elegante", "Suela circular de punto de pivote clásico"],
    specs: {
      "Material exterior": "Cuero auténtico con paneles en contraste",
      "Entresuela": "Espuma ligera de alta densidad",
      "Suela": "Caucho con círculos concéntricos de tracción",
      "Forro interior": "Textil acolchado transpirable",
      "Ajuste": "Regular Fit",
      "Garantía": "6 meses por defectos de fábrica (Equinox SAC)"
    }
  },

  // ==========================================
  // 2. ROPA / APPAREL
  // ==========================================
  {
    id: "cloth-001",
    sku: "JX-TF-WR-260",
    stock: 31,
    name: "Jeydixon Tech Fleece Windrunner",
    brand: "Jeydixon Sportswear",
    category: "Ropa",
    categorySlug: "ropa",
    subCategory: "Poleras & Hoodies",
    gender: "Hombre",
    subtitle: "Polera con Cierre Completo y Capucha de Ingeniería",
    badge: "Bestseller",
    badgeColor: "bg-black text-white",
    price: 469.90,
    originalPrice: 529.00,
    rating: 4.9,
    reviewsCount: 350,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: [
      { name: "Negro Mate / Antracita", hex: "#111111" },
      { name: "Gris Brezo Claro", hex: "#9ca3af" }
    ],
    image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1578587018452-892bacefd3f2?auto=format&fit=crop&w=800&q=80",
    description: "Nuestra emblemática tela Tech Fleece de tres capas ofrece una calidez superior sin añadir volumen adicional. Diseño de galón de 26 grados inspirado en la clásica casaca de running Windrunner de 1978.",
    highlights: ["Tela Tech Fleece suave en ambos lados", "Bolsillo con cierre en la manga para llaves y teléfono", "Capucha de 4 paneles para cobertura aerodinámica", "Cierre bidireccional suave"],
    specs: {
      "Composición": "53% Algodón orgánico / 47% Poliéster reciclado",
      "Tecnología": "Tech Fleece tricapa aislante ultraligera",
      "Corte": "Standard Fit ergonómico",
      "Bolsillos": "2 laterales + 1 bolsillo sellado en manga",
      "Cuidado": "Lavado a máquina en frío (no usar secadora)",
      "Garantía": "90 días por defectos de confección"
    }
  },
  {
    id: "cloth-002",
    sku: "JX-ACG-SF-900",
    stock: 11,
    name: "Jeydixon ACG Storm-FIT Cascade Rain Jacket",
    brand: "Jeydixon ACG",
    category: "Ropa",
    categorySlug: "ropa",
    subCategory: "Casacas & Cortavientos",
    gender: "Unisex",
    subtitle: "Casaca Impermeable y Cortaviento Total para Todo Clima",
    badge: "ACG Clima Extremo",
    badgeColor: "bg-[#0d5c3a] text-white",
    price: 689.90,
    originalPrice: 799.00,
    rating: 4.9,
    reviewsCount: 195,
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Verde Oliva / Caqui", hex: "#3f4f38" },
      { name: "Negro Carbón", hex: "#1f2937" }
    ],
    image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1548883354-7622d03aca27?auto=format&fit=crop&w=800&q=80",
    description: "Probada en las condiciones más húmedas de Oregón y los Andes. La tecnología Jeydixon Storm-FIT ADV combina tela impermeable y cortaviento con ingeniería avanzada para mantener la transpirabilidad en tormentas.",
    highlights: ["Sellado de costuras térmico 100% impermeable", "Capucha ajustable con visera rígida", "Plegable en su propio bolsillo lateral", "Mosquetón ACG militar incluido"],
    specs: {
      "Tejido": "100% Nylon ripstop reciclado de 3 capas",
      "Impermeabilidad": "Storm-FIT ADV con costuras termoselladas",
      "Transpirabilidad": "Ventilaciones láser bajo brazos",
      "Empacable": "Se guarda en bolsillo propio (Packable)",
      "Accesorios": "Mosquetón de aluminio ACG incluido",
      "Garantía": "1 año por defectos de sellado y cierres"
    }
  },
  {
    id: "cloth-003",
    sku: "JX-CF-JOG-330",
    stock: 25,
    name: "Jeydixon Club Fleece Cargo Joggers",
    brand: "Jeydixon Sportswear",
    category: "Ropa",
    categorySlug: "ropa",
    subCategory: "Pantalones & Joggers",
    gender: "Hombre",
    subtitle: "Pantalón Urbano con Bolsillos de Carga y Puños Elásticos",
    badge: "Lo Nuevo",
    badgeColor: "bg-neutral-800 text-white",
    price: 289.90,
    originalPrice: 329.00,
    rating: 4.8,
    reviewsCount: 280,
    sizes: ["S", "M", "L", "XL"],
    colors: [
      { name: "Negro Clásico", hex: "#111111" },
      { name: "Gris Grafito", hex: "#4b5563" }
    ],
    image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=800&q=80",
    description: "Los joggers Jeydixon Club Fleece combinan un look deportivo clásico con la comodidad suave del tejido Fleece cepillado en el interior. Múltiples bolsillos laterales para almacenamiento práctico y estilo utilitario.",
    highlights: ["Tejido Fleece cepillado de gran suavidad", "Puños acanalados para lucir tus zapatillas", "Pretina elástica con cordón de ajuste regulable", "Bolsillos cargo con broche seguro"],
    specs: {
      "Composición": "80% Algodón / 20% Poliéster Fleece cepillado",
      "Gramaje": "300 g/m² (peso medio ideal todo el año)",
      "Bolsillos": "2 frontales, 1 trasero, 2 cargo con solapa",
      "Cintura": "Pretina elástica con cordón interno",
      "Ajuste": "Tapered Fit (entallado hacia el tobillo)",
      "Garantía": "90 días por defectos de confección"
    }
  },
  {
    id: "cloth-004",
    sku: "JX-SL-TEE-240",
    stock: 42,
    name: "Jeydixon Solo Swoosh Heavyweight Tee",
    brand: "Jeydixon Lab",
    category: "Ropa",
    categorySlug: "ropa",
    subCategory: "Polos & Camisetas",
    gender: "Unisex",
    subtitle: "Camiseta de Algodón Pesado de 240g con Ajuste Holgado",
    badge: "Colección Premium",
    badgeColor: "bg-[#c5a059] text-black",
    price: 179.90,
    originalPrice: 209.00,
    rating: 4.9,
    reviewsCount: 420,
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: [
      { name: "Blanco Vela", hex: "#fafafa" },
      { name: "Negro Profundo", hex: "#111111" }
    ],
    image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=800&q=80",
    description: "Confeccionada con algodón denso de alta textura para ofrecer un drapeado rígido y una estructura premium. El bordado sobrio del emblema en el pecho izquierdo refleja el minimalismo supremo de la línea Solo Swoosh.",
    highlights: ["Algodón pesado de 240 g/m² de máxima caída", "Corte holgado que da libertad de movimiento", "Cuello de canalé reforzado indeformable", "Bordado en hilo de alta precisión"],
    specs: {
      "Composición": "100% Algodón peinado de fibra larga",
      "Gramaje": "240 g/m² (Heavyweight Premium)",
      "Corte": "Loose Fit (hombros ligeramente caídos)",
      "Cuello": "Rib acanalado grueso anti-deformación",
      "Acabado": "Pre-lavado enzimático suave",
      "Garantía": "90 días por defectos de confección"
    }
  },

  // ==========================================
  // 3. PERFUMES / FRAGANCIAS
  // ==========================================
  {
    id: "frag-001",
    sku: "JX-EDP-OBS-100",
    stock: 16,
    name: "Jeydixon Obsidian Black Eau de Parfum",
    brand: "Jeydixon Fragrances Lab",
    category: "Perfumes",
    categorySlug: "perfumes",
    subCategory: "Fragancias Amaderadas & Cuero",
    gender: "Para Él / Unisex",
    subtitle: "Notas de Madera de Oud, Cuero Toscano, Ámbar y Pimienta Negra",
    badge: "Edición Limitada",
    badgeColor: "bg-black text-amber-300",
    price: 289.90,
    originalPrice: 349.00,
    rating: 5.0,
    reviewsCount: 165,
    sizes: ["50 ml", "100 ml"],
    colors: [
      { name: "Frasco Vidrio Ahumado Negro Mate", hex: "#0f0f0f" }
    ],
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80",
    description: "Una declaración de poder, carácter y misterio nocturno. Creada por maestros perfumistas para acompañar a quienes dominan cada escenario. Apertura picante de pimienta rosa, corazón de cuero y fondo profundo de madera de sándalo y pachulí.",
    highlights: ["Concentración Eau de Parfum (18% aceites esenciales)", "Fijación prolongada superior a 12 horas", "Vaporizador de microdifusión de precisión", "Frasco de cristal pesado con tapa magnética"],
    specs: {
      "Concentración": "Eau de Parfum (18% esencia pura)",
      "Familia olfativa": "Amaderada Especiada Cuero",
      "Notas de salida": "Pimienta negra de Madagascar y cardamomo",
      "Notas de corazón": "Cuero toscano e incienso oscuro",
      "Notas de fondo": "Madera de Oud, sándalo y ámbar seco",
      "Duración estimada": "12 a 14 horas en piel"
    }
  },
  {
    id: "frag-002",
    sku: "JX-EDP-SOL-100",
    stock: 23,
    name: "Jeydixon Solar Pulse Eau de Parfum",
    brand: "Jeydixon Fragrances Lab",
    category: "Perfumes",
    categorySlug: "perfumes",
    subCategory: "Fragancias Cítricas & Frescas",
    gender: "Unisex / Para Ella",
    subtitle: "Acorde de Bergamota Italiana, Yuzu Japonesa, Vetiver y Sal Marina",
    badge: "Bestseller",
    badgeColor: "bg-[#c5a059] text-black",
    price: 269.90,
    originalPrice: 319.00,
    rating: 4.9,
    reviewsCount: 220,
    sizes: ["50 ml", "100 ml"],
    colors: [
      { name: "Frasco Cristal Dorado Traslúcido", hex: "#d4af37" }
    ],
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=800&q=80",
    description: "La chispa de energía pura que enciende tu día. Una explosión electrizante de cítricos mediterráneos combinados con flores blancas y un lecho de almizcle limpio. Perfecto para días intensos de entrenamiento y citas casuales.",
    highlights: ["Salida chispeante de bergamota de Calabria y neroli", "Sensación energizante inmediata y refrescante", "Sin colorantes sintéticos, aceites nobles", "Presentación premium ideal para regalo"],
    specs: {
      "Concentración": "Eau de Parfum (16% esencia pura)",
      "Familia olfativa": "Cítrica Aromática Fresca",
      "Notas de salida": "Bergamota de Calabria y yuzu japonés",
      "Notas de corazón": "Neroli, flor de azahar y sal marina",
      "Notas de fondo": "Vetiver de Haití y almizcle blanco",
      "Duración estimada": "8 a 10 horas en piel"
    }
  },
  {
    id: "frag-003",
    sku: "JX-EXT-VLV-050",
    stock: 9,
    name: "Jeydixon Velvet Amber Extrait de Parfum",
    brand: "Jeydixon Fragrances Lab",
    category: "Perfumes",
    categorySlug: "perfumes",
    subCategory: "Fragancias Orientales & Dulces",
    gender: "Unisex",
    subtitle: "Acorde Cálido de Ámbar Gris, Vainilla de Madagascar y Cedro",
    badge: "Nicho Exclusivo",
    badgeColor: "bg-[#212121] text-white",
    price: 349.90,
    originalPrice: 420.00,
    rating: 5.0,
    reviewsCount: 140,
    sizes: ["50 ml"],
    colors: [
      { name: "Frasco Ámbar Joya", hex: "#78350f" }
    ],
    image: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=800&q=80",
    description: "Pura sofisticación olfativa. La concentración Extrait de Parfum (25%) envuelve la piel con una estela sedosa y magnética. Notas tostadas de haba tonka, resinas orientales y cedro atlas que evolucionan a lo largo de 16 horas.",
    highlights: ["Máxima concentración Extrait de Parfum", "Estela envolvente y cálida de gran proyección", "Ingredientes de perfumería nicho de Grasse, Francia", "Caja rígida de colección con grabado dorado"],
    specs: {
      "Concentración": "Extrait de Parfum (25% esencia nicho)",
      "Familia olfativa": "Oriental Ambarada Gourmand",
      "Notas de salida": "Azafrán rojo y mandarina dulce",
      "Notas de corazón": "Ámbar gris y haba tonka tostada",
      "Notas de fondo": "Vainilla bourbon y cedro del Atlas",
      "Duración estimada": "14 a 16 horas en piel"
    }
  },
  {
    id: "frag-004",
    sku: "JX-COL-AQU-100",
    stock: 27,
    name: "Jeydixon Pure Sport Aqua Cologne",
    brand: "Jeydixon Fragrances Lab",
    category: "Perfumes",
    categorySlug: "perfumes",
    subCategory: "Fragancias Deportivas Acuáticas",
    gender: "Para Él / Deportivo",
    subtitle: "Acorde Marino, Enebro Silvestre, Menta Glacial y Musgo de Roble",
    badge: "Recién Llegado",
    badgeColor: "bg-[#0288d1] text-white",
    price: 219.90,
    originalPrice: 259.00,
    rating: 4.8,
    reviewsCount: 185,
    sizes: ["100 ml"],
    colors: [
      { name: "Frasco Azul Glaciar", hex: "#0284c7" }
    ],
    image: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80",
    description: "Diseñado para la post-rutina de entrenamiento de alto rendimiento. Un golpe de aire marino glacial que reconforta los sentidos y prolonga la sensación de ducha fresca durante todo el día, incluso en el verano de Lima.",
    highlights: ["Frescura acuática revitalizante instantánea", "Menta piperita y acorde marino de alta duración", "Fórmula hipoalergénica sin irritaciones", "Frasco ergonómico antiderrapante"],
    specs: {
      "Concentración": "Eau de Cologne Intense (12% esencia)",
      "Familia olfativa": "Acuática Aromática Verde",
      "Notas de salida": "Menta glacial, limón verde y ozono",
      "Notas de corazón": "Bayas de enebro y lavanda alpina",
      "Notas de fondo": "Musgo de roble y maderas blancas",
      "Duración estimada": "6 a 8 horas en piel"
    }
  },
  // ==========================================
  // 4. CREMAS & SKINCARE
  // ==========================================
  {
    id: "cream-001",
    sku: "JX-SKN-HYD-01",
    stock: 22,
    name: "Jeydixon Hydra Barrier Cream",
    brand: "Jeydixon Skin Lab",
    category: "Cremas",
    categorySlug: "cremas",
    subCategory: "Hidratante Facial Avanzada",
    gender: "Unisex",
    subtitle: "Complejo de Ceramidas, Ácido Hialurónico 4D y Niacinamida 5%",
    badge: "Nuevo",
    badgeColor: "bg-black text-white",
    price: 189.90,
    originalPrice: 229.00,
    rating: 4.9,
    reviewsCount: 94,
    sizes: ["Estándar"],
    colors: [
      { name: "Fórmula Original", hex: "#f5f0e8" }
    ],
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80",
    description: "Crema hidratante reparadora de textura sedosa y rápida absorción sin efecto graso. Restaura la barrera cutánea tras la exposición urbana y mantiene la hidratación profunda hasta por 48 horas.",
    highlights: ["Triple complejo de ceramidas bio-idénticas", "Textura ligera libre de aceites pesados", "Dermatológicamente probada para todo tipo de piel", "Envase minimalista airless de alta conservación"],
    specs: {
      "Tipo de piel": "Todo tipo de piel (incluye piel sensible)",
      "Activos clave": "Ceramidas NP/AP, Ácido Hialurónico, Niacinamida",
      "Textura": "Emulsión ligera de acabado mate natural",
      "Uso recomendado": "Día y noche sobre rostro limpio"
    }
  },
  {
    id: "cream-002",
    sku: "JX-SKN-BDY-02",
    stock: 18,
    name: "Jeydixon Velvet Shea Body Butter",
    brand: "Jeydixon Skin Lab",
    category: "Cremas",
    categorySlug: "cremas",
    subCategory: "Nutrición Corporal Intensiva",
    gender: "Unisex",
    subtitle: "Manteca de Karité Pura, Escualano Vegetal y Vitamina E",
    badge: "Cuidado Premium",
    badgeColor: "bg-[#c5a059] text-black",
    price: 149.90,
    originalPrice: null,
    rating: 4.8,
    reviewsCount: 68,
    sizes: ["Estándar"],
    colors: [
      { name: "Karité & Sándalo", hex: "#e7d8c5" }
    ],
    image: "https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=800&q=80",
    hoverImage: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80",
    description: "Crema corporal nutritiva formulada con manteca de karité refinada y escualano vegetal. Suaviza zonas secas al instante dejando un sutil aroma limpio a maderas blancas y algodón.",
    highlights: ["Nutrición profunda sin sensación pegajosa", "Escualano vegetal y vitamina E antioxidante", "Aroma limpio y sofisticado de larga permanencia", "Libre de parabenos y siliconas oclusivas"],
    specs: {
      "Aplicación": "Cuerpo completo, manos y zonas secas",
      "Activos clave": "Karité orgánico, Escualano, Pantenol B5",
      "Absorción": "Rápida, acabado satinado",
      "Origen fórmula": "Laboratorio Jeydixon Skin Lab"
    }
  }
];

// Categorías de Compra Rápida (Quick Category Navigation)
const QUICK_CATEGORIES = [
  {
    id: "cat-1",
    name: "Zapatillas Retro",
    slug: "zapatos",
    count: "Jordan & Dunk",
    image: "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-2",
    name: "Running & Training",
    slug: "zapatos",
    count: "Pegasus & ZoomX",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-3",
    name: "Tech Fleece",
    slug: "ropa",
    count: "Poleras & Hoodies",
    image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-4",
    name: "Casacas & Windrunner",
    slug: "ropa",
    count: "Storm-FIT & ACG",
    image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-5",
    name: "Joggers & Cargo",
    slug: "ropa",
    count: "Pantalones Urbanos",
    image: "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-6",
    name: "Perfumes Amaderados",
    slug: "perfumes",
    count: "Oud & Cuero",
    image: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-7",
    name: "Perfumes Cítricos & Fresh",
    slug: "perfumes",
    count: "Bergamota & Solar",
    image: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-8",
    name: "Air Force 1 Classics",
    slug: "zapatos",
    count: "El Ícono Blanco",
    image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=300&q=80"
  },
  {
    id: "cat-9",
    name: "Cremas & Skincare",
    slug: "cremas",
    count: "Facial & Corporal",
    image: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=300&q=80"
  }
];

// Anuncios Oficiales Jeydixon Perú
const ANNOUNCEMENTS = [
  "¡Únete gratis a JeyClub! Gana +300 pts al registrarte y 5 pts por cada $1 USD (S/ 3.49) de compra.",
  "Paga en Soles (S/ PEN) o Dólares Americanos ($ USD) · Tipo de cambio oficial: 1 USD = S/ 3.49",
  "¡Hazte miembro y obtén 15% OFF con el cupón BIENVENIDO15!",
  "Obtén S/ 100 OFF en compras desde S/ 500 usando el código JEYDIXON100"
];
