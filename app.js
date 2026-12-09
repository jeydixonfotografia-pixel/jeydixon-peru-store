// Lógica de la Aplicación Oficial - Jeydixon Perú Store (Zapatos, Ropa & Perfumes)
document.addEventListener("DOMContentLoaded", () => {
  // Estado Global
  const state = {
    cart: JSON.parse(localStorage.getItem("jeydixon_cart") || "[]"),
    wishlist: JSON.parse(localStorage.getItem("jeydixon_wishlist") || "[]"),
    activeCategory: "all",
    sortBy: "featured",
    currentAnnouncementIdx: 0,
    announcementTimer: null,
    activeCoupon: null,
    discountAmount: 0,
    freeShippingThreshold: 180.00,
    selectedSizes: {}, // productId -> size
    selectedColors: {} // productId -> colorObj
  };

  // Inicializar productos con tallas por defecto
  PRODUCTS.forEach(p => {
    state.selectedSizes[p.id] = p.sizes[0];
    state.selectedColors[p.id] = p.colors[0];
  });

  // Inicializar Componentes
  initIcons();
  initAnnouncementBar();
  initQuickCategories();
  initSortAndFilters();
  renderProducts();
  initCart();
  initWishlist();
  initSearch();
  initMobileMenu();
  initCampaignNavigation();

  // 1. Iconos Lucide
  function initIcons() {
    if (window.lucide) {
      window.lucide.createIcons();
    }
  }

  // 2. Ticker de Anuncios Superior
  function initAnnouncementBar() {
    const textEl = document.getElementById("announcement-text");
    const prevBtn = document.getElementById("announcement-prev");
    const nextBtn = document.getElementById("announcement-next");

    if (!textEl) return;

    function updateAnnouncement(index) {
      state.currentAnnouncementIdx = (index + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length;
      textEl.classList.remove("ticker-anim");
      void textEl.offsetWidth; // trigger reflow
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

  // 3. Render de Categorías de Compra Rápida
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

  // 4. Filtros y Ordenamiento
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

  // 5. Render de Productos Organizados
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

    grid.innerHTML = filtered.map(prod => {
      const isFav = state.wishlist.includes(prod.id);
      const selectedSize = state.selectedSizes[prod.id] || prod.sizes[0];
      const selectedColor = state.selectedColors[prod.id] || prod.colors[0];

      return `
        <article class="product-card group relative flex flex-col justify-between bg-white border border-neutral-100 rounded-xl p-3 sm:p-4 hover:shadow-lg transition-all" data-id="${prod.id}">
          <div>
            <div class="product-card-img-wrapper relative aspect-square w-full rounded-lg overflow-hidden cursor-pointer" onclick="openProductQuickView('${prod.id}')">
              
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

              <div class="absolute inset-x-3 bottom-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:block">
                <button 
                  onclick="event.stopPropagation(); quickAddToCart('${prod.id}')"
                  class="w-full bg-black hover:bg-neutral-800 text-white text-xs font-bold py-2.5 rounded-full shadow-xl transition-transform active:scale-95 flex items-center justify-center gap-1.5 uppercase tracking-wider"
                >
                  <i data-lucide="shopping-bag" class="w-3.5 h-3.5"></i>
                  Añadir al Carrito
                </button>
              </div>
            </div>

            <div class="mt-3.5 flex flex-col cursor-pointer" onclick="openProductQuickView('${prod.id}')">
              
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

          <div class="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between">
            <div class="flex items-baseline gap-2">
              <span class="font-heading font-black text-base sm:text-lg text-neutral-900">
                S/ ${prod.price.toFixed(2)}
              </span>
              ${prod.originalPrice ? `
                <span class="text-xs text-neutral-400 line-through">
                  S/ ${prod.originalPrice.toFixed(2)}
                </span>
              ` : ""}
            </div>

            <button 
              onclick="event.stopPropagation(); quickAddToCart('${prod.id}')"
              class="sm:hidden w-8 h-8 rounded-full bg-black text-white flex items-center justify-center shadow-md active:scale-90"
              aria-label="Añadir al carrito"
            >
              <i data-lucide="plus" class="w-4 h-4"></i>
            </button>
          </div>
        </article>
      `;
    }).join("");

    initIcons();
  }

  // 6. Carrito de Compras (Slide-Out Drawer)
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

  window.openCart = function() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    if (!drawer || !backdrop) return;

    backdrop.classList.remove("hidden");
    setTimeout(() => {
      backdrop.classList.remove("opacity-0");
      drawer.classList.remove("translate-x-full");
    }, 10);
  };

  window.closeCart = function() {
    const drawer = document.getElementById("cart-drawer");
    const backdrop = document.getElementById("cart-backdrop");
    if (!drawer || !backdrop) return;

    drawer.classList.add("translate-x-full");
    backdrop.classList.add("opacity-0");
    setTimeout(() => {
      backdrop.classList.add("hidden");
    }, 300);
  };

  window.quickAddToCart = function(productId, qty = 1, size = null, color = null) {
    const product = PRODUCTS.find(p => p.id === productId);
    if (!product) return;

    const chosenSize = size || state.selectedSizes[productId] || product.sizes[0];
    const chosenColor = color || (state.selectedColors[productId] ? state.selectedColors[productId].name : product.colors[0].name);

    const cartItemKey = `${productId}-${chosenSize}-${chosenColor}`;
    const existingIndex = state.cart.findIndex(item => item.key === cartItemKey);

    if (existingIndex > -1) {
      state.cart[existingIndex].quantity += qty;
    } else {
      state.cart.push({
        key: cartItemKey,
        id: product.id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        price: product.price,
        image: product.image,
        size: chosenSize,
        color: chosenColor,
        quantity: qty
      });
    }

    saveCart();
    updateCartUI();
    showToast(`¡Añadido! ${product.name} (Talla: ${chosenSize}) a tu bolsa.`);
    openCart();
  };

  window.updateCartQuantity = function(cartItemKey, delta) {
    const itemIndex = state.cart.findIndex(i => i.key === cartItemKey);
    if (itemIndex > -1) {
      state.cart[itemIndex].quantity += delta;
      if (state.cart[itemIndex].quantity <= 0) {
        state.cart.splice(itemIndex, 1);
      }
      saveCart();
      updateCartUI();
    }
  };

  window.removeFromCart = function(cartItemKey) {
    state.cart = state.cart.filter(item => item.key !== cartItemKey);
    saveCart();
    updateCartUI();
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
          <img src="${item.image}" alt="${item.name}" class="w-20 h-20 object-cover rounded-lg bg-neutral-100 flex-shrink-0" />
          <div class="flex-1 min-w-0">
            <span class="text-[10px] uppercase tracking-wider text-neutral-500 font-bold">${item.brand} · ${item.category}</span>
            <h4 class="font-heading font-black text-sm text-neutral-900 truncate">${item.name}</h4>
            <div class="flex items-center gap-2 text-xs text-neutral-500 mt-1">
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

  // 7. Favoritos (Wishlist)
  function initWishlist() {
    updateWishlistUI();
  }

  window.toggleWishlist = function(productId) {
    const index = state.wishlist.indexOf(productId);
    const prod = PRODUCTS.find(p => p.id === productId);

    if (index > -1) {
      state.wishlist.splice(index, 1);
      showToast(`Eliminado de tus favoritos: ${prod ? prod.name : ''}`);
    } else {
      state.wishlist.push(productId);
      showToast(`¡Guardado en tus favoritos! ${prod ? prod.name : ''}`);
    }

    localStorage.setItem("jeydixon_wishlist", JSON.stringify(state.wishlist));
    updateWishlistUI();
    renderProducts();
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

  // 8. Modal de Vista Rápida con Selector de Tallas y Colores
  window.openProductQuickView = function(productId) {
    const prod = PRODUCTS.find(p => p.id === productId);
    if (!prod) return;

    const modal = document.getElementById("quickview-modal");
    const container = document.getElementById("quickview-content");
    if (!modal || !container) return;

    const isFav = state.wishlist.includes(prod.id);
    let activeSize = state.selectedSizes[prod.id] || prod.sizes[0];
    let activeColor = state.selectedColors[prod.id] || prod.colors[0];

    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-8 p-6 md:p-8">
        
        <!-- Galería de Fotos -->
        <div class="flex flex-col gap-4">
          <div class="relative aspect-square w-full rounded-xl overflow-hidden bg-neutral-100">
            ${prod.badge ? `
              <span class="absolute top-4 left-4 z-10 text-xs font-black px-3 py-1 rounded uppercase tracking-wider ${prod.badgeColor}">
                ${prod.badge}
              </span>
            ` : ""}
            <img id="qv-main-img" src="${prod.image}" alt="${prod.name}" class="w-full h-full object-cover" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <button onclick="document.getElementById('qv-main-img').src='${prod.image}'" class="aspect-square rounded-lg overflow-hidden border-2 border-black focus:outline-none">
              <img src="${prod.image}" alt="Vista 1" class="w-full h-full object-cover" />
            </button>
            <button onclick="document.getElementById('qv-main-img').src='${prod.hoverImage}'" class="aspect-square rounded-lg overflow-hidden border-2 border-transparent hover:border-neutral-400 focus:outline-none">
              <img src="${prod.hoverImage}" alt="Vista 2" class="w-full h-full object-cover" />
            </button>
          </div>
        </div>

        <!-- Información y Opciones de Compra -->
        <div class="flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between text-xs text-neutral-500 mb-1">
              <span class="font-extrabold uppercase tracking-widest text-neutral-800">${prod.brand} · ${prod.category}</span>
              <span class="flex items-center gap-1 font-bold text-neutral-800">
                <i data-lucide="star" class="w-3.5 h-3.5 fill-amber-400 text-amber-400"></i> ${prod.rating} · (${prod.reviewsCount} reseñas)
              </span>
            </div>
            
            <h2 class="font-heading font-black text-2xl md:text-3xl text-neutral-900 leading-tight">
              ${prod.name}
            </h2>
            <p class="text-sm font-medium text-neutral-600 mt-1">${prod.subtitle}</p>

            <div class="mt-4 flex items-baseline gap-3">
              <span class="font-heading font-black text-2xl text-neutral-900">S/ ${prod.price.toFixed(2)}</span>
              ${prod.originalPrice ? `<span class="text-sm text-neutral-400 line-through">S/ ${prod.originalPrice.toFixed(2)}</span>` : ""}
              <span class="text-xs bg-neutral-100 text-neutral-700 font-bold px-2 py-0.5 rounded">Precio Oficial Perú</span>
            </div>

            <p class="text-xs text-neutral-500 mt-1">O 3 cuotas sin intereses de S/ ${(prod.price / 3).toFixed(2)} con Diners, BBVA o BCP</p>

            <div class="mt-6 border-t border-neutral-200 pt-4">
              <div class="flex items-center justify-between mb-2">
                <span class="text-xs font-bold uppercase tracking-wider text-neutral-900">Selecciona tu Talla / Medida:</span>
                <span class="text-xs text-neutral-500 underline cursor-pointer hover:text-black">Guía de tallas</span>
              </div>

              <div class="grid grid-cols-3 sm:grid-cols-4 gap-2" id="qv-size-container">
                ${prod.sizes.map(size => `
                  <button 
                    onclick="selectModalSize('${prod.id}', '${size}', this)" 
                    class="qv-size-btn border py-2 text-xs font-bold rounded-lg transition-all ${size === activeSize ? 'border-black bg-black text-white' : 'border-neutral-300 text-neutral-800 hover:border-black'}"
                  >
                    ${size}
                  </button>
                `).join("")}
              </div>
            </div>

            <div class="mt-4">
              <span class="text-xs font-bold uppercase tracking-wider text-neutral-900 block mb-2">Color seleccionado: <strong id="qv-color-name" class="font-normal text-neutral-600">${activeColor.name}</strong></span>
              <div class="flex items-center gap-2">
                ${prod.colors.map(col => `
                  <button 
                    onclick="selectModalColor('${prod.id}', '${col.name}', '${col.hex}', this)"
                    class="w-7 h-7 rounded-full border-2 p-0.5 transition-all ${col.name === activeColor.name ? 'border-black scale-110' : 'border-transparent hover:border-neutral-400'}"
                    title="${col.name}"
                  >
                    <span class="w-full h-full rounded-full block border border-neutral-300" style="background-color: ${col.hex};"></span>
                  </button>
                `).join("")}
              </div>
            </div>

            <div class="mt-5 border-t border-neutral-200 pt-4">
              <p class="text-xs text-neutral-600 leading-relaxed mb-3">${prod.description}</p>
              
              <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-neutral-700">
                ${prod.highlights.map(h => `
                  <li class="flex items-center gap-2">
                    <i data-lucide="check" class="w-3.5 h-3.5 text-black flex-shrink-0"></i>
                    <span>${h}</span>
                  </li>
                `).join("")}
              </ul>
            </div>
          </div>

          <div class="mt-8 pt-4 border-t border-neutral-200">
            <div class="flex items-center gap-3">
              <button 
                id="qv-add-btn"
                onclick="quickAddToCart('${prod.id}', 1, state.selectedSizes['${prod.id}'], state.selectedColors['${prod.id}'] ? state.selectedColors['${prod.id}'].name : null); closeProductQuickView();"
                class="flex-1 btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-extrabold shadow-lg"
              >
                Añadir a la Bolsa · S/ ${prod.price.toFixed(2)}
              </button>
              <button 
                onclick="toggleWishlist('${prod.id}'); this.querySelector('i').classList.toggle('fill-red-600');"
                class="w-12 h-12 rounded-full border border-neutral-300 flex items-center justify-center hover:bg-neutral-50 transition active:scale-95"
                title="Favorito"
              >
                <i data-lucide="heart" class="w-5 h-5 ${isFav ? 'fill-red-600 text-red-600' : 'text-neutral-700'}"></i>
              </button>
            </div>
            <p class="text-center text-[11px] text-neutral-500 mt-2.5">
              <i data-lucide="shield-check" class="w-3.5 h-3.5 inline mr-1 text-green-700"></i>
              Garantía Oficial Jeydixon Perú · Cambios y Devoluciones sin costo en tiendas
            </p>
          </div>
        </div>

      </div>
    `;

    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    initIcons();
  };

  window.selectModalSize = function(productId, size, btnEl) {
    state.selectedSizes[productId] = size;
    document.querySelectorAll(".qv-size-btn").forEach(b => {
      b.classList.remove("border-black", "bg-black", "text-white");
      b.classList.add("border-neutral-300", "text-neutral-800");
    });
    btnEl.classList.remove("border-neutral-300", "text-neutral-800");
    btnEl.classList.add("border-black", "bg-black", "text-white");
    renderProducts();
  };

  window.selectModalColor = function(productId, colorName, colorHex, btnEl) {
    state.selectedColors[productId] = { name: colorName, hex: colorHex };
    const colorLabel = document.getElementById("qv-color-name");
    if (colorLabel) colorLabel.textContent = colorName;

    btnEl.parentElement.querySelectorAll("button").forEach(b => {
      b.classList.remove("border-black", "scale-110");
      b.classList.add("border-transparent");
    });
    btnEl.classList.remove("border-transparent");
    btnEl.classList.add("border-black", "scale-110");
  };

  window.closeProductQuickView = function() {
    const modal = document.getElementById("quickview-modal");
    if (!modal) return;
    modal.classList.add("hidden");
    document.body.style.overflow = "auto";
  };

  // 9. Búsqueda Instantánea con Modal
  function initSearch() {
    const searchModal = document.getElementById("search-modal");
    const openSearchBtns = [document.getElementById("open-search-btn"), document.getElementById("open-search-mobile-btn"), document.getElementById("search-input-header")];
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

    function closeSearch() {
      if (searchModal) {
        searchModal.classList.add("hidden");
        document.body.style.overflow = "auto";
      }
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
            <div class="flex items-center gap-4 p-3 hover:bg-neutral-50 rounded-lg cursor-pointer transition border border-transparent hover:border-neutral-200" onclick="closeSearch(); openProductQuickView('${p.id}')">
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

  // 10. Menú Móvil Lateral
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

    mobileMenu.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", closeMenu);
    });
  }

  // 11. Campañas & Botones de Navegación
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

  // 12. Notificaciones Toast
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
      toast.style.transform = "translateX(50px)";
      toast.style.transition = "all 0.3s ease";
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // Checkout Simulado
  const checkoutBtn = document.getElementById("checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      if (state.cart.length === 0) {
        showToast("Tu bolsa de compras está vacía.");
        return;
      }
      alert(`¡Gracias por comprar en Jeydixon Perú (Equinox SAC)!\n\nTu pedido por S/ ${document.getElementById("cart-total").textContent} ha sido registrado para envío a todo el Perú vía Olva Courier / Shalom.\nRecibirás tu número de tracking y boleta electrónica por correo.`);
      state.cart = [];
      saveCart();
      updateCartUI();
      closeCart();
    });
  }
});
