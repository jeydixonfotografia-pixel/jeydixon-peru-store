// Lógica de la Aplicación Oficial - Jeydixon Perú Store (Supabase Auth + Persistencia Cloud)
document.addEventListener("DOMContentLoaded", () => {
  // ==========================================================
  // CONFIGURACIÓN SUPABASE
  // ==========================================================
  const SUPABASE_URL = "https://tjenieoepmaxhojilwzq.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_72yti_gN2HSCv10KLH_CLw_J-8PCBok";

  const sb = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      })
    : null;

  // ==========================================================
  // ESTADO GLOBAL
  // ==========================================================
  const state = {
    cart: JSON.parse(localStorage.getItem("jeydixon_cart") || "[]"),
    wishlist: JSON.parse(localStorage.getItem("jeydixon_wishlist") || "[]"),
    orders: [],
    user: null,
    profile: null,
    schemaReady: true,
    activeCategory: "all",
    sortBy: "featured",
    currentAnnouncementIdx: 0,
    announcementTimer: null,
    activeCoupon: null,
    discountAmount: 0,
    freeShippingThreshold: 180.00,
    selectedSizes: {},
    selectedColors: {},
    detailProductId: null,
    detailQty: 1,
    authTab: "login",
    accountTab: "orders",
    pendingCheckout: false
  };

  PRODUCTS.forEach(p => {
    state.selectedSizes[p.id] = p.sizes[0];
    state.selectedColors[p.id] = p.colors[0];
  });

  // Inicializar Componentes
  ensureAccountModal();
  initIcons();
  initAnnouncementBar();
  initCart();
  initWishlist();
  initSearch();
  initMobileMenu();
  initGlobalKeyHandlers();
  initSupabaseAuth();

  // Inicializar vista actual (Catálogo o Página Completa de Producto)
  if (document.getElementById("products-grid")) {
    initQuickCategories();
    initSortAndFilters();
    initCampaignNavigation();

    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("cat");
    if (catParam && ["all", "zapatos", "ropa", "perfumes"].includes(catParam)) {
      setCategoryFilter(catParam);
    } else {
      renderProducts();
    }
  }

  if (document.getElementById("product-detail-container")) {
    initProductDetailPage();
  }

  // ==========================================================
  // NAVEGACIÓN ENTRE PÁGINAS Y BOTÓN ATRÁS
  // ==========================================================
  function goToProduct(productId) {
    window.location.href = `product.html?id=${encodeURIComponent(productId)}`;
  }
  window.goToProduct = goToProduct;
  window.openProductQuickView = goToProduct;

  function goBackToStore() {
    if (window.history.length > 1 && document.referrer && document.referrer.indexOf(window.location.host) !== -1) {
      window.history.back();
    } else {
      window.location.href = "index.html#seccion-catalogo";
    }
  }
  window.goBackToStore = goBackToStore;

  // ==========================================================
  // 1. ICONOS LUCIDE
  // ==========================================================
  function initIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // ==========================================================
  // 2. TICKER DE ANUNCIOS SUPERIOR
  // ==========================================================
  function initAnnouncementBar() {
    const textEl = document.getElementById("announcement-text");
    const prevBtn = document.getElementById("announcement-prev");
    const nextBtn = document.getElementById("announcement-next");

    if (!textEl) return;

    function updateAnnouncement(index) {
      state.currentAnnouncementIdx = (index + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length;
      textEl.classList.remove("ticker-anim");
      void textEl.offsetWidth;
      textEl.textContent = ANNOUNCEMENTS[state.currentAnnouncementIdx];
      textEl.classList.add("ticker-anim");
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        updateAnnouncement(state.currentAnnouncementIdx - 1);
        resetTimer();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        updateAnnouncement(state.currentAnnouncementIdx + 1);
        resetTimer();
      });
    }

    function resetTimer() {
      clearInterval(state.announcementTimer);
      state.announcementTimer = setInterval(() => {
        updateAnnouncement(state.currentAnnouncementIdx + 1);
      }, 5500);
    }

    updateAnnouncement(0);
    resetTimer();
  }

  // ==========================================================
  // 3. CATEGORÍAS DE COMPRA RÁPIDA
  // ==========================================================
  function initQuickCategories() {
    const container = document.getElementById("quick-categories-container");
    const scrollLeftBtn = document.getElementById("cat-scroll-left");
    const scrollRightBtn = document.getElementById("cat-scroll-right");

    if (!container) return;

    container.innerHTML = QUICK_CATEGORIES.map(cat => `
      <div class="flex-shrink-0 cursor-pointer group flex flex-col items-center w-28 sm:w-36 text-center quick-cat-card" data-slug="${cat.slug}">
        <div class="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden bg-neutral-100 mb-3 border border-neutral-200 group-hover:border-black transition-all p-1 shadow-sm">
          <img src="${cat.image}" alt="${cat.name}" class="w-full h-full object-cover rounded-xl transition-transform duration-500" loading="lazy" />
        </div>
        <span class="font-heading font-extrabold text-xs sm:text-sm text-neutral-900 group-hover:underline leading-tight tracking-tight">${cat.name}</span>
        <span class="text-[11px] text-neutral-500 font-medium mt-0.5">${cat.count}</span>
      </div>
    `).join("");

    container.querySelectorAll(".quick-cat-card").forEach(el => {
      el.addEventListener("click", () => {
        const slug = el.getAttribute("data-slug");
        setCategoryFilter(slug);
        const productsSection = document.getElementById("seccion-catalogo");
        if (productsSection) {
          productsSection.scrollIntoView({ behavior: "smooth" });
        }
      });
    });

    if (scrollLeftBtn && scrollRightBtn) {
      scrollLeftBtn.addEventListener("click", () => {
        container.scrollBy({ left: -320, behavior: "smooth" });
      });
      scrollRightBtn.addEventListener("click", () => {
        container.scrollBy({ left: 320, behavior: "smooth" });
      });
    }
  }

  // ==========================================================
  // 4. FILTROS Y ORDENAMIENTO
  // ==========================================================
  function initSortAndFilters() {
    document.querySelectorAll(".cat-filter-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const slug = btn.getAttribute("data-category");
        setCategoryFilter(slug);
      });
    });

    const sortSelect = document.getElementById("sort-by-select");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        state.sortBy = e.target.value;
        renderProducts();
      });
    }

    updateFilterCounts();
  }

  function updateFilterCounts() {
    const totalCount = PRODUCTS.length;
    const shoesCount = PRODUCTS.filter(p => p.categorySlug === "zapatos").length;
    const clothingCount = PRODUCTS.filter(p => p.categorySlug === "ropa").length;
    const perfumesCount = PRODUCTS.filter(p => p.categorySlug === "perfumes").length;

    const countAllEl = document.getElementById("count-all");
    const countZapatosEl = document.getElementById("count-zapatos");
    const countRopaEl = document.getElementById("count-ropa");
    const countPerfumesEl = document.getElementById("count-perfumes");

    if (countAllEl) countAllEl.textContent = `(${totalCount})`;
    if (countZapatosEl) countZapatosEl.textContent = `(${shoesCount})`;
    if (countRopaEl) countRopaEl.textContent = `(${clothingCount})`;
    if (countPerfumesEl) countPerfumesEl.textContent = `(${perfumesCount})`;
  }

  function setCategoryFilter(categorySlug) {
    state.activeCategory = categorySlug;
    document.querySelectorAll(".cat-filter-btn").forEach(btn => {
      const slug = btn.getAttribute("data-category");
      if (slug === categorySlug) {
        btn.classList.add("bg-black", "text-white");
        btn.classList.remove("bg-neutral-100", "text-neutral-700");
      } else {
        btn.classList.remove("bg-black", "text-white");
        btn.classList.add("bg-neutral-100", "text-neutral-700");
      }
    });

    const headingEl = document.getElementById("catalog-section-title");
    const subtitleEl = document.getElementById("catalog-section-subtitle");
    if (headingEl && subtitleEl) {
      if (categorySlug === "zapatos") {
        headingEl.textContent = "ZAPATOS & SNEAKERS";
        subtitleEl.textContent = "Íconos retro, zapatillas de running ZoomX y clásicos de las canchas";
      } else if (categorySlug === "ropa") {
        headingEl.textContent = "ROPA & STREETWEAR";
        subtitleEl.textContent = "Tecnología Tech Fleece, casacas Storm-FIT y prendas esenciales";
      } else if (categorySlug === "perfumes") {
        headingEl.textContent = "PERFUMES & FRAGANCIAS";
        subtitleEl.textContent = "Esencias de alta concentración, notas amaderadas, cítricas y acuáticas";
      } else {
        headingEl.textContent = "LO NUEVO & DESTACADOS";
        subtitleEl.textContent = "Colección integral: Calzado, prendas técnicas y fragancias exclusivas";
      }
    }

    renderProducts();
  }

  // ==========================================================
  // 5. RENDER DEL CATÁLOGO
  // ==========================================================
  function buildProductCardHTML(prod) {
    const isFav = state.wishlist.includes(prod.id);
    const selectedSize = state.selectedSizes[prod.id] || prod.sizes[0];
    const discountPct = prod.originalPrice
      ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)
      : 0;

    return `
      <article 
        class="product-card group relative flex flex-col justify-between bg-white border border-neutral-100 rounded-xl p-3 sm:p-4 hover:shadow-xl hover:border-neutral-300 transition-all cursor-pointer" 
        data-id="${prod.id}"
        onclick="goToProduct('${prod.id}')"
      >
        <div>
          <div class="product-card-img-wrapper relative aspect-square w-full rounded-lg overflow-hidden">
            
            <div class="absolute top-3 left-3 z-10 flex flex-col gap-1.5 items-start">
              ${prod.badge ? `
                <span class="text-[10px] sm:text-xs font-black px-2.5 py-1 rounded tracking-wider uppercase ${prod.badgeColor}">
                  ${prod.badge}
                </span>
              ` : ""}
              <span class="text-[9px] font-bold bg-white/90 text-neutral-800 px-2 py-0.5 rounded shadow-sm uppercase tracking-wider backdrop-blur-sm">
                ${prod.gender}
              </span>
            </div>

            <button 
              type="button"
              class="wishlist-btn absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/95 hover:bg-white shadow-md flex items-center justify-center transition-transform active:scale-90"
              onclick="event.stopPropagation(); toggleWishlist('${prod.id}')"
              aria-label="Guardar en favoritos"
            >
              <i data-lucide="heart" class="w-4 h-4 ${isFav ? 'fill-red-600 text-red-600' : 'text-neutral-700'}"></i>
            </button>

            <img 
              src="${prod.image}" 
              alt="${prod.name}" 
              class="primary-img absolute inset-0 w-full h-full object-cover object-center" 
              loading="lazy" 
            />
            <img 
              src="${prod.hoverImage}" 
              alt="${prod.name} ángulo alternativo" 
              class="hover-img absolute inset-0 w-full h-full object-cover object-center" 
              loading="lazy" 
            />

            <div class="absolute inset-x-3 bottom-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex gap-2">
              <button 
                type="button"
                onclick="event.stopPropagation(); goToProduct('${prod.id}')"
                class="flex-1 bg-white/95 hover:bg-white text-black text-[11px] font-extrabold py-2.5 rounded-full shadow-xl transition-transform active:scale-95 flex items-center justify-center gap-1 uppercase tracking-wider"
              >
                <i data-lucide="arrow-up-right" class="w-3.5 h-3.5"></i>
                Ver Producto
              </button>
              <button 
                type="button"
                onclick="event.stopPropagation(); quickAddToCart('${prod.id}')"
                class="flex-1 bg-black hover:bg-neutral-800 text-white text-[11px] font-extrabold py-2.5 rounded-full shadow-xl transition-transform active:scale-95 flex items-center justify-center gap-1 uppercase tracking-wider"
              >
                <i data-lucide="shopping-bag" class="w-3.5 h-3.5"></i>
                Añadir
              </button>
            </div>
          </div>

          <div class="mt-3.5 flex flex-col">
            <div class="flex items-center justify-between text-xs text-neutral-500 mb-1">
              <span class="font-extrabold text-neutral-900 uppercase tracking-wider text-[10px]">${prod.subCategory}</span>
              <span class="flex items-center gap-1 text-[11px] text-neutral-700 font-bold">
                <i data-lucide="star" class="w-3 h-3 fill-amber-400 text-amber-400"></i> ${prod.rating} (${prod.reviewsCount})
              </span>
            </div>

            <h3 class="font-heading font-black text-sm sm:text-base text-neutral-900 group-hover:text-neutral-600 transition-colors line-clamp-1">
              ${prod.name}
            </h3>

            <p class="text-xs text-neutral-500 line-clamp-1 mt-0.5 font-normal">${prod.subtitle}</p>

            <div class="mt-2.5 flex items-center justify-between gap-2 pt-2 border-t border-neutral-100">
              <div class="flex items-center gap-1.5" title="Colores disponibles">
                ${prod.colors.map(c => `
                  <span 
                    class="w-3.5 h-3.5 rounded-full border border-neutral-300 shadow-xs inline-block" 
                    style="background-color: ${c.hex};"
                    title="${c.name}"
                  ></span>
                `).join("")}
              </div>

              <div class="text-[11px] text-neutral-600 font-semibold bg-neutral-100 px-2 py-0.5 rounded">
                ${selectedSize}
              </div>
            </div>
          </div>
        </div>

        <div class="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between gap-2">
          <div class="flex items-baseline gap-2 flex-wrap">
            <span class="font-heading font-black text-base sm:text-lg text-neutral-900">
              S/ ${prod.price.toFixed(2)}
            </span>
            ${prod.originalPrice ? `
              <span class="text-xs text-neutral-400 line-through">
                S/ ${prod.originalPrice.toFixed(2)}
              </span>
            ` : ""}
            ${discountPct > 0 ? `
              <span class="text-[10px] font-black text-green-700 bg-green-50 px-1.5 py-0.5 rounded">-${discountPct}%</span>
            ` : ""}
          </div>

          <div class="flex items-center gap-1.5">
            <a 
              href="product.html?id=${encodeURIComponent(prod.id)}"
              onclick="event.stopPropagation()"
              class="text-[11px] font-bold text-neutral-700 hover:text-black underline underline-offset-2 px-1.5 py-1"
            >
              Ver detalles
            </a>
            <button 
              type="button"
              onclick="event.stopPropagation(); quickAddToCart('${prod.id}')"
              class="sm:hidden w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shadow-md active:scale-90 flex-shrink-0"
              aria-label="Añadir al carrito"
            >
              <i data-lucide="plus" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function renderProducts() {
    const grid = document.getElementById("products-grid");
    const productCounter = document.getElementById("visible-products-count");
    if (!grid) return;

    let filtered = [...PRODUCTS];
    if (state.activeCategory !== "all") {
      filtered = filtered.filter(p => p.categorySlug === state.activeCategory);
    }

    if (state.sortBy === "price-low") {
      filtered.sort((a, b) => a.price - b.price);
    } else if (state.sortBy === "price-high") {
      filtered.sort((a, b) => b.price - a.price);
    } else if (state.sortBy === "rating") {
      filtered.sort((a, b) => b.rating - a.rating);
    }

    if (productCounter) {
      productCounter.textContent = `Mostrando ${filtered.length} productos`;
    }

    grid.innerHTML = filtered.map(prod => buildProductCardHTML(prod)).join("");
    initIcons();
  }

  // ==========================================================
  // 6. PÁGINA COMPLETA DEL PRODUCTO (product.html)
  // ==========================================================
  function getSizeGuideHTML(categorySlug) {
    if (categorySlug === "zapatos") {
      return `
        <div class="grid grid-cols-4 gap-1.5 text-[11px] text-center">
          <div class="font-bold bg-neutral-200 py-1 rounded">US</div>
          <div class="font-bold bg-neutral-200 py-1 rounded">EUR / PE</div>
          <div class="font-bold bg-neutral-200 py-1 rounded">UK</div>
          <div class="font-bold bg-neutral-200 py-1 rounded">CM</div>
          <div class="py-1">7.5</div><div class="py-1">39</div><div class="py-1">6.5</div><div class="py-1">25.5 cm</div>
          <div class="py-1 bg-white">8.5</div><div class="py-1 bg-white">41</div><div class="py-1 bg-white">7.5</div><div class="py-1 bg-white">26.5 cm</div>
          <div class="py-1">9.5</div><div class="py-1">42.5</div><div class="py-1">8.5</div><div class="py-1">27.5 cm</div>
          <div class="py-1 bg-white">10.5</div><div class="py-1 bg-white">43.5</div><div class="py-1 bg-white">9.5</div><div class="py-1 bg-white">28.5 cm</div>
        </div>
      `;
    }
    if (categorySlug === "ropa") {
      return `
        <div class="grid grid-cols-4 gap-1.5 text-[11px] text-center">
          <div class="font-bold bg-neutral-200 py-1 rounded">Talla</div>
          <div class="font-bold bg-neutral-200 py-1 rounded">Pecho (cm)</div>
          <div class="font-bold bg-neutral-200 py-1 rounded">Cintura (cm)</div>
          <div class="font-bold bg-neutral-200 py-1 rounded">Cadera (cm)</div>
          <div class="py-1">S</div><div class="py-1">88-96</div><div class="py-1">73-81</div><div class="py-1">88-96</div>
          <div class="py-1 bg-white">M</div><div class="py-1 bg-white">96-104</div><div class="py-1 bg-white">81-89</div><div class="py-1 bg-white">96-104</div>
          <div class="py-1">L</div><div class="py-1">104-112</div><div class="py-1">89-97</div><div class="py-1">104-112</div>
          <div class="py-1 bg-white">XL</div><div class="py-1 bg-white">112-124</div><div class="py-1 bg-white">97-109</div><div class="py-1 bg-white">112-120</div>
        </div>
      `;
    }
    return `
      <div class="text-[11px] text-neutral-600 space-y-1">
        <p><strong>50 ml:</strong> Formato compacto ideal para viaje (~650 atomizaciones / 4-6 meses de uso diario).</p>
        <p><strong>100 ml:</strong> Formato estándar de colección (~1,300 atomizaciones / 10-12 meses de uso diario).</p>
      </div>
    `;
  }

  function initProductDetailPage() {
    const container = document.getElementById("product-detail-container");
    const breadcrumbEl = document.getElementById("product-breadcrumb");
    const relatedGrid = document.getElementById("related-products-grid");
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const requestedId = params.get("id");
    const prod = PRODUCTS.find(p => p.id === requestedId) || PRODUCTS[0];

    state.detailProductId = prod.id;
    state.detailQty = 1;

    document.title = `${prod.name} | Jeydixon Perú Oficial`;

    if (breadcrumbEl) {
      breadcrumbEl.innerHTML = `
        <a href="index.html" class="hover:text-black transition">Inicio</a>
        <i data-lucide="chevron-right" class="w-3.5 h-3.5 text-neutral-400"></i>
        <a href="index.html?cat=${prod.categorySlug}#seccion-catalogo" class="hover:text-black transition">${prod.category}</a>
        <i data-lucide="chevron-right" class="w-3.5 h-3.5 text-neutral-400"></i>
        <span class="text-black font-bold truncate max-w-[200px] sm:max-w-xs">${prod.name}</span>
      `;
    }

    const isFav = state.wishlist.includes(prod.id);
    const activeSize = state.selectedSizes[prod.id] || prod.sizes[0];
    const activeColor = state.selectedColors[prod.id] || prod.colors[0];
    const discountPct = prod.originalPrice
      ? Math.round(((prod.originalPrice - prod.price) / prod.originalPrice) * 100)
      : 0;
    const specsEntries = Object.entries(prod.specs || {});

    container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 xl:gap-12 items-start">
        <div class="lg:col-span-7 flex flex-col gap-4">
          <div class="relative aspect-square sm:aspect-[4/3] w-full rounded-3xl overflow-hidden bg-neutral-100 border border-neutral-200 shadow-sm">
            ${prod.badge ? `
              <span class="absolute top-5 left-5 z-10 text-xs font-black px-3.5 py-1.5 rounded-md uppercase tracking-wider shadow-sm ${prod.badgeColor}">
                ${prod.badge}
              </span>
            ` : ""}
            ${discountPct > 0 ? `
              <span class="absolute top-5 right-5 z-10 text-xs font-black px-3 py-1.5 rounded-md bg-green-600 text-white shadow-sm">
                -${discountPct}% OFF
              </span>
            ` : ""}
            <img id="pd-main-img" src="${prod.image}" alt="${prod.name}" class="w-full h-full object-cover object-center" />
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button 
              type="button"
              onclick="switchDetailImage(0, this)" 
              class="pd-thumb-btn aspect-square rounded-2xl overflow-hidden border-2 border-black focus:outline-none transition-all bg-neutral-100"
            >
              <img src="${prod.image}" alt="${prod.name} vista 1" class="w-full h-full object-cover" />
            </button>
            <button 
              type="button"
              onclick="switchDetailImage(1, this)" 
              class="pd-thumb-btn aspect-square rounded-2xl overflow-hidden border-2 border-transparent hover:border-neutral-400 focus:outline-none transition-all bg-neutral-100"
            >
              <img src="${prod.hoverImage}" alt="${prod.name} vista 2" class="w-full h-full object-cover" />
            </button>
          </div>
        </div>

        <div class="lg:col-span-5 flex flex-col">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="font-extrabold uppercase tracking-widest text-xs text-neutral-800">${prod.brand} · ${prod.gender}</span>
            <div class="flex items-center gap-2">
              <span class="font-mono text-[11px] bg-neutral-100 px-2.5 py-1 rounded font-bold text-neutral-700">SKU: ${prod.sku || prod.id.toUpperCase()}</span>
              <span class="inline-flex items-center gap-1 text-[11px] font-bold text-green-700 bg-green-50 px-2.5 py-1 rounded-full">
                <span class="w-1.5 h-1.5 rounded-full bg-green-600"></span>
                ${prod.stock || 15} disp.
              </span>
            </div>
          </div>

          <h1 class="font-heading font-black text-3xl sm:text-4xl text-neutral-900 leading-tight">
            ${prod.name}
          </h1>
          <p class="text-sm sm:text-base font-medium text-neutral-600 mt-1.5">${prod.subtitle}</p>

          <div class="mt-3 flex items-center gap-2">
            <span class="inline-flex items-center gap-1 text-xs font-bold text-neutral-800 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
              <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i> ${prod.rating} · ${prod.reviewsCount} reseñas verificadas
            </span>
          </div>

          <div class="mt-6 p-4 bg-neutral-50 rounded-2xl border border-neutral-200">
            <div class="flex items-baseline gap-3 flex-wrap">
              <span class="font-heading font-black text-3xl sm:text-4xl text-neutral-900">S/ ${prod.price.toFixed(2)}</span>
              ${prod.originalPrice ? `<span class="text-base text-neutral-400 line-through">S/ ${prod.originalPrice.toFixed(2)}</span>` : ""}
              <span class="text-[11px] bg-white border border-neutral-200 text-neutral-800 font-bold px-2.5 py-0.5 rounded">IGV incluido</span>
            </div>
            <p class="text-xs text-neutral-600 mt-1.5">
              Págalo en <strong>3 cuotas sin intereses</strong> de S/ ${(prod.price / 3).toFixed(2)} con BBVA, BCP, Interbank o Diners.
            </p>
          </div>

          <div class="mt-6">
            <div class="flex items-center justify-between mb-2.5">
              <span class="text-xs font-extrabold uppercase tracking-wider text-neutral-900">
                ${prod.categorySlug === "perfumes" ? "Presentación / Volumen:" : "Selecciona tu Talla:"}
                <strong id="pd-selected-size-label" class="text-black ml-1">${activeSize}</strong>
              </span>
              <button type="button" onclick="toggleDetailSizeGuide()" class="text-xs text-neutral-600 underline hover:text-black font-semibold flex items-center gap-1">
                <i data-lucide="ruler" class="w-3.5 h-3.5"></i>
                Guía de medidas
              </button>
            </div>

            <div class="grid grid-cols-3 sm:grid-cols-4 gap-2">
              ${prod.sizes.map((size, idx) => `
                <button 
                  type="button"
                  onclick="selectDetailSize('${prod.id}', ${idx}, this)" 
                  class="pd-size-btn border py-3 px-2 text-xs font-bold rounded-xl transition-all ${size === activeSize ? 'border-black bg-black text-white shadow-sm' : 'border-neutral-300 text-neutral-800 hover:border-black bg-white'}"
                >
                  ${size}
                </button>
              `).join("")}
            </div>

            <div id="pd-size-guide" class="hidden mt-3 p-3.5 bg-neutral-100 rounded-xl border border-neutral-200">
              ${getSizeGuideHTML(prod.categorySlug)}
            </div>
          </div>

          <div class="mt-6">
            <span class="text-xs font-extrabold uppercase tracking-wider text-neutral-900 block mb-2.5">
              Color / Edición: <strong id="pd-color-name" class="font-semibold text-neutral-700">${activeColor.name}</strong>
            </span>
            <div class="flex items-center gap-3">
              ${prod.colors.map((col, idx) => `
                <button 
                  type="button"
                  onclick="selectDetailColor('${prod.id}', ${idx}, this)"
                  class="pd-color-btn w-9 h-9 rounded-full border-2 p-0.5 transition-all ${col.name === activeColor.name ? 'border-black scale-110' : 'border-transparent hover:border-neutral-400'}"
                  title="${col.name}"
                >
                  <span class="w-full h-full rounded-full block border border-neutral-300" style="background-color: ${col.hex};"></span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="mt-7 pt-6 border-t border-neutral-200 space-y-3">
            <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div class="flex items-center justify-between border-2 border-neutral-200 rounded-full px-3 py-2 bg-neutral-50 sm:w-36">
                <button type="button" onclick="updateDetailQty(-1)" class="w-8 h-8 rounded-full hover:bg-neutral-200 flex items-center justify-center font-black text-base text-neutral-800">-</button>
                <span id="pd-qty-val" class="font-heading font-black text-sm text-neutral-900">1</span>
                <button type="button" onclick="updateDetailQty(1)" class="w-8 h-8 rounded-full hover:bg-neutral-200 flex items-center justify-center font-black text-base text-neutral-800">+</button>
              </div>

              <button 
                type="button"
                id="pd-add-btn"
                onclick="addDetailProductToCart()"
                class="flex-1 btn-jeydixon-black py-4 text-xs sm:text-sm uppercase tracking-wider font-extrabold shadow-xl flex items-center justify-center gap-2"
              >
                <i data-lucide="shopping-bag" class="w-4 h-4"></i>
                <span id="pd-add-btn-text">Añadir al Carrito · S/ ${prod.price.toFixed(2)}</span>
              </button>

              <button 
                type="button"
                onclick="toggleWishlist('${prod.id}')"
                class="w-12 h-12 rounded-full border border-neutral-300 flex items-center justify-center hover:bg-neutral-50 transition active:scale-95 self-center"
                title="Guardar en Favoritos"
              >
                <i id="pd-fav-icon" data-lucide="heart" class="w-5 h-5 ${isFav ? 'fill-red-600 text-red-600' : 'text-neutral-700'}"></i>
              </button>
            </div>

            <button 
              type="button"
              onclick="goBackToStore()"
              class="w-full btn-jeydixon-outline py-3 text-xs uppercase tracking-wider font-bold flex items-center justify-center gap-2"
            >
              <i data-lucide="arrow-left" class="w-4 h-4"></i>
              <span>Volver atrás y seguir viendo productos</span>
            </button>
          </div>

          <div class="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-neutral-700 bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
            <div class="flex items-start gap-2">
              <i data-lucide="truck" class="w-4 h-4 text-black flex-shrink-0 mt-0.5"></i>
              <span><strong>Envío gratis</strong> desde S/ 180 a Lima y todo el Perú.</span>
            </div>
            <div class="flex items-start gap-2">
              <i data-lucide="shield-check" class="w-4 h-4 text-green-700 flex-shrink-0 mt-0.5"></i>
              <span><strong>100% Original</strong> con garantía oficial Equinox SAC.</span>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-14 pt-12 border-t border-neutral-200 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div class="lg:col-span-7">
          <span class="text-xs font-bold text-neutral-500 uppercase tracking-widest block">Ficha Técnica Oficial</span>
          <h2 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-1 mb-5">ESPECIFICACIONES DEL PRODUCTO</h2>
          
          <div class="rounded-2xl border border-neutral-200 overflow-hidden divide-y divide-neutral-200 text-xs sm:text-sm shadow-xs">
            <div class="grid grid-cols-12 px-5 py-3.5 bg-neutral-900 text-white font-bold">
              <span class="col-span-5">Atributo</span>
              <span class="col-span-7">Detalle Técnico</span>
            </div>
            <div class="grid grid-cols-12 px-5 py-3.5 bg-neutral-50">
              <span class="col-span-5 font-bold text-neutral-600">Código SKU</span>
              <span class="col-span-7 font-mono font-bold text-neutral-900">${prod.sku || prod.id.toUpperCase()}</span>
            </div>
            <div class="grid grid-cols-12 px-5 py-3.5 bg-white">
              <span class="col-span-5 font-bold text-neutral-600">Marca / Línea</span>
              <span class="col-span-7 font-semibold text-neutral-900">${prod.brand} (${prod.subCategory})</span>
            </div>
            ${specsEntries.map(([key, val], i) => `
              <div class="grid grid-cols-12 px-5 py-3.5 ${i % 2 === 0 ? 'bg-neutral-50' : 'bg-white'}">
                <span class="col-span-5 font-bold text-neutral-600">${key}</span>
                <span class="col-span-7 font-semibold text-neutral-900">${val}</span>
              </div>
            `).join("")}
          </div>
        </div>

        <div class="lg:col-span-5 flex flex-col gap-6">
          <div class="bg-neutral-50 p-6 rounded-2xl border border-neutral-200">
            <h3 class="font-heading font-black text-lg text-neutral-900 uppercase tracking-tight mb-3">
              Descripción Detallada
            </h3>
            <p class="text-xs sm:text-sm text-neutral-700 leading-relaxed">
              ${prod.description}
            </p>
            <div class="mt-4 pt-4 border-t border-neutral-200">
              <h4 class="text-xs font-extrabold uppercase tracking-wider text-neutral-900 mb-2.5">Beneficios y Construcción</h4>
              <ul class="space-y-2 text-xs text-neutral-700">
                ${prod.highlights.map(h => `
                  <li class="flex items-start gap-2">
                    <i data-lucide="check-circle" class="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5"></i>
                    <span>${h}</span>
                  </li>
                `).join("")}
              </ul>
            </div>
          </div>

          <div class="bg-white p-6 rounded-2xl border border-neutral-200 space-y-3 text-xs text-neutral-700">
            <h3 class="font-heading font-black text-base text-neutral-900 uppercase tracking-tight">
              Envíos, Pagos y Devoluciones en Perú
            </h3>
            <div class="flex items-start gap-2.5">
              <i data-lucide="truck" class="w-4 h-4 text-black flex-shrink-0 mt-0.5"></i>
              <p><strong>Lima Metropolitana:</strong> Entrega express en 24-48h hábiles. Envío gratis en pedidos desde S/ 180.00.</p>
            </div>
            <div class="flex items-start gap-2.5">
              <i data-lucide="map-pin" class="w-4 h-4 text-black flex-shrink-0 mt-0.5"></i>
              <p><strong>Provincias:</strong> Despachos diarios vía Olva Courier y Shalom con código de seguimiento.</p>
            </div>
            <div class="flex items-start gap-2.5">
              <i data-lucide="rotate-ccw" class="w-4 h-4 text-black flex-shrink-0 mt-0.5"></i>
              <p><strong>Cambios sin costo:</strong> 30 días en tiendas de Jockey Plaza, Larcomar, Salaverry y San Isidro.</p>
            </div>
          </div>
        </div>
      </div>
    `;

    if (relatedGrid) {
      const sameCategory = PRODUCTS.filter(p => p.id !== prod.id && p.categorySlug === prod.categorySlug);
      const otherCategory = PRODUCTS.filter(p => p.id !== prod.id && p.categorySlug !== prod.categorySlug);
      const related = [...sameCategory, ...otherCategory].slice(0, 4);
      relatedGrid.innerHTML = related.map(p => buildProductCardHTML(p)).join("");
    }

    initIcons();
  }

  window.switchDetailImage = function(imgIdx, btnEl) {
    const prod = PRODUCTS.find(p => p.id === state.detailProductId);
    if (!prod) return;
    const mainImg = document.getElementById("pd-main-img");
    if (mainImg) {
      mainImg.src = imgIdx === 0 ? prod.image : prod.hoverImage;
    }
    document.querySelectorAll(".pd-thumb-btn").forEach(b => {
      b.classList.remove("border-black");
      b.classList.add("border-transparent");
    });
    btnEl.classList.remove("border-transparent");
    btnEl.classList.add("border-black");
  };

  window.toggleDetailSizeGuide = function() {
    const guide = document.getElementById("pd-size-guide");
    if (guide) guide.classList.toggle("hidden");
  };

  window.updateDetailQty = function(delta) {
    const prod = PRODUCTS.find(p => p.id === state.detailProductId);
    if (!prod) return;
    const maxStock = prod.stock || 20;
    state.detailQty = Math.min(maxStock, Math.max(1, state.detailQty + delta));

    const qtyEl = document.getElementById("pd-qty-val");
    const btnTextEl = document.getElementById("pd-add-btn-text");
    if (qtyEl) qtyEl.textContent = state.detailQty;
    if (btnTextEl) {
      const total = (prod.price * state.detailQty).toFixed(2);
      btnTextEl.textContent = `Añadir al Carrito · S/ ${total}`;
    }
  };

  window.selectDetailSize = function(productId, sizeIdx, btnEl) {
    const prod = PRODUCTS.find(p => p.id === productId);
    if (!prod || !prod.sizes[sizeIdx]) return;
    const size = prod.sizes[sizeIdx];

    state.selectedSizes[productId] = size;
    const sizeLabel = document.getElementById("pd-selected-size-label");
    if (sizeLabel) sizeLabel.textContent = size;

    document.querySelectorAll(".pd-size-btn").forEach(b => {
      b.classList.remove("border-black", "bg-black", "text-white", "shadow-sm");
      b.classList.add("border-neutral-300", "text-neutral-800", "bg-white");
    });
    btnEl.classList.remove("border-neutral-300", "text-neutral-800", "bg-white");
    btnEl.classList.add("border-black", "bg-black", "text-white", "shadow-sm");
  };

  window.selectDetailColor = function(productId, colorIdx, btnEl) {
    const prod = PRODUCTS.find(p => p.id === productId);
    if (!prod || !prod.colors[colorIdx]) return;
    const colorObj = prod.colors[colorIdx];

    state.selectedColors[productId] = colorObj;
    const colorLabel = document.getElementById("pd-color-name");
    if (colorLabel) colorLabel.textContent = colorObj.name;

    document.querySelectorAll(".pd-color-btn").forEach(b => {
      b.classList.remove("border-black", "scale-110");
      b.classList.add("border-transparent");
    });
    btnEl.classList.remove("border-transparent");
    btnEl.classList.add("border-black", "scale-110");
  };

  window.addDetailProductToCart = function() {
    const prod = PRODUCTS.find(p => p.id === state.detailProductId);
    if (!prod) return;
    const chosenSize = state.selectedSizes[prod.id] || prod.sizes[0];
    const chosenColor = state.selectedColors[prod.id]
      ? state.selectedColors[prod.id].name
      : prod.colors[0].name;

    quickAddToCart(prod.id, state.detailQty, chosenSize, chosenColor);
  };

  // ==========================================================
  // 7. CARRITO DE COMPRAS Y SINCRONIZACIÓN CON SUPABASE
  // ==========================================================
  function openCart() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    if (!drawer || !backdrop) return;

    backdrop.classList.remove("hidden");
    setTimeout(() => {
      backdrop.classList.remove("opacity-0");
      drawer.classList.remove("translate-x-full");
    }, 10);
  }
  window.openCart = openCart;

  function closeCart() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    if (!drawer || !backdrop) return;

    drawer.classList.add("translate-x-full");
    backdrop.classList.add("opacity-0");
    setTimeout(() => {
      backdrop.classList.add("hidden");
    }, 300);
  }
  window.closeCart = closeCart;

  function initCart() {
    updateCartUI();

    const openCartBtn = document.getElementById("open-cart-btn");
    const openCartMobileBtn = document.getElementById("open-cart-mobile-btn");
    const closeCartBtn = document.getElementById("close-cart-btn");
    const cartOverlay = document.getElementById("cart-overlay");
    const applyCouponBtn = document.getElementById("apply-coupon-btn");

    if (openCartBtn) openCartBtn.addEventListener("click", openCart);
    if (openCartMobileBtn) openCartMobileBtn.addEventListener("click", openCart);
    if (closeCartBtn) closeCartBtn.addEventListener("click", closeCart);
    if (cartOverlay) cartOverlay.addEventListener("click", closeCart);

    if (applyCouponBtn) {
      applyCouponBtn.addEventListener("click", applyCoupon);
    }
  }

  async function syncCartItemToSupabase(item) {
    if (!sb || !state.user || !state.schemaReady) return;
    const { error } = await sb.from("cart_items").upsert({
      user_id: state.user.id,
      item_key: item.key,
      product_id: item.id,
      product_name: item.name,
      brand: item.brand || "",
      category: item.category || "",
      price: item.price,
      image: item.image || "",
      size: item.size,
      color: item.color || "",
      quantity: item.quantity,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id,item_key" });

    if (error) handleSupabaseTableError(error);
  }

  async function deleteCartItemFromSupabase(itemKey) {
    if (!sb || !state.user || !state.schemaReady) return;
    const { error } = await sb
      .from("cart_items")
      .delete()
      .eq("user_id", state.user.id)
      .eq("item_key", itemKey);

    if (error) handleSupabaseTableError(error);
  }

  async function clearCartInSupabase() {
    if (!sb || !state.user || !state.schemaReady) return;
    const { error } = await sb
      .from("cart_items")
      .delete()
      .eq("user_id", state.user.id);

    if (error) handleSupabaseTableError(error);
  }

  window.quickAddToCart = function(productId, qty = 1, size = null, color = null) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    const chosenSize = size || state.selectedSizes[productId] || product.sizes[0];
    const chosenColor = color || (state.selectedColors[productId] ? state.selectedColors[productId].name : product.colors[0].name);
    const validQty = Math.max(1, parseInt(qty, 10) || 1);

    const cartItemKey = `${productId}-${chosenSize}-${chosenColor}`;
    const existingIndex = state.cart.findIndex(item => item.key === cartItemKey);

    let updatedItem;
    if (existingIndex > -1) {
      state.cart[existingIndex].quantity += validQty;
      updatedItem = state.cart[existingIndex];
    } else {
      updatedItem = {
        key: cartItemKey,
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        price: product.price,
        image: product.image,
        size: chosenSize,
        color: chosenColor,
        quantity: validQty
      };
      state.cart.push(updatedItem);
    }

    saveCart();
    updateCartUI();
    syncCartItemToSupabase(updatedItem);
    showToast(`¡Añadido! ${validQty}× ${product.name} (${chosenSize}) a tu bolsa.`);
    openCart();
  };

  window.updateCartQuantity = function(cartItemKey, delta) {
    const itemIndex = state.cart.findIndex(i => i.key === cartItemKey);
    if (itemIndex > -1) {
      state.cart[itemIndex].quantity += delta;
      if (state.cart[itemIndex].quantity <= 0) {
        state.cart.splice(itemIndex, 1);
        deleteCartItemFromSupabase(cartItemKey);
      } else {
        syncCartItemToSupabase(state.cart[itemIndex]);
      }
      saveCart();
      updateCartUI();
    }
  };

  window.removeFromCart = function(cartItemKey) {
    state.cart = state.cart.filter(item => item.key !== cartItemKey);
    saveCart();
    updateCartUI();
    deleteCartItemFromSupabase(cartItemKey);
    showToast("Producto eliminado de tu bolsa");
  };

  function saveCart() {
    localStorage.setItem("jeydixon_cart", JSON.stringify(state.cart));
  }

  function updateCartUI() {
    const cartCountEls = document.querySelectorAll(".cart-count-badge");
    const cartItemsContainer = document.getElementById("cart-items-container");
    const cartEmptyState = document.getElementById("cart-empty-state");
    const cartSubtotalEl = document.getElementById("cart-subtotal");
    const cartTotalEl = document.getElementById("cart-total");
    const cartDiscountRow = document.getElementById("cart-discount-row");
    const cartDiscountEl = document.getElementById("cart-discount-amount");
    const shippingBarProgress = document.getElementById("shipping-bar-progress");
    const shippingBarText = document.getElementById("shipping-bar-text");
    const shippingCostEl = document.getElementById("cart-shipping-cost");

    const totalItems = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCountEls.forEach(el => {
      el.textContent = totalItems;
      if (totalItems > 0) {
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    });

    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    let discount = 0;
    if (state.activeCoupon === "BIENVENIDO15") {
      discount = subtotal * 0.15;
    } else if (state.activeCoupon === "JEYDIXON100" || state.activeCoupon === "GLOW100") {
      if (subtotal >= 500) {
        discount = 100.00;
      }
    }
    state.discountAmount = discount;

    const isFreeShipping = subtotal >= state.freeShippingThreshold || subtotal === 0;
    const diff = state.freeShippingThreshold - subtotal;
    const progressPercent = Math.min(100, Math.max(0, (subtotal / state.freeShippingThreshold) * 100));

    if (shippingBarProgress && shippingBarText) {
      shippingBarProgress.style.width = `${progressPercent}%`;
      if (subtotal === 0) {
        shippingBarText.innerHTML = `Envío GRATIS a todo el Perú en compras desde <strong>S/ ${state.freeShippingThreshold.toFixed(2)}</strong>`;
      } else if (isFreeShipping) {
        shippingBarText.innerHTML = `🎉 <strong>¡Felicidades!</strong> Calificas para <strong>ENVÍO GRATIS</strong> a todo el Perú`;
      } else {
        shippingBarText.innerHTML = `Agrega <strong>S/ ${diff.toFixed(2)}</strong> más para obtener <strong>ENVÍO GRATIS</strong>`;
      }
    }

    if (shippingCostEl) {
      if (subtotal === 0) {
        shippingCostEl.textContent = "S/ 0.00";
      } else if (isFreeShipping) {
        shippingCostEl.innerHTML = `<span class="text-green-600 font-bold uppercase text-xs">Gratis</span>`;
      } else {
        shippingCostEl.textContent = "S/ 15.00";
      }
    }

    const shippingFee = (subtotal > 0 && !isFreeShipping) ? 15.00 : 0.00;
    const grandTotal = Math.max(0, subtotal - discount + shippingFee);

    if (cartSubtotalEl) cartSubtotalEl.textContent = `S/ ${subtotal.toFixed(2)}`;
    if (cartTotalEl) cartTotalEl.textContent = `S/ ${grandTotal.toFixed(2)}`;

    if (cartDiscountRow && cartDiscountEl) {
      if (discount > 0) {
        cartDiscountRow.classList.remove("hidden");
        cartDiscountEl.textContent = `- S/ ${discount.toFixed(2)}`;
      } else {
        cartDiscountRow.classList.add("hidden");
      }
    }

    if (!cartItemsContainer || !cartEmptyState) return;

    if (state.cart.length === 0) {
      cartItemsContainer.classList.add("hidden");
      cartEmptyState.classList.remove("hidden");
    } else {
      cartItemsContainer.classList.remove("hidden");
      cartEmptyState.classList.add("hidden");

      cartItemsContainer.innerHTML = state.cart.map(item => `
        <div class="flex gap-4 py-4 border-b border-neutral-100 items-start">
          <img src="${item.image}" alt="${item.name}" class="w-20 h-20 object-cover rounded-lg bg-neutral-100 flex-shrink-0 cursor-pointer" onclick="goToProduct('${item.id}')" />
          <div class="flex-1 min-w-0">
            <span class="text-[10px] uppercase tracking-wider text-neutral-500 font-bold">${item.brand} · ${item.category}</span>
            <h4 class="font-heading font-black text-sm text-neutral-900 truncate cursor-pointer hover:underline" onclick="goToProduct('${item.id}')">${item.name}</h4>
            <div class="flex items-center gap-2 text-xs text-neutral-500 mt-1 flex-wrap">
              <span class="bg-neutral-100 px-2 py-0.5 rounded font-medium text-neutral-800">Talla: ${item.size}</span>
              ${item.color ? `<span class="truncate text-[11px] text-neutral-500">Color: ${item.color}</span>` : ""}
            </div>
            
            <div class="mt-2.5 flex items-center justify-between">
              <div class="flex items-center border border-neutral-200 rounded-full overflow-hidden bg-neutral-50">
                <button onclick="updateCartQuantity('${item.key}', -1)" class="w-7 h-7 flex items-center justify-center text-neutral-600 hover:bg-neutral-200 text-sm font-bold">-</button>
                <span class="w-8 text-center text-xs font-bold text-neutral-900">${item.quantity}</span>
                <button onclick="updateCartQuantity('${item.key}', 1)" class="w-7 h-7 flex items-center justify-center text-neutral-600 hover:bg-neutral-200 text-sm font-bold">+</button>
              </div>

              <div class="text-right">
                <span class="font-heading font-black text-sm text-neutral-900">S/ ${(item.price * item.quantity).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <button onclick="removeFromCart('${item.key}')" class="text-neutral-400 hover:text-neutral-800 p-1" title="Eliminar de la bolsa">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      `).join("");

      initIcons();
    }
  }

  function applyCoupon() {
    const couponInput = document.getElementById("coupon-input");
    const couponFeedback = document.getElementById("coupon-feedback");
    if (!couponInput || !couponFeedback) return;

    const code = couponInput.value.trim().toUpperCase();
    const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    if (code === "BIENVENIDO15") {
      state.activeCoupon = "BIENVENIDO15";
      couponFeedback.className = "text-xs text-green-600 mt-1.5 font-medium block";
      couponFeedback.textContent = "✓ ¡Cupón BIENVENIDO15 aplicado! 15% de descuento.";
      showToast("¡Cupón BIENVENIDO15 activado con 15% OFF!");
    } else if (code === "JEYDIXON100" || code === "GLOW100") {
      if (subtotal >= 500) {
        state.activeCoupon = code;
        couponFeedback.className = "text-xs text-green-600 mt-1.5 font-medium block";
        couponFeedback.textContent = `✓ ¡Cupón ${code} aplicado! S/ 100 de descuento.`;
        showToast(`¡Cupón ${code} activado con S/ 100 OFF!`);
      } else {
        couponFeedback.className = "text-xs text-red-500 mt-1.5 font-medium block";
        couponFeedback.textContent = `El cupón ${code} requiere una compra mínima de S/ 500 (Subtotal actual: S/ ${subtotal.toFixed(2)})`;
      }
    } else {
      couponFeedback.className = "text-xs text-red-500 mt-1.5 font-medium block";
      couponFeedback.textContent = "Cupón no válido o expirado.";
    }
    updateCartUI();
  }

  // ==========================================================
  // 8. FAVORITOS (Wishlist) + SUPABASE SYNC
  // ==========================================================
  function initWishlist() {
    updateWishlistUI();
    const headerWishlistBtn = document.getElementById("open-wishlist-btn");
    if (headerWishlistBtn) {
      headerWishlistBtn.addEventListener("click", () => {
        if (state.user) {
          openAccountModal("favorites");
          return;
        }
        if (state.wishlist.length === 0) {
          showToast("Aún no tienes favoritos guardados. Toca el corazón en cualquier producto.");
          return;
        }
        openAccountModal("login");
      });
    }
  }

  async function syncFavoriteToSupabase(productId, add) {
    if (!sb || !state.user || !state.schemaReady) return;
    if (add) {
      const { error } = await sb.from("favorites").upsert({
        user_id: state.user.id,
        product_id: productId
      }, { onConflict: "user_id,product_id", ignoreDuplicates: true });
      if (error) handleSupabaseTableError(error);
    } else {
      const { error } = await sb
        .from("favorites")
        .delete()
        .eq("user_id", state.user.id)
        .eq("product_id", productId);
      if (error) handleSupabaseTableError(error);
    }
  }

  window.toggleWishlist = function(productId) {
    const index = state.wishlist.indexOf(productId);
    const prod = PRODUCTS.find(p => p.id === productId);
    let added = false;

    if (index > -1) {
      state.wishlist.splice(index, 1);
      showToast(`Eliminado de tus favoritos: ${prod ? prod.name : ''}`);
    } else {
      state.wishlist.push(productId);
      added = true;
      showToast(`¡Guardado en tus favoritos! ${prod ? prod.name : ''}`);
    }

    localStorage.setItem("jeydixon_wishlist", JSON.stringify(state.wishlist));
    updateWishlistUI();
    renderProducts();
    syncFavoriteToSupabase(productId, added);

    const detailFavIcon = document.getElementById("pd-fav-icon");
    if (detailFavIcon && state.detailProductId === productId) {
      const nowFav = state.wishlist.includes(productId);
      detailFavIcon.classList.toggle("fill-red-600", nowFav);
      detailFavIcon.classList.toggle("text-red-600", nowFav);
      detailFavIcon.classList.toggle("text-neutral-700", !nowFav);
    }

    // Re-render favoritos dentro del modal de cuenta si está abierto
    const accountModal = document.getElementById("account-modal");
    if (accountModal && !accountModal.classList.contains("hidden") && state.user && state.accountTab === "favorites") {
      renderAccountModalContent();
    }
  };

  function updateWishlistUI() {
    const countEls = document.querySelectorAll(".wishlist-count-badge");
    countEls.forEach(el => {
      el.textContent = state.wishlist.length;
      if (state.wishlist.length > 0) {
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    });
  }

  // ==========================================================
  // 9. SUPABASE AUTH, PERFILES, HISTORIAL Y MODAL DE CUENTA
  // ==========================================================
  function handleSupabaseTableError(error) {
    if (!error) return;
    const msg = (error.message || "").toLowerCase();
    const code = error.code || "";
    if (code === "42P01" || code === "PGRST205" || msg.includes("does not exist") || msg.includes("schema cache")) {
      state.schemaReady = false;
    }
  }

  async function initSupabaseAuth() {
    if (!sb) return;

    try {
      const { data } = await sb.auth.getSession();
      if (data && data.session && data.session.user) {
        await handleSignedInUser(data.session.user);
      } else {
        updateHeaderAuthUI();
      }
    } catch (err) {
      console.error("Error restaurando sesión Supabase:", err);
      updateHeaderAuthUI();
    }

    sb.auth.onAuthStateChange(async (event, session) => {
      if (event === "PASSWORD_RECOVERY") {
        if (session && session.user) {
          await handleSignedInUser(session.user);
        }
        openAccountModal("security");
        showToast("Ingresa tu nueva contraseña para actualizarla.");
        return;
      }

      if (session && session.user) {
        if (!state.user || state.user.id !== session.user.id) {
          await handleSignedInUser(session.user);
        }
      } else {
        state.user = null;
        state.profile = null;
        state.orders = [];
        updateHeaderAuthUI();
      }
    });
  }

  async function handleSignedInUser(user) {
    state.user = user;
    state.schemaReady = true;
    const meta = user.user_metadata || {};

    // 1. Perfil en public.profiles
    try {
      const { data: existingProfile, error: profErr } = await sb
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      if (profErr) {
        handleSupabaseTableError(profErr);
      } else if (!existingProfile) {
        const newProfile = {
          id: user.id,
          email: user.email || "",
          full_name: meta.full_name || (user.email ? user.email.split("@")[0] : "Cliente Jeydixon"),
          phone: meta.phone || "",
          city: meta.city || "Lima"
        };
        const { data: insertedProf, error: insertErr } = await sb
          .from("profiles")
          .upsert(newProfile, { onConflict: "id" })
          .select()
          .single();
        if (insertErr) handleSupabaseTableError(insertErr);
        state.profile = insertedProf || newProfile;
      } else {
        state.profile = existingProfile;
      }
    } catch (e) {
      console.warn("Perfil pendiente de tabla:", e);
    }

    // 2. Sincronizar Favoritos locales -> nube y cargar nube -> estado
    if (state.schemaReady) {
      try {
        if (state.wishlist.length > 0) {
          const favRows = state.wishlist.map(pid => ({ user_id: user.id, product_id: pid }));
          const { error: favUpErr } = await sb
            .from("favorites")
            .upsert(favRows, { onConflict: "user_id,product_id", ignoreDuplicates: true });
          if (favUpErr) handleSupabaseTableError(favUpErr);
        }

        if (state.schemaReady) {
          const { data: cloudFavs, error: favLoadErr } = await sb
            .from("favorites")
            .select("product_id")
            .eq("user_id", user.id);

          if (favLoadErr) {
            handleSupabaseTableError(favLoadErr);
          } else if (cloudFavs) {
            state.wishlist = cloudFavs.map(f => f.product_id);
            localStorage.setItem("jeydixon_wishlist", JSON.stringify(state.wishlist));
            updateWishlistUI();
            renderProducts();
          }
        }
      } catch (e) {
        console.warn("Error sincronizando favoritos:", e);
      }
    }

    // 3. Sincronizar Carrito local -> nube y cargar carrito unificado
    if (state.schemaReady) {
      try {
        const { data: cloudCart, error: cartErr } = await sb
          .from("cart_items")
          .select("*")
          .eq("user_id", user.id);

        if (cartErr) {
          handleSupabaseTableError(cartErr);
        } else {
          const mergedMap = new Map();
          (cloudCart || []).forEach(row => {
            mergedMap.set(row.item_key, {
              key: row.item_key,
              id: row.product_id,
              name: row.product_name,
              brand: row.brand,
              category: row.category,
              price: Number(row.price),
              image: row.image,
              size: row.size,
              color: row.color,
              quantity: row.quantity
            });
          });

          // Fusionar carrito invitado si existía
          const localGuestCart = [...state.cart];
          for (const localItem of localGuestCart) {
            if (mergedMap.has(localItem.key)) {
              const existing = mergedMap.get(localItem.key);
              existing.quantity = Math.max(existing.quantity, localItem.quantity);
              await syncCartItemToSupabase(existing);
            } else {
              mergedMap.set(localItem.key, localItem);
              await syncCartItemToSupabase(localItem);
            }
          }

          state.cart = Array.from(mergedMap.values());
          saveCart();
          updateCartUI();
        }
      } catch (e) {
        console.warn("Error sincronizando carrito:", e);
      }
    }

    // 4. Cargar Historial de Compras
    await loadUserOrders();
    updateHeaderAuthUI();

    // Si estaba intentando hacer checkout, volver a abrir el carrito o continuar
    if (state.pendingCheckout) {
      state.pendingCheckout = false;
      closeAccountModal();
      openCart();
      showToast("¡Sesión iniciada! Ya puedes finalizar tu pedido y guardarlo en tu historial.");
    }
  }

  async function loadUserOrders() {
    if (!sb || !state.user || !state.schemaReady) return;
    try {
      const { data: ordersData, error: ordErr } = await sb
        .from("orders")
        .select("*")
        .eq("user_id", state.user.id)
        .order("created_at", { ascending: false });

      if (ordErr) {
        handleSupabaseTableError(ordErr);
        return;
      }

      const { data: itemsData, error: itemsErr } = await sb
        .from("order_items")
        .select("*")
        .eq("user_id", state.user.id);

      if (itemsErr) {
        handleSupabaseTableError(itemsErr);
        return;
      }

      const itemsByOrder = {};
      (itemsData || []).forEach(it => {
        if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
        itemsByOrder[it.order_id].push(it);
      });

      state.orders = (ordersData || []).map(ord => ({
        ...ord,
        items: itemsByOrder[ord.id] || []
      }));
    } catch (e) {
      console.warn("Error cargando pedidos:", e);
    }
  }

  function updateHeaderAuthUI() {
    const guestLinks = document.getElementById("header-guest-links");
    const userLinks = document.getElementById("header-user-links");
    const greetingEl = document.getElementById("header-user-greeting");
    const dotEl = document.getElementById("account-status-dot");

    if (state.user) {
      const displayName = (state.profile && state.profile.full_name)
        || (state.user.user_metadata && state.user.user_metadata.full_name)
        || (state.user.email ? state.user.email.split("@")[0] : "Mi Cuenta");

      if (guestLinks) guestLinks.classList.add("hidden");
      if (userLinks) {
        userLinks.classList.remove("hidden");
        userLinks.classList.add("flex");
      }
      if (greetingEl) greetingEl.textContent = `Hola, ${displayName}`;
      if (dotEl) dotEl.classList.remove("hidden");
    } else {
      if (guestLinks) guestLinks.classList.remove("hidden");
      if (userLinks) {
        userLinks.classList.add("hidden");
        userLinks.classList.remove("flex");
      }
      if (dotEl) dotEl.classList.add("hidden");
    }
  }

  function ensureAccountModal() {
    if (document.getElementById("account-modal")) return;
    const modalHTML = `
      <div id="account-modal" class="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm hidden items-center justify-center p-3 sm:p-5">
        <div id="account-modal-card" class="relative bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto">
          <button type="button" onclick="closeAccountModal()" class="sticky top-4 float-right mr-4 mt-4 z-30 w-10 h-10 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-700 transition" aria-label="Cerrar cuenta">
            <i data-lucide="x" class="w-5 h-5"></i>
          </button>
          <div id="account-modal-content" class="clear-both p-6 sm:p-8 pt-2"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", modalHTML);

    const modal = document.getElementById("account-modal");
    modal.addEventListener("click", (e) => {
      if (e.target === modal) closeAccountModal();
    });
  }

  window.openAccountModal = function(initialTab = null) {
    ensureAccountModal();
    const modal = document.getElementById("account-modal");
    if (!modal) return;

    if (state.user) {
      state.accountTab = initialTab && ["orders", "favorites", "profile", "security"].includes(initialTab)
        ? initialTab
        : "orders";
    } else {
      state.authTab = initialTab && ["login", "register", "reset"].includes(initialTab)
        ? initialTab
        : "login";
    }

    renderAccountModalContent();
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    document.body.style.overflow = "hidden";
    initIcons();
  };

  window.closeAccountModal = function() {
    const modal = document.getElementById("account-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    document.body.style.overflow = "auto";
  };

  window.switchAuthTab = function(tab) {
    state.authTab = tab;
    renderAccountModalContent();
    initIcons();
  };

  window.switchAccountTab = function(tab) {
    state.accountTab = tab;
    renderAccountModalContent();
    initIcons();
  };

  window.togglePasswordVisibility = function(inputId, btnEl) {
    const input = document.getElementById(inputId);
    if (!input) return;
    input.type = input.type === "password" ? "text" : "password";
    if (btnEl) {
      btnEl.textContent = input.type === "password" ? "Mostrar" : "Ocultar";
    }
  };

  function renderAccountModalContent() {
    const container = document.getElementById("account-modal-content");
    if (!container) return;

    if (!state.user) {
      container.innerHTML = `
        <div class="mb-6">
          <div class="flex items-center gap-2.5 mb-2">
            <div class="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white font-black text-xs">JX</div>
            <span class="font-heading font-black text-sm uppercase tracking-widest text-neutral-500">JEYDIXON CLUB · SUPABASE AUTH</span>
          </div>
          <h2 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900">
            ${state.authTab === "register" ? "CREA TU CUENTA OFICIAL" : state.authTab === "reset" ? "RECUPERA TU CONTRASEÑA" : "INICIA SESIÓN EN TU CUENTA"}
          </h2>
          <p class="text-xs text-neutral-500 mt-1">
            Guarda tus favoritos, mantén tu carrito sincronizado aunque cierres el navegador y revisa todo tu historial de compras.
          </p>
        </div>

        <div class="flex gap-2 border-b border-neutral-200 pb-3 mb-5">
          <button type="button" onclick="switchAuthTab('login')" class="px-4 py-2 rounded-full text-xs font-extrabold transition ${state.authTab === 'login' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
            Iniciar Sesión
          </button>
          <button type="button" onclick="switchAuthTab('register')" class="px-4 py-2 rounded-full text-xs font-extrabold transition ${state.authTab === 'register' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
            Crear Cuenta
          </button>
          <button type="button" onclick="switchAuthTab('reset')" class="px-4 py-2 rounded-full text-xs font-bold transition ${state.authTab === 'reset' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
            Olvidé mi clave
          </button>
        </div>

        <div id="auth-feedback" class="hidden mb-4 p-3 rounded-xl text-xs font-semibold"></div>

        ${state.authTab === "login" ? `
          <form id="login-form" onsubmit="submitLoginForm(event)" class="space-y-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Correo electrónico</label>
              <input id="login-email" type="email" required placeholder="tu@correo.com" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div>
              <div class="flex justify-between items-center mb-1">
                <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Contraseña</label>
                <button type="button" onclick="togglePasswordVisibility('login-password', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
              </div>
              <input id="login-password" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <button type="submit" id="login-submit-btn" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black shadow-lg">
              Entrar a Mi Cuenta
            </button>
          </form>
        ` : state.authTab === "register" ? `
          <form id="register-form" onsubmit="submitRegisterForm(event)" class="space-y-3.5">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Nombre completo</label>
              <input id="reg-name" type="text" required placeholder="Ej. Jeydixon Mujica" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Teléfono / WhatsApp</label>
                <input id="reg-phone" type="tel" placeholder="987 654 321" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Ciudad (Perú)</label>
                <input id="reg-city" type="text" value="Lima" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Correo electrónico</label>
              <input id="reg-email" type="email" required placeholder="tu@correo.com" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div class="flex justify-between items-center mb-1">
                  <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Contraseña (mín. 6)</label>
                  <button type="button" onclick="togglePasswordVisibility('reg-password', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
                </div>
                <input id="reg-password" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Confirmar contraseña</label>
                <input id="reg-password-confirm" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
              </div>
            </div>
            <p class="text-[11px] text-neutral-500 flex items-center gap-1.5">
              <i data-lucide="lock" class="w-3.5 h-3.5 text-green-700"></i>
              Tu contraseña se cifra y protege automáticamente mediante Supabase Auth.
            </p>
            <button type="submit" id="reg-submit-btn" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black shadow-lg">
              Crear Cuenta y Guardar Mi Carrito
            </button>
          </form>
        ` : `
          <form id="reset-form" onsubmit="submitResetForm(event)" class="space-y-4">
            <p class="text-xs text-neutral-600">Te enviaremos un enlace seguro a tu correo para restablecer tu contraseña.</p>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Correo electrónico registrado</label>
              <input id="reset-email" type="email" required placeholder="tu@correo.com" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <button type="submit" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black">
              Enviar Enlace de Recuperación
            </button>
          </form>
        `}
      `;
      return;
    }

    // VISTA DE USUARIO AUTENTICADO
    const displayName = (state.profile && state.profile.full_name)
      || (state.user.user_metadata && state.user.user_metadata.full_name)
      || state.user.email;
    const initials = (displayName || "JX").slice(0, 2).toUpperCase();

    const schemaWarning = !state.schemaReady ? `
      <div class="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-1">
        <p class="font-extrabold">Falta ejecutar el SQL de tablas en Supabase (solo 1 vez):</p>
        <p>Tu sesión ya funciona con Supabase Auth, pero aún no existen las tablas <code>profiles</code>, <code>favorites</code>, <code>cart_items</code> u <code>orders</code> en Postgres. Copia el archivo <code>supabase-schema.sql</code> y ejecútalo en el SQL Editor de tu proyecto.</p>
      </div>
    ` : "";

    const favProducts = state.wishlist
      .map(id => PRODUCTS.find(p => p.id === id))
      .filter(Boolean);

    container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-200 mb-5">
        <div class="flex items-center gap-3.5">
          <div class="w-12 h-12 rounded-2xl bg-black text-white font-heading font-black text-lg flex items-center justify-center shadow-md">
            ${initials}
          </div>
          <div>
            <div class="flex items-center gap-2">
              <h2 class="font-heading font-black text-xl text-neutral-900">${displayName}</h2>
              <span class="text-[10px] font-bold bg-green-100 text-green-800 px-2 py-0.5 rounded-full uppercase">Conectado</span>
            </div>
            <p class="text-xs text-neutral-500">${state.user.email}</p>
          </div>
        </div>

        <button type="button" onclick="logoutUser()" class="text-xs font-bold text-red-600 hover:text-red-700 border border-red-200 hover:bg-red-50 px-4 py-2 rounded-full transition flex items-center gap-1.5">
          <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
          Cerrar sesión
        </button>
      </div>

      ${schemaWarning}

      <div class="flex items-center gap-2 border-b border-neutral-200 pb-3 mb-5 overflow-x-auto hide-scrollbar">
        <button type="button" onclick="switchAccountTab('orders')" class="px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${state.accountTab === 'orders' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
          Mis Compras (${state.orders.length})
        </button>
        <button type="button" onclick="switchAccountTab('favorites')" class="px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${state.accountTab === 'favorites' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
          Favoritos (${favProducts.length})
        </button>
        <button type="button" onclick="switchAccountTab('profile')" class="px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${state.accountTab === 'profile' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
          Mi Perfil
        </button>
        <button type="button" onclick="switchAccountTab('security')" class="px-3.5 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition ${state.accountTab === 'security' ? 'bg-black text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'}">
          Contraseña
        </button>
      </div>

      <div id="account-feedback" class="hidden mb-4 p-3 rounded-xl text-xs font-semibold"></div>

      ${state.accountTab === "orders" ? `
        <div class="space-y-4">
          ${state.orders.length === 0 ? `
            <div class="py-10 text-center bg-neutral-50 rounded-2xl border border-neutral-200">
              <i data-lucide="package" class="w-10 h-10 text-neutral-400 mx-auto mb-3"></i>
              <h4 class="font-heading font-bold text-sm text-neutral-800">Aún no tienes compras registradas</h4>
              <p class="text-xs text-neutral-500 mt-1 mb-4">Cuando finalices un pedido desde tu bolsa, aparecerá aquí con todo su detalle.</p>
              <button type="button" onclick="closeAccountModal()" class="btn-jeydixon-black text-xs py-2.5 px-5">Explorar Tienda</button>
            </div>
          ` : state.orders.map(order => `
            <div class="rounded-2xl border border-neutral-200 overflow-hidden bg-white shadow-xs">
              <div class="bg-neutral-50 px-4 py-3 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span class="font-mono font-black text-neutral-900">${order.order_number}</span>
                  <span class="text-neutral-500 ml-2">${new Date(order.created_at).toLocaleString("es-PE")}</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="bg-green-100 text-green-800 font-bold px-2.5 py-0.5 rounded-full text-[11px]">${order.status}</span>
                  <span class="font-heading font-black text-sm text-neutral-900">S/ ${Number(order.total).toFixed(2)}</span>
                </div>
              </div>
              <div class="p-4 divide-y divide-neutral-100">
                ${(order.items || []).map(it => `
                  <div class="py-2.5 first:pt-0 last:pb-0 flex items-center gap-3">
                    <img src="${it.image}" alt="${it.product_name}" class="w-12 h-12 rounded-lg object-cover bg-neutral-100 cursor-pointer" onclick="goToProduct('${it.product_id}')" />
                    <div class="flex-1 min-w-0">
                      <h5 class="font-heading font-bold text-xs text-neutral-900 truncate cursor-pointer hover:underline" onclick="goToProduct('${it.product_id}')">${it.product_name}</h5>
                      <p class="text-[11px] text-neutral-500">Talla: ${it.size} · ${it.color} · Cant: ${it.quantity}</p>
                    </div>
                    <span class="font-bold text-xs text-neutral-900">S/ ${(Number(it.unit_price) * it.quantity).toFixed(2)}</span>
                  </div>
                `).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      ` : state.accountTab === "favorites" ? `
        <div class="space-y-3">
          ${favProducts.length === 0 ? `
            <div class="py-10 text-center bg-neutral-50 rounded-2xl border border-neutral-200">
              <i data-lucide="heart" class="w-10 h-10 text-neutral-400 mx-auto mb-3"></i>
              <h4 class="font-heading font-bold text-sm text-neutral-800">Tu lista de favoritos está vacía</h4>
              <p class="text-xs text-neutral-500 mt-1">Toca el corazón en cualquier producto y se guardará automáticamente en tu cuenta.</p>
            </div>
          ` : favProducts.map(prod => `
            <div class="flex items-center gap-4 p-3 rounded-2xl border border-neutral-200 hover:border-neutral-300 bg-white">
              <img src="${prod.image}" alt="${prod.name}" class="w-16 h-16 rounded-xl object-cover bg-neutral-100 cursor-pointer" onclick="goToProduct('${prod.id}')" />
              <div class="flex-1 min-w-0">
                <span class="text-[10px] font-bold uppercase text-neutral-500">${prod.brand} · ${prod.category}</span>
                <h4 class="font-heading font-black text-sm text-neutral-900 truncate cursor-pointer hover:underline" onclick="goToProduct('${prod.id}')">${prod.name}</h4>
                <span class="font-black text-xs text-neutral-900">S/ ${prod.price.toFixed(2)}</span>
              </div>
              <div class="flex items-center gap-2">
                <button type="button" onclick="quickAddToCart('${prod.id}'); closeAccountModal();" class="btn-jeydixon-black py-2 px-3.5 text-[11px]">Añadir</button>
                <button type="button" onclick="toggleWishlist('${prod.id}')" class="p-2 text-neutral-400 hover:text-red-600" title="Quitar">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      ` : state.accountTab === "profile" ? `
        <form onsubmit="submitProfileForm(event)" class="space-y-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Nombre completo</label>
            <input id="prof-name" type="text" required value="${(state.profile && state.profile.full_name) || ''}" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Teléfono / WhatsApp</label>
              <input id="prof-phone" type="tel" value="${(state.profile && state.profile.phone) || ''}" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Ciudad / Dirección de envío</label>
              <input id="prof-city" type="text" value="${(state.profile && state.profile.city) || 'Lima'}" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
          </div>
          <button type="submit" class="btn-jeydixon-black py-3 px-6 text-xs uppercase tracking-wider font-black">
            Guardar Datos del Perfil
          </button>
        </form>
      ` : `
        <form onsubmit="submitUpdatePasswordForm(event)" class="space-y-4">
          <p class="text-xs text-neutral-600">Actualiza tu contraseña de acceso. Por seguridad, Supabase la cifra antes de guardarla.</p>
          <div>
            <div class="flex justify-between items-center mb-1">
              <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Nueva contraseña (mín. 6 caracteres)</label>
              <button type="button" onclick="togglePasswordVisibility('sec-new-pass', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
            </div>
            <input id="sec-new-pass" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
          </div>
          <button type="submit" class="btn-jeydixon-black py-3 px-6 text-xs uppercase tracking-wider font-black">
            Actualizar Contraseña
          </button>
        </form>
      `}
    `;
  }

  function showAuthFeedback(msg, isError = false, boxId = "auth-feedback") {
    const box = document.getElementById(boxId);
    if (!box) return;
    box.className = isError
      ? "mb-4 p-3 rounded-xl text-xs font-semibold bg-red-50 text-red-700 border border-red-200 block"
      : "mb-4 p-3 rounded-xl text-xs font-semibold bg-green-50 text-green-800 border border-green-200 block";
    box.textContent = msg;
  }

  window.submitLoginForm = async function(e) {
    e.preventDefault();
    if (!sb) return;
    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    const btn = document.getElementById("login-submit-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Verificando..."; }

    const { data, error } = await sb.auth.signInWithPassword({ email, password });

    if (btn) { btn.disabled = false; btn.textContent = "Entrar a Mi Cuenta"; }

    if (error) {
      showAuthFeedback(
        error.message.includes("Email not confirmed")
          ? "Tu correo aún no está confirmado. Revisa tu bandeja de entrada (o desactiva 'Confirm email' en Supabase Auth)."
          : "Correo o contraseña incorrectos.",
        true
      );
      return;
    }

    if (data && data.user) {
      await handleSignedInUser(data.user);
      showToast("¡Bienvenido de vuelta! Tu carrito y favoritos fueron sincronizados.");
      renderAccountModalContent();
      initIcons();
    }
  };

  window.submitRegisterForm = async function(e) {
    e.preventDefault();
    if (!sb) return;

    const fullName = document.getElementById("reg-name").value.trim();
    const phone = document.getElementById("reg-phone").value.trim();
    const city = document.getElementById("reg-city").value.trim() || "Lima";
    const email = document.getElementById("reg-email").value.trim();
    const password = document.getElementById("reg-password").value;
    const confirm = document.getElementById("reg-password-confirm").value;

    if (password !== confirm) {
      showAuthFeedback("Las contraseñas no coinciden.", true);
      return;
    }

    const btn = document.getElementById("reg-submit-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Creando cuenta..."; }

    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName, phone, city },
        emailRedirectTo: new URL("index.html", window.location.href).href
      }
    });

    if (btn) { btn.disabled = false; btn.textContent = "Crear Cuenta y Guardar Mi Carrito"; }

    if (error) {
      showAuthFeedback(error.message || "No se pudo registrar la cuenta.", true);
      return;
    }

    if (data && data.session && data.user) {
      await handleSignedInUser(data.user);
      showToast("¡Cuenta creada! Tu sesión quedó guardada.");
      renderAccountModalContent();
      initIcons();
    } else {
      showAuthFeedback(
        "¡Cuenta registrada! Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.",
        false
      );
    }
  };

  window.submitResetForm = async function(e) {
    e.preventDefault();
    if (!sb) return;
    const email = document.getElementById("reset-email").value.trim();
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: new URL("index.html", window.location.href).href
    });
    if (error) {
      showAuthFeedback(error.message, true);
      return;
    }
    showAuthFeedback("Te enviamos un correo con el enlace para restablecer tu contraseña.", false);
  };

  window.submitProfileForm = async function(e) {
    e.preventDefault();
    if (!sb || !state.user) return;
    const fullName = document.getElementById("prof-name").value.trim();
    const phone = document.getElementById("prof-phone").value.trim();
    const city = document.getElementById("prof-city").value.trim() || "Lima";

    const { data, error } = await sb
      .from("profiles")
      .upsert({
        id: state.user.id,
        email: state.user.email,
        full_name: fullName,
        phone,
        city,
        updated_at: new Date().toISOString()
      }, { onConflict: "id" })
      .select()
      .single();

    if (error) {
      handleSupabaseTableError(error);
      showAuthFeedback("Error guardando perfil: " + error.message, true, "account-feedback");
      return;
    }

    state.profile = data;
    updateHeaderAuthUI();
    showAuthFeedback("✓ Datos de perfil actualizados en Supabase.", false, "account-feedback");
  };

  window.submitUpdatePasswordForm = async function(e) {
    e.preventDefault();
    if (!sb || !state.user) return;
    const newPassword = document.getElementById("sec-new-pass").value;

    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) {
      showAuthFeedback(error.message, true, "account-feedback");
      return;
    }
    document.getElementById("sec-new-pass").value = "";
    showAuthFeedback("✓ Contraseña actualizada correctamente.", false, "account-feedback");
  };

  window.logoutUser = async function() {
    if (sb) {
      await sb.auth.signOut();
    }
    state.user = null;
    state.profile = null;
    state.orders = [];
    updateHeaderAuthUI();
    closeAccountModal();
    showToast("Has cerrado sesión.");
  };

  // ==========================================================
  // 10. BÚSQUEDA INSTANTÁNEA CON MODAL
  // ==========================================================
  function closeSearch() {
    const searchModal = document.getElementById("search-modal");
    if (searchModal) {
      searchModal.classList.add("hidden");
      document.body.style.overflow = "auto";
    }
  }
  window.closeSearch = closeSearch;

  function initSearch() {
    const searchModal = document.getElementById("search-modal");
    const openSearchBtns = [
      document.getElementById("open-search-btn"),
      document.getElementById("open-search-mobile-btn"),
      document.getElementById("search-input-header")
    ];
    const closeSearchBtn = document.getElementById("close-search-btn");
    const searchInput = document.getElementById("modal-search-input");
    const searchResults = document.getElementById("search-results-container");

    openSearchBtns.forEach(btn => {
      if (btn) {
        btn.addEventListener("click", () => {
          if (searchModal) {
            searchModal.classList.remove("hidden");
            document.body.style.overflow = "hidden";
            setTimeout(() => {
              if (searchInput) searchInput.focus();
            }, 50);
          }
        });
      }
    });

    if (closeSearchBtn && searchModal) {
      closeSearchBtn.addEventListener("click", closeSearch);
      searchModal.addEventListener("click", (e) => {
        if (e.target === searchModal) closeSearch();
      });
    }

    if (searchInput && searchResults) {
      searchInput.addEventListener("input", (e) => {
        const query = e.target.value.toLowerCase().trim();
        if (!query) {
          searchResults.innerHTML = `
            <div class="py-8 text-center text-neutral-400 text-sm">
              Escribe el nombre de unas zapatillas, prenda o perfume (Air Jordan, Tech Fleece, Obsidian Black)...
            </div>
          `;
          return;
        }

        const matches = PRODUCTS.filter(p => 
          p.name.toLowerCase().includes(query) ||
          p.brand.toLowerCase().includes(query) ||
          p.category.toLowerCase().includes(query) ||
          p.subCategory.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query)
        );

        if (matches.length === 0) {
          searchResults.innerHTML = `
            <div class="py-8 text-center text-neutral-500">
              No encontramos resultados para "<strong>${query}</strong>". Intenta buscar "Jordan", "Air Force", "Tech Fleece", o "Obsidian".
            </div>
          `;
        } else {
          searchResults.innerHTML = matches.map(p => `
            <div class="flex items-center gap-4 p-3 hover:bg-neutral-50 rounded-lg cursor-pointer transition border border-transparent hover:border-neutral-200" onclick="closeSearch(); goToProduct('${p.id}')">
              <img src="${p.image}" alt="${p.name}" class="w-16 h-16 object-cover rounded-lg bg-neutral-100" />
              <div class="flex-1 min-w-0">
                <span class="text-[10px] uppercase font-bold text-neutral-500">${p.brand} · ${p.category}</span>
                <h4 class="font-heading font-black text-sm text-neutral-900 truncate">${p.name}</h4>
                <p class="text-xs text-neutral-500 truncate">${p.subtitle}</p>
                <span class="font-black text-sm text-neutral-900 mt-1 block">S/ ${p.price.toFixed(2)}</span>
              </div>
              <button onclick="event.stopPropagation(); quickAddToCart('${p.id}'); closeSearch();" class="btn-jeydixon-black py-1.5 px-3 text-xs uppercase font-bold">
                Añadir
              </button>
            </div>
          `).join("");
        }
      });
    }

    document.querySelectorAll(".search-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        if (searchInput) {
          searchInput.value = chip.textContent.trim();
          searchInput.dispatchEvent(new Event("input"));
        }
      });
    });
  }

  // ==========================================================
  // 11. MENÚ MÓVIL LATERAL Y TECLA ESCAPE
  // ==========================================================
  function initMobileMenu() {
    const mobileMenu = document.getElementById("mobile-menu");
    const openBtn = document.getElementById("open-mobile-menu-btn");
    const closeBtn = document.getElementById("close-mobile-menu-btn");
    const overlay = document.getElementById("mobile-menu-overlay");

    if (!mobileMenu) return;

    if (openBtn) {
      openBtn.addEventListener("click", () => {
        mobileMenu.classList.remove("-translate-x-full");
        if (overlay) overlay.classList.remove("hidden");
        document.body.style.overflow = "hidden";
      });
    }

    function closeMenu() {
      mobileMenu.classList.add("-translate-x-full");
      if (overlay) overlay.classList.add("hidden");
      document.body.style.overflow = "auto";
    }

    if (closeBtn) closeBtn.addEventListener("click", closeMenu);
    if (overlay) overlay.addEventListener("click", closeMenu);

    mobileMenu.querySelectorAll("a, button").forEach(link => {
      link.addEventListener("click", closeMenu);
    });
  }

  function initGlobalKeyHandlers() {
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeSearch();
        closeCart();
        closeAccountModal();
      }
    });
  }

  // ==========================================================
  // 12. CAMPAÑAS & BOTONES DE NAVEGACIÓN
  // ==========================================================
  function initCampaignNavigation() {
    document.querySelectorAll("[data-filter-trigger]").forEach(btn => {
      btn.addEventListener("click", () => {
        const cat = btn.getAttribute("data-filter-trigger");
        setCategoryFilter(cat);
        const section = document.getElementById("seccion-catalogo");
        if (section) {
          section.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }

  // ==========================================================
  // 13. TOASTS Y CHECKOUT CON SUPABASE
  // ==========================================================
  function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = "toast-slide bg-black text-white px-5 py-3 rounded-full text-xs font-bold shadow-2xl flex items-center gap-2 mb-2 pointer-events-auto border border-neutral-700 tracking-wide";
    toast.innerHTML = `
      <i data-lucide="check" class="w-4 h-4 text-green-400"></i>
      <span>${message}</span>
    `;

    container.appendChild(toast);
    initIcons();

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateX(-50px)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", async () => {
      if (state.cart.length === 0) {
        showToast("Tu bolsa de compras está vacía.");
        return;
      }

      // Exigir cuenta para guardar historial real en Supabase (conservando su carrito)
      if (!state.user) {
        state.pendingCheckout = true;
        closeCart();
        openAccountModal("login");
        showToast("Inicia sesión o crea tu cuenta para registrar tu compra en tu historial.");
        return;
      }

      const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const discount = state.discountAmount || 0;
      const shippingFee = subtotal >= state.freeShippingThreshold ? 0 : 15.00;
      const total = Math.max(0, subtotal - discount + shippingFee);
      const orderNumber = `JX-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const shippingCity = (state.profile && state.profile.city) || "Lima, Perú";

      checkoutBtn.disabled = true;
      checkoutBtn.textContent = "Registrando pedido...";

      try {
        if (sb && state.schemaReady) {
          const { data: createdOrder, error: orderErr } = await sb
            .from("orders")
            .insert({
              order_number: orderNumber,
              user_id: state.user.id,
              subtotal,
              discount,
              shipping: shippingFee,
              total,
              coupon_code: state.activeCoupon,
              status: "Confirmado",
              shipping_address: shippingCity
            })
            .select()
            .single();

          if (orderErr) {
            handleSupabaseTableError(orderErr);
            throw orderErr;
          }

          const orderItemsPayload = state.cart.map(item => ({
            order_id: createdOrder.id,
            user_id: state.user.id,
            product_id: item.id,
            product_name: item.name,
            brand: item.brand || "",
            size: item.size,
            color: item.color || "",
            unit_price: item.price,
            quantity: item.quantity,
            image: item.image || ""
          }));

          const { error: itemsErr } = await sb.from("order_items").insert(orderItemsPayload);
          if (itemsErr) {
            handleSupabaseTableError(itemsErr);
            throw itemsErr;
          }

          await clearCartInSupabase();
          await loadUserOrders();
        }

        state.cart = [];
        state.activeCoupon = null;
        state.discountAmount = 0;
        saveCart();
        updateCartUI();
        closeCart();
        showToast(`¡Pedido ${orderNumber} registrado en tu historial!`);
        openAccountModal("orders");
      } catch (err) {
        console.error("Error registrando pedido:", err);
        showToast("Falta ejecutar supabase-schema.sql en Supabase para guardar pedidos.");
        openAccountModal("orders");
      } finally {
        checkoutBtn.disabled = false;
        checkoutBtn.innerHTML = `<span>Tramitar Pedido Seguro</span><i data-lucide="lock" class="w-3.5 h-3.5"></i>`;
        initIcons();
      }
    });
  }
});
