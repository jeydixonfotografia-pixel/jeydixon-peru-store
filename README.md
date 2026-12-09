# Jeydixon Perú Oficial · Storefront (Zapatos, Ropa & Perfumes)

Réplica frontend de alta fidelidad con arquitectura visual, diseño UI/UX, microinteracciones y tipografía de **Jeydixon Perú** (operada oficialmente por Equinox SAC), organizada en tres pilares clave de producto: **Zapatos (Calzado & Sneakers)**, **Ropa (Tech Fleece & Streetwear)** y **Perfumes (Jeydixon Fragrances Lab)** con precios en **Soles peruanos (`S/`)**.

---

## 🚀 Cómo Abrir el Proyecto

### Opción 1: Directo en tu navegador
Haz doble clic sobre el archivo [index.html](file:///d:/Documentos/WEB%20DEMO/index.html) o haz clic derecho > *Abrir con* > Google Chrome / Microsoft Edge / Firefox.

### Opción 2: Con un servidor local ligero
```bash
# Con Node.js:
npx serve .

# O con Python:
python -m http.server 3000
```
Luego abre `http://localhost:3000` en tu navegador.

---

## 💎 Organización y Características Clave

### 1. Catálogo Organizado por Categorías (Segmented Tabs & Sorting)
* **Zapatos (Sneakers & Running):**
  * *Air Jordan 4 Retro 'Onyx & Gold'* (S/ 1,029.90)
  * *Jeydixon Air Force 1 '07 LV8* (S/ 549.90)
  * *Jeydixon Pegasus Plus 2 Turbo* con espuma ZoomX (S/ 759.90)
  * *Jeydixon Dunk Low Retro 'Obsidian Grey'* (S/ 529.90)
* **Ropa (Apparel & Streetwear):**
  * *Jeydixon Tech Fleece Windrunner* (S/ 469.90)
  * *Jeydixon ACG Storm-FIT Cascade Rain Jacket* impermeable (S/ 689.90)
  * *Jeydixon Club Fleece Cargo Joggers* (S/ 289.90)
  * *Jeydixon Solo Swoosh Heavyweight Tee* de 240g (S/ 179.90)
* **Perfumes (Jeydixon Fragrances Lab):**
  * *Jeydixon Obsidian Black Eau de Parfum (100ml)* con madera de Oud y cuero (S/ 289.90)
  * *Jeydixon Solar Pulse Eau de Parfum (100ml)* cítrico energizante con bergamota (S/ 269.90)
  * *Jeydixon Velvet Amber Extrait de Parfum (50ml)* fragancia nicho oriental (S/ 349.90)
  * *Jeydixon Pure Sport Aqua Cologne (100ml)* frescura marina revitalizante (S/ 219.90)

### 2. Barra de Control del Catálogo
* Filtros de pestaña segmentados con conteo en vivo: `Todos (12)`, `👟 Zapatos (4)`, `👕 Ropa (4)`, `✨ Perfumes (4)`.
* Menú desplegable para ordenar:
  * Destacados y Novedades
  * Precio: Menor a Mayor
  * Precio: Mayor a Menor
  * Mejor Valorados ⭐
* Contador en tiempo real de productos visibles.

### 3. Tarjetas de Producto Ultra Profesionales
* Aspect ratio 1:1 con fondo gris neutro oficial (`#f6f6f6`) e intercambio de foto en hover (foto principal + ángulo secundario).
* Etiquetas de edición: *Lanzamiento Exclusivo*, *Bestseller*, *Innovación 2026*, *Edición Limitada*.
* Etiquetas de género (*Unisex*, *Hombre*, *Mujer*).
* Muestras circulares de color disponibles.
* Indicador de talla activa y botón de añadir rápido a la bolsa.

### 4. Modal de Vista Rápida (Quick View) con Selectores
* **Selector de Tallas interactivo adaptado por tipo:**
  * Tallas de calzado: `US 7.5 (39)`, `US 8 (40)`, `US 8.5 (41)`, `US 9 (42)`, etc.
  * Tallas de ropa: `S`, `M`, `L`, `XL`, `XXL`.
  * Volúmenes de perfume: `50 ml`, `100 ml`.
* **Selector de Acabado / Color:** Muestra visual de los colores disponibles con actualización en vivo.
* Desglose técnico de ingeniería (*Amortiguación Air, Algodón 240g, Concentración Eau de Parfum*).

### 5. Header & Barra de Anuncios Oficial
* Ticker con promociones oficiales:
  * *"¡Hazte miembro y obtén 15% OFF con el cupón BIENVENIDO15!"*
  * *"Obtén S/100 OFF en compras desde S/500 usando el código JEYDIXON100"*
  * *"Disfruta de envío GRATIS hasta el 31 de octubre, exclusivo para miembros."*
* Sub-barra superior con tiendas en Lima (Jockey Plaza, Larcomar, Real Plaza Salaverry, San Isidro).
* Barra de búsqueda interactiva con búsqueda en tiempo real por nombre, marca o categoría.

### 6. Banners de Campaña Secundaria (Tres Pilares)
1. **JORDAN & DUNK:** El legado del calzado urbano.
2. **JEYDIXON TECH FLEECE APPAREL:** Calidez sin volumen con ingeniería térmica.
3. **JEYDIXON LAB FRAGRANCES:** Fijación prolongada de 16 horas con esencias de Grasse.

### 7. Bolsa de Compras Desplegable (Slide-Out Cart)
* Conserva la combinación de producto, talla seleccionada y color elegido.
* Contador de cantidad (+ / -) y eliminación de productos.
* Barra de progreso hacia el envío gratis (umbral de S/ 180.00).
* Cupones de descuento oficiales:
  * `BIENVENIDO15`: 15% de descuento sobre el total.
  * `JEYDIXON100`: S/ 100 de descuento en compras mayores a S/ 500.

### 8. Footer Oficial Equinox SAC
* Listado de tiendas físicas oficiales en Lima.
* Enlaces de Ayuda y Envíos (Olva Courier / Shalom).
* **Módulo Oficial del Libro de Reclamaciones** conforme al Código de Protección al Consumidor (Indecopi).
* Aviso legal de derechos de autor: `© 2026 Equinox International SAC. Todos los derechos reservados. RUC 20601234567.`
