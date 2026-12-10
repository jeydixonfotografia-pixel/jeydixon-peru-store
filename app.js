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
  const DEFAULT_EXCHANGE_RATE = 3.49;
  const POINTS_PER_USD = 5;
  const ADMIN_EMAILS = ["jeydixonfotografia@gmail.com"];
  const ADMIN_WHATSAPP_NUMBER = "51981280225";
  const BASE_PRODUCTS = PRODUCTS.map(p => ({
    ...p,
    sizes: Array.isArray(p.sizes) ? [...p.sizes] : ["Única"],
    colors: Array.isArray(p.colors) ? p.colors.map(c => ({ ...c })) : [{ name: "Estándar", hex: "#111111" }],
    highlights: Array.isArray(p.highlights) ? [...p.highlights] : []
  }));
  const DEFAULT_PROMOTIONS = [
    { code: "BIENVENIDO15", promo_type: "coupon", discount_type: "percent", discount_value: 15, min_subtotal_pen: 0, recipient_name: "", note: "15% de descuento de bienvenida", active: true },
    { code: "JEYDIXON100", promo_type: "coupon", discount_type: "fixed_pen", discount_value: 100, min_subtotal_pen: 500, recipient_name: "", note: "S/ 100 OFF desde S/ 500", active: true },
    { code: "GLOW100", promo_type: "coupon", discount_type: "fixed_pen", discount_value: 100, min_subtotal_pen: 500, recipient_name: "", note: "S/ 100 OFF desde S/ 500", active: true }
  ];

  function readSavedExchangeRate() {
    const raw = parseFloat(localStorage.getItem("jeydixon_exchange_rate") || "");
    return Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_EXCHANGE_RATE;
  }

  function readCachedSupabaseUser() {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && /^sb-.*-auth-token$/.test(k)) {
          const raw = localStorage.getItem(k);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          const u = parsed?.user || parsed?.currentSession?.user || parsed?.session?.user || null;
          if (u && u.id) return u;
        }
      }
    } catch (_) {}
    return null;
  }

  function readSavedCurrencyMode() {
    const mode = localStorage.getItem("jeydixon_currency_mode") || "BOTH";
    return ["BOTH", "PEN_ONLY", "USD_ONLY"].includes(mode) ? mode : "BOTH";
  }

  function readSavedCustomBadges() {
    try {
      const parsed = JSON.parse(localStorage.getItem("jeydixon_custom_badges") || "[]");
      return Array.isArray(parsed) ? parsed.filter(b => b && b.label) : [];
    } catch {
      return [];
    }
  }

  const BADGE_STYLE_PRESETS = {
    "Precio Hot": "bg-red-600 text-white",
    "Precio Oferta": "bg-amber-400 text-black",
    "Nuevo": "bg-black text-white",
    "Exclusivo": "bg-[#c5a059] text-black",
    "Más Vendido": "bg-emerald-600 text-white",
    "Lanzamiento": "bg-black text-white",
    "Bestseller": "bg-emerald-600 text-white",
    "Edición Lab": "bg-amber-900 text-white",
    "Skin Lab": "bg-emerald-700 text-white"
  };

  function resolveBadgeColorClass(badgeLabel, fallback = "bg-black text-white") {
    const clean = String(badgeLabel || "").trim();
    if (!clean) return fallback;
    if (BADGE_STYLE_PRESETS[clean]) return BADGE_STYLE_PRESETS[clean];
    const custom = (state?.customBadges || readSavedCustomBadges()).find(b => b.label.toLowerCase() === clean.toLowerCase());
    if (custom?.colorClass) return custom.colorClass;
    return fallback;
  }

  const cachedBootUser = readCachedSupabaseUser();
  const initialCurrencyMode = readSavedCurrencyMode();
  const initialCurrency = initialCurrencyMode === "PEN_ONLY"
    ? "PEN"
    : initialCurrencyMode === "USD_ONLY"
      ? "USD"
      : (localStorage.getItem("jeydixon_currency") === "USD" ? "USD" : "PEN");

  const state = {
    cart: JSON.parse(localStorage.getItem("jeydixon_cart") || "[]"),
    wishlist: JSON.parse(localStorage.getItem("jeydixon_wishlist") || "[]"),
    orders: [],
    user: cachedBootUser,
    profile: null,
    authChecking: Boolean(sb) && !cachedBootUser,
    schemaReady: true,
    storeSettingsReady: true,
    currencyMode: initialCurrencyMode,
    currency: initialCurrency,
    customBadges: readSavedCustomBadges(),
    exchangeRate: readSavedExchangeRate(),
    pointsPerUsd: POINTS_PER_USD,
    rateUpdatedAt: null,
    rateUpdatedBy: "",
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
    accountTab: "profile",
    adminTab: "overview",
    adminOrders: [],
    adminProfiles: [],
    adminOrdersFilter: "ALL",
    adminOrdersMonth: "ALL",
    adminOrdersQuery: "",
    adminOverviewMonth: "",
    adminCustomersFilter: "ALL",
    adminCustomersQuery: "",
    adminCatalogFilter: "all",
    adminCatalogQuery: "",
    adminDataError: "",
    adminLoading: false,
    adminRealtimeConnected: false,
    adminLastSyncAt: "",
    adminSchemaMissing: false,
    promotions: [...DEFAULT_PROMOTIONS],
    storeProductsReady: true,
    storePromotionsReady: true,
    showProductForm: false,
    editingProductId: null,
    productDraft: null,
    productImageBusySlot: null,
    nextRoute: null
  };

  const STORE_CATEGORY_CONFIG = {
    zapatos: {
      label: "Zapatos",
      slug: "zapatos",
      icon: "footprints",
      pillLabel: "Zapatos",
      supportsSizes: true,
      sizeTitle: "Tallas Disponibles",
      sizeHelper: "Selecciona las tallas US/PE activas o agrega una personalizada.",
      defaultSizes: ["US 7.5 (39)", "US 8 (40)", "US 8.5 (41)", "US 9 (42)", "US 9.5 (42.5)", "US 10 (43)"],
      sizePresets: ["US 6 (37.5)", "US 7 (38.5)", "US 7.5 (39)", "US 8 (40)", "US 8.5 (41)", "US 9 (42)", "US 9.5 (42.5)", "US 10 (43)", "US 10.5 (43.5)", "US 11 (44)"],
      subCategories: ["Zapatillas Lifestyle", "Running & Training", "Básquetbol Retro", "Edición Limitada"],
      defaultSubCategory: "Zapatillas Lifestyle",
      namePlaceholder: "Ej. Air Jordan 4 Retro 'Onyx & Gold'",
      subtitlePlaceholder: "Ej. Zapatilla urbana de cuero premium",
      skuPrefix: "JX-ZAP",
      badgeOptions: ["Nuevo", "Lanzamiento", "Exclusivo", "Bestseller"]
    },
    ropa: {
      label: "Ropa",
      slug: "ropa",
      icon: "shirt",
      pillLabel: "Ropa",
      supportsSizes: true,
      sizeTitle: "Tallas de Prenda",
      sizeHelper: "Marca las tallas disponibles para esta prenda.",
      defaultSizes: ["S", "M", "L", "XL"],
      sizePresets: ["XS", "S", "M", "L", "XL", "XXL"],
      subCategories: ["Poleras & Hoodies", "Casacas & Cortavientos", "Joggers & Cargo", "Camisetas Essential"],
      defaultSubCategory: "Poleras & Hoodies",
      namePlaceholder: "Ej. Jeydixon Tech Fleece Hoodie Pro",
      subtitlePlaceholder: "Ej. Tejido térmico ligero de tres capas",
      skuPrefix: "JX-ROP",
      badgeOptions: ["Nuevo", "Tech Fleece", "Exclusivo", "Top Ventas"]
    },
    perfumes: {
      label: "Perfumes",
      slug: "perfumes",
      icon: "sparkles",
      pillLabel: "Perfumes",
      supportsSizes: true,
      sizeTitle: "Volumen / Presentación (ml)",
      sizeHelper: "Elige los tamaños de frasco disponibles en tienda.",
      defaultSizes: ["50 ml", "100 ml"],
      sizePresets: ["30 ml", "50 ml", "75 ml", "100 ml", "150 ml", "200 ml"],
      subCategories: ["Eau de Parfum", "Extrait de Parfum", "Cítricos & Fresh", "Amaderados & Oud"],
      defaultSubCategory: "Eau de Parfum",
      namePlaceholder: "Ej. Jeydixon Noir Oud Extrait de Parfum",
      subtitlePlaceholder: "Ej. Acorde amaderado de oud, ámbar gris y cedro",
      skuPrefix: "JX-PRF",
      badgeOptions: ["Nuevo", "Edición Lab", "Nicho", "Alta Fijación"]
    },
    cremas: {
      label: "Cremas",
      slug: "cremas",
      icon: "droplets",
      pillLabel: "Cremas",
      supportsSizes: true,
      sizeTitle: "Contenido / Presentación (ml)",
      sizeHelper: "Selecciona o agrega de cuántos ml es esta crema (ej. 30 ml, 50 ml, 100 ml).",
      defaultSizes: ["50 ml"],
      sizePresets: ["15 ml", "30 ml", "50 ml", "75 ml", "100 ml", "150 ml", "200 ml", "250 ml"],
      subCategories: ["Hidratante Facial", "Crema Corporal", "Anti-Edad & Sérum", "Limpiador Facial", "Protector Solar"],
      defaultSubCategory: "Hidratante Facial",
      namePlaceholder: "Ej. Jeydixon Hydra Barrier Cream",
      subtitlePlaceholder: "Ej. Complejo de ceramidas, ácido hialurónico y niacinamida",
      skuPrefix: "JX-CRM",
      badgeOptions: ["Nuevo", "Precio Hot", "Precio Oferta", "Skin Lab", "Dermatológico"]
    }
  };

  function getCategorySlug(val) {
    const raw = String(val || "").trim().toLowerCase();
    if (raw === "ropa") return "ropa";
    if (raw === "perfumes" || raw === "perfume") return "perfumes";
    if (raw === "cremas" || raw === "crema") return "cremas";
    return "zapatos";
  }

  function getCategoryConfig(val) {
    return STORE_CATEGORY_CONFIG[getCategorySlug(val)] || STORE_CATEGORY_CONFIG.zapatos;
  }

  function isProductSizeless(itemOrProd) {
    if (!itemOrProd) return false;
    const slug = getCategorySlug(itemOrProd.categorySlug || itemOrProd.category);
    if (slug !== "cremas") return false;
    if (Array.isArray(itemOrProd.sizes)) {
      const clean = itemOrProd.sizes.filter(s => s && !["Estándar", "Sin talla"].includes(String(s).trim()));
      return clean.length === 0;
    }
    const sizeVal = typeof itemOrProd.size === "string" ? itemOrProd.size.trim() : "";
    return !sizeVal || ["Estándar", "Sin talla"].includes(sizeVal);
  }

  function escapeHTML(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function isCurrentUserAdmin() {
    if (!state.user || !state.user.email) return false;
    const email = state.user.email.toLowerCase();
    return ADMIN_EMAILS.includes(email);
  }

  function convertPenAmount(penAmount, currencyOverride = null) {
    const curr = currencyOverride || state.currency;
    const num = Number(penAmount) || 0;
    if (curr === "USD") {
      return num / (state.exchangeRate || DEFAULT_EXCHANGE_RATE);
    }
    return num;
  }

  function formatPrice(penAmount, currencyOverride = null) {
    const curr = currencyOverride || state.currency;
    const val = convertPenAmount(penAmount, curr);
    const symbol = curr === "USD" ? "$" : "S/";
    return `${symbol} ${val.toFixed(2)}`;
  }

  function formatSecondaryPrice(penAmount) {
    if (state.currency === "USD") {
      return `${formatPrice(penAmount, "PEN")} PEN`;
    }
    return `${formatPrice(penAmount, "USD")} USD`;
  }

  function calculateJeyClubPointsForPurchase(penAmount) {
    const num = Math.max(0, Number(penAmount) || 0);
    if (num <= 0) return 0;
    const rate = state.exchangeRate || DEFAULT_EXCHANGE_RATE;
    const usdAmount = num / rate;
    return Math.max(1, Math.round(usdAmount * (state.pointsPerUsd || POINTS_PER_USD)));
  }

  function applyCurrencyModeConstraint() {
    if (state.currencyMode === "PEN_ONLY") {
      state.currency = "PEN";
    } else if (state.currencyMode === "USD_ONLY") {
      state.currency = "USD";
    }
  }

  function updateCurrencyBindings() {
    applyCurrencyModeConstraint();
    const rateStr = (state.exchangeRate || DEFAULT_EXCHANGE_RATE).toFixed(2);
    const lockedPen = state.currencyMode === "PEN_ONLY";
    const lockedUsd = state.currencyMode === "USD_ONLY";

    document.querySelectorAll(".currency-toggle-btn").forEach(btn => {
      const btnCurr = btn.getAttribute("data-currency-btn");
      const active = btnCurr === state.currency;
      const hiddenByLock = (lockedPen && btnCurr === "USD") || (lockedUsd && btnCurr === "PEN");
      btn.classList.toggle("hidden", hiddenByLock);
      btn.classList.toggle("bg-black", active);
      btn.classList.toggle("text-white", active);
      btn.classList.toggle("bg-white", !active);
      btn.classList.toggle("text-neutral-600", !active);
      btn.classList.toggle("hover:text-black", !active);
    });

    document.querySelectorAll("[data-exchange-rate-label]").forEach(el => {
      el.textContent = `TC: 1 USD = S/ ${rateStr}`;
    });

    document.querySelectorAll("[data-pen-amount]").forEach(el => {
      const pen = parseFloat(el.getAttribute("data-pen-amount") || "0");
      if (Number.isFinite(pen)) {
        el.textContent = formatPrice(pen);
      }
    });

    document.querySelectorAll("[data-jeyclub-rate-badge]").forEach(el => {
      el.textContent = `${state.pointsPerUsd} pts / $1 USD (S/ ${rateStr})`;
    });

    document.querySelectorAll("[data-jeyclub-rate-desc]").forEach(el => {
      el.textContent = `Por cada $1.00 USD (S/ ${rateStr} al tipo de cambio oficial del día) acumulas ${state.pointsPerUsd} puntos en compras web y tiendas.`;
    });
  }

  function formatAnnouncementText(rawText) {
    const rateStr = (state.exchangeRate || DEFAULT_EXCHANGE_RATE).toFixed(2);
    return String(rawText || "")
      .replace(/S\/\s*3\.49/gi, `S/ ${rateStr}`)
      .replace(/S\/\s*100\b/gi, formatPrice(100))
      .replace(/S\/\s*500\b/gi, formatPrice(500));
  }

  function refreshAllCurrencyViews() {
    updateCurrencyBindings();
    const annEl = document.getElementById("announcement-text");
    if (annEl && Array.isArray(ANNOUNCEMENTS) && ANNOUNCEMENTS[state.currentAnnouncementIdx]) {
      annEl.textContent = formatAnnouncementText(ANNOUNCEMENTS[state.currentAnnouncementIdx]);
    }
    if (document.getElementById("products-grid")) {
      renderProducts();
    }
    if (document.getElementById("product-detail-container") && state.detailProductId) {
      initProductDetailPage();
    }
    updateCartUI();
    if (document.getElementById("account-page-container") && state.user) {
      renderAccountPage();
      initIcons();
    }
    if (document.getElementById("jeyclub-member-box")) {
      renderJeyClubPage();
      initIcons();
    }
    if (!document.getElementById("admin-dashboard-root")) {
      startUserRealtimeSync(user.id);
    }
    if (document.getElementById("admin-dashboard-root")) {
      renderAdminDashboard();
      initIcons();
    }
    const modalSearchInput = document.getElementById("modal-search-input");
    if (modalSearchInput && modalSearchInput.value.trim()) {
      modalSearchInput.dispatchEvent(new Event("input"));
    }
  }

  window.setCurrency = function(curr) {
    if (state.currencyMode === "PEN_ONLY" && curr === "USD") {
      showToast("La tienda opera únicamente en Soles Peruanos (S/ PEN).");
      return;
    }
    if (state.currencyMode === "USD_ONLY" && curr === "PEN") {
      showToast("La tienda opera únicamente en Dólares Americanos ($ USD).");
      return;
    }
    const normalized = curr === "USD" ? "USD" : "PEN";
    if (state.currency === normalized) return;
    state.currency = normalized;
    localStorage.setItem("jeydixon_currency", normalized);
    refreshAllCurrencyViews();
    showToast(normalized === "USD"
      ? `Moneda cambiada a Dólares ($ USD · TC S/ ${state.exchangeRate.toFixed(2)})`
      : "Moneda cambiada a Soles Peruanos (S/ PEN)"
    );
  };

  window.setAdminCurrencyMode = async function(mode) {
    if (!isCurrentUserAdmin()) return;
    const valid = ["BOTH", "PEN_ONLY", "USD_ONLY"].includes(mode) ? mode : "BOTH";
    state.currencyMode = valid;
    localStorage.setItem("jeydixon_currency_mode", valid);
    applyCurrencyModeConstraint();
    if (valid !== "BOTH") {
      localStorage.setItem("jeydixon_currency", state.currency);
    }

    let savedInCloud = false;
    if (sb && state.storeSettingsReady) {
      const { error } = await sb.from("store_settings").upsert({
        key: "default",
        usd_to_pen_rate: state.exchangeRate,
        points_per_usd: state.pointsPerUsd || POINTS_PER_USD,
        currency_mode: valid,
        updated_by: state.user?.id || null,
        updated_by_email: state.user?.email || "",
        updated_at: new Date().toISOString()
      }, { onConflict: "key" });
      if (!error) savedInCloud = true;
    }

    refreshAllCurrencyViews();
    const label = valid === "PEN_ONLY"
      ? "Solo Soles (S/ PEN) en toda la web"
      : valid === "USD_ONLY"
        ? "Solo Dólares ($ USD) en toda la web"
        : "Soles y Dólares (el cliente elige su moneda)";
    showToast(savedInCloud ? `Moneda de trabajo actualizada en Supabase: ${label}` : `Moneda de trabajo aplicada: ${label}`);
  };

  async function loadStoreSettings() {
    if (!sb) {
      updateCurrencyBindings();
      return;
    }
    try {
      const { data, error } = await sb
        .from("store_settings")
        .select("*")
        .eq("key", "default")
        .maybeSingle();

      if (error) {
        const msg = (error.message || "").toLowerCase();
        const code = error.code || "";
        if (code === "42P01" || code === "PGRST205" || msg.includes("does not exist") || msg.includes("schema cache")) {
          state.storeSettingsReady = false;
        }
        return;
      }

      state.storeSettingsReady = true;
      if (data) {
        if (Number(data.usd_to_pen_rate) > 0) {
          state.exchangeRate = Number(data.usd_to_pen_rate);
          state.pointsPerUsd = Number(data.points_per_usd) || POINTS_PER_USD;
          state.rateUpdatedAt = data.updated_at || null;
          state.rateUpdatedBy = data.updated_by_email || "";
          localStorage.setItem("jeydixon_exchange_rate", String(state.exchangeRate));
        }
        if (data.currency_mode && ["BOTH", "PEN_ONLY", "USD_ONLY"].includes(data.currency_mode)) {
          state.currencyMode = data.currency_mode;
          localStorage.setItem("jeydixon_currency_mode", data.currency_mode);
          applyCurrencyModeConstraint();
        }
        refreshAllCurrencyViews();
      }
    } catch (e) {
      console.warn("No se pudo leer store_settings:", e);
    }
  }

  function applyCatalogOverrides(rows = []) {
    const map = new Map();
    BASE_PRODUCTS.forEach(p => {
      map.set(p.id, {
        ...p,
        sizes: [...p.sizes],
        colors: p.colors.map(c => ({ ...c })),
        highlights: [...p.highlights]
      });
    });

    (rows || []).forEach(r => {
      if (!r || !r.id) return;
      if (r.is_deleted) {
        map.delete(r.id);
        return;
      }
      const prev = map.get(r.id);
      const categorySlug = r.category_slug || r.categorySlug || getCategorySlug(r.category);
      const parsedSizes = Array.isArray(r.sizes) && r.sizes.length > 0
        ? r.sizes
        : (prev ? prev.sizes : (categorySlug === "cremas" ? ["50 ml"] : ["Única"]));
      const parsedColors = Array.isArray(r.colors) && r.colors.length > 0 ? r.colors : (prev ? prev.colors : [{ name: "Estándar", hex: "#111111" }]);
      const rawSpecs = (r.specs && typeof r.specs === "object") ? r.specs : (prev?.specs || {});
      const rawGallery = Array.isArray(r.images) && r.images.length > 0
        ? r.images.filter(Boolean)
        : (Array.isArray(rawSpecs.__gallery) && rawSpecs.__gallery.length > 0
            ? rawSpecs.__gallery.filter(Boolean)
            : [r.image || prev?.image, r.hover_image || r.hoverImage || prev?.hoverImage].filter(Boolean));
      const cleanSpecs = { ...rawSpecs };
      delete cleanSpecs.__gallery;
      delete cleanSpecs.__costPrice;
      const costPriceVal = r.cost_price !== undefined && r.cost_price !== null && r.cost_price !== ""
        ? Number(r.cost_price)
        : (r.costPrice !== undefined && r.costPrice !== null && r.costPrice !== ""
            ? Number(r.costPrice)
            : (rawSpecs.__costPrice !== undefined && rawSpecs.__costPrice !== null ? Number(rawSpecs.__costPrice) : (prev?.costPrice ?? null)));
      const merged = {
        ...(prev || {
          rating: 5.0,
          reviewsCount: 0,
          highlights: ["Producto oficial Jeydixon Perú", "Garantía oficial Equinox SAC"],
          specs: { "Disponibilidad": "Entrega inmediata en Perú" }
        }),
        id: r.id,
        sku: r.sku || prev?.sku || `JX-${r.id.toUpperCase()}`,
        name: r.name || prev?.name || "Producto Jeydixon",
        brand: r.brand || prev?.brand || "Jeydixon",
        category: r.category || prev?.category || "Zapatos",
        categorySlug,
        subCategory: r.sub_category || r.subCategory || prev?.subCategory || "Colección Oficial",
        gender: r.gender || prev?.gender || "Unisex",
        subtitle: r.subtitle ?? prev?.subtitle ?? "",
        badge: r.badge ?? prev?.badge ?? "Nuevo",
        badgeColor: r.badge_color || r.badgeColor || resolveBadgeColorClass(r.badge ?? prev?.badge, prev?.badgeColor || "bg-black text-white"),
        price: Number(r.price ?? prev?.price ?? 0),
        originalPrice: r.original_price !== undefined && r.original_price !== null && r.original_price !== ""
          ? Number(r.original_price)
          : (r.originalPrice !== undefined ? r.originalPrice : (prev?.originalPrice ?? null)),
        costPrice: Number.isFinite(costPriceVal) ? costPriceVal : null,
        stock: Number.isFinite(Number(r.stock)) ? Number(r.stock) : (prev?.stock ?? 10),
        sizes: parsedSizes,
        colors: parsedColors,
        image: rawGallery[0] || r.image || prev?.image || "https://images.unsplash.com/photo-1552346154-21d32810aba3?auto=format&fit=crop&w=800&q=80",
        hoverImage: rawGallery[1] || r.hover_image || r.hoverImage || rawGallery[0] || r.image || prev?.hoverImage || prev?.image || "",
        images: rawGallery.length > 0 ? rawGallery : [r.image || prev?.image].filter(Boolean),
        specs: Object.keys(cleanSpecs).length > 0 ? cleanSpecs : (prev?.specs || { "Disponibilidad": "Entrega inmediata en Perú" }),
        description: r.description ?? prev?.description ?? ""
      };
      map.set(r.id, merged);
    });

    PRODUCTS.length = 0;
    map.forEach(p => {
      PRODUCTS.push(p);
      if (!state.selectedSizes[p.id]) state.selectedSizes[p.id] = p.sizes[0];
      if (!state.selectedColors[p.id]) state.selectedColors[p.id] = p.colors[0];
    });

    const countAllEl = document.getElementById("count-all");
    const countZapEl = document.getElementById("count-zapatos");
    const countRopaEl = document.getElementById("count-ropa");
    const countPerfEl = document.getElementById("count-perfumes");
    const countCremEl = document.getElementById("count-cremas");
    if (countAllEl) countAllEl.textContent = `(${PRODUCTS.length})`;
    if (countZapEl) countZapEl.textContent = `(${PRODUCTS.filter(p => p.categorySlug === "zapatos").length})`;
    if (countRopaEl) countRopaEl.textContent = `(${PRODUCTS.filter(p => p.categorySlug === "ropa").length})`;
    if (countPerfEl) countPerfEl.textContent = `(${PRODUCTS.filter(p => p.categorySlug === "perfumes").length})`;
    if (countCremEl) countCremEl.textContent = `(${PRODUCTS.filter(p => p.categorySlug === "cremas").length})`;

    if (document.getElementById("products-grid")) renderProducts();
    if (document.getElementById("product-detail-container") && state.detailProductId) initProductDetailPage();
  }

  async function loadStoreCatalog() {
    let localRows = [];
    try {
      localRows = JSON.parse(localStorage.getItem("jeydixon_custom_catalog") || "[]");
    } catch {
      localRows = [];
    }

    if (!sb) {
      applyCatalogOverrides(localRows);
      return;
    }

    try {
      const { data, error } = await sb.from("store_products").select("*");
      if (error) {
        const msg = (error.message || "").toLowerCase();
        const code = error.code || "";
        if (code === "42P01" || code === "PGRST205" || msg.includes("does not exist") || msg.includes("schema cache")) {
          state.storeProductsReady = false;
        }
        applyCatalogOverrides(localRows);
        return;
      }
      state.storeProductsReady = true;
      const merged = [...localRows];
      (data || []).forEach(cloudRow => {
        const idx = merged.findIndex(x => x.id === cloudRow.id);
        if (idx >= 0) merged[idx] = cloudRow;
        else merged.push(cloudRow);
      });
      applyCatalogOverrides(merged);
    } catch {
      applyCatalogOverrides(localRows);
    }
  }

  async function loadStorePromotions() {
    let localPromos = [];
    try {
      localPromos = JSON.parse(localStorage.getItem("jeydixon_custom_promotions") || "[]");
    } catch {
      localPromos = [];
    }

    const mergePromos = (cloudRows = []) => {
      const map = new Map();
      DEFAULT_PROMOTIONS.forEach(p => map.set(p.code, { ...p }));
      localPromos.forEach(p => { if (p && p.code) map.set(p.code.toUpperCase(), { ...p, code: p.code.toUpperCase() }); });
      cloudRows.forEach(p => { if (p && p.code) map.set(p.code.toUpperCase(), { ...p, code: p.code.toUpperCase() }); });
      state.promotions = Array.from(map.values()).filter(p => !p._deleted);
    };

    if (!sb) {
      mergePromos([]);
      return;
    }

    try {
      const { data, error } = await sb.from("store_promotions").select("*").order("created_at", { ascending: false });
      if (error) {
        const msg = (error.message || "").toLowerCase();
        const code = error.code || "";
        if (code === "42P01" || code === "PGRST205" || msg.includes("does not exist") || msg.includes("schema cache")) {
          state.storePromotionsReady = false;
        }
        mergePromos([]);
        return;
      }
      state.storePromotionsReady = true;
      mergePromos(data || []);
    } catch {
      mergePromos([]);
    }
  }

  function findPromotionByCode(code) {
    if (!code) return null;
    const upper = String(code).trim().toUpperCase();
    return state.promotions.find(p => p.code.toUpperCase() === upper && p.active !== false) || null;
  }

  window.submitAdminExchangeRateForm = async function(e) {
    e.preventDefault();
    if (!isCurrentUserAdmin()) {
      showToast("Acceso denegado: solo el administrador puede cambiar el tipo de cambio.");
      return;
    }
    const input = document.getElementById("admin-rate-input");
    const newRate = parseFloat((input?.value || "").replace(",", "."));
    if (!Number.isFinite(newRate) || newRate < 1 || newRate > 20) {
      showToast("Ingresa un tipo de cambio válido (entre 1.00 y 20.00 PEN por USD).");
      return;
    }

    const roundedRate = Math.round(newRate * 10000) / 10000;
    const btn = document.getElementById("admin-rate-save-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Guardando..."; }

    let savedInCloud = false;
    if (sb && state.storeSettingsReady) {
      const { error } = await sb.from("store_settings").upsert({
        key: "default",
        usd_to_pen_rate: roundedRate,
        points_per_usd: POINTS_PER_USD,
        updated_by: state.user.id,
        updated_by_email: state.user.email,
        updated_at: new Date().toISOString()
      }, { onConflict: "key" });

      if (!error) {
        savedInCloud = true;
        state.rateUpdatedAt = new Date().toISOString();
        state.rateUpdatedBy = state.user.email;
      } else {
        const msg = (error.message || "").toLowerCase();
        const code = error.code || "";
        if (code === "42P01" || code === "PGRST205" || msg.includes("does not exist") || msg.includes("schema cache")) {
          state.storeSettingsReady = false;
        } else {
          if (btn) { btn.disabled = false; btn.textContent = "Guardar Tipo de Cambio Oficial"; }
          showToast("No tienes permisos de administrador en Supabase para cambiar el tipo de cambio.");
          return;
        }
      }
    }

    if (btn) { btn.disabled = false; btn.textContent = "Guardar Tipo de Cambio Oficial"; }

    state.exchangeRate = roundedRate;
    localStorage.setItem("jeydixon_exchange_rate", String(roundedRate));
    refreshAllCurrencyViews();
    showToast(savedInCloud
      ? `Tipo de cambio actualizado en Supabase: 1 USD = S/ ${roundedRate.toFixed(2)}`
      : `Tipo de cambio aplicado en local: 1 USD = S/ ${roundedRate.toFixed(2)}`
    );
  };

  window.resetAdminExchangeRate = function() {
    if (!isCurrentUserAdmin()) return;
    const input = document.getElementById("admin-rate-input");
    if (input) input.value = DEFAULT_EXCHANGE_RATE.toFixed(2);
    const form = document.getElementById("admin-rate-form");
    if (form) form.requestSubmit();
  };

  PRODUCTS.forEach(p => {
    state.selectedSizes[p.id] = p.sizes[0];
    state.selectedColors[p.id] = p.colors[0];
  });

  const JEYCLUB_LEVELS = [
    {
      level: 1,
      title: "Nivel 1",
      min: 1,
      max: 999,
      rangeLabel: "1 – 999 pts",
      dotClass: "bg-neutral-400",
      badgeClass: "bg-neutral-100 text-neutral-800",
      benefit: "Acceso a ofertas para miembros y lanzamientos seleccionados."
    },
    {
      level: 2,
      title: "Nivel 2",
      min: 1000,
      max: 2999,
      rangeLabel: "1,000 – 2,999 pts",
      dotClass: "bg-sky-600",
      badgeClass: "bg-sky-100 text-sky-900",
      benefit: "Acceso anticipado a productos y promociones especiales."
    },
    {
      level: 3,
      title: "Nivel 3",
      min: 3000,
      max: 8999,
      rangeLabel: "3,000 – 8,999 pts",
      dotClass: "bg-emerald-600",
      badgeClass: "bg-emerald-100 text-emerald-900",
      benefit: "Envío estándar gratuito en todos tus pedidos sin monto mínimo."
    },
    {
      level: 4,
      title: "Nivel 4",
      min: 9000,
      max: Infinity,
      rangeLabel: "9,000+ pts",
      dotClass: "bg-[#c5a059]",
      badgeClass: "bg-amber-100 text-amber-900",
      benefit: "Cupón de descuento exclusivo o regalo sorpresa en el mes de tu cumpleaños."
    }
  ];

  // Inicializar Componentes
  initIcons();
  updateCurrencyBindings();
  initAnnouncementBar();
  initCart();
  initWishlist();
  initSearch();
  initMobileMenu();
  initGlobalKeyHandlers();
  initSupabaseAuth();

  // Abrir carrito automáticamente si viene de login para finalizar compra
  const initialUrlParams = new URLSearchParams(window.location.search);
  if (initialUrlParams.get("openCart") === "1") {
    setTimeout(() => openCart(), 250);
  }

  // Inicializar vista actual (Catálogo, Producto o Mi Cuenta)
  if (document.getElementById("products-grid")) {
    initQuickCategories();
    initSortAndFilters();
    initCampaignNavigation();

    const catParam = initialUrlParams.get("cat");
    if (catParam && ["all", "zapatos", "ropa", "perfumes", "cremas"].includes(catParam)) {
      setCategoryFilter(catParam);
    } else {
      renderProducts();
    }
  }

  if (document.getElementById("product-detail-container")) {
    initProductDetailPage();
  }

  if (document.getElementById("jeyclub-member-box")) {
    initJeyClubPage();
  }

  if (document.getElementById("account-page-container")) {
    initAccountPage();
  }

  if (document.getElementById("admin-dashboard-root")) {
    initAdminDashboardPage();
  }

  // ==========================================================
  // NAVEGACIÓN ENTRE PÁGINAS Y BOTÓN ATRÁS
  // ==========================================================
  function goToProduct(productId) {
    window.location.href = `product.html?id=${encodeURIComponent(productId)}`;
  }
  window.goToProduct = goToProduct;
  window.openProductQuickView = goToProduct;

  function goToAccount(tab = "") {
    window.location.href = tab ? `account.html?tab=${encodeURIComponent(tab)}` : "account.html";
  }
  window.goToAccount = goToAccount;
  window.openAccountModal = goToAccount;

  function goBackToStore() {
    if (window.history.length > 1 && document.referrer && document.referrer.indexOf(window.location.host) !== -1 && document.referrer.indexOf("account.html") === -1) {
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
      textEl.textContent = formatAnnouncementText(ANNOUNCEMENTS[state.currentAnnouncementIdx]);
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
    const cremasCount = PRODUCTS.filter(p => p.categorySlug === "cremas").length;

    const countAllEl = document.getElementById("count-all");
    const countZapatosEl = document.getElementById("count-zapatos");
    const countRopaEl = document.getElementById("count-ropa");
    const countPerfumesEl = document.getElementById("count-perfumes");
    const countCremasEl = document.getElementById("count-cremas");

    if (countAllEl) countAllEl.textContent = `(${totalCount})`;
    if (countZapatosEl) countZapatosEl.textContent = `(${shoesCount})`;
    if (countRopaEl) countRopaEl.textContent = `(${clothingCount})`;
    if (countPerfumesEl) countPerfumesEl.textContent = `(${perfumesCount})`;
    if (countCremasEl) countCremasEl.textContent = `(${cremasCount})`;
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
      } else if (categorySlug === "cremas") {
        headingEl.textContent = "CREMAS & SKINCARE";
        subtitleEl.textContent = "Fórmulas dermatológicas, hidratación facial y nutrición corporal diaria";
      } else {
        headingEl.textContent = "LO NUEVO & DESTACADOS";
        subtitleEl.textContent = "Colección integral: Calzado, prendas técnicas, fragancias y skincare";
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

              ${isProductSizeless(prod)
                ? `<span class="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider">Sin talla</span>`
                : `<div class="text-[11px] text-neutral-600 font-semibold bg-neutral-100 px-2 py-0.5 rounded">${selectedSize}</div>`
              }
            </div>
          </div>
        </div>

        <div class="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between gap-2">
          <div class="flex items-baseline gap-2 flex-wrap">
            <span class="font-heading font-black text-base sm:text-lg text-neutral-900">
              ${formatPrice(prod.price)}
            </span>
            ${prod.originalPrice ? `
              <span class="text-xs text-neutral-400 line-through">
                ${formatPrice(prod.originalPrice)}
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
      const gallery = (Array.isArray(prod.images) && prod.images.length > 0)
        ? prod.images.filter(Boolean)
        : [prod.image, prod.hoverImage].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx);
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
            <img id="pd-main-img" src="${gallery[0] || prod.image}" alt="${prod.name}" class="w-full h-full object-cover object-center" />
          </div>

          <div class="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            ${gallery.map((imgUrl, idx) => `
              <button
                type="button"
                onclick="switchDetailImage(${idx}, this)"
                class="pd-thumb-btn aspect-square rounded-2xl overflow-hidden border-2 ${idx === 0 ? "border-black" : "border-transparent hover:border-neutral-400"} focus:outline-none transition-all bg-neutral-100"
              >
                <img src="${escapeHTML(imgUrl)}" alt="${escapeHTML(prod.name)} vista ${idx + 1}" class="w-full h-full object-cover" />
              </button>
            `).join("")}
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
              <span class="font-heading font-black text-3xl sm:text-4xl text-neutral-900">${formatPrice(prod.price)}</span>
              ${prod.originalPrice ? `<span class="text-base text-neutral-400 line-through">${formatPrice(prod.originalPrice)}</span>` : ""}
              <span class="text-[11px] bg-white border border-neutral-200 text-neutral-800 font-bold px-2.5 py-0.5 rounded">${state.currency === "USD" ? "USD ($)" : "IGV incluido"}</span>
            </div>
            <p class="text-[11px] text-neutral-500 font-semibold mt-1">
              Equivalente: <strong class="text-neutral-800">${formatSecondaryPrice(prod.price)}</strong> · Tipo de cambio: 1 USD = S/ ${state.exchangeRate.toFixed(2)}
            </p>
            <p class="text-xs text-neutral-600 mt-1.5">
              Págalo en <strong>3 cuotas sin intereses</strong> de ${formatPrice(prod.price / 3)} con BBVA, BCP, Interbank o Diners.
            </p>
            <div class="mt-3 pt-3 border-t border-neutral-200 grid grid-cols-2 gap-2" role="group" aria-label="Elegir moneda de pago">
              <button type="button" data-currency-btn="PEN" onclick="setCurrency('PEN')" class="currency-toggle-btn py-2 px-3 rounded-xl text-xs font-black border border-neutral-200 transition ${state.currency === 'PEN' ? 'bg-black text-white' : 'bg-white text-neutral-600 hover:text-black'}">🇵🇪 Pagar en Soles (S/)</button>
              <button type="button" data-currency-btn="USD" onclick="setCurrency('USD')" class="currency-toggle-btn py-2 px-3 rounded-xl text-xs font-black border border-neutral-200 transition ${state.currency === 'USD' ? 'bg-black text-white' : 'bg-white text-neutral-600 hover:text-black'}">🇺🇸 Pagar en Dólares ($)</button>
            </div>
          </div>

          ${!isProductSizeless(prod) ? `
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
          ` : ""}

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
                <span id="pd-add-btn-text">Añadir al Carrito · ${formatPrice(prod.price * state.detailQty)}</span>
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
              <span><strong>Envío gratis</strong> desde ${formatPrice(state.freeShippingThreshold)} a Lima y todo el Perú.</span>
            </div>
            <div class="flex items-start gap-2">
              <i data-lucide="crown" class="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5"></i>
              <span><strong>JeyClub:</strong> Ganas <strong>+${calculateJeyClubPointsForPurchase(prod.price)} pts</strong> por unidad (5 pts / $1 USD).</span>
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

          <div id="pd-review-box" class="bg-white p-6 rounded-2xl border border-neutral-200 space-y-4"></div>
        </div>
      </div>
    `;

    if (relatedGrid) {
      const sameCategory = PRODUCTS.filter(p => p.id !== prod.id && p.categorySlug === prod.categorySlug);
      const otherCategory = PRODUCTS.filter(p => p.id !== prod.id && p.categorySlug !== prod.categorySlug);
      const related = [...sameCategory, ...otherCategory].slice(0, 4);
      relatedGrid.innerHTML = related.map(p => buildProductCardHTML(p)).join("");
    }

    renderProductReviewBox(prod.id);
    initIcons();
  }

  window.switchDetailImage = function(imgIdx, btnEl) {
    const prod = PRODUCTS.find(p => p.id === state.detailProductId);
    if (!prod) return;
    const gallery = (Array.isArray(prod.images) && prod.images.length > 0)
      ? prod.images.filter(Boolean)
      : [prod.image, prod.hoverImage].filter(Boolean);
    const mainImg = document.getElementById("pd-main-img");
    if (mainImg) {
      mainImg.src = gallery[imgIdx] || gallery[0] || prod.image;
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
      btnTextEl.textContent = `Añadir al Carrito · ${formatPrice(prod.price * state.detailQty)}`;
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
        sku: product.sku || "",
        name: product.name,
        brand: product.brand,
        category: product.category,
        categorySlug: product.categorySlug,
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
    const promo = findPromotionByCode(state.activeCoupon);
    if (promo) {
      if (promo.discount_type === "percent") {
        discount = subtotal * (Number(promo.discount_value || 0) / 100);
      } else if (subtotal >= Number(promo.min_subtotal_pen || 0)) {
        discount = Math.min(subtotal, Number(promo.discount_value || 0));
      }
    }
    state.discountAmount = discount;

    const isFreeShipping = subtotal >= state.freeShippingThreshold || subtotal === 0;

    if (shippingCostEl) {
      if (subtotal === 0) {
        shippingCostEl.textContent = formatPrice(0);
      } else if (isFreeShipping) {
        shippingCostEl.innerHTML = `<span class="text-green-600 font-bold uppercase text-xs">Gratis</span>`;
      } else {
        shippingCostEl.textContent = formatPrice(15.00);
      }
    }

    const shippingFee = (subtotal > 0 && !isFreeShipping) ? 15.00 : 0.00;
    const grandTotal = Math.max(0, subtotal - discount + shippingFee);

    if (cartSubtotalEl) cartSubtotalEl.textContent = formatPrice(subtotal);
    if (cartTotalEl) cartTotalEl.textContent = formatPrice(grandTotal);

    const checkoutBtnRef = document.getElementById("checkout-btn");
    if (checkoutBtnRef && checkoutBtnRef.parentElement) {
      let earnEl = document.getElementById("cart-jeyclub-earn");
      if (!earnEl) {
        earnEl = document.createElement("div");
        earnEl.id = "cart-jeyclub-earn";
        checkoutBtnRef.parentElement.insertBefore(earnEl, checkoutBtnRef);
      }
      if (grandTotal > 0) {
        const previewPts = calculateJeyClubPointsForPurchase(grandTotal);
        earnEl.className = "mb-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 font-semibold text-center";
        if (state.user && !isUserJeyClubMember()) {
          earnEl.innerHTML = `¿Quieres sumar <strong class="text-black">+${previewPts.toLocaleString("es-PE")} pts</strong>? <a href="jeyclub.html" class="underline font-black text-black">Únete gratis a JeyClub</a> antes de comprar.`;
        } else {
          earnEl.innerHTML = `Al aprobarse el pedido sumarás <strong class="text-black">+${previewPts.toLocaleString("es-PE")} pts JeyClub</strong> · ${state.pointsPerUsd} pts / $1 USD`;
        }
        checkoutBtnRef.innerHTML = `<span>Generar Pedido · ${formatPrice(grandTotal)} (${state.currency === "USD" ? "USD" : "PEN"})</span><i data-lucide="message-circle" class="w-3.5 h-3.5"></i>`;
      } else {
        earnEl.className = "hidden";
        earnEl.innerHTML = "";
        checkoutBtnRef.innerHTML = `<span>Generar Pedido por WhatsApp</span><i data-lucide="message-circle" class="w-3.5 h-3.5"></i>`;
      }
    }

    if (cartDiscountRow && cartDiscountEl) {
      if (discount > 0) {
        cartDiscountRow.classList.remove("hidden");
        cartDiscountEl.textContent = `- ${formatPrice(discount)}`;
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
              ${!isProductSizeless(item)
                ? `<span class="bg-neutral-100 px-2 py-0.5 rounded font-medium text-neutral-800">${getCategorySlug(item.category) === "perfumes" ? "Presentación" : "Talla"}: ${item.size}</span>`
                : `<span class="bg-neutral-100 px-2 py-0.5 rounded font-medium text-neutral-600">Skincare</span>`
              }
              ${item.color ? `<span class="truncate text-[11px] text-neutral-500">Color: ${item.color}</span>` : ""}
            </div>
            
            <div class="mt-2.5 flex items-center justify-between">
              <div class="flex items-center border border-neutral-200 rounded-full overflow-hidden bg-neutral-50">
                <button onclick="updateCartQuantity('${item.key}', -1)" class="w-7 h-7 flex items-center justify-center text-neutral-600 hover:bg-neutral-200 text-sm font-bold">-</button>
                <span class="w-8 text-center text-xs font-bold text-neutral-900">${item.quantity}</span>
                <button onclick="updateCartQuantity('${item.key}', 1)" class="w-7 h-7 flex items-center justify-center text-neutral-600 hover:bg-neutral-200 text-sm font-bold">+</button>
              </div>

              <div class="text-right">
                <span class="font-heading font-black text-sm text-neutral-900">${formatPrice(item.price * item.quantity)}</span>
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
    const promo = findPromotionByCode(code);

    if (!promo) {
      couponFeedback.className = "text-xs text-red-500 mt-1.5 font-medium block";
      couponFeedback.textContent = "Cupón o Tarjeta de Regalo no válida o expirada.";
      updateCartUI();
      return;
    }

    const minPen = Number(promo.min_subtotal_pen || 0);
    if (promo.discount_type !== "percent" && subtotal < minPen) {
      couponFeedback.className = "text-xs text-red-500 mt-1.5 font-medium block";
      couponFeedback.textContent = `El código ${promo.code} requiere una compra mínima de ${formatPrice(minPen)} (Subtotal: ${formatPrice(subtotal)})`;
      updateCartUI();
      return;
    }

    state.activeCoupon = promo.code;
    const labelType = promo.promo_type === "giftcard" ? "Tarjeta de Regalo" : "Cupón";
    const descTxt = promo.discount_type === "percent"
      ? `${Number(promo.discount_value)}% de descuento`
      : `${formatPrice(Number(promo.discount_value))} de descuento`;
    couponFeedback.className = "text-xs text-green-600 mt-1.5 font-medium block";
    couponFeedback.textContent = `✓ ¡${labelType} ${promo.code} aplicado! (${descTxt}).`;
    showToast(`¡${labelType} ${promo.code} activado!`);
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
          goToAccount("favorites");
          return;
        }
        if (state.wishlist.length === 0) {
          showToast("Aún no tienes favoritos guardados. Toca el corazón en cualquier producto.");
          return;
        }
        goToAccount("login");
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

    // Re-render favoritos dentro de la página Mi Cuenta si está abierta
    if (document.getElementById("account-page-container") && state.user) {
      renderAccountPage();
      initIcons();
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
    if (!sb) {
      state.authChecking = false;
      return;
    }

    // Cargar configuración, catálogo y promociones en paralelo sin bloquear la restauración de sesión
    const storeBootPromise = Promise.all([loadStoreSettings(), loadStoreCatalog(), loadStorePromotions()]);

    // Registrar listener de sesión inmediatamente antes de esperar al catálogo/configuración
    sb.auth.onAuthStateChange(async (event, session) => {
      state.authChecking = false;
      if (event === "PASSWORD_RECOVERY") {
        if (session && session.user) {
          await handleSignedInUser(session.user);
        }
        if (document.getElementById("account-page-container")) {
          state.accountTab = "security";
          renderAccountPage();
          initIcons();
          showToast("Ingresa tu nueva contraseña para actualizarla.");
        } else {
          goToAccount("security");
        }
        return;
      }

      if (session && session.user) {
        if (!state.user || state.user.id !== session.user.id || !state.profile) {
          await handleSignedInUser(session.user);
        }
      } else if (event === "SIGNED_OUT") {
        state.user = null;
        state.profile = null;
        state.orders = [];
        state.adminOrders = [];
        state.adminProfiles = [];
        stopUserRealtimeSync();
        stopAdminRealtimeSync();
        updateHeaderAuthUI();
        if (document.getElementById("account-page-container")) {
          renderAccountPage();
          initIcons();
        }
        if (document.getElementById("admin-dashboard-root")) {
          renderAdminDashboard();
          initIcons();
        }
        if (document.getElementById("jeyclub-member-box")) {
          renderJeyClubPage();
          initIcons();
        }
        if (state.detailProductId) {
          renderProductReviewBox(state.detailProductId);
          initIcons();
        }
      }
    });

    try {
      const { data } = await sb.auth.getSession();
      state.authChecking = false;
      if (data && data.session && data.session.user) {
        await handleSignedInUser(data.session.user);
      } else if (!cachedBootUser) {
        updateHeaderAuthUI();
        if (document.getElementById("account-page-container")) {
          renderAccountPage();
          initIcons();
        }
        if (document.getElementById("admin-dashboard-root")) {
          renderAdminDashboard();
          initIcons();
        }
      }
    } catch (err) {
      console.error("Error restaurando sesión Supabase:", err);
      state.authChecking = false;
      updateHeaderAuthUI();
      if (document.getElementById("account-page-container")) {
        renderAccountPage();
        initIcons();
      }
      if (document.getElementById("admin-dashboard-root")) {
        renderAdminDashboard();
        initIcons();
      }
    }

    await storeBootPromise;
    startStorefrontRealtimeSync();
  }

  let storefrontRealtimeChannel = null;
  let userRealtimeChannel = null;
  let userPollTimer = null;

  function stopUserRealtimeSync() {
    if (userPollTimer) {
      clearInterval(userPollTimer);
      userPollTimer = null;
    }
    if (userRealtimeChannel && sb) {
      try {
        sb.removeChannel(userRealtimeChannel);
      } catch (_) {}
      userRealtimeChannel = null;
    }
  }

  function startStorefrontRealtimeSync() {
    if (!sb || typeof sb.channel !== "function" || storefrontRealtimeChannel) return;
    if (document.getElementById("admin-dashboard-root")) return;

    storefrontRealtimeChannel = sb
      .channel("jeydixon-storefront-live-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "store_settings" }, async () => {
        await loadStoreSettings();
        refreshVisibleCurrencyUI();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "store_products" }, async () => {
        await loadStoreCatalog();
        if (document.getElementById("product-grid")) {
          renderProducts();
          initIcons();
        }
        if (state.detailProductId && document.getElementById("product-detail-container")) {
          initProductDetailPage();
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "store_promotions" }, async () => {
        await loadStorePromotions();
      })
      .subscribe();
  }

  function startUserRealtimeSync(userId) {
    if (!sb || !userId) return;
    stopUserRealtimeSync();

    async function refreshUserLiveState(toastMsg = "") {
      if (!state.user || state.user.id !== userId) return;
      const activeEl = document.activeElement;
      const isTyping = activeEl && ["INPUT", "TEXTAREA", "SELECT"].includes(activeEl.tagName);

      const { data: freshProf } = await sb
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (freshProf) {
        state.profile = freshProf;
      }

      const prevStatuses = {};
      state.orders.forEach(o => { prevStatuses[o.id] = o.status; });
      await loadUserOrders();

      let statusChangedMsg = toastMsg;
      if (!statusChangedMsg) {
        for (const o of state.orders) {
          if (prevStatuses[o.id] && prevStatuses[o.id] !== o.status) {
            statusChangedMsg = `📦 Tu pedido ${o.order_number} ahora está: ${o.status}`;
            break;
          }
        }
      }

      updateHeaderAuthUI();
      if (!isTyping) {
        if (document.getElementById("account-page-container")) {
          renderAccountPage();
          initIcons();
        }
        if (document.getElementById("jeyclub-member-box")) {
          renderJeyClubPage();
          initIcons();
        }
      }
      if (statusChangedMsg) {
        showToast(statusChangedMsg);
      }
    }

    if (typeof sb.channel === "function") {
      userRealtimeChannel = sb
        .channel(`jeydixon-user-live-${userId}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `user_id=eq.${userId}` }, (payload) => {
          const ordNum = payload.new?.order_number || "";
          const newSt = payload.new?.status || "";
          const msg = payload.eventType === "UPDATE" && ordNum && newSt
            ? `📦 Tu pedido ${ordNum} ahora está: ${newSt}`
            : "";
          refreshUserLiveState(msg);
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` }, () => {
          refreshUserLiveState();
        })
        .subscribe();
    }

    userPollTimer = setInterval(() => {
      if (document.visibilityState === "visible" && (document.getElementById("account-page-container") || document.getElementById("jeyclub-member-box"))) {
        refreshUserLiveState();
      }
    }, 15000);
  }

  async function handleSignedInUser(user) {
    state.user = user;
    state.authChecking = false;
    state.schemaReady = true;
    const meta = user.user_metadata || {};

    // Pintar inmediatamente la interfaz autenticada para evitar mostrar el formulario de login al refrescar
    updateHeaderAuthUI();
    if (document.getElementById("account-page-container")) {
      renderAccountPage();
      initIcons();
    }
    if (document.getElementById("admin-dashboard-root")) {
      renderAdminDashboard();
      initIcons();
    }
    if (document.getElementById("jeyclub-member-box")) {
      renderJeyClubPage();
      initIcons();
    }
    if (!document.getElementById("admin-dashboard-root")) {
      startUserRealtimeSync(user.id);
    }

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

    // 4. Cargar Historial de Compras (sin regalar puntos JeyClub automáticamente)
    await loadUserOrders();
    updateHeaderAuthUI();

    if (document.getElementById("account-page-container")) {
      renderAccountPage();
      initIcons();
    }
    if (document.getElementById("admin-dashboard-root")) {
      await loadAdminDashboardData();
      startAdminRealtimeSync();
      renderAdminDashboard();
      initIcons();
    }
    if (document.getElementById("jeyclub-member-box")) {
      renderJeyClubPage();
      initIcons();
    }
    if (!document.getElementById("admin-dashboard-root")) {
      startUserRealtimeSync(user.id);
    }
    if (state.detailProductId) {
      renderProductReviewBox(state.detailProductId);
      initIcons();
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

  function getUserAvatarUrl() {
    if (!state.user) return "";
    return (
      (state.profile && state.profile.avatar_url) ||
      (state.user.user_metadata && state.user.user_metadata.avatar_url) ||
      ""
    );
  }

  function updateHeaderAuthUI() {
    const guestLinks = document.getElementById("header-guest-links");
    const userLinks = document.getElementById("header-user-links");
    const greetingEl = document.getElementById("header-user-greeting");
    const dotEl = document.getElementById("account-status-dot");
    const avatarSlot = document.getElementById("header-avatar-slot");

    if (state.user) {
      const displayName = (state.profile && state.profile.full_name)
        || (state.user.user_metadata && state.user.user_metadata.full_name)
        || (state.user.email ? state.user.email.split("@")[0] : "Mi Cuenta");
      const avatarUrl = getUserAvatarUrl();

      if (guestLinks) guestLinks.classList.add("hidden");
      if (userLinks) {
        userLinks.classList.remove("hidden");
        userLinks.classList.add("flex");
      }
      if (greetingEl) {
        greetingEl.textContent = isUserJeyClubMember()
          ? `Hola, ${displayName} · ${getUserJeyClubPoints().toLocaleString("es-PE")} pts`
          : `Hola, ${displayName}`;
      }
      if (userLinks) {
        let adminPill = document.getElementById("header-admin-pill");
        if (isCurrentUserAdmin()) {
          if (!adminPill) {
            adminPill = document.createElement("a");
            adminPill.id = "header-admin-pill";
            adminPill.href = "admin.html";
            adminPill.className = "bg-[#c5a059] text-black font-black px-2.5 py-0.5 rounded-full text-[10px] uppercase hover:brightness-110 transition whitespace-nowrap";
            adminPill.textContent = "Dashboard Admin";
            userLinks.insertBefore(adminPill, userLinks.firstChild);
          }
        } else if (adminPill) {
          adminPill.remove();
        }
      }
      if (dotEl) dotEl.classList.remove("hidden");
      if (avatarSlot) {
        if (avatarUrl) {
          avatarSlot.innerHTML = `<img src="${avatarUrl}" alt="${displayName}" class="w-7 h-7 rounded-full object-cover border border-neutral-300" />`;
        } else {
          const initials = (displayName || "JX").slice(0, 2).toUpperCase();
          avatarSlot.innerHTML = `<span class="w-7 h-7 rounded-full bg-black text-white text-[10px] font-black flex items-center justify-center">${initials}</span>`;
        }
      }
    } else {
      if (guestLinks) guestLinks.classList.remove("hidden");
      if (userLinks) {
        userLinks.classList.add("hidden");
        userLinks.classList.remove("flex");
      }
      if (dotEl) dotEl.classList.add("hidden");
      if (avatarSlot) {
        avatarSlot.innerHTML = `<i data-lucide="user" class="w-5 h-5"></i>`;
        initIcons();
      }
    }
  }

  // ========================================================
  // SISTEMA DE FIDELIZACIÓN JEYCLUB PERÚ
  // ========================================================
  function isUserJeyClubMember() {
    if (!state.user) return false;
    return Boolean(state.profile?.jeyclub_member || state.user.user_metadata?.jeyclub_enrolled_v2);
  }

  function getUserJeyClubPoints() {
    if (!state.user || !isUserJeyClubMember()) return 0;
    const profPts = Number(state.profile?.jeyclub_points);
    const metaPts = Number(state.user.user_metadata?.jeyclub_points);
    const vals = [profPts, metaPts].filter(n => Number.isFinite(n) && n >= 0);
    if (vals.length === 0) return 0;
    return Math.floor(Math.max(...vals));
  }

  function hasJeyClubProfileBonus() {
    if (!state.user) return false;
    return Boolean(state.user.user_metadata?.jeyclub_profile_bonus ?? state.profile?.jeyclub_profile_bonus);
  }

  function getUserJeyClubReviews() {
    if (!state.user) return [];
    const list = state.user.user_metadata?.jeyclub_reviews;
    return Array.isArray(list) ? list : [];
  }

  function getJeyClubStatus(points = 0) {
    const pts = Math.max(0, Number(points) || 0);
    let current = JEYCLUB_LEVELS[0];
    for (const lvl of JEYCLUB_LEVELS) {
      if (pts >= lvl.min) current = lvl;
    }
    const nextLevel = JEYCLUB_LEVELS.find(l => l.level === current.level + 1) || null;
    if (!nextLevel) {
      return {
        points: pts,
        current,
        nextLevel: null,
        pointsToNext: 0,
        progressPct: 100
      };
    }
    const span = Math.max(1, nextLevel.min - (current.level === 1 ? 0 : current.min));
    const gained = Math.max(0, pts - (current.level === 1 ? 0 : current.min));
    const progressPct = Math.min(100, Math.round((gained / span) * 100));
    return {
      points: pts,
      current,
      nextLevel,
      pointsToNext: Math.max(0, nextLevel.min - pts),
      progressPct
    };
  }

  async function saveJeyClubDataToSupabase({ member, points, profileBonus, reviews } = {}) {
    if (!sb || !state.user) return false;
    const metaPayload = {};
    if (typeof member === "boolean") {
      metaPayload.jeyclub_member = member;
      metaPayload.jeyclub_enrolled_v2 = member;
    }
    if (typeof points === "number") metaPayload.jeyclub_points = Math.max(0, Math.floor(points));
    if (typeof profileBonus === "boolean") metaPayload.jeyclub_profile_bonus = profileBonus;
    if (Array.isArray(reviews)) metaPayload.jeyclub_reviews = reviews;

    const { data, error } = await sb.auth.updateUser({ data: metaPayload });
    if (error) {
      console.warn("Error guardando datos de JeyClub en Auth:", error);
      return false;
    }
    if (data && data.user) {
      state.user = data.user;
    }

    if (state.profile && Object.prototype.hasOwnProperty.call(state.profile, "jeyclub_points")) {
      const dbUpdate = {};
      if (typeof member === "boolean" && Object.prototype.hasOwnProperty.call(state.profile, "jeyclub_member")) {
        dbUpdate.jeyclub_member = member;
      }
      if (typeof points === "number") dbUpdate.jeyclub_points = metaPayload.jeyclub_points;
      if (typeof profileBonus === "boolean") dbUpdate.jeyclub_profile_bonus = profileBonus;
      if (Object.keys(dbUpdate).length > 0) {
        const { error: dbErr } = await sb.from("profiles").update(dbUpdate).eq("id", state.user.id);
        if (!dbErr) {
          state.profile = { ...state.profile, ...dbUpdate };
        }
      }
    }
    return true;
  }

  function renderJeyClubLevelsTableHTML(userPoints = 0, isMember = false) {
    const status = getJeyClubStatus(userPoints);
    return `
      <div class="overflow-x-auto rounded-2xl border border-neutral-200 bg-white shadow-xs">
        <table class="w-full text-left border-collapse min-w-[580px]">
          <thead>
            <tr class="bg-[#111111] text-white font-heading uppercase text-[11px] tracking-wider">
              <th class="py-3.5 px-5">Nivel</th>
              <th class="py-3.5 px-5">Puntos Necesarios</th>
              <th class="py-3.5 px-5">Beneficios Principales</th>
              <th class="py-3.5 px-5 text-right">Tu Estado</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-200 text-xs sm:text-sm">
            ${JEYCLUB_LEVELS.map(lvl => {
              const isCurrent = isMember && status.current.level === lvl.level;
              const isUnlocked = isMember && userPoints >= lvl.min;
              const missing = Math.max(0, lvl.min - userPoints);
              return `
                <tr class="${isCurrent ? "bg-amber-50/80" : "hover:bg-neutral-50"} transition">
                  <td class="py-4 px-5 font-heading font-black text-neutral-900">
                    <span class="inline-flex items-center gap-2">
                      <span class="w-2.5 h-2.5 rounded-full ${lvl.dotClass}"></span>
                      ${lvl.title}
                    </span>
                  </td>
                  <td class="py-4 px-5 font-bold text-neutral-800 whitespace-nowrap">${lvl.rangeLabel}</td>
                  <td class="py-4 px-5 text-neutral-600">${lvl.benefit}</td>
                  <td class="py-4 px-5 text-right whitespace-nowrap">
                    ${isCurrent ? `
                      <span class="inline-flex items-center gap-1.5 text-[11px] font-black bg-[#c5a059] text-black px-3 py-1 rounded-full uppercase">
                        Tu Nivel Actual
                      </span>
                    ` : isUnlocked ? `
                      <span class="inline-flex items-center gap-1 text-[11px] font-bold bg-green-100 text-green-800 px-3 py-1 rounded-full">
                        Desbloqueado
                      </span>
                    ` : `
                      <span class="inline-flex items-center text-[11px] font-bold bg-neutral-100 text-neutral-600 px-3 py-1 rounded-full">
                        ${isMember ? `Faltan ${missing.toLocaleString("es-PE")} pts` : `${lvl.min.toLocaleString("es-PE")} pts`}
                      </span>
                    `}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  function initJeyClubPage() {
    renderJeyClubPage();
    initIcons();
  }

  function renderJeyClubPage() {
    const box = document.getElementById("jeyclub-member-box");
    const tbody = document.getElementById("jeyclub-levels-table-body");
    const isMember = isUserJeyClubMember();
    const pts = getUserJeyClubPoints();
    const status = getJeyClubStatus(pts);

    if (tbody) {
      tbody.querySelectorAll("tr[data-level]").forEach(row => {
        const lvlNum = Number(row.getAttribute("data-level"));
        const lvlObj = JEYCLUB_LEVELS.find(l => l.level === lvlNum);
        const cell = row.querySelector(".level-status-cell");
        const isCurrent = isMember && status.current.level === lvlNum;
        const isUnlocked = isMember && lvlObj && pts >= lvlObj.min;
        row.classList.toggle("bg-amber-50/70", isCurrent);
        if (cell && lvlObj) {
          if (isCurrent) {
            cell.innerHTML = `<span class="text-xs font-black bg-[#c5a059] text-black px-3 py-1 rounded-full uppercase">Tu Nivel Actual</span>`;
          } else if (isUnlocked) {
            cell.innerHTML = `<span class="text-xs font-bold bg-green-100 text-green-800 px-3 py-1 rounded-full">Desbloqueado</span>`;
          } else if (isMember) {
            const missing = Math.max(0, lvlObj.min - pts);
            cell.innerHTML = `<span class="text-xs font-bold bg-neutral-100 text-neutral-700 px-3 py-1 rounded-full">Faltan ${missing.toLocaleString("es-PE")} pts</span>`;
          } else {
            cell.innerHTML = `<span class="text-xs font-bold bg-neutral-100 text-neutral-700 px-3 py-1 rounded-full">${lvlObj.min === 1 ? "Inicial" : lvlNum === 4 ? "Élite" : `${lvlObj.min.toLocaleString("es-PE")} pts`}</span>`;
          }
        }
      });
    }

    if (!box) return;

    if (isMember) {
      const displayName = state.profile?.full_name || state.user.user_metadata?.full_name || state.user.email.split("@")[0];
      const bonusDone = hasJeyClubProfileBonus();
      box.innerHTML = `
        <div class="space-y-5">
          <div class="flex items-center justify-between gap-3 border-b border-neutral-200 pb-4">
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-amber-700 block">Membresía Activa</span>
              <h3 class="font-heading font-black text-xl text-neutral-900 mt-0.5">Hola, ${displayName}</h3>
            </div>
            <span class="text-xs font-black bg-[#c5a059] text-black px-3.5 py-1.5 rounded-full uppercase shadow-xs">
              ${status.current.title}
            </span>
          </div>

          <div class="bg-[#111111] text-white rounded-2xl p-5">
            <div class="flex items-end justify-between gap-4">
              <div>
                <span class="text-[11px] uppercase tracking-widest text-neutral-400 font-bold block">Tus Puntos JeyClub</span>
                <span class="jeydixon-heavy text-4xl text-[#c5a059]">${pts.toLocaleString("es-PE")} <span class="text-lg text-white">PTS</span></span>
              </div>
              <div class="text-right text-xs text-neutral-300">
                ${status.nextLevel
                  ? `Faltan <strong class="text-white">${status.pointsToNext.toLocaleString("es-PE")} pts</strong><br/>para ${status.nextLevel.title}`
                  : `<strong class="text-[#c5a059]">Nivel Máximo Alcanzado</strong>`}
              </div>
            </div>
            <div class="mt-4 w-full h-2.5 bg-neutral-800 rounded-full overflow-hidden">
              <div class="h-full bg-[#c5a059] rounded-full transition-all duration-500" style="width: ${status.progressPct}%"></div>
            </div>
            <p class="mt-3 text-xs text-neutral-300 leading-relaxed">
              <strong class="text-white">Beneficio activo:</strong> ${status.current.benefit}
            </p>
          </div>

          ${!bonusDone ? `
            <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
              <p class="text-xs text-amber-950 font-medium">
                Completa tu perfil (nombre, teléfono y ciudad) y gana <strong>+100 puntos gratis</strong>.
              </p>
              <a href="account.html?tab=profile" class="btn-jeydixon-black py-2 px-3.5 text-[11px] whitespace-nowrap">Completar</a>
            </div>
          ` : `
            <div class="p-3.5 rounded-2xl bg-green-50 border border-green-200 text-xs text-green-800 font-semibold flex items-center gap-2">
              <i data-lucide="check-circle" class="w-4 h-4 flex-shrink-0"></i>
              <span>Bono de bienvenida (+300) y perfil completo (+100) acreditados.</span>
            </div>
          `}

          <div class="flex flex-col sm:flex-row gap-3 pt-1">
            <a href="account.html?tab=jeyclub" class="flex-1 btn-jeydixon-black text-center text-xs uppercase tracking-wider font-black py-3.5">
              Ver Mi Perfil y Puntos
            </a>
            <a href="index.html#seccion-catalogo" class="flex-1 btn-jeydixon-outline text-center text-xs font-bold py-3.5">
              Comprar y Sumar Puntos
            </a>
          </div>
        </div>
      `;
    } else if (state.user) {
      const displayName = state.profile?.full_name || state.user.user_metadata?.full_name || state.user.email.split("@")[0];
      box.innerHTML = `
        <div class="space-y-5">
          <div class="flex items-center justify-between gap-3 border-b border-neutral-200 pb-4">
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-amber-700 block">Activar Fidelización</span>
              <h3 class="font-heading font-black text-xl text-neutral-900 mt-0.5">Hola, ${escapeHTML(displayName)}</h3>
            </div>
            <span class="text-xs font-black bg-neutral-100 text-neutral-700 px-3 py-1 rounded-full">0 PTS</span>
          </div>

          <p class="text-xs sm:text-sm text-neutral-600 leading-relaxed">
            Tu cuenta de tienda está conectada (<strong class="text-black">${escapeHTML(state.user.email)}</strong>), pero <strong>aún no te has inscrito en JeyClub</strong>. Afíliate gratis aquí para activar el sistema de puntos y recibir tus primeros <strong class="text-amber-700">+300 puntos</strong>.
          </p>

          <form onsubmit="enrollLoggedInUserInJeyClub(event)" class="space-y-3">
            <label class="flex items-start gap-2.5 text-[11px] text-neutral-600 cursor-pointer bg-neutral-50 p-3 rounded-xl border border-neutral-200">
              <input id="jc-enroll-adult-check" type="checkbox" required class="mt-0.5 accent-black rounded" />
              <span>Confirmo que tengo al menos <strong>18 años</strong>, resido legalmente en <strong>Perú</strong> y deseo unirme gratis a <strong>JeyClub</strong>.</span>
            </label>
            <button id="jc-enroll-btn" type="submit" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black shadow-lg">
              Unirme Gratis a JeyClub (+300 pts)
            </button>
          </form>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div>
          <div class="flex items-center justify-between gap-2 mb-4">
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-amber-700 block">Registro Oficial Perú</span>
              <h3 class="font-heading font-black text-xl sm:text-2xl text-neutral-900">ÚNETE GRATIS A JEYCLUB</h3>
            </div>
            <span class="text-[11px] font-black bg-[#c5a059] text-black px-3 py-1 rounded-full">+300 PTS</span>
          </div>

          <div id="jeyclub-auth-feedback" class="hidden mb-4 p-3 rounded-xl text-xs font-semibold"></div>

          <form onsubmit="submitJeyClubJoinForm(event)" class="space-y-3">
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">Nombre completo</label>
              <input id="jc-name" type="text" required placeholder="Ej. Carlos Mendoza" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">Celular (opcional +100 pts)</label>
                <input id="jc-phone" type="tel" placeholder="987 654 321" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
              </div>
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">Ciudad en Perú</label>
                <input id="jc-city" type="text" value="Lima" required class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">Correo electrónico</label>
              <input id="jc-email" type="email" required placeholder="tu@correo.com" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1">Contraseña (mín. 6 caracteres)</label>
              <input id="jc-password" type="password" required minlength="6" placeholder="••••••••" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <label class="flex items-start gap-2.5 text-[11px] text-neutral-600 pt-1 cursor-pointer">
              <input id="jc-adult-check" type="checkbox" required class="mt-0.5 accent-black rounded" />
              <span>Confirmo que tengo al menos <strong>18 años</strong>, resido legalmente en <strong>Perú</strong> y acepto los términos gratuitos de JeyClub.</span>
            </label>
            <button id="jc-submit-btn" type="submit" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black shadow-lg">
              Crear Mi Cuenta JeyClub (+300 pts)
            </button>
          </form>

          <p class="mt-4 text-center text-xs text-neutral-600">
            ¿Ya tienes cuenta en Jeydixon? <a href="account.html" class="font-bold text-black underline">Inicia sesión aquí</a>
          </p>
        </div>
      `;
    }
  }

  window.enrollLoggedInUserInJeyClub = async function(e) {
    e.preventDefault();
    if (!sb || !state.user) return;
    const isAdult = document.getElementById("jc-enroll-adult-check")?.checked;
    if (!isAdult) {
      showToast("Debes confirmar que tienes al menos 18 años y resides en Perú.");
      return;
    }

    const btn = document.getElementById("jc-enroll-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Activando membresía..."; }

    const fullName = state.profile?.full_name || state.user.user_metadata?.full_name || "";
    const phone = state.profile?.phone || state.user.user_metadata?.phone || "";
    const city = state.profile?.city || state.user.user_metadata?.city || "";
    const profileReady = Boolean(fullName.trim() && phone.trim() && city.trim());
    const initialPts = profileReady ? 400 : 300;

    await saveJeyClubDataToSupabase({
      member: true,
      points: initialPts,
      profileBonus: profileReady
    });

    if (btn) { btn.disabled = false; btn.textContent = "Unirme Gratis a JeyClub (+300 pts)"; }
    updateHeaderAuthUI();
    renderJeyClubPage();
    initIcons();
    showToast(`¡Bienvenido a JeyClub! Se acreditaron +${initialPts} puntos iniciales.`);
  };

  window.submitJeyClubJoinForm = async function(e) {
    e.preventDefault();
    if (!sb) return;
    const fullName = document.getElementById("jc-name").value.trim();
    const phone = document.getElementById("jc-phone").value.trim();
    const city = document.getElementById("jc-city").value.trim() || "Lima";
    const email = document.getElementById("jc-email").value.trim();
    const password = document.getElementById("jc-password").value;
    const isAdult = document.getElementById("jc-adult-check")?.checked;

    if (!isAdult) {
      showAuthFeedback("Debes confirmar que tienes al menos 18 años y resides en Perú.", true, "jeyclub-auth-feedback");
      return;
    }

    const completeProfile = Boolean(fullName && phone && city);
    const startingPoints = completeProfile ? 400 : 300;
    const btn = document.getElementById("jc-submit-btn");
    if (btn) { btn.disabled = true; btn.textContent = "Activando tu membresía..."; }

    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
          city,
          jeyclub_member: true,
          jeyclub_enrolled_v2: true,
          jeyclub_points: startingPoints,
          jeyclub_profile_bonus: completeProfile,
          jeyclub_reviews: []
        },
        emailRedirectTo: new URL("jeyclub.html", window.location.href).href
      }
    });

    if (btn) { btn.disabled = false; btn.textContent = "Crear Mi Cuenta JeyClub (+300 pts)"; }

    if (error) {
      showAuthFeedback(error.message || "No se pudo completar el registro.", true, "jeyclub-auth-feedback");
      return;
    }

    if (data && data.session && data.user) {
      await handleSignedInUser(data.user);
      showToast(`¡Bienvenido a JeyClub! Empezaste con ${startingPoints} puntos.`);
      renderJeyClubPage();
      initIcons();
    } else {
      showAuthFeedback("¡Registro exitoso! Revisa tu correo para activar tu membresía JeyClub.", false, "jeyclub-auth-feedback");
    }
  };

  function renderProductReviewBox(productId) {
    const box = document.getElementById("pd-review-box");
    if (!box || !productId) return;
    const reviews = getUserJeyClubReviews();
    const existing = reviews.find(r => r.productId === productId);

    if (!state.user) {
      box.innerHTML = `
        <div class="flex items-start justify-between gap-3">
          <div>
            <span class="inline-flex items-center gap-1.5 text-[10px] font-black bg-[#c5a059] text-black px-2.5 py-0.5 rounded-full uppercase">JeyClub · +50 Puntos</span>
            <h3 class="font-heading font-black text-base text-neutral-900 mt-1.5">Opina sobre este producto</h3>
            <p class="text-xs text-neutral-600 mt-1">Inicia sesión con tu cuenta gratuita de JeyClub y gana <strong>+50 pts</strong> al publicar tu reseña.</p>
          </div>
          <a href="jeyclub.html" class="btn-jeydixon-black py-2 px-4 text-[11px] whitespace-nowrap">Unirse / Entrar</a>
        </div>
      `;
      return;
    }

    if (!isUserJeyClubMember()) {
      box.innerHTML = `
        <div class="flex items-start justify-between gap-3">
          <div>
            <span class="inline-flex items-center gap-1.5 text-[10px] font-black bg-[#c5a059] text-black px-2.5 py-0.5 rounded-full uppercase">JeyClub · +50 Puntos</span>
            <h3 class="font-heading font-black text-base text-neutral-900 mt-1.5">Opina sobre este producto</h3>
            <p class="text-xs text-neutral-600 mt-1">Afíliate gratis a <strong>JeyClub</strong> para activar tu sistema de puntos y ganar <strong>+50 pts</strong> por reseña.</p>
          </div>
          <a href="jeyclub.html" class="btn-jeydixon-black py-2 px-4 text-[11px] whitespace-nowrap">Unirme a JeyClub</a>
        </div>
      `;
      return;
    }

    if (existing) {
      box.innerHTML = `
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="inline-flex items-center gap-1.5 text-[10px] font-black bg-green-100 text-green-800 px-2.5 py-0.5 rounded-full uppercase">Reseña Publicada · +50 pts abonados</span>
            <span class="text-xs font-bold text-amber-600">${"★".repeat(existing.rating || 5)}</span>
          </div>
          <p class="text-xs text-neutral-700 italic bg-neutral-50 p-3 rounded-xl border border-neutral-200">"${escapeHTML(existing.comment)}"</p>
        </div>
      `;
      return;
    }

    box.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2 mb-2">
          <h3 class="font-heading font-black text-base text-neutral-900 uppercase tracking-tight">Tu Reseña JeyClub</h3>
          <span class="text-[11px] font-black bg-[#c5a059] text-black px-2.5 py-0.5 rounded-full">+50 PTS</span>
        </div>
        <form onsubmit="submitProductReview(event, '${productId}')" class="space-y-2.5">
          <div class="flex items-center gap-3">
            <label class="text-xs font-bold text-neutral-700">Calificación:</label>
            <select id="pd-review-rating" class="px-3 py-1.5 rounded-lg border border-neutral-300 text-xs font-bold focus:outline-none focus:border-black">
              <option value="5">5 estrellas — Excelente</option>
              <option value="4">4 estrellas — Muy bueno</option>
              <option value="3">3 estrellas — Bueno</option>
            </select>
          </div>
          <textarea id="pd-review-text" rows="2" required minlength="6" placeholder="Cuéntanos qué te pareció este producto para sumar +50 puntos..." class="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-black"></textarea>
          <button type="submit" class="btn-jeydixon-black py-2.5 px-5 text-xs uppercase tracking-wider font-black">
            Enviar Reseña (+50 pts)
          </button>
        </form>
      </div>
    `;
  }
  window.renderProductReviewBox = renderProductReviewBox;

  window.submitProductReview = async function(e, productId) {
    e.preventDefault();
    if (!sb || !state.user || !isUserJeyClubMember()) return;
    const rating = Number(document.getElementById("pd-review-rating")?.value || 5);
    const comment = document.getElementById("pd-review-text")?.value.trim();
    if (!comment) return;

    const reviews = getUserJeyClubReviews();
    if (reviews.some(r => r.productId === productId)) return;

    const nextReviews = [...reviews, { productId, rating, comment, createdAt: new Date().toISOString() }];
    const nextPoints = getUserJeyClubPoints() + 50;
    const ok = await saveJeyClubDataToSupabase({ points: nextPoints, reviews: nextReviews });
    if (ok) {
      updateHeaderAuthUI();
      renderProductReviewBox(productId);
      initIcons();
      showToast("¡Gracias por tu reseña! Ganaste +50 pts en JeyClub.");
    }
  };

  // ========================================================
  // DASHBOARD ADMINISTRADOR INTEGRADO (ACCESO EXCLUSIVO)
  // ========================================================
  const ORDER_FLOW_STEPS = ["Pendiente", "Aprobado", "En Preparación", "Enviado", "Entregado"];

  function renderOrderTimelineHTML(status) {
    const st = status || "Pendiente";
    if (st === "Cancelado") {
      return `
        <div class="mt-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-[11px] font-bold text-red-700">
          ✕ Pedido cancelado
        </div>
      `;
    }
    const normalized = st === "En Camino" ? "Enviado" : st;
    const activeIdx = Math.max(0, ORDER_FLOW_STEPS.indexOf(normalized));
    return `
      <div class="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1">
        ${ORDER_FLOW_STEPS.map((step, idx) => {
          const done = idx <= activeIdx;
          const isCurrent = idx === activeIdx;
          return `
            <div class="flex items-center gap-1.5 flex-1 min-w-[78px]">
              <div class="flex-1">
                <div class="h-1.5 rounded-full ${done ? (st === "Pendiente" ? "bg-amber-500" : "bg-emerald-600") : "bg-neutral-200"}"></div>
                <span class="block mt-1 text-[10px] ${isCurrent ? "font-black text-neutral-900" : done ? "font-bold text-neutral-700" : "font-medium text-neutral-400"} whitespace-nowrap">${step}</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function initAdminDashboardPage() {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    if (tabParam && ["overview", "orders", "customers", "catalog", "promos", "security"].includes(tabParam)) {
      state.adminTab = tabParam;
    }
    renderAdminDashboard();
    initIcons();
  }

  window.approveAdminOrder = async function(orderId) {
    if (!sb || !isCurrentUserAdmin() || !orderId) return;
    const ord = state.adminOrders.find(o => o.id === orderId);
    const custProf = state.adminProfiles.find(p => p.id === ord?.user_id);
    const custIsJeyClub = Boolean(custProf?.jeyclub_member);
    const pendingPts = custIsJeyClub ? Number(ord?.points_earned || calculateJeyClubPointsForPurchase(ord?.total || 0)) : 0;

    // 1. Intentar vía función RPC atómica (actualiza pedido a 'Aprobado' y acredita puntos en Postgres)
    const { data: rpcData, error: rpcErr } = await sb.rpc("admin_approve_order", { target_order_id: orderId });
    if (!rpcErr && rpcData) {
      if (ord) {
        ord.status = "Aprobado";
        ord.points_awarded = custIsJeyClub;
      }
      await loadAdminDashboardData();
      renderAdminDashboard();
      initIcons();
      const added = custIsJeyClub ? Number(rpcData.points_added ?? pendingPts) : 0;
      showToast(added > 0
        ? `¡Pedido confirmado como Aprobado! +${added} pts JeyClub sumados al cliente.`
        : "¡Pedido confirmado como Aprobado!");
      return;
    }

    // 2. Fallback si aún no se ejecutó el nuevo supabase-schema.sql
    const { error: updErr } = await sb
      .from("orders")
      .update({ status: "Aprobado" })
      .eq("id", orderId);

    if (updErr) {
      showToast("No se pudo aprobar el pedido: ejecuta el archivo supabase-schema.sql actualizado en Supabase.");
      return;
    }

    if (ord && custIsJeyClub && !ord.points_awarded && ord.user_id && pendingPts > 0) {
      if (custProf) {
        const nextPts = Number(custProf.jeyclub_points ?? 0) + pendingPts;
        await sb.from("profiles").update({ jeyclub_points: nextPts }).eq("id", ord.user_id);
      }
      ord.points_awarded = true;
    }
    if (ord) ord.status = "Aprobado";
    await loadAdminDashboardData();
    renderAdminDashboard();
    initIcons();
    showToast(custIsJeyClub && pendingPts > 0
      ? `Pedido confirmado como Aprobado (+${pendingPts} pts JeyClub).`
      : "¡Pedido confirmado como Aprobado!");
  };

  function buildDraftFromProduct(productOrNull, presetCategory = null) {
    const existing = productOrNull || null;
    const rawCat = existing?.category || presetCategory || (
      state.adminCatalogFilter === "ropa" ? "Ropa"
      : state.adminCatalogFilter === "perfumes" ? "Perfumes"
      : state.adminCatalogFilter === "cremas" ? "Cremas"
      : "Zapatos"
    );
    const cfg = getCategoryConfig(rawCat);
    const isCremas = cfg.slug === "cremas";
    const initialGallery = existing
      ? (Array.isArray(existing.images) && existing.images.length > 0
          ? [...existing.images]
          : [existing.image, existing.hoverImage].filter((v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx))
      : [];
    while (initialGallery.length < 2) initialGallery.push("");

    return {
      id: existing?.id || null,
      category: cfg.label,
      categorySlug: cfg.slug,
      name: existing?.name || "",
      sku: existing?.sku || "",
      brand: existing?.brand || (isCremas ? "Jeydixon Skin Lab" : cfg.slug === "perfumes" ? "Jeydixon Fragrances Lab" : "Jeydixon"),
      subCategory: existing?.subCategory || cfg.defaultSubCategory,
      subtitle: existing?.subtitle || "",
      badge: existing ? (existing.badge || "") : "Nuevo",
      badgeColor: existing?.badgeColor || resolveBadgeColorClass(existing ? existing.badge : "Nuevo"),
      price: existing ? String(Number(existing.price).toFixed(2)) : "",
      originalPrice: existing?.originalPrice ? String(Number(existing.originalPrice).toFixed(2)) : "",
      costPrice: existing?.costPrice !== null && existing?.costPrice !== undefined ? String(Number(existing.costPrice).toFixed(2)) : "",
      stock: existing ? String(existing.stock ?? 0) : "15",
      sizes: Array.isArray(existing?.sizes) && existing.sizes.length > 0
        ? [...existing.sizes.filter(s => !(isCremas && s === "Estándar"))]
        : [...cfg.defaultSizes],
      images: initialGallery,
      image: initialGallery[0] || "",
      hoverImage: initialGallery[1] || "",
      description: existing?.description || ""
    };
  }

  function renderSubCategoryChipsHTML(cfg, currentSub) {
    return cfg.subCategories.map(sc => `
      <button type="button" onclick="selectAdminDraftSubCategory('${escapeHTML(sc)}')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${currentSub === sc ? "bg-black text-white border-black" : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"}">
        ${escapeHTML(sc)}
      </button>
    `).join("");
  }

  function renderBadgeChipsHTML(cfg, currentBadge) {
    const coreBadges = ["Precio Hot", "Precio Oferta", "Nuevo", "Exclusivo", "Más Vendido"];
    const customList = Array.isArray(state.customBadges) ? state.customBadges.map(b => b.label) : [];
    const allBadges = [];
    [...coreBadges, ...cfg.badgeOptions, ...customList].forEach(b => {
      if (b && !allBadges.some(x => x.toLowerCase() === b.toLowerCase())) {
        allBadges.push(b);
      }
    });
    return `
      ${allBadges.map(bg => {
        const isSel = currentBadge === bg;
        const colorCls = resolveBadgeColorClass(bg);
        return `
          <button type="button" onclick="selectAdminDraftBadge('${escapeHTML(bg)}')" class="px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${isSel ? `${colorCls} border-black ring-2 ring-black/20` : "bg-white text-neutral-700 border-neutral-200 hover:border-neutral-400"}">
            ${escapeHTML(bg)}
          </button>
        `;
      }).join("")}
      <button type="button" onclick="selectAdminDraftBadge('')" class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${!currentBadge ? "bg-black text-white border-black" : "bg-white text-neutral-500 border-neutral-200 hover:border-neutral-400"}">
        Sin etiqueta
      </button>
    `;
  }

  function renderCategorySpecificSectionHTML(cfg, d) {
    const activeSizes = Array.isArray(d.sizes) ? d.sizes : [];
    const customSizes = activeSizes.filter(s => !cfg.sizePresets.includes(s));
    const allChipSizes = [...cfg.sizePresets, ...customSizes];

    if (cfg.supportsSizes) {
      return `
        <div>
          <h4 class="text-xs font-black uppercase tracking-wider text-neutral-900">4. ${cfg.sizeTitle}</h4>
          <p class="text-[11px] text-neutral-500">${cfg.sizeHelper}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          ${allChipSizes.map(sz => {
            const active = activeSizes.includes(sz);
            return `
              <button
                type="button"
                onclick="toggleAdminDraftSize('${escapeHTML(sz)}')"
                class="px-3 py-1.5 rounded-xl text-xs font-bold border ${active
                  ? "bg-black text-white border-black shadow-xs"
                  : "bg-white text-neutral-700 border-neutral-300 hover:border-black"}"
              >
                ${escapeHTML(sz)}
              </button>
            `;
          }).join("")}
        </div>
        <div class="flex items-center gap-2 pt-1">
          <input id="adm-custom-size-input" type="text" placeholder="${(cfg.slug === "perfumes" || cfg.slug === "cremas") ? "Ej. 120 ml" : cfg.slug === "ropa" ? "Ej. XXXL" : "Ej. US 12 (45)"}" onkeydown="if(event.key==='Enter'){event.preventDefault(); addAdminDraftCustomSize();}" class="flex-1 px-3 py-2 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black" />
          <button type="button" onclick="addAdminDraftCustomSize()" class="px-3.5 py-2 rounded-xl border border-neutral-300 hover:border-black text-xs font-bold text-neutral-800 bg-neutral-50 hover:bg-white">+ Agregar</button>
        </div>
        <div>
          <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Subtítulo corto (opcional)</label>
          <input id="adm-prod-subtitle" type="text" value="${escapeHTML(d.subtitle)}" oninput="syncAdminDraftField('subtitle', this.value)" placeholder="${escapeHTML(cfg.subtitlePlaceholder)}" class="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black" />
        </div>
      `;
    }

    return `
      <div class="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-black text-white flex items-center justify-center flex-shrink-0">
            <i data-lucide="droplets" class="w-4 h-4"></i>
          </div>
          <div>
            <span class="text-xs font-black text-neutral-900 block">Apartado Cremas · Sin Tallas</span>
            <span class="text-[11px] text-neutral-500">Esta categoría se vende de forma directa sin selector de tallas.</span>
          </div>
        </div>
      </div>
      <div>
        <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Activos / Beneficio clave (Subtítulo)</label>
        <input id="adm-prod-subtitle" type="text" value="${escapeHTML(d.subtitle)}" oninput="syncAdminDraftField('subtitle', this.value)" placeholder="${escapeHTML(cfg.subtitlePlaceholder)}" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black" />
      </div>
    `;
  }

  function renderPreviewSizeRowHTML(cfg, activeSizes) {
    return `
      <span class="text-[10px] text-neutral-400 font-medium">${cfg.supportsSizes ? `${activeSizes.length} ${(cfg.slug === "perfumes" || cfg.slug === "cremas") ? "presentaciones (ml)" : "tallas"}` : "Sin talla · Venta directa"}</span>
      ${cfg.supportsSizes && activeSizes[0]
        ? `<span class="text-[10px] font-bold bg-neutral-100 text-neutral-700 px-2 py-0.5 rounded">${escapeHTML(activeSizes[0])}</span>`
        : ""
      }
    `;
  }

  function renderMediaSectionInnerHTML(d) {
    const gallery = Array.isArray(d.images) && d.images.length >= 2 ? d.images : [d.image || "", d.hoverImage || ""];
    d.images = gallery;
    d.image = gallery[0] || "";
    d.hoverImage = gallery[1] || "";

    return `
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 class="text-xs font-black uppercase tracking-wider text-neutral-900">1. Imágenes del Producto (${gallery.filter(Boolean).length} cargadas)</h4>
          <p class="text-[11px] text-neutral-500">Agrega 2, 3, 4 o más fotos desde tu dispositivo o pegando una URL.</p>
        </div>
        <div class="flex items-center gap-2">
          ${gallery[0] && gallery[1] ? `
            <button type="button" onclick="swapProductDraftImages()" class="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-700 hover:text-black border border-neutral-200 rounded-lg px-2.5 py-1 hover:bg-neutral-50">
              <i data-lucide="arrow-left-right" class="w-3 h-3"></i>
              <span>Intercambiar 1↔2</span>
            </button>
          ` : ""}
          ${gallery.length < 8 ? `
            <button type="button" onclick="addProductDraftImageSlot()" class="inline-flex items-center gap-1 text-[11px] font-bold bg-black text-white rounded-lg px-2.5 py-1 hover:bg-neutral-800">
              <i data-lucide="plus" class="w-3 h-3"></i>
              <span>Agregar foto</span>
            </button>
          ` : ""}
        </div>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
        ${gallery.map((imgUrl, idx) => renderImageUploadSlot(idx, idx === 0 ? "Imagen 1 (Principal)" : `Imagen ${idx + 1}`, idx === 0, imgUrl)).join("")}
      </div>
    `;
  }

  function updateAdminCategorySectionsInPlace() {
    const d = state.productDraft;
    if (!d) return;
    const cfg = getCategoryConfig(d.category);
    const activeSizes = Array.isArray(d.sizes) ? d.sizes : [];
    const isEditing = Boolean(state.editingProductId);

    document.querySelectorAll(".adm-cat-tab-btn").forEach(btn => {
      const catSlug = btn.getAttribute("data-cat-slug");
      const isSel = catSlug === cfg.slug;
      btn.classList.toggle("bg-[#111111]", isSel);
      btn.classList.toggle("text-white", isSel);
      btn.classList.toggle("shadow-sm", isSel);
      btn.classList.toggle("text-neutral-600", !isSel);
      btn.classList.toggle("hover:text-black", !isSel);
      btn.classList.toggle("hover:bg-white/70", !isSel);
    });

    const titleEl = document.getElementById("adm-modal-title");
    if (titleEl) titleEl.textContent = isEditing ? `Editar: ${d.name || "Producto"}` : `Publicar en ${cfg.label}`;

    const nameInput = document.getElementById("adm-prod-name");
    if (nameInput) nameInput.placeholder = cfg.namePlaceholder;

    const brandInput = document.getElementById("adm-prod-brand");
    if (brandInput && brandInput.value !== d.brand) brandInput.value = d.brand;

    const skuInput = document.getElementById("adm-prod-sku");
    if (skuInput) skuInput.placeholder = `${cfg.skuPrefix}-001`;

    const subInput = document.getElementById("adm-prod-subcategory");
    if (subInput) {
      subInput.value = d.subCategory;
      subInput.placeholder = cfg.defaultSubCategory;
    }

    const subChipsEl = document.getElementById("adm-subcategory-chips");
    if (subChipsEl) subChipsEl.innerHTML = renderSubCategoryChipsHTML(cfg, d.subCategory);

    const badgeInput = document.getElementById("adm-prod-badge");
    if (badgeInput && badgeInput.value !== d.badge) badgeInput.value = d.badge;

    const badgeChipsEl = document.getElementById("adm-badge-chips");
    if (badgeChipsEl) badgeChipsEl.innerHTML = renderBadgeChipsHTML(cfg, d.badge);

    const specSectionEl = document.getElementById("adm-category-specific-section");
    if (specSectionEl) specSectionEl.innerHTML = renderCategorySpecificSectionHTML(cfg, d);

    const prevCatPill = document.getElementById("adm-prev-cat-pill");
    if (prevCatPill) prevCatPill.textContent = cfg.label;

    const prevSizeRow = document.getElementById("adm-prev-size-row");
    if (prevSizeRow) prevSizeRow.innerHTML = renderPreviewSizeRowHTML(cfg, activeSizes);

    const footerCatInfo = document.getElementById("adm-footer-cat-info");
    if (footerCatInfo) {
      footerCatInfo.innerHTML = `Categoría activa: <strong class="text-black">${cfg.label}</strong>${cfg.supportsSizes ? ` · ${activeSizes.length} opciones` : " · Sin tallas"}`;
    }

    const footerSubmitBtn = document.getElementById("adm-footer-submit-btn");
    if (footerSubmitBtn) {
      footerSubmitBtn.textContent = isEditing ? "Guardar Cambios" : `Publicar en ${cfg.label}`;
    }

    updateAdminPreviewDOM();
    initIcons();
  }

  function updateAdminMediaInPlace() {
    const d = state.productDraft;
    if (!d) return;
    const mediaSectionEl = document.getElementById("adm-media-section");
    if (mediaSectionEl) mediaSectionEl.innerHTML = renderMediaSectionInnerHTML(d);

    const prevImgBox = document.getElementById("adm-prev-img-slot");
    if (prevImgBox) {
      prevImgBox.innerHTML = d.image
        ? `<img src="${escapeHTML(d.image)}" alt="Vista previa" class="w-full h-full object-cover object-center" />`
        : `<div class="flex flex-col items-center text-neutral-400"><i data-lucide="image" class="w-8 h-8 mb-1.5"></i><span class="text-[11px] font-medium">Sin imagen aún</span></div>`;
    }

    const prevHoverNote = document.getElementById("adm-prev-hover-note");
    if (prevHoverNote) {
      if (d.hoverImage) {
        prevHoverNote.innerHTML = `
          <div class="max-w-xs mx-auto w-full flex items-center gap-2.5 bg-white border border-neutral-200 rounded-xl p-2">
            <img src="${escapeHTML(d.hoverImage)}" alt="Hover preview" class="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
            <span class="text-[11px] text-neutral-600 font-medium">Imagen alternativa activa al pasar el cursor</span>
          </div>
        `;
      } else {
        prevHoverNote.innerHTML = "";
      }
    }

    initIcons();
  }

  function refreshAdminModalOnly() {
    const modalRoot = document.getElementById("admin-product-modal-root");
    if (modalRoot) {
      modalRoot.innerHTML = state.showProductForm ? renderAdminProductStudioHTML() : "";
      initIcons();
    } else {
      renderAdminDashboard();
      initIcons();
    }
  }

  function updateAdminPreviewDOM() {
    const d = state.productDraft;
    if (!d) return;
    const cfg = getCategoryConfig(d.category);
    const priceNum = parseFloat(d.price) || 0;
    const origNum = parseFloat(d.originalPrice) || 0;
    const discountPct = origNum > priceNum && priceNum > 0
      ? Math.round(((origNum - priceNum) / origNum) * 100)
      : 0;

    const elName = document.getElementById("adm-prev-name");
    const elBrandSub = document.getElementById("adm-prev-subcat");
    const elSubtitle = document.getElementById("adm-prev-subtitle");
    const elPrice = document.getElementById("adm-prev-price");
    const elOrig = document.getElementById("adm-prev-orig");
    const elDisc = document.getElementById("adm-prev-discount");
    const elUsd = document.getElementById("adm-prev-usd");
    const elBadge = document.getElementById("adm-prev-badge");
    const elMargin = document.getElementById("adm-prod-margin-preview");

    if (elName) elName.textContent = d.name.trim() || "Nombre del producto";
    if (elBrandSub) elBrandSub.textContent = `${(d.brand || "Jeydixon").trim()} · ${(d.subCategory || cfg.defaultSubCategory).trim()}`;
    if (elSubtitle) elSubtitle.textContent = d.subtitle.trim() || cfg.subtitlePlaceholder.replace(/^Ej\.\s*/i, "");
    if (elPrice) elPrice.textContent = priceNum > 0 ? formatPrice(priceNum) : formatPrice(0);
    if (elUsd) elUsd.textContent = priceNum > 0 ? `≈ ${formatPrice(priceNum, state.currency === "USD" ? "PEN" : "USD")}` : "";
    if (elOrig) {
      if (origNum > priceNum && priceNum > 0) {
        elOrig.textContent = formatPrice(origNum);
        elOrig.classList.remove("hidden");
      } else {
        elOrig.classList.add("hidden");
      }
    }
    if (elDisc) {
      if (discountPct > 0) {
        elDisc.textContent = `-${discountPct}%`;
        elDisc.classList.remove("hidden");
      } else {
        elDisc.classList.add("hidden");
      }
    }
    if (elBadge) {
      const b = (d.badge || "").trim();
      if (b) {
        elBadge.textContent = b;
        elBadge.className = `${d.badgeColor || resolveBadgeColorClass(b)} absolute top-2.5 left-2.5 text-[10px] font-black px-2.5 py-0.5 rounded uppercase tracking-wider`;
      } else {
        elBadge.classList.add("hidden");
      }
    }
    if (elMargin) {
      const costNum = parseFloat(d.costPrice);
      if (Number.isFinite(costNum) && costNum > 0 && priceNum > 0) {
        const profit = priceNum - costNum;
        const marginPct = (profit / priceNum) * 100;
        elMargin.innerHTML = `<span class="${profit >= 0 ? "text-green-700" : "text-red-700"} font-bold">Ganancia estimada: ${profit >= 0 ? "+" : "-"}${formatPrice(Math.abs(profit))} (${marginPct.toFixed(1)}% margen)</span>`;
      } else {
        elMargin.innerHTML = `<span class="text-neutral-400">Ingresa Precio Costo y Precio Ahora para ver tu margen neto (solo visible para Admin).</span>`;
      }
    }
  }

  function compressProductImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith("image/")) {
        reject(new Error("Selecciona una imagen válida (JPG, PNG o WebP)."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
      reader.onload = ev => {
        const img = new Image();
        img.onerror = () => reject(new Error("Archivo de imagen dañado o incompatible."));
        img.onload = () => {
          const maxDim = 960;
          let targetW = img.width || 800;
          let targetH = img.height || 800;
          if (targetW > maxDim || targetH > maxDim) {
            if (targetW >= targetH) {
              targetH = Math.round((targetH / targetW) * maxDim);
              targetW = maxDim;
            } else {
              targetW = Math.round((targetW / targetH) * maxDim);
              targetH = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, targetW, targetH);

          let outUrl = canvas.toDataURL("image/webp", 0.84);
          if (!outUrl.startsWith("data:image/webp")) {
            ctx.globalCompositeOperation = "destination-over";
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, targetW, targetH);
            outUrl = canvas.toDataURL("image/jpeg", 0.84);
          }
          resolve(outUrl);
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  window.openAdminProductForm = function(productId = null, presetCategory = null) {
    if (!isCurrentUserAdmin()) return;
    const existing = productId ? PRODUCTS.find(p => p.id === productId) : null;
    state.editingProductId = productId;
    state.productDraft = buildDraftFromProduct(existing, presetCategory);
    state.productImageBusySlot = null;
    state.showProductForm = true;
    state.adminTab = "catalog";
    refreshAdminModalOnly();
  };

  window.closeAdminProductForm = function() {
    state.showProductForm = false;
    state.editingProductId = null;
    state.productDraft = null;
    state.productImageBusySlot = null;
    refreshAdminModalOnly();
  };

  window.setAdminDraftCategory = function(categoryLabel) {
    if (!state.productDraft) return;
    const prevCfg = getCategoryConfig(state.productDraft.category);
    const nextCfg = getCategoryConfig(categoryLabel);
    state.productDraft.category = nextCfg.label;
    state.productDraft.categorySlug = nextCfg.slug;

    if (prevCfg.slug !== nextCfg.slug || !Array.isArray(state.productDraft.sizes) || state.productDraft.sizes.length === 0) {
      state.productDraft.sizes = [...nextCfg.defaultSizes];
    }

    if (!state.productDraft.subCategory || prevCfg.subCategories.includes(state.productDraft.subCategory) || state.productDraft.subCategory === prevCfg.defaultSubCategory) {
      state.productDraft.subCategory = nextCfg.defaultSubCategory;
    }

    if (!state.editingProductId && (!state.productDraft.brand || ["Jeydixon", "Jeydixon Skin Lab", "Jeydixon Fragrances Lab"].includes(state.productDraft.brand))) {
      state.productDraft.brand = nextCfg.slug === "cremas"
        ? "Jeydixon Skin Lab"
        : nextCfg.slug === "perfumes"
          ? "Jeydixon Fragrances Lab"
          : "Jeydixon";
    }

    updateAdminCategorySectionsInPlace();
  };

  window.syncAdminDraftField = function(field, value) {
    if (!state.productDraft) return;
    state.productDraft[field] = value;
    updateAdminPreviewDOM();
  };

  window.generateAdminDraftSku = function() {
    if (!state.productDraft) return;
    const cfg = getCategoryConfig(state.productDraft.category);
    const nameWords = (state.productDraft.name || "NEW").replace(/[^a-zA-Z0-9\s]/g, "").trim().split(/\s+/).filter(Boolean);
    const slugTag = (nameWords[0] || "PRO").slice(0, 4).toUpperCase();
    const rand = Math.floor(100 + Math.random() * 900);
    state.productDraft.sku = `${cfg.skuPrefix}-${slugTag}-${rand}`;
    const skuInput = document.getElementById("adm-prod-sku");
    if (skuInput) skuInput.value = state.productDraft.sku;
  };

  window.selectAdminDraftSubCategory = function(subCat) {
    if (!state.productDraft) return;
    state.productDraft.subCategory = subCat;
    updateAdminCategorySectionsInPlace();
  };

  window.selectAdminDraftBadge = function(badgeText) {
    if (!state.productDraft) return;
    state.productDraft.badge = badgeText;
    state.productDraft.badgeColor = resolveBadgeColorClass(badgeText, "bg-black text-white");
    const badgeInput = document.getElementById("adm-prod-badge");
    if (badgeInput) badgeInput.value = badgeText;
    updateAdminCategorySectionsInPlace();
  };

  window.addAdminCustomBadge = function() {
    if (!state.productDraft) return;
    const labelInput = document.getElementById("adm-new-badge-label");
    const colorSelect = document.getElementById("adm-new-badge-color");
    const label = (labelInput?.value || "").trim();
    const colorClass = colorSelect?.value || "bg-red-600 text-white";
    if (!label) {
      showToast("Escribe el nombre de la nueva etiqueta.");
      return;
    }
    const existingList = Array.isArray(state.customBadges) ? [...state.customBadges] : [];
    const idx = existingList.findIndex(b => b.label.toLowerCase() === label.toLowerCase());
    if (idx >= 0) existingList[idx] = { label, colorClass };
    else existingList.push({ label, colorClass });
    state.customBadges = existingList;
    localStorage.setItem("jeydixon_custom_badges", JSON.stringify(existingList));
    state.productDraft.badge = label;
    state.productDraft.badgeColor = colorClass;
    const badgeInput = document.getElementById("adm-prod-badge");
    if (badgeInput) badgeInput.value = label;
    if (labelInput) labelInput.value = "";
    updateAdminCategorySectionsInPlace();
    showToast(`Etiqueta "${label}" creada y seleccionada.`);
  };

  window.toggleAdminDraftSize = function(sizeLabel) {
    if (!state.productDraft) return;
    const current = Array.isArray(state.productDraft.sizes) ? [...state.productDraft.sizes] : [];
    const idx = current.indexOf(sizeLabel);
    if (idx >= 0) {
      if (current.length === 1) {
        showToast("Deja al menos una opción seleccionada.");
        return;
      }
      current.splice(idx, 1);
    } else {
      current.push(sizeLabel);
    }
    state.productDraft.sizes = current;
    updateAdminCategorySectionsInPlace();
  };

  window.addAdminDraftCustomSize = function() {
    if (!state.productDraft) return;
    const input = document.getElementById("adm-custom-size-input");
    let val = (input?.value || "").trim();
    if (!val) return;
    if ((state.productDraft.categorySlug === "cremas" || state.productDraft.categorySlug === "perfumes") && /^\d+(\.\d+)?$/.test(val)) {
      val = `${val} ml`;
    }
    const current = Array.isArray(state.productDraft.sizes) ? [...state.productDraft.sizes] : [];
    if (!current.includes(val)) current.push(val);
    state.productDraft.sizes = current;
    updateAdminCategorySectionsInPlace();
  };

  window.triggerProductImagePicker = function(slotIndex) {
    const input = document.getElementById(`adm-img-file-${slotIndex}`);
    if (input) input.click();
  };

  window.addProductDraftImageSlot = function() {
    if (!state.productDraft) return;
    if (!Array.isArray(state.productDraft.images)) state.productDraft.images = [state.productDraft.image || "", state.productDraft.hoverImage || ""];
    if (state.productDraft.images.length >= 8) {
      showToast("Máximo 8 imágenes por producto.");
      return;
    }
    state.productDraft.images.push("");
    updateAdminMediaInPlace();
  };

  window.syncProductDraftImageUrl = function(slotIndex, urlVal) {
    if (!state.productDraft || !Array.isArray(state.productDraft.images)) return;
    state.productDraft.images[slotIndex] = (urlVal || "").trim();
    state.productDraft.image = state.productDraft.images[0] || "";
    state.productDraft.hoverImage = state.productDraft.images[1] || "";
    const prevImgBox = document.getElementById("adm-prev-img-slot");
    if (prevImgBox && slotIndex === 0) {
      prevImgBox.innerHTML = state.productDraft.image
        ? `<img src="${escapeHTML(state.productDraft.image)}" alt="Vista previa" class="w-full h-full object-cover object-center" />`
        : `<div class="flex flex-col items-center text-neutral-400"><i data-lucide="image" class="w-8 h-8 mb-1.5"></i><span class="text-[11px] font-medium">Sin imagen aún</span></div>`;
    }
  };

  window.handleProductImageFileChange = async function(inputEl, slotIndex) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file || !state.productDraft) return;
    state.productImageBusySlot = slotIndex;
    updateAdminMediaInPlace();
    try {
      const dataUrl = await compressProductImageFile(file);
      if (!Array.isArray(state.productDraft.images)) state.productDraft.images = [];
      state.productDraft.images[slotIndex] = dataUrl;
      state.productDraft.image = state.productDraft.images[0] || "";
      state.productDraft.hoverImage = state.productDraft.images[1] || "";
      showToast(`Imagen ${slotIndex + 1} cargada.`);
    } catch (err) {
      showToast(err.message || "No se pudo procesar la imagen.");
    } finally {
      state.productImageBusySlot = null;
      updateAdminMediaInPlace();
    }
  };

  window.handleProductImageDrop = async function(event, slotIndex) {
    event.preventDefault();
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    if (!file || !state.productDraft) return;
    state.productImageBusySlot = slotIndex;
    updateAdminMediaInPlace();
    try {
      const dataUrl = await compressProductImageFile(file);
      if (!Array.isArray(state.productDraft.images)) state.productDraft.images = [];
      state.productDraft.images[slotIndex] = dataUrl;
      state.productDraft.image = state.productDraft.images[0] || "";
      state.productDraft.hoverImage = state.productDraft.images[1] || "";
      showToast(`Imagen ${slotIndex + 1} cargada.`);
    } catch (err) {
      showToast(err.message || "No se pudo procesar la imagen.");
    } finally {
      state.productImageBusySlot = null;
      updateAdminMediaInPlace();
    }
  };

  window.removeProductDraftImage = function(slotIndex) {
    if (!state.productDraft || !Array.isArray(state.productDraft.images)) return;
    if (state.productDraft.images.length > 2) {
      state.productDraft.images.splice(slotIndex, 1);
    } else {
      state.productDraft.images[slotIndex] = "";
    }
    state.productDraft.image = state.productDraft.images[0] || "";
    state.productDraft.hoverImage = state.productDraft.images[1] || "";
    updateAdminMediaInPlace();
  };

  window.swapProductDraftImages = function() {
    if (!state.productDraft || !Array.isArray(state.productDraft.images) || state.productDraft.images.length < 2) return;
    const tmp = state.productDraft.images[0];
    state.productDraft.images[0] = state.productDraft.images[1];
    state.productDraft.images[1] = tmp;
    state.productDraft.image = state.productDraft.images[0] || "";
    state.productDraft.hoverImage = state.productDraft.images[1] || "";
    updateAdminMediaInPlace();
  };

  window.submitAdminProductForm = async function(e) {
    e.preventDefault();
    if (!isCurrentUserAdmin() || !state.productDraft) return;

    const existing = state.editingProductId ? PRODUCTS.find(p => p.id === state.editingProductId) : null;
    const draft = state.productDraft;
    const cfg = getCategoryConfig(draft.category);
    const category = cfg.label;
    const categorySlug = cfg.slug;
    const id = existing
      ? existing.id
      : `custom-${categorySlug}-${Date.now().toString(36)}`;
    const name = (document.getElementById("adm-prod-name")?.value ?? draft.name).trim();
    const skuRaw = (document.getElementById("adm-prod-sku")?.value ?? draft.sku).trim();
    const sku = (skuRaw || `JX-${id.toUpperCase()}`).toUpperCase();
    const brand = (document.getElementById("adm-prod-brand")?.value ?? draft.brand).trim() || "Jeydixon";
    const subCategory = (document.getElementById("adm-prod-subcategory")?.value ?? draft.subCategory).trim() || cfg.defaultSubCategory;
    const price = parseFloat(document.getElementById("adm-prod-price")?.value ?? draft.price);
    const origRaw = (document.getElementById("adm-prod-orig-price")?.value ?? draft.originalPrice ?? "").trim();
    const originalPrice = origRaw ? parseFloat(origRaw) : null;
    const costRaw = (document.getElementById("adm-prod-cost-price")?.value ?? draft.costPrice ?? "").trim();
    const costPrice = costRaw ? parseFloat(costRaw) : null;
    const stock = Math.max(0, parseInt(document.getElementById("adm-prod-stock")?.value ?? draft.stock ?? "0", 10) || 0);
    const badge = (document.getElementById("adm-prod-badge")?.value ?? draft.badge ?? "").trim();
    const badgeColor = draft.badgeColor || resolveBadgeColorClass(badge, existing?.badgeColor || "bg-black text-white");
    const gallery = (Array.isArray(draft.images) ? draft.images : [draft.image, draft.hoverImage])
      .map(u => String(u || "").trim())
      .filter(Boolean);
    const image = gallery[0] || "";
    const hoverImage = gallery[1] || image;
    const sizes = Array.isArray(draft.sizes) && draft.sizes.length > 0 ? draft.sizes : [...cfg.defaultSizes];
    const subtitle = (document.getElementById("adm-prod-subtitle")?.value ?? draft.subtitle).trim() || `${category} · ${subCategory}`;
    const description = (document.getElementById("adm-prod-desc")?.value ?? draft.description).trim() || subtitle;

    if (!name) {
      showToast("Escribe el nombre del producto.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      showToast("Ingresa un precio de venta válido mayor a 0.");
      return;
    }
    if (!image) {
      showToast("Sube al menos la imagen principal usando el botón +.");
      return;
    }

    const baseSpecs = (existing?.specs && typeof existing.specs === "object") ? { ...existing.specs } : {};
    baseSpecs.__gallery = gallery;
    if (Number.isFinite(costPrice) && costPrice >= 0) baseSpecs.__costPrice = costPrice;

    const row = {
      id,
      sku,
      name,
      brand,
      category,
      category_slug: categorySlug,
      sub_category: subCategory,
      gender: existing?.gender || "Unisex",
      subtitle,
      badge,
      badge_color: badgeColor,
      price,
      original_price: originalPrice && originalPrice > price ? originalPrice : null,
      cost_price: Number.isFinite(costPrice) && costPrice >= 0 ? costPrice : null,
      stock,
      sizes,
      colors: existing?.colors || [{ name: "Estándar", hex: "#111111" }],
      image,
      hover_image: hoverImage,
      images: gallery,
      specs: baseSpecs,
      description,
      is_deleted: false,
      updated_at: new Date().toISOString()
    };

    let localRows = [];
    try { localRows = JSON.parse(localStorage.getItem("jeydixon_custom_catalog") || "[]"); } catch { localRows = []; }
    const lIdx = localRows.findIndex(r => r.id === id);
    if (lIdx >= 0) localRows[lIdx] = row;
    else localRows.push(row);
    try {
      localStorage.setItem("jeydixon_custom_catalog", JSON.stringify(localRows));
    } catch (storageErr) {
      console.warn("Límite localStorage alcanzado al guardar copia local:", storageErr);
    }

    if (sb && state.storeProductsReady) {
      let { error } = await sb.from("store_products").upsert(row, { onConflict: "id" });
      if (error && (error.code === "42703" || error.code === "PGRST204" || (error.message || "").includes("cost_price") || (error.message || "").includes("images") || (error.message || "").includes("specs"))) {
        const { cost_price: _cp, images: _imgs, specs: _sp, ...fallbackRow } = row;
        const retry = await sb.from("store_products").upsert(fallbackRow, { onConflict: "id" });
        error = retry.error;
      }
      if (error) {
        const code = error.code || "";
        if (code === "42P01" || code === "PGRST205") state.storeProductsReady = false;
      }
    }

    await loadStoreCatalog();
    state.showProductForm = false;
    state.editingProductId = null;
    state.productDraft = null;
    state.productImageBusySlot = null;
    renderAdminDashboard();
    initIcons();
    showToast(existing ? `Producto "${name}" actualizado.` : `Producto "${name}" publicado en ${category}.`);
  };

  window.deleteAdminProduct = async function(productId) {
    if (!isCurrentUserAdmin() || !productId) return;
    const prod = PRODUCTS.find(p => p.id === productId);
    const row = {
      id: productId,
      sku: prod?.sku || productId,
      name: prod?.name || "Eliminado",
      price: Number(prod?.price || 0),
      stock: 0,
      is_deleted: true,
      updated_at: new Date().toISOString()
    };

    let localRows = [];
    try { localRows = JSON.parse(localStorage.getItem("jeydixon_custom_catalog") || "[]"); } catch { localRows = []; }
    const lIdx = localRows.findIndex(r => r.id === productId);
    if (lIdx >= 0) localRows[lIdx] = { ...localRows[lIdx], ...row };
    else localRows.push(row);
    localStorage.setItem("jeydixon_custom_catalog", JSON.stringify(localRows));

    if (sb && state.storeProductsReady) {
      await sb.from("store_products").upsert(row, { onConflict: "id" });
    }

    await loadStoreCatalog();
    renderAdminDashboard();
    initIcons();
    showToast("Producto ocultado/eliminado del catálogo.");
  };

  window.generateRandomGiftCode = function() {
    const type = document.getElementById("adm-promo-type")?.value || "giftcard";
    const prefix = type === "giftcard" ? "JX-GIFT" : "JX-VIP";
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    const input = document.getElementById("adm-promo-code");
    if (input) input.value = `${prefix}-${rand}`;
  };

  window.submitAdminPromoForm = async function(e) {
    e.preventDefault();
    if (!isCurrentUserAdmin()) return;
    const promoType = document.getElementById("adm-promo-type")?.value === "giftcard" ? "giftcard" : "coupon";
    const code = (document.getElementById("adm-promo-code")?.value || "").trim().toUpperCase().replace(/\s+/g, "");
    const discountType = document.getElementById("adm-promo-dtype")?.value === "percent" ? "percent" : "fixed_pen";
    const discountValue = parseFloat(document.getElementById("adm-promo-value")?.value || "0");
    const minSubtotalPen = Math.max(0, parseFloat(document.getElementById("adm-promo-min")?.value || "0") || 0);
    const recipientName = document.getElementById("adm-promo-recipient")?.value.trim() || "";
    const note = document.getElementById("adm-promo-note")?.value.trim() || "";

    if (!code || !Number.isFinite(discountValue) || discountValue <= 0) {
      showToast("Ingresa un código y monto válido.");
      return;
    }

    const row = {
      code,
      promo_type: promoType,
      discount_type: discountType,
      discount_value: discountValue,
      min_subtotal_pen: promoType === "giftcard" ? 0 : minSubtotalPen,
      recipient_name: recipientName,
      note: note || (promoType === "giftcard" ? `Tarjeta de Regalo S/ ${discountValue.toFixed(2)}` : `Cupón ${code}`),
      active: true,
      created_at: new Date().toISOString()
    };

    let localPromos = [];
    try { localPromos = JSON.parse(localStorage.getItem("jeydixon_custom_promotions") || "[]"); } catch { localPromos = []; }
    const idx = localPromos.findIndex(p => p.code === code);
    if (idx >= 0) localPromos[idx] = row;
    else localPromos.unshift(row);
    localStorage.setItem("jeydixon_custom_promotions", JSON.stringify(localPromos));

    if (sb && state.storePromotionsReady) {
      const { error } = await sb.from("store_promotions").upsert(row, { onConflict: "code" });
      if (error && (error.code === "42P01" || error.code === "PGRST205")) {
        state.storePromotionsReady = false;
      }
    }

    await loadStorePromotions();
    renderAdminDashboard();
    initIcons();
    showToast(`${promoType === "giftcard" ? "Tarjeta de Regalo" : "Cupón"} "${code}" creado y activo.`);
  };

  window.toggleAdminPromo = async function(code) {
    if (!isCurrentUserAdmin() || !code) return;
    const target = state.promotions.find(p => p.code === code);
    if (!target) return;
    const nextActive = target.active === false;

    let localPromos = [];
    try { localPromos = JSON.parse(localStorage.getItem("jeydixon_custom_promotions") || "[]"); } catch { localPromos = []; }
    const updatedRow = { ...target, active: nextActive };
    const idx = localPromos.findIndex(p => p.code === code);
    if (idx >= 0) localPromos[idx] = updatedRow;
    else localPromos.push(updatedRow);
    localStorage.setItem("jeydixon_custom_promotions", JSON.stringify(localPromos));

    if (sb && state.storePromotionsReady) {
      await sb.from("store_promotions").upsert(updatedRow, { onConflict: "code" });
    }

    await loadStorePromotions();
    renderAdminDashboard();
    initIcons();
    showToast(`Código ${code} ${nextActive ? "activado" : "pausado"}.`);
  };

  window.deleteAdminPromo = async function(code) {
    if (!isCurrentUserAdmin() || !code) return;
    let localPromos = [];
    try { localPromos = JSON.parse(localStorage.getItem("jeydixon_custom_promotions") || "[]"); } catch { localPromos = []; }
    const idx = localPromos.findIndex(p => p.code === code);
    const delObj = { code, promo_type: "coupon", discount_type: "fixed_pen", discount_value: 1, active: false, _deleted: true };
    if (idx >= 0) localPromos[idx] = { ...localPromos[idx], ...delObj };
    else localPromos.push(delObj);
    localStorage.setItem("jeydixon_custom_promotions", JSON.stringify(localPromos));

    if (sb && state.storePromotionsReady) {
      await sb.from("store_promotions").delete().eq("code", code);
    }

    await loadStorePromotions();
    renderAdminDashboard();
    initIcons();
    showToast(`Código ${code} eliminado.`);
  };

  window.switchAdminTab = function(tab) {
    state.adminTab = tab;
    renderAdminDashboard();
    initIcons();
  };

  window.goToAdminOrders = function(statusFilter = "ALL", monthFilter = "ALL") {
    state.adminTab = "orders";
    state.adminOrdersFilter = statusFilter || "ALL";
    state.adminOrdersMonth = monthFilter || "ALL";
    renderAdminDashboard();
    initIcons();
    const root = document.getElementById("admin-dashboard-root");
    if (root) root.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  window.setAdminOrdersFilter = function(status) {
    state.adminOrdersFilter = status || "ALL";
    renderAdminDashboard();
    initIcons();
  };

  window.setAdminOrdersMonth = function(monthKey) {
    state.adminOrdersMonth = monthKey || "ALL";
    renderAdminDashboard();
    initIcons();
  };

  window.setAdminOverviewMonth = function(monthKey) {
    state.adminOverviewMonth = monthKey || "";
    renderAdminDashboard();
    initIcons();
  };

  window.setAdminOrdersQuery = function(q) {
    state.adminOrdersQuery = (q || "").trim().toLowerCase();
    renderAdminDashboard();
    initIcons();
    const el = document.getElementById("adm-ord-search");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  };

  window.setAdminCustomersFilter = function(filter) {
    state.adminCustomersFilter = filter || "ALL";
    renderAdminDashboard();
    initIcons();
  };

  window.setAdminCustomersQuery = function(q) {
    state.adminCustomersQuery = (q || "").trim().toLowerCase();
    renderAdminDashboard();
    initIcons();
    const el = document.getElementById("adm-cust-search");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  };

  window.setAdminCatalogFilter = function(filter) {
    state.adminCatalogFilter = filter || "all";
    renderAdminDashboard();
    initIcons();
  };

  window.setAdminCatalogQuery = function(q) {
    state.adminCatalogQuery = (q || "").trim().toLowerCase();
    renderAdminDashboard();
    initIcons();
    const el = document.getElementById("adm-cat-search");
    if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
  };

  function downloadAdminCSV(filename, headers, rows) {
    const escCell = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csvContent = "\uFEFF" + [
      headers.map(escCell).join(","),
      ...rows.map(r => r.map(escCell).join(","))
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  window.exportAdminCustomersCSV = function() {
    if (!isCurrentUserAdmin()) return;
    const headers = ["Nombre", "Correo", "Ciudad", "Telefono", "Suscrito_JeyClub", "Puntos_JeyClub", "Nivel", "Rol", "Fecha_Registro"];
    const rows = state.adminProfiles.map(p => {
      const isMem = Boolean(p.jeyclub_member);
      const pts = isMem ? Number(p.jeyclub_points || 0) : 0;
      const lvl = isMem ? getJeyClubStatus(pts).current.title : "No inscrito";
      const role = (p.is_admin || ADMIN_EMAILS.includes((p.email || "").toLowerCase())) ? "Admin" : "Cliente";
      return [p.full_name || "", p.email || "", p.city || "", p.phone || "", isMem ? "Si" : "No", pts, lvl, role, p.created_at || ""];
    });
    downloadAdminCSV("clientes-jeydixon-peru.csv", headers, rows);
    showToast("Reporte de clientes descargado (CSV).");
  };

  window.exportAdminOrdersCSV = function() {
    if (!isCurrentUserAdmin()) return;
    const headers = ["Pedido", "Fecha", "Cliente", "Correo", "Telefono", "Ciudad", "Estado", "Moneda", "Total_PEN", "Puntos_JeyClub", "Indicaciones"];
    const rows = state.adminOrders.map(o => {
      const prof = state.adminProfiles.find(p => p.id === o.user_id);
      return [
        o.order_number || "",
        o.created_at || "",
        o.customer_name || prof?.full_name || "",
        o.customer_email || prof?.email || "",
        o.customer_phone || prof?.phone || "",
        o.shipping_address || "",
        o.status || "Pendiente",
        o.currency_paid || "PEN",
        Number(o.total || 0).toFixed(2),
        Number(o.points_earned || 0),
        o.customer_notes || ""
      ];
    });
    downloadAdminCSV("pedidos-jeydixon-peru.csv", headers, rows);
    showToast("Reporte de pedidos descargado (CSV).");
  };

  async function loadAdminDashboardData() {
    if (!sb || !isCurrentUserAdmin()) return;
    state.adminLoading = true;
    state.adminDataError = "";
    try {
      const [ordersRes, itemsRes, profilesRes] = await Promise.all([
        sb.from("orders").select("*").order("created_at", { ascending: false }),
        sb.from("order_items").select("*"),
        sb.from("profiles").select("*").order("created_at", { ascending: false })
      ]);

      const errors = [];
      if (ordersRes.error) {
        errors.push(`Pedidos: ${ordersRes.error.message}`);
      } else {
        const itemsByOrder = {};
        (itemsRes.data || []).forEach(it => {
          if (!itemsByOrder[it.order_id]) itemsByOrder[it.order_id] = [];
          itemsByOrder[it.order_id].push(it);
        });
        state.adminOrders = (ordersRes.data || []).map(ord => ({
          ...ord,
          items: itemsByOrder[ord.id] || []
        }));
      }

      if (profilesRes.error) {
        errors.push(`Usuarios: ${profilesRes.error.message}`);
      } else {
        state.adminProfiles = profilesRes.data || [];
      }

      if (errors.length > 0) {
        state.adminDataError = errors.join(" · ");
      }
      state.adminSchemaMissing = !state.storeProductsReady || !state.storePromotionsReady || errors.length > 0;
      state.adminLastSyncAt = new Date().toLocaleTimeString("es-PE");
    } catch (err) {
      state.adminDataError = err.message || "No se pudo cargar la información administrativa.";
    } finally {
      state.adminLoading = false;
    }
  }

  let adminRealtimeChannel = null;
  let adminPollTimer = null;
  let adminSilentRefreshTimer = null;
  let adminVisibilityHooked = false;

  async function silentRefreshAdminDashboard(toastMessage = "") {
    if (!isCurrentUserAdmin() || !document.getElementById("admin-dashboard-root")) return;
    const prevOrdersCount = state.adminOrders.length;
    const prevUsersCount = state.adminProfiles.length;
    await loadAdminDashboardData();
    // Evitar re-render si el administrador está escribiendo en el formulario de productos o promociones
    const activeEl = document.activeElement;
    const isTypingInForm = activeEl && ["INPUT", "TEXTAREA", "SELECT"].includes(activeEl.tagName) && document.getElementById("admin-dashboard-root")?.contains(activeEl);
    if (!isTypingInForm && !state.showProductForm) {
      renderAdminDashboard();
      initIcons();
    }
    if (toastMessage) {
      showToast(toastMessage);
    } else if (state.adminOrders.length > prevOrdersCount) {
      showToast(`🛍️ Nuevo pedido recibido (${state.adminOrders.length} total).`);
    } else if (state.adminProfiles.length > prevUsersCount) {
      showToast(`👤 Nuevo usuario registrado (${state.adminProfiles.length} total).`);
    }
  }

  function scheduleSilentAdminRefresh(toastMessage = "") {
    if (adminSilentRefreshTimer) clearTimeout(adminSilentRefreshTimer);
    adminSilentRefreshTimer = setTimeout(() => {
      silentRefreshAdminDashboard(toastMessage);
    }, 350);
  }

  function stopAdminRealtimeSync() {
    if (adminPollTimer) {
      clearInterval(adminPollTimer);
      adminPollTimer = null;
    }
    if (adminSilentRefreshTimer) {
      clearTimeout(adminSilentRefreshTimer);
      adminSilentRefreshTimer = null;
    }
    if (adminRealtimeChannel && sb) {
      try {
        sb.removeChannel(adminRealtimeChannel);
      } catch (_) {}
      adminRealtimeChannel = null;
    }
    state.adminRealtimeConnected = false;
  }

  function startAdminRealtimeSync() {
    if (!sb || !isCurrentUserAdmin() || !document.getElementById("admin-dashboard-root")) return;
    stopAdminRealtimeSync();

    // 1. Suscripción en Tiempo Real vía Supabase Realtime (WebSockets)
    if (typeof sb.channel === "function") {
      adminRealtimeChannel = sb
        .channel("jeydixon-admin-live-sync")
        .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, (payload) => {
          const msg = payload.eventType === "INSERT" ? "👤 Nuevo usuario registrado en tiempo real." : "";
          scheduleSilentAdminRefresh(msg);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
          const msg = payload.eventType === "INSERT" ? "🛍️ ¡Nuevo pedido recibido en tiempo real!" : "";
          scheduleSilentAdminRefresh(msg);
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
          scheduleSilentAdminRefresh();
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "store_products" }, () => {
          loadStoreCatalog().then(() => scheduleSilentAdminRefresh());
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "store_promotions" }, () => {
          loadStorePromotions().then(() => scheduleSilentAdminRefresh());
        })
        .on("postgres_changes", { event: "*", schema: "public", table: "store_settings" }, () => {
          loadStoreSettings().then(() => scheduleSilentAdminRefresh());
        })
        .subscribe((status) => {
          state.adminRealtimeConnected = status === "SUBSCRIBED";
          const badge = document.getElementById("admin-live-status-badge");
          if (badge) {
            badge.innerHTML = state.adminRealtimeConnected
              ? '<span class="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span><span>Tiempo Real Activo</span>'
              : '<span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span><span>Auto-Sync 12s</span>';
          }
        });
    }

    // 2. Respaldo automático cada 12 segundos + al volver a enfocar la pestaña
    adminPollTimer = setInterval(() => {
      if (document.visibilityState === "visible") {
        silentRefreshAdminDashboard();
      }
    }, 12000);

    if (!adminVisibilityHooked) {
      adminVisibilityHooked = true;
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && isCurrentUserAdmin() && document.getElementById("admin-dashboard-root")) {
          silentRefreshAdminDashboard();
        }
      });
    }
  }

  window.refreshAdminDashboard = async function() {
    if (!isCurrentUserAdmin()) return;
    await loadStoreSettings();
    await loadAdminDashboardData();
    renderAdminDashboard();
    initIcons();
    showToast("Datos del Dashboard actualizados.");
  };

  window.updateAdminOrderStatus = async function(orderId, newStatus) {
    if (!sb || !isCurrentUserAdmin() || !orderId || !newStatus) return;
    if (newStatus === "Aprobado") {
      return window.approveAdminOrder(orderId);
    }
    const { error } = await sb
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);

    if (error) {
      showToast("No se pudo actualizar el pedido (revisa políticas RLS de admin en supabase-schema.sql).");
      return;
    }
    const target = state.adminOrders.find(o => o.id === orderId);
    if (target) target.status = newStatus;
    showToast(`Pedido actualizado a "${newStatus}".`);
    renderAdminDashboard();
    initIcons();
  };

  window.submitAdminLoginForm = async function(e) {
    e.preventDefault();
    if (!sb) return;
    const email = (document.getElementById("admin-login-email")?.value || "").trim().toLowerCase();
    const password = document.getElementById("admin-login-password")?.value || "";
    const feedback = document.getElementById("admin-login-feedback");
    const btn = document.getElementById("admin-login-submit");

    const showErr = msg => {
      if (!feedback) return;
      feedback.className = "mb-4 p-3.5 rounded-xl text-xs font-semibold bg-red-50 text-red-700 border border-red-200 block";
      feedback.textContent = msg;
    };

    if (!ADMIN_EMAILS.includes(email)) {
      showErr("Acceso denegado: este correo no está autorizado como Administrador.");
      return;
    }

    if (btn) { btn.disabled = true; btn.textContent = "Verificando seguridad..."; }
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (btn) { btn.disabled = false; btn.textContent = "Entrar al Dashboard Admin"; }

    if (error) {
      showErr("Credenciales incorrectas o cuenta no verificada.");
      return;
    }

    if (!data?.user || !ADMIN_EMAILS.includes((data.user.email || "").toLowerCase())) {
      await sb.auth.signOut();
      showErr("Acceso bloqueado: usuario sin permisos de administrador.");
      return;
    }

    await handleSignedInUser(data.user);
    showToast("Sesión de Administrador verificada correctamente.");
    renderAdminDashboard();
    initIcons();
  };

  function renderImageUploadSlot(slotIndex, label, requiredMark, imageUrl) {
    const isBusy = state.productImageBusySlot === slotIndex;
    const inputId = `adm-img-file-${slotIndex}`;
    const hasImg = Boolean(imageUrl && imageUrl.trim());
    const urlValue = hasImg && !String(imageUrl).startsWith("data:") ? imageUrl : "";
    return `
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-bold uppercase tracking-wider text-neutral-700 truncate">${escapeHTML(label)} ${requiredMark ? `<span class="text-red-500">*</span>` : ""}</span>
          ${hasImg ? `<span class="text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-full">Lista</span>` : ""}
        </div>
        <input id="${inputId}" type="file" accept="image/*" class="hidden" onchange="handleProductImageFileChange(this, ${slotIndex})" />
        <div
          onclick="${isBusy ? "" : `triggerProductImagePicker(${slotIndex})`}"
          ondragover="event.preventDefault()"
          ondrop="handleProductImageDrop(event, ${slotIndex})"
          class="group relative h-36 sm:h-40 w-full rounded-2xl overflow-hidden transition-all cursor-pointer select-none ${hasImg
            ? "border border-neutral-200 bg-neutral-100 hover:border-black"
            : "border-2 border-dashed border-neutral-300 bg-neutral-50/70 hover:bg-neutral-100 hover:border-black"}"
        >
          ${hasImg ? `
            <img src="${escapeHTML(imageUrl)}" alt="${escapeHTML(label)}" class="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]" />
            <div class="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5 z-10">
              <button
                type="button"
                onclick="event.stopPropagation(); triggerProductImagePicker(${slotIndex})"
                class="flex-1 inline-flex items-center justify-center gap-1 bg-white/95 hover:bg-white text-black text-[10px] font-bold py-1 px-2 rounded-lg shadow-md backdrop-blur-sm transition"
              >
                <i data-lucide="plus" class="w-3 h-3"></i>
                <span>Cambiar</span>
              </button>
              <button
                type="button"
                onclick="event.stopPropagation(); removeProductDraftImage(${slotIndex})"
                class="inline-flex items-center justify-center bg-black/80 hover:bg-red-600 text-white p-1.5 rounded-lg shadow-md transition"
                title="Quitar imagen"
                aria-label="Quitar imagen"
              >
                <i data-lucide="trash-2" class="w-3 h-3"></i>
              </button>
            </div>
          ` : `
            <div class="h-full w-full flex flex-col items-center justify-center p-3 text-center">
              <div class="w-10 h-10 rounded-xl bg-white border border-neutral-200 shadow-xs flex items-center justify-center mb-1.5 group-hover:bg-black group-hover:text-white group-hover:border-black transition-colors">
                <i data-lucide="${isBusy ? "loader-2" : "plus"}" class="w-4 h-4 ${isBusy ? "animate-spin" : ""}"></i>
              </div>
              <span class="text-[11px] font-bold text-neutral-900">${isBusy ? "Optimizando..." : "Subir foto"}</span>
              <span class="text-[9px] text-neutral-500 mt-0.5 leading-tight">o pega URL abajo</span>
            </div>
          `}
        </div>
        <input type="url" value="${escapeHTML(urlValue)}" oninput="syncProductDraftImageUrl(${slotIndex}, this.value)" placeholder="https://... (URL opcional)" class="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 text-[10px] bg-white focus:outline-none focus:border-black" />
      </div>
    `;
  }

  function renderAdminProductStudioHTML() {
    const d = state.productDraft;
    if (!d) return "";
    const cfg = getCategoryConfig(d.category);
    const isEditing = Boolean(state.editingProductId);
    const priceNum = parseFloat(d.price) || 0;
    const origNum = parseFloat(d.originalPrice) || 0;
    const discountPct = origNum > priceNum && priceNum > 0
      ? Math.round(((origNum - priceNum) / origNum) * 100)
      : 0;
    const activeSizes = Array.isArray(d.sizes) ? d.sizes : [];

    return `
      <div class="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4" onclick="if(event.target === this) closeAdminProductForm()">
        <form onsubmit="submitAdminProductForm(event)" class="bg-white w-full max-w-5xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[94vh]">
          <!-- Cabecera Minimalista + Selector de Categoría -->
          <div class="px-5 sm:px-7 py-4 border-b border-neutral-200 bg-white flex flex-col gap-3.5 flex-shrink-0">
            <div class="flex items-start justify-between gap-3">
              <div>
                <span class="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 block">
                  ${isEditing ? "Edición de Catálogo" : "Nuevo Lanzamiento"}
                </span>
                <h3 id="adm-modal-title" class="font-heading font-black text-lg sm:text-xl text-neutral-900 leading-tight mt-0.5">
                  ${isEditing ? `Editar: ${escapeHTML(d.name || "Producto")}` : `Publicar en ${cfg.label}`}
                </h3>
              </div>
              <button type="button" onclick="closeAdminProductForm()" class="w-9 h-9 rounded-full border border-neutral-200 hover:border-black hover:bg-neutral-100 flex items-center justify-center text-neutral-700" aria-label="Cerrar editor">
                <i data-lucide="x" class="w-4 h-4"></i>
              </button>
            </div>

            <!-- Pestañas de Categoría (Apartados independientes sin parpadeo) -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 rounded-2xl bg-neutral-100 border border-neutral-200/80">
              ${Object.values(STORE_CATEGORY_CONFIG).map(cat => {
                const isSel = cat.slug === cfg.slug;
                return `
                  <button
                    type="button"
                    data-cat-slug="${cat.slug}"
                    onclick="setAdminDraftCategory('${cat.label}')"
                    class="adm-cat-tab-btn flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold ${isSel
                      ? "bg-[#111111] text-white shadow-sm"
                      : "text-neutral-600 hover:text-black hover:bg-white/70"}"
                  >
                    <i data-lucide="${cat.icon}" class="w-3.5 h-3.5"></i>
                    <span>${cat.label}</span>
                  </button>
                `;
              }).join("")}
            </div>
          </div>

          <!-- Cuerpo Principal Scrollable -->
          <div class="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
            <!-- Columna Izquierda: Formulario Estructurado -->
            <div class="lg:col-span-7 p-5 sm:p-7 space-y-6">
              
              <!-- Bloque 1: Multimedia desde dispositivo (+) -->
              <section id="adm-media-section" class="space-y-2.5">
                ${renderMediaSectionInnerHTML(d)}
              </section>

              <!-- Bloque 2: Información General -->
              <section class="pt-5 border-t border-neutral-100 space-y-3.5">
                <h4 class="text-xs font-black uppercase tracking-wider text-neutral-900">2. Identidad &amp; Clasificación</h4>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div class="sm:col-span-2">
                    <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Nombre del producto *</label>
                    <input id="adm-prod-name" type="text" required value="${escapeHTML(d.name)}" oninput="syncAdminDraftField('name', this.value)" placeholder="${escapeHTML(cfg.namePlaceholder)}" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs sm:text-sm font-bold text-neutral-900 bg-white focus:outline-none focus:border-black" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Marca</label>
                    <input id="adm-prod-brand" type="text" value="${escapeHTML(d.brand)}" oninput="syncAdminDraftField('brand', this.value)" placeholder="Jeydixon" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-semibold bg-white focus:outline-none focus:border-black" />
                  </div>
                  <div>
                    <div class="flex items-center justify-between mb-1">
                      <label class="text-[11px] font-bold uppercase tracking-wider text-neutral-600">SKU</label>
                      <button type="button" onclick="generateAdminDraftSku()" class="text-[10px] font-bold text-neutral-500 hover:text-black underline">Generar SKU</button>
                    </div>
                    <input id="adm-prod-sku" type="text" required value="${escapeHTML(d.sku)}" oninput="syncAdminDraftField('sku', this.value)" placeholder="${cfg.skuPrefix}-001" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono font-bold uppercase bg-white focus:outline-none focus:border-black" />
                  </div>
                </div>

                <!-- Subcategoría / Línea por categoría -->
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5">Tipo / Línea</label>
                  <div id="adm-subcategory-chips" class="flex flex-wrap gap-1.5 mb-2">
                    ${renderSubCategoryChipsHTML(cfg, d.subCategory)}
                  </div>
                  <input id="adm-prod-subcategory" type="text" value="${escapeHTML(d.subCategory)}" oninput="syncAdminDraftField('subCategory', this.value)" placeholder="${escapeHTML(cfg.defaultSubCategory)}" class="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black" />
                </div>

                <!-- Etiqueta / Badge -->
                <div>
                  <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1.5">Etiqueta destacada (Precio Hot, Precio Oferta, etc.)</label>
                  <div id="adm-badge-chips" class="flex flex-wrap gap-1.5 mb-2">
                    ${renderBadgeChipsHTML(cfg, d.badge)}
                  </div>
                  <input id="adm-prod-badge" type="text" value="${escapeHTML(d.badge)}" oninput="syncAdminDraftField('badge', this.value)" placeholder="Ej. Precio Hot, Precio Oferta (opcional)" class="w-full px-3.5 py-2 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black mb-2" />
                  <div class="p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-wrap items-center gap-2">
                    <input id="adm-new-badge-label" type="text" placeholder="Crear nueva etiqueta (ej. Cyber, 2x1)" class="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-neutral-300 text-[11px] bg-white focus:outline-none focus:border-black" />
                    <select id="adm-new-badge-color" class="px-2.5 py-1.5 rounded-lg border border-neutral-300 text-[11px] font-bold bg-white">
                      <option value="bg-red-600 text-white">Rojo Hot</option>
                      <option value="bg-amber-400 text-black">Ámbar Oferta</option>
                      <option value="bg-black text-white">Negro Oficial</option>
                      <option value="bg-[#c5a059] text-black">Dorado VIP</option>
                      <option value="bg-emerald-600 text-white">Verde Destacado</option>
                    </select>
                    <button type="button" onclick="addAdminCustomBadge()" class="px-3 py-1.5 rounded-lg bg-black text-white text-[11px] font-bold hover:bg-neutral-800 whitespace-nowrap">+ Crear Etiqueta</button>
                  </div>
                </div>
              </section>

              <!-- Bloque 3: Precios (Costo, Antes, Ahora) e Inventario -->
              <section class="pt-5 border-t border-neutral-100 space-y-3.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h4 class="text-xs font-black uppercase tracking-wider text-neutral-900">3. Precios e Inventario</h4>
                  <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700">Base: Soles (S/ PEN) · TC ${state.exchangeRate.toFixed(2)}</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Precio Costo (S/)</label>
                    <input id="adm-prod-cost-price" type="number" step="0.01" min="0" value="${escapeHTML(d.costPrice)}" oninput="syncAdminDraftField('costPrice', this.value)" placeholder="Ej. 95.00" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold bg-neutral-50 focus:outline-none focus:border-black" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Precio Antes (S/)</label>
                    <input id="adm-prod-orig-price" type="number" step="0.01" min="0" value="${escapeHTML(d.originalPrice)}" oninput="syncAdminDraftField('originalPrice', this.value)" placeholder="Ej. 249.90" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Precio Ahora (S/) *</label>
                    <input id="adm-prod-price" type="number" step="0.01" min="1" required value="${escapeHTML(d.price)}" oninput="syncAdminDraftField('price', this.value)" placeholder="189.90" class="w-full px-3.5 py-2.5 rounded-xl border border-black text-xs font-black bg-white focus:outline-none" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold uppercase tracking-wider text-neutral-600 mb-1">Stock disponible *</label>
                    <input id="adm-prod-stock" type="number" min="0" required value="${escapeHTML(d.stock)}" oninput="syncAdminDraftField('stock', this.value)" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold bg-white focus:outline-none focus:border-black" />
                  </div>
                </div>
                <div id="adm-prod-margin-preview" class="text-[11px] bg-neutral-50 px-3.5 py-2 rounded-xl border border-neutral-200">
                  ${(() => {
                    const costNum = parseFloat(d.costPrice);
                    if (Number.isFinite(costNum) && costNum > 0 && priceNum > 0) {
                      const profit = priceNum - costNum;
                      const marginPct = (profit / priceNum) * 100;
                      return `<span class="${profit >= 0 ? "text-green-700" : "text-red-700"} font-bold">Ganancia estimada: ${profit >= 0 ? "+" : "-"}${formatPrice(Math.abs(profit))} (${marginPct.toFixed(1)}% margen)</span>`;
                    }
                    return `<span class="text-neutral-400">Ingresa Precio Costo y Precio Ahora para ver tu margen neto (solo visible para Admin).</span>`;
                  })()}
                </div>
              </section>

              <!-- Bloque 4: Apartado Específico de la Categoría -->
              <section id="adm-category-specific-section" class="pt-5 border-t border-neutral-100 space-y-3">
                ${renderCategorySpecificSectionHTML(cfg, d)}
              </section>

              <!-- Bloque 5: Descripción -->
              <section class="pt-5 border-t border-neutral-100 space-y-2">
                <label class="block text-xs font-black uppercase tracking-wider text-neutral-900">5. Descripción</label>
                <textarea id="adm-prod-desc" rows="3" oninput="syncAdminDraftField('description', this.value)" placeholder="Describe materiales, sensaciones o modo de uso de forma clara y elegante..." class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs bg-white focus:outline-none focus:border-black leading-relaxed">${escapeHTML(d.description)}</textarea>
              </section>

            </div>

            <!-- Columna Derecha: Vista Previa en Vivo Minimalista -->
            <div class="lg:col-span-5 hidden lg:flex flex-col bg-neutral-50/90 border-l border-neutral-200 p-7">
              <div class="sticky top-6 space-y-4">
                <div class="flex items-center justify-between">
                  <span class="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">Vista Previa en Tienda</span>
                  <span id="adm-prev-cat-pill" class="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-neutral-200 text-neutral-700">${cfg.label}</span>
                </div>

                <div class="bg-white border border-neutral-200 rounded-2xl p-4 shadow-sm max-w-xs mx-auto w-full">
                  <div class="relative aspect-square w-full rounded-xl overflow-hidden bg-neutral-100 flex items-center justify-center">
                    <div id="adm-prev-img-slot" class="w-full h-full flex items-center justify-center">
                      ${d.image
                        ? `<img src="${escapeHTML(d.image)}" alt="Vista previa" class="w-full h-full object-cover object-center" />`
                        : `<div class="flex flex-col items-center text-neutral-400"><i data-lucide="image" class="w-8 h-8 mb-1.5"></i><span class="text-[11px] font-medium">Sin imagen aún</span></div>`
                      }
                    </div>
                    <span id="adm-prev-badge" class="${d.badge ? "" : "hidden"} absolute top-2.5 left-2.5 ${d.badgeColor || resolveBadgeColorClass(d.badge)} text-[10px] font-black px-2.5 py-0.5 rounded uppercase tracking-wider">
                      ${escapeHTML(d.badge || "")}
                    </span>
                  </div>

                  <div class="mt-3.5">
                    <span id="adm-prev-subcat" class="text-[10px] font-extrabold uppercase tracking-wider text-neutral-500 block truncate">
                      ${escapeHTML(d.brand || "Jeydixon")} · ${escapeHTML(d.subCategory || cfg.defaultSubCategory)}
                    </span>
                    <h4 id="adm-prev-name" class="font-heading font-black text-sm text-neutral-900 mt-0.5 line-clamp-1">
                      ${escapeHTML(d.name || "Nombre del producto")}
                    </h4>
                    <p id="adm-prev-subtitle" class="text-[11px] text-neutral-500 line-clamp-1 mt-0.5">
                      ${escapeHTML(d.subtitle || cfg.subtitlePlaceholder.replace(/^Ej\.\s*/i, ""))}
                    </p>

                    <div id="adm-prev-size-row" class="mt-2.5 pt-2 border-t border-neutral-100 flex items-center justify-between">
                      ${renderPreviewSizeRowHTML(cfg, activeSizes)}
                    </div>

                    <div class="mt-3 pt-2.5 border-t border-neutral-100 flex items-baseline justify-between gap-2">
                      <div class="flex items-baseline gap-1.5 flex-wrap">
                        <span id="adm-prev-price" class="font-heading font-black text-base text-neutral-900">
                          ${priceNum > 0 ? formatPrice(priceNum) : formatPrice(0)}
                        </span>
                        <span id="adm-prev-orig" class="text-xs text-neutral-400 line-through ${origNum > priceNum && priceNum > 0 ? "" : "hidden"}">
                          ${origNum > priceNum ? formatPrice(origNum) : ""}
                        </span>
                        <span id="adm-prev-discount" class="text-[10px] font-black text-green-700 bg-green-50 px-1.5 py-0.5 rounded ${discountPct > 0 ? "" : "hidden"}">
                          -${discountPct}%
                        </span>
                      </div>
                      <span id="adm-prev-usd" class="text-[10px] text-neutral-400 font-semibold">
                        ${priceNum > 0 ? `≈ ${formatPrice(priceNum, state.currency === "USD" ? "PEN" : "USD")}` : ""}
                      </span>
                    </div>
                  </div>
                </div>

                <div id="adm-prev-hover-note">
                  ${d.hoverImage ? `
                    <div class="max-w-xs mx-auto w-full flex items-center gap-2.5 bg-white border border-neutral-200 rounded-xl p-2">
                      <img src="${escapeHTML(d.hoverImage)}" alt="Hover preview" class="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                      <span class="text-[11px] text-neutral-600 font-medium">Imagen alternativa activa al pasar el cursor</span>
                    </div>
                  ` : ""}
                </div>
              </div>
            </div>
          </div>

          <!-- Footer Sticky de Acción -->
          <div class="px-5 sm:px-7 py-3.5 bg-white border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
            <span id="adm-footer-cat-info" class="text-[11px] text-neutral-500 hidden sm:inline">
              Categoría activa: <strong class="text-black">${cfg.label}</strong>${cfg.supportsSizes ? ` · ${activeSizes.length} opciones` : " · Sin tallas"}
            </span>
            <div class="flex items-center gap-2.5 ml-auto w-full sm:w-auto justify-end">
              <button type="button" onclick="closeAdminProductForm()" class="px-4 py-2.5 rounded-full border border-neutral-300 text-xs font-bold text-neutral-700 hover:border-black hover:text-black">
                Cancelar
              </button>
              <button id="adm-footer-submit-btn" type="submit" class="btn-jeydixon-black py-2.5 px-6 text-xs uppercase tracking-wider font-black">
                ${isEditing ? "Guardar Cambios" : `Publicar en ${cfg.label}`}
              </button>
            </div>
          </div>
        </form>
      </div>
    `;
  }

  function renderAdminDashboard() {
    const root = document.getElementById("admin-dashboard-root");
    if (!root) return;

    if (state.authChecking && !state.user) {
      root.innerHTML = `
        <div class="max-w-md mx-auto bg-white rounded-3xl border border-neutral-200 shadow-sm p-10 my-8 text-center">
          <div class="w-10 h-10 border-4 border-neutral-200 border-t-black rounded-full animate-spin mx-auto mb-4"></div>
          <p class="text-xs font-bold uppercase tracking-widest text-neutral-500">Verificando sesión...</p>
        </div>
      `;
      return;
    }

    // 1. No autenticado -> Puerta exclusiva para Administrador
    if (!state.user) {
      root.innerHTML = `
        <div class="max-w-md mx-auto bg-white rounded-3xl border border-neutral-200 shadow-xl p-7 sm:p-9 my-6">
          <div class="text-center mb-6">
            <div class="w-14 h-14 bg-[#111111] text-[#c5a059] rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-md">
              <i data-lucide="lock" class="w-7 h-7"></i>
            </div>
            <span class="inline-block text-[10px] font-black uppercase tracking-widest bg-amber-100 text-amber-900 px-3 py-0.5 rounded-full">Solo Personal Autorizado</span>
            <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-2">DASHBOARD ADMIN</h1>
            <p class="text-xs text-neutral-500 mt-1">Ingresa con tu cuenta única de administrador verificada por Supabase Auth & RLS.</p>
          </div>

          <div id="admin-login-feedback" class="hidden"></div>

          <form onsubmit="submitAdminLoginForm(event)" class="space-y-4">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Correo Administrador</label>
              <input id="admin-login-email" type="email" required autocomplete="username" placeholder="correo-administrador@dominio.com" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <div>
              <div class="flex justify-between items-center mb-1">
                <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Contraseña</label>
                <button type="button" onclick="togglePasswordVisibility('admin-login-password', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
              </div>
              <input id="admin-login-password" type="password" required autocomplete="current-password" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
            </div>
            <button id="admin-login-submit" type="submit" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black shadow-lg">
              Entrar al Dashboard Admin
            </button>
          </form>

          <div class="mt-6 pt-4 border-t border-neutral-100 text-center text-[11px] text-neutral-500">
            Cualquier cuenta de cliente normal será rechazada automáticamente.
          </div>
        </div>
      `;
      return;
    }

    // 2. Autenticado como cliente normal -> Bloqueo estricto 403
    if (!isCurrentUserAdmin()) {
      root.innerHTML = `
        <div class="max-w-lg mx-auto bg-white rounded-3xl border border-red-200 shadow-lg p-8 sm:p-10 text-center my-8">
          <div class="w-16 h-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-red-200">
            <i data-lucide="shield-alert" class="w-8 h-8"></i>
          </div>
          <span class="inline-block text-[10px] font-black uppercase tracking-widest bg-red-100 text-red-800 px-3 py-1 rounded-full">Error 403 · Acceso Bloqueado</span>
          <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-3">SOLO EL ADMINISTRADOR PUEDE ENTRAR</h1>
          <p class="text-xs sm:text-sm text-neutral-600 mt-2 leading-relaxed">
            La cuenta conectada (<strong>${escapeHTML(state.user.email)}</strong>) es una cuenta de cliente y no tiene privilegios administrativos. Tanto la interfaz como Supabase RLS bloquean este acceso.
          </p>
          <div class="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <a href="index.html" class="btn-jeydixon-black text-xs py-3 px-6 uppercase tracking-wider font-black">Volver a la Tienda</a>
            <a href="account.html" class="btn-jeydixon-outline text-xs py-3 px-6 font-bold">Ir a Mi Perfil</a>
            <button type="button" onclick="logoutUser()" class="text-xs font-bold text-red-600 hover:underline px-4 py-2">Cerrar Sesión</button>
          </div>
        </div>
      `;
      return;
    }

    // 3. Autenticado como Administrador verificado
    const approvedStatusSet = ["Aprobado", "En Preparación", "Enviado", "En Camino", "Entregado"];
    const nonCancelledOrders = state.adminOrders.filter(o => (o.status || "Pendiente") !== "Cancelado");
    const totalRevenuePen = nonCancelledOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const approvedOrders = state.adminOrders.filter(o => approvedStatusSet.includes(o.status));
    const approvedRevenuePen = approvedOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const pendingOrdersList = state.adminOrders.filter(o => (o.status || "Pendiente") === "Pendiente");
    const pendingOrdersCount = pendingOrdersList.length;
    const pendingRevenuePen = pendingOrdersList.reduce((s, o) => s + Number(o.total || 0), 0);
    const avgTicketPen = nonCancelledOrders.length > 0 ? totalRevenuePen / nonCancelledOrders.length : 0;

    // Analítica Mensual y Comparativa (%)
    const SPANISH_MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
    const toMonthKey = (dVal) => {
      const d = dVal ? new Date(dVal) : new Date();
      if (Number.isNaN(d.getTime())) return "";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    };
    const shiftMonthKey = (ym, delta) => {
      const [yStr, mStr] = ym.split("-");
      const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    };
    const formatMonthLabel = (ym) => {
      if (!ym || !ym.includes("-")) return "Mes";
      const [yStr, mStr] = ym.split("-");
      const idx = Math.max(0, Math.min(11, Number(mStr) - 1));
      return `${SPANISH_MONTHS[idx]} ${yStr}`;
    };

    const nowMonthKey = toMonthKey(new Date());
    const last6Months = Array.from({ length: 6 }, (_, i) => shiftMonthKey(nowMonthKey, i - 5));
    const monthlyMap = new Map();
    const ensureMonthBucket = (ym) => {
      if (!monthlyMap.has(ym)) {
        monthlyMap.set(ym, { key: ym, label: formatMonthLabel(ym), totalRev: 0, approvedRev: 0, pendingRev: 0, ordersCount: 0, approvedCount: 0, pendingCount: 0 });
      }
      return monthlyMap.get(ym);
    };
    last6Months.forEach(ensureMonthBucket);

    state.adminOrders.forEach(ord => {
      const ym = toMonthKey(ord.created_at);
      if (!ym) return;
      const bucket = ensureMonthBucket(ym);
      const st = ord.status || "Pendiente";
      if (st === "Cancelado") return;
      const amt = Number(ord.total || 0);
      bucket.totalRev += amt;
      bucket.ordersCount += 1;
      if (approvedStatusSet.includes(st)) {
        bucket.approvedRev += amt;
        bucket.approvedCount += 1;
      } else if (st === "Pendiente") {
        bucket.pendingRev += amt;
        bucket.pendingCount += 1;
      }
    });

    const allMonthKeys = Array.from(monthlyMap.keys()).sort((a, b) => b.localeCompare(a));
    const selectedOverviewMonth = (state.adminOverviewMonth && monthlyMap.has(state.adminOverviewMonth))
      ? state.adminOverviewMonth
      : nowMonthKey;
    const prevOverviewMonth = shiftMonthKey(selectedOverviewMonth, -1);
    const currMonthStats = ensureMonthBucket(selectedOverviewMonth);
    const prevMonthStats = monthlyMap.get(prevOverviewMonth) || { key: prevOverviewMonth, label: formatMonthLabel(prevOverviewMonth), totalRev: 0, approvedRev: 0, pendingRev: 0, ordersCount: 0, approvedCount: 0, pendingCount: 0 };

    const monthRevDiff = currMonthStats.totalRev - prevMonthStats.totalRev;
    let monthPctDiff = 0;
    let monthPctBadgeText = "0.0% igual al mes pasado";
    let monthPctBadgeCls = "bg-neutral-100 text-neutral-700";
    if (prevMonthStats.totalRev > 0) {
      monthPctDiff = ((currMonthStats.totalRev - prevMonthStats.totalRev) / prevMonthStats.totalRev) * 100;
      const sign = monthPctDiff > 0 ? "+" : "";
      monthPctBadgeText = `${monthPctDiff > 0 ? "↑" : monthPctDiff < 0 ? "↓" : "="} ${sign}${monthPctDiff.toFixed(1)}% vs ${prevMonthStats.label}`;
      monthPctBadgeCls = monthPctDiff > 0
        ? "bg-green-100 text-green-800 border border-green-200"
        : monthPctDiff < 0
          ? "bg-red-100 text-red-800 border border-red-200"
          : "bg-neutral-100 text-neutral-700";
    } else if (currMonthStats.totalRev > 0) {
      monthPctDiff = 100;
      monthPctBadgeText = `↑ +100% vs ${prevMonthStats.label} (S/ 0.00)`;
      monthPctBadgeCls = "bg-green-100 text-green-800 border border-green-200";
    } else {
      monthPctBadgeText = `0.0% vs ${prevMonthStats.label}`;
    }

    const last6MonthsStats = last6Months.map(k => ensureMonthBucket(k));
    const max6MonthRev = Math.max(1, ...last6MonthsStats.map(m => m.totalRev));

    const totalUsersCount = state.adminProfiles.length;
    const jeyMembersList = state.adminProfiles.filter(p => Boolean(p.jeyclub_member));
    const jeyClubMembersCount = jeyMembersList.length;
    const nonJeyMembersCount = Math.max(0, totalUsersCount - jeyClubMembersCount);
    const jeyClubAdoptionPct = totalUsersCount > 0 ? Math.round((jeyClubMembersCount / totalUsersCount) * 100) : 0;
    const totalCirculatingPts = jeyMembersList.reduce((s, p) => s + Math.max(0, Number(p.jeyclub_points || 0)), 0);

    const lowStockCount = PRODUCTS.filter(p => (p.stock || 0) <= 10).length;
    const totalStockUnits = PRODUCTS.reduce((s, p) => s + Math.max(0, Number(p.stock || 0)), 0);

    // Analítica de ventas por categoría y top productos
    const categoryStats = { Zapatos: { rev: 0, qty: 0 }, Ropa: { rev: 0, qty: 0 }, Perfumes: { rev: 0, qty: 0 } };
    const topProductsMap = new Map();
    state.adminOrders.forEach(ord => {
      if (ord.status === "Cancelado") return;
      (ord.items || []).forEach(it => {
        const prod = PRODUCTS.find(p => p.id === it.product_id);
        const cat = prod?.category || "Zapatos";
        const qty = Number(it.quantity || 1);
        const rev = Number(it.unit_price || 0) * qty;
        if (!categoryStats[cat]) categoryStats[cat] = { rev: 0, qty: 0 };
        categoryStats[cat].rev += rev;
        categoryStats[cat].qty += qty;

        const key = it.product_id || it.product_name;
        const prev = topProductsMap.get(key) || {
          name: it.product_name || prod?.name || "Producto",
          sku: it.sku || prod?.sku || "—",
          qty: 0,
          rev: 0
        };
        prev.qty += qty;
        prev.rev += rev;
        topProductsMap.set(key, prev);
      });
    });
    const maxCategoryRev = Math.max(1, ...Object.values(categoryStats).map(c => c.rev));
    const topProductsList = Array.from(topProductsMap.values()).sort((a, b) => b.qty - a.qty || b.rev - a.rev).slice(0, 5);

    const statusList = ["Pendiente", "Aprobado", "En Preparación", "Enviado", "Entregado", "Cancelado"];
    const statusCounts = {};
    statusList.forEach(st => {
      statusCounts[st] = state.adminOrders.filter(o => (o.status || "Pendiente") === st).length;
    });
    const maxStatusCount = Math.max(1, ...Object.values(statusCounts));

    const tierCounts = { 1: 0, 2: 0, 3: 0, 4: 0 };
    jeyMembersList.forEach(p => {
      const lvl = getJeyClubStatus(Number(p.jeyclub_points || 0)).current.level;
      tierCounts[lvl] = (tierCounts[lvl] || 0) + 1;
    });

    const tabs = [
      { id: "overview", label: "Resumen y Analítica", icon: "layout-dashboard" },
      { id: "orders", label: `Pedidos (${pendingOrdersCount} Pend.)`, icon: "package" },
      { id: "customers", label: `Usuarios y JeyClub (${totalUsersCount})`, icon: "users" },
      { id: "catalog", label: `Productos (${PRODUCTS.length})`, icon: "tag" },
      { id: "promos", label: `Tarjetas y Cupones (${state.promotions.length})`, icon: "gift" },
      { id: "security", label: "Seguridad y Puertos", icon: "shield-check" }
    ];

    const filteredOrders = state.adminOrders.filter(o => {
      const st = o.status === "En Camino" ? "Enviado" : (o.status || "Pendiente");
      const matchStatus = state.adminOrdersFilter === "ALL"
        ? true
        : state.adminOrdersFilter === "APPROVED_ALL"
          ? approvedStatusSet.includes(o.status)
          : st === state.adminOrdersFilter;
      if (!matchStatus) return false;
      if (state.adminOrdersMonth && state.adminOrdersMonth !== "ALL") {
        if (toMonthKey(o.created_at) !== state.adminOrdersMonth) return false;
      }
      if (!state.adminOrdersQuery) return true;
      const prof = state.adminProfiles.find(p => p.id === o.user_id);
      const hay = `${o.order_number || ""} ${o.customer_name || prof?.full_name || ""} ${o.customer_email || prof?.email || ""} ${(o.items || []).map(i => `${i.product_name} ${i.sku}`).join(" ")}`.toLowerCase();
      return hay.includes(state.adminOrdersQuery);
    });
    const filteredOrdersTotalPen = filteredOrders.filter(o => (o.status || "Pendiente") !== "Cancelado").reduce((s, o) => s + Number(o.total || 0), 0);
    const filteredOrdersApprovedPen = filteredOrders.filter(o => approvedStatusSet.includes(o.status)).reduce((s, o) => s + Number(o.total || 0), 0);
    const filteredOrdersPendingPen = filteredOrders.filter(o => (o.status || "Pendiente") === "Pendiente").reduce((s, o) => s + Number(o.total || 0), 0);

    const filteredCustomers = state.adminProfiles.filter(p => {
      const isMem = Boolean(p.jeyclub_member);
      const isAdm = Boolean(p.is_admin || ADMIN_EMAILS.includes((p.email || "").toLowerCase()));
      if (state.adminCustomersFilter === "JEYCLUB" && !isMem) return false;
      if (state.adminCustomersFilter === "NON_JEYCLUB" && isMem) return false;
      if (state.adminCustomersFilter === "ADMIN" && !isAdm) return false;
      if (!state.adminCustomersQuery) return true;
      const hay = `${p.full_name || ""} ${p.email || ""} ${p.city || ""} ${p.phone || ""}`.toLowerCase();
      return hay.includes(state.adminCustomersQuery);
    });

    const filteredCatalog = PRODUCTS.filter(p => {
      if (state.adminCatalogFilter === "low_stock" && (p.stock || 0) > 10) return false;
      if (["zapatos", "ropa", "perfumes", "cremas"].includes(state.adminCatalogFilter) && p.categorySlug !== state.adminCatalogFilter) return false;
      if (!state.adminCatalogQuery) return true;
      const hay = `${p.name} ${p.sku || ""} ${p.brand} ${p.category} ${p.subCategory || ""}`.toLowerCase();
      return hay.includes(state.adminCatalogQuery);
    });

    const editingProd = state.editingProductId ? PRODUCTS.find(p => p.id === state.editingProductId) : null;

    root.innerHTML = `
      <div class="space-y-6">
        <!-- Encabezado Admin -->
        <div class="bg-[#111111] text-white rounded-3xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4 shadow-lg">
          <div>
            <div class="flex flex-wrap items-center gap-2 mb-2">
              <span class="text-[10px] font-black uppercase tracking-widest bg-[#c5a059] text-black px-3 py-0.5 rounded-full">Administrador Principal Verificado</span>
              <span class="text-[11px] font-mono text-neutral-300">${escapeHTML(state.user.email)}</span>
              <span id="admin-live-status-badge" class="inline-flex items-center gap-1.5 text-[10px] font-bold bg-neutral-800 text-neutral-200 px-2.5 py-0.5 rounded-full border border-neutral-700">
                <span class="w-2 h-2 rounded-full ${state.adminRealtimeConnected ? "bg-green-400" : "bg-amber-400"} animate-pulse"></span>
                <span>${state.adminRealtimeConnected ? "Tiempo Real Activo" : "Auto-Sync 12s"}</span>
              </span>
              ${state.adminLastSyncAt ? `<span class="text-[10px] text-neutral-400">Sync: ${escapeHTML(state.adminLastSyncAt)}</span>` : ""}
            </div>
            <h1 class="jeydixon-heavy text-2xl sm:text-4xl text-white">CENTRO DE CONTROL JEYDIXON</h1>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" onclick="refreshAdminDashboard()" class="inline-flex items-center gap-2 bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold px-4 py-2.5 rounded-full transition">
              <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
              <span>Actualizar Datos</span>
            </button>
            <button type="button" onclick="logoutUser()" class="inline-flex items-center gap-2 bg-red-600/20 hover:bg-red-600 text-red-200 hover:text-white border border-red-500/40 text-xs font-bold px-4 py-2.5 rounded-full transition">
              <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>

        <!-- Barra de Navegación Interna del Dashboard -->
        <div class="flex items-center gap-2 overflow-x-auto pb-1">
          ${tabs.map(t => `
            <button type="button" onclick="switchAdminTab('${t.id}')" class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition ${state.adminTab === t.id ? "bg-black text-white shadow-sm" : "bg-white text-neutral-700 border border-neutral-200 hover:border-black"}">
              <i data-lucide="${t.icon}" class="w-4 h-4"></i>
              <span>${t.label}</span>
            </button>
          `).join("")}
        </div>

        ${(state.adminDataError || state.adminSchemaMissing) ? `
          <div class="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-start gap-3">
              <i data-lucide="alert-triangle" class="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5"></i>
              <div>
                <strong class="block text-sm">Falta ejecutar el SQL actualizado en Supabase</strong>
                <p class="mt-0.5 text-amber-900">${state.adminDataError ? escapeHTML(state.adminDataError) + " — " : ""}Para ver todas las cuentas nuevas, todos los pedidos de clientes y activar el Tiempo Real en Supabase, ejecuta el archivo <code>supabase-schema.sql</code> en el SQL Editor de tu proyecto Supabase.</p>
              </div>
            </div>
            <a href="https://supabase.com/dashboard/project/tjenieoepmaxhojilwzq/sql/new" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 bg-amber-900 hover:bg-black text-white text-[11px] font-bold px-4 py-2.5 rounded-xl whitespace-nowrap transition flex-shrink-0">
              <span>Abrir Supabase SQL Editor →</span>
            </a>
          </div>
        ` : ""}

        ${state.adminTab === "overview" ? `
          <!-- KPIs Ejecutivos (6 Tarjetas Interactivas) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div class="bg-white p-5 rounded-2xl border border-neutral-200 shadow-2xs hover:border-black transition flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between gap-2">
                  <button type="button" onclick="goToAdminOrders('ALL', 'ALL')" class="text-[11px] font-bold uppercase tracking-wider text-neutral-500 hover:text-black flex items-center gap-1">
                    <span>Ventas Totales</span>
                    <span>→</span>
                  </button>
                  <button type="button" onclick="goToAdminOrders('APPROVED_ALL', 'ALL')" class="text-[10px] font-bold bg-green-100 hover:bg-green-200 text-green-800 px-2.5 py-0.5 rounded-full transition">
                    Aprobadas: ${formatPrice(approvedRevenuePen)}
                  </button>
                </div>
                <button type="button" onclick="goToAdminOrders('ALL', 'ALL')" class="text-left group block mt-1.5">
                  <div class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 group-hover:underline">${formatPrice(totalRevenuePen)}</div>
                </button>
                <span class="text-[11px] text-neutral-500 mt-1 block">Equivale a ${formatSecondaryPrice(totalRevenuePen)} · Ticket prom.: ${formatPrice(avgTicketPen)}</span>
              </div>
              <div class="mt-3 pt-2.5 border-t border-neutral-100 flex flex-wrap gap-1.5">
                <button type="button" onclick="goToAdminOrders('ALL', 'ALL')" class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-neutral-900 text-white hover:bg-neutral-700 transition">
                  Todas (${nonCancelledOrders.length})
                </button>
                <button type="button" onclick="goToAdminOrders('Pendiente', 'ALL')" class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 hover:bg-amber-200 transition">
                  Pendientes: ${formatPrice(pendingRevenuePen)}
                </button>
                <button type="button" onclick="goToAdminOrders('APPROVED_ALL', 'ALL')" class="text-[10px] font-bold px-2.5 py-1 rounded-full bg-green-100 text-green-800 hover:bg-green-200 transition">
                  Aprobadas (${approvedOrders.length})
                </button>
              </div>
            </div>

            <div class="bg-white p-5 rounded-2xl border ${pendingOrdersCount > 0 ? "border-amber-300 bg-amber-50/20" : "border-neutral-200"} shadow-2xs hover:border-black transition flex flex-col justify-between">
              <div>
                <div class="flex items-center justify-between">
                  <button type="button" onclick="goToAdminOrders('ALL', 'ALL')" class="text-[11px] font-bold uppercase tracking-wider text-neutral-500 hover:text-black">Pedidos de la Tienda →</button>
                  ${pendingOrdersCount > 0
                    ? `<button type="button" onclick="goToAdminOrders('Pendiente', 'ALL')" class="text-[10px] font-black bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full hover:bg-amber-200">${pendingOrdersCount} Pendientes →</button>`
                    : `<span class="text-[10px] font-bold bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-full">Al día</span>`}
                </div>
                <button type="button" onclick="goToAdminOrders('ALL', 'ALL')" class="text-left group block mt-1.5">
                  <div class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 group-hover:underline">${state.adminOrders.length}</div>
                </button>
                <span class="text-[11px] text-neutral-500 mt-1 block">${approvedOrders.length} aprobados / en curso · ${pendingOrdersCount} por confirmar</span>
              </div>
              <div class="mt-3 pt-2.5 border-t border-neutral-100 flex flex-wrap gap-1.5">
                <button type="button" onclick="goToAdminOrders('Pendiente', 'ALL')" class="text-[10px] font-bold text-amber-900 underline">Revisar pendientes</button>
                <span class="text-neutral-300">·</span>
                <button type="button" onclick="goToAdminOrders('APPROVED_ALL', 'ALL')" class="text-[10px] font-bold text-green-800 underline">Ver aprobados</button>
              </div>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-neutral-200 shadow-2xs hover:border-black transition">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Cuentas Creadas</span>
                <button type="button" onclick="switchAdminTab('customers')" class="text-[10px] font-bold text-black underline">Ver listado →</button>
              </div>
              <div class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-1.5">${totalUsersCount}</div>
              <span class="text-[11px] text-neutral-500 mt-1 block">${jeyClubMembersCount} suscritos a JeyClub · ${nonJeyMembersCount} cuenta estándar</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-neutral-200 shadow-2xs hover:border-black transition">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Suscritos a JeyClub</span>
                <button type="button" onclick="state.adminCustomersFilter='JEYCLUB';switchAdminTab('customers')" class="text-[10px] font-black bg-[#c5a059] hover:bg-amber-400 text-black px-2.5 py-0.5 rounded-full transition">${jeyClubAdoptionPct}% afiliación →</button>
              </div>
              <div class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-1.5">${jeyClubMembersCount} <span class="text-sm font-bold text-neutral-400">/ ${totalUsersCount}</span></div>
              <span class="text-[11px] text-neutral-500 mt-1 block">${totalCirculatingPts.toLocaleString("es-PE")} puntos emitidos en circulación</span>
            </div>

            <div class="bg-white p-5 rounded-2xl border border-neutral-200 shadow-2xs hover:border-black transition">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Inventario y Catálogo</span>
                <button type="button" onclick="switchAdminTab('catalog')" class="text-[10px] font-bold text-black underline">Gestionar →</button>
              </div>
              <div class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-1.5">${PRODUCTS.length} <span class="text-sm font-bold text-neutral-400">SKU</span></div>
              <span class="text-[11px] text-neutral-500 mt-1 block">${totalStockUnits} unidades disponibles · <strong class="${lowStockCount > 0 ? "text-amber-700" : "text-green-700"}">${lowStockCount} stock bajo</strong></span>
            </div>

            <div class="bg-[#111111] text-white p-5 rounded-2xl shadow-2xs">
              <span class="text-[11px] font-bold uppercase tracking-wider text-neutral-400">Tipo de Cambio Oficial</span>
              <div class="jeydixon-heavy text-2xl sm:text-3xl text-[#c5a059] mt-1.5">1 USD = S/ ${state.exchangeRate.toFixed(2)}</div>
              <span class="text-[11px] text-neutral-300 mt-1 block">${state.pointsPerUsd} pts JeyClub por $1.00 USD · ${state.promotions.filter(p => p.active !== false).length} promos activas</span>
            </div>
          </div>

          <!-- Rendimiento Mensual y Comparativa (%) vs Mes Pasado -->
          <div class="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-7 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-4">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Inteligencia Financiera</span>
                <h2 class="font-heading font-black text-xl text-neutral-900">Ventas por Mes y Comparativa vs Mes Pasado</h2>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <label class="text-[11px] font-bold text-neutral-500">Mes analizado:</label>
                <select onchange="setAdminOverviewMonth(this.value)" class="px-3.5 py-2 rounded-xl border border-neutral-300 text-xs font-bold bg-white focus:outline-none focus:border-black">
                  ${allMonthKeys.map(k => `<option value="${k}" ${k === selectedOverviewMonth ? "selected" : ""}>${escapeHTML(formatMonthLabel(k))}</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <!-- Tarjeta Comparativa del Mes Seleccionado -->
              <div class="lg:col-span-5 p-5 rounded-2xl bg-neutral-50 border border-neutral-200 flex flex-col justify-between space-y-4">
                <div class="space-y-2">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-black uppercase tracking-wider text-neutral-700">${escapeHTML(currMonthStats.label)}</span>
                    <span class="text-[11px] font-black px-2.5 py-1 rounded-full ${monthPctBadgeCls}">${escapeHTML(monthPctBadgeText)}</span>
                  </div>
                  <div class="jeydixon-heavy text-3xl text-neutral-900">${formatPrice(currMonthStats.totalRev)}</div>
                  <p class="text-[11px] text-neutral-500">
                    Mes anterior (${escapeHTML(prevMonthStats.label)}): <strong>${formatPrice(prevMonthStats.totalRev)}</strong> · Diferencia neta: <strong class="${monthRevDiff >= 0 ? "text-green-700" : "text-red-700"}">${monthRevDiff >= 0 ? "+" : "-"}${formatPrice(Math.abs(monthRevDiff))}</strong>
                  </p>
                </div>

                <div class="grid grid-cols-2 gap-2.5 text-xs">
                  <button type="button" onclick="goToAdminOrders('APPROVED_ALL', '${selectedOverviewMonth}')" class="text-left p-3 rounded-xl bg-white border border-green-200 hover:border-green-500 transition">
                    <span class="text-[10px] font-bold uppercase text-green-700 block">Aprobadas del mes</span>
                    <strong class="text-sm font-black text-neutral-900">${formatPrice(currMonthStats.approvedRev)}</strong>
                    <span class="text-[10px] text-neutral-500 block">${currMonthStats.approvedCount} pedido(s)</span>
                  </button>
                  <button type="button" onclick="goToAdminOrders('Pendiente', '${selectedOverviewMonth}')" class="text-left p-3 rounded-xl bg-white border border-amber-200 hover:border-amber-500 transition">
                    <span class="text-[10px] font-bold uppercase text-amber-800 block">Pendientes del mes</span>
                    <strong class="text-sm font-black text-neutral-900">${formatPrice(currMonthStats.pendingRev)}</strong>
                    <span class="text-[10px] text-neutral-500 block">${currMonthStats.pendingCount} pedido(s)</span>
                  </button>
                </div>

                <div class="flex flex-wrap gap-2 pt-1">
                  <button type="button" onclick="goToAdminOrders('ALL', '${selectedOverviewMonth}')" class="btn-jeydixon-black py-2 px-4 text-[11px] font-black uppercase tracking-wider">
                    Ver ventas de ${escapeHTML(currMonthStats.label)} →
                  </button>
                </div>
              </div>

              <!-- Gráfico Últimos 6 Meses -->
              <div class="lg:col-span-7 p-5 rounded-2xl border border-neutral-200 flex flex-col justify-between">
                <div class="flex items-center justify-between mb-3">
                  <div>
                    <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Tendencia 6 Meses</span>
                    <h3 class="font-heading font-bold text-sm text-neutral-900">Haz clic en un mes para ver su comparativa o sus pedidos</h3>
                  </div>
                </div>
                <div class="space-y-2.5">
                  ${last6MonthsStats.map(m => {
                    const totalPct = m.totalRev > 0 ? Math.max(4, Math.round((m.totalRev / max6MonthRev) * 100)) : 0;
                    const appPct = m.approvedRev > 0 ? Math.max(4, Math.round((m.approvedRev / max6MonthRev) * 100)) : 0;
                    const isSel = m.key === selectedOverviewMonth;
                    return `
                      <div class="p-2.5 rounded-xl border ${isSel ? "border-black bg-neutral-50" : "border-transparent hover:bg-neutral-50"} transition">
                        <div class="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                          <button type="button" onclick="setAdminOverviewMonth('${m.key}')" class="font-bold text-neutral-900 hover:underline text-left">
                            ${escapeHTML(m.label)} ${isSel ? '<span class="text-[10px] bg-black text-white px-1.5 py-0.5 rounded ml-1">Seleccionado</span>' : ""}
                          </button>
                          <div class="flex items-center gap-2">
                            <span class="font-bold text-neutral-900">${formatPrice(m.totalRev)} <span class="text-neutral-400 font-normal">(${m.ordersCount} ped.)</span></span>
                            <button type="button" onclick="goToAdminOrders('ALL', '${m.key}')" class="text-[10px] font-bold text-black underline">Ver pedidos</button>
                          </div>
                        </div>
                        <div class="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden relative">
                          <div class="h-full bg-amber-400 rounded-full transition-all duration-500" style="width: ${totalPct}%"></div>
                          <div class="h-full bg-emerald-600 rounded-full transition-all duration-500 absolute top-0 left-0" style="width: ${appPct}%"></div>
                        </div>
                      </div>
                    `;
                  }).join("")}
                </div>
                <div class="flex flex-wrap items-center gap-4 text-[10px] font-semibold text-neutral-500 pt-3 border-t border-neutral-100 mt-3">
                  <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-600"></span> Ventas aprobadas</span>
                  <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Incluye pendientes por confirmar</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Analítica Visual: Ventas por Categoría + Pedidos por Estado -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div class="lg:col-span-6 bg-white rounded-3xl border border-neutral-200 p-6 space-y-4">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Rendimiento Comercial</span>
                <h2 class="font-heading font-black text-lg text-neutral-900">Ventas por Categoría</h2>
              </div>
              <div class="space-y-3.5">
                ${["Zapatos", "Ropa", "Perfumes", "Cremas"].map(cat => {
                  const st = categoryStats[cat] || { rev: 0, qty: 0 };
                  const pct = totalRevenuePen > 0 ? Math.round((st.rev / maxCategoryRev) * 100) : 0;
                  const share = totalRevenuePen > 0 ? Math.round((st.rev / totalRevenuePen) * 100) : 0;
                  return `
                    <div>
                      <div class="flex items-center justify-between text-xs mb-1">
                        <span class="font-bold text-neutral-900">${cat} <span class="text-neutral-400 font-normal">(${st.qty} u.)</span></span>
                        <span class="font-bold text-neutral-900">${formatPrice(st.rev)} <span class="text-neutral-400 font-normal">(${share}%)</span></span>
                      </div>
                      <div class="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div class="h-full bg-black rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>

            <div class="lg:col-span-6 bg-white rounded-3xl border border-neutral-200 p-6 space-y-4">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Logística</span>
                <h2 class="font-heading font-black text-lg text-neutral-900">Pedidos por Estado</h2>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                ${statusList.map(st => {
                  const count = statusCounts[st] || 0;
                  const pct = Math.round((count / maxStatusCount) * 100);
                  const pillCls = st === "Pendiente"
                    ? "border-amber-300 bg-amber-50/60"
                    : st === "Cancelado"
                      ? "border-red-200 bg-red-50/40"
                      : "border-neutral-200 bg-neutral-50";
                  return `
                    <button type="button" onclick="goToAdminOrders('${st}', 'ALL')" class="text-left p-3 rounded-2xl border ${pillCls} hover:border-black transition">
                      <span class="text-[10px] font-bold uppercase text-neutral-500 block">${st}</span>
                      <span class="font-heading font-black text-xl text-neutral-900">${count}</span>
                      <div class="mt-1.5 w-full h-1.5 bg-neutral-200 rounded-full overflow-hidden">
                        <div class="h-full ${st === "Pendiente" ? "bg-amber-500" : st === "Cancelado" ? "bg-red-500" : "bg-emerald-600"} rounded-full" style="width: ${count > 0 ? Math.max(12, pct) : 0}%"></div>
                      </div>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          </div>

          <!-- Analítica Fila 2: Niveles JeyClub + Top Productos + Últimos Registros -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div class="lg:col-span-4 bg-white rounded-3xl border border-neutral-200 p-6 space-y-3.5">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-amber-700">Fidelización</span>
                <h2 class="font-heading font-black text-lg text-neutral-900">Niveles JeyClub</h2>
              </div>
              <div class="space-y-2.5 text-xs">
                <div class="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 border border-neutral-200">
                  <span class="font-semibold text-neutral-600">Sin suscripción (0 pts)</span>
                  <strong class="text-neutral-900">${nonJeyMembersCount} usuarios</strong>
                </div>
                ${JEYCLUB_LEVELS.map(lvl => `
                  <div class="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 border border-neutral-200">
                    <span class="inline-flex items-center gap-2 font-bold text-neutral-800">
                      <span class="w-2.5 h-2.5 rounded-full ${lvl.dotClass}"></span>
                      ${lvl.title} (${lvl.rangeLabel})
                    </span>
                    <strong class="text-black">${tierCounts[lvl.level] || 0}</strong>
                  </div>
                `).join("")}
              </div>
            </div>

            <div class="lg:col-span-4 bg-white rounded-3xl border border-neutral-200 p-6 space-y-3.5">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Ranking Real</span>
                <h2 class="font-heading font-black text-lg text-neutral-900">Top Productos Vendidos</h2>
              </div>
              ${topProductsList.length === 0 ? `
                <div class="py-8 text-center text-xs text-neutral-500 bg-neutral-50 rounded-2xl border border-neutral-200">
                  Aún no hay ventas registradas para rankear productos.
                </div>
              ` : `
                <div class="space-y-2.5">
                  ${topProductsList.map((tp, idx) => `
                    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs">
                      <div class="min-w-0">
                        <span class="font-black text-neutral-400 mr-1">#${idx + 1}</span>
                        <span class="font-bold text-neutral-900 truncate">${escapeHTML(tp.name)}</span>
                        <span class="block text-[10px] font-mono text-neutral-500">SKU: ${escapeHTML(tp.sku)} · ${tp.qty} u.</span>
                      </div>
                      <strong class="text-neutral-900 whitespace-nowrap">${formatPrice(tp.rev)}</strong>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>

            <div class="lg:col-span-4 bg-white rounded-3xl border border-neutral-200 p-6 space-y-3.5">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Actividad Reciente</span>
                <h2 class="font-heading font-black text-lg text-neutral-900">Últimos Usuarios</h2>
              </div>
              ${state.adminProfiles.length === 0 ? `
                <div class="py-8 text-center text-xs text-neutral-500 bg-neutral-50 rounded-2xl border border-neutral-200">
                  Sin usuarios cargados todavía.
                </div>
              ` : `
                <div class="space-y-2.5">
                  ${state.adminProfiles.slice(0, 5).map(u => `
                    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs">
                      <div class="min-w-0">
                        <div class="font-bold text-neutral-900 truncate">${escapeHTML(u.full_name || "Cliente")}</div>
                        <div class="text-[10px] font-mono text-neutral-500 truncate">${escapeHTML(u.email)}</div>
                      </div>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap ${u.jeyclub_member ? "bg-amber-100 text-amber-900" : "bg-neutral-200 text-neutral-700"}">
                        ${u.jeyclub_member ? `JeyClub · ${Number(u.jeyclub_points || 0)} pts` : "Sin JeyClub"}
                      </span>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          </div>

          <!-- Editor Directo de Tipo de Cambio -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form id="admin-rate-form" onsubmit="submitAdminExchangeRateForm(event)" class="lg:col-span-6 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-7 space-y-4">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-amber-700">Control Exclusivo de Moneda</span>
                <h2 class="font-heading font-black text-xl text-neutral-900 mt-0.5">Moneda de Trabajo y Tipo de Cambio</h2>
                <p class="text-xs text-neutral-600 mt-1">Elige si la web trabaja solo en Soles, solo en Dólares o con selector libre para el cliente, y actualiza el tipo de cambio.</p>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-neutral-800 mb-2">Moneda activa en toda la web</label>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button type="button" onclick="setAdminCurrencyMode('PEN_ONLY')" class="px-3 py-2.5 rounded-xl text-xs font-bold border transition ${state.currencyMode === "PEN_ONLY" ? "bg-black text-white border-black" : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-black"}">
                    Solo Soles (S/ PEN)
                  </button>
                  <button type="button" onclick="setAdminCurrencyMode('USD_ONLY')" class="px-3 py-2.5 rounded-xl text-xs font-bold border transition ${state.currencyMode === "USD_ONLY" ? "bg-black text-white border-black" : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-black"}">
                    Solo Dólares ($ USD)
                  </button>
                  <button type="button" onclick="setAdminCurrencyMode('BOTH')" class="px-3 py-2.5 rounded-xl text-xs font-bold border transition ${state.currencyMode === "BOTH" ? "bg-black text-white border-black" : "bg-neutral-50 text-neutral-700 border-neutral-200 hover:border-black"}">
                    Ambos (Cliente elige)
                  </button>
                </div>
              </div>
              <div>
                <label for="admin-rate-input" class="block text-xs font-bold uppercase tracking-wider text-neutral-800 mb-1.5">Soles peruanos (PEN) por $1.00 USD</label>
                <div class="flex items-center gap-3">
                  <span class="font-heading font-black text-sm text-neutral-500">1 USD = S/</span>
                  <input id="admin-rate-input" type="number" step="0.01" min="1" max="20" required value="${state.exchangeRate.toFixed(2)}" class="w-40 px-4 py-2.5 rounded-xl border border-neutral-300 font-heading font-black text-lg focus:outline-none focus:border-black" />
                  <span class="text-xs font-bold text-neutral-500">PEN</span>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-3 pt-1">
                <button id="admin-rate-save-btn" type="submit" class="btn-jeydixon-black py-3 px-6 text-xs uppercase tracking-wider font-black">Guardar Tipo de Cambio Oficial</button>
                <button type="button" onclick="resetAdminExchangeRate()" class="btn-jeydixon-outline py-3 px-4 text-xs font-bold">Restaurar a S/ 3.49</button>
              </div>
            </form>

            <div class="lg:col-span-6 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-neutral-400">Simulador & Estado</span>
                <h2 class="font-heading font-black text-xl text-neutral-900 mt-0.5">Equivalencia de Puntos JeyClub</h2>
                <div class="mt-4 space-y-2.5 text-xs text-neutral-700 bg-neutral-50 p-4 rounded-2xl border border-neutral-200">
                  <div class="flex justify-between"><span>Compra de <strong>$1.00 USD</strong> (S/ ${state.exchangeRate.toFixed(2)}):</span><strong class="text-black">+5 pts</strong></div>
                  <div class="flex justify-between"><span>Compra de <strong>$10.00 USD</strong> (S/ ${(10 * state.exchangeRate).toFixed(2)}):</span><strong class="text-black">+50 pts</strong></div>
                  <div class="flex justify-between"><span>Compra de <strong>S/ 349.00</strong> ($ ${(349 / state.exchangeRate).toFixed(2)} USD):</span><strong class="text-black">+${calculateJeyClubPointsForPurchase(349)} pts</strong></div>
                  <div class="flex justify-between pt-2 border-t border-neutral-200"><span>Productos con bajo stock (&le; 10 u.):</span><strong class="text-amber-700">${lowStockCount} productos</strong></div>
                </div>
              </div>
              <div class="mt-4 text-[11px] font-semibold ${state.storeSettingsReady ? "text-green-700" : "text-amber-700"}">
                ${state.storeSettingsReady
                  ? "✓ Sincronizado en la nube vía public.store_settings (RLS estricto)."
                  : "⚠ Modo local temporal hasta ejecutar el nuevo supabase-schema.sql en Supabase."}
              </div>
            </div>
          </div>
        ` : state.adminTab === "orders" ? `
          <div class="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-4">
              <div>
                <h2 class="jeydixon-heavy text-2xl text-neutral-900">PEDIDOS Y APROBACIÓN (${filteredOrders.length})</h2>
                <p class="text-xs text-neutral-500">Cada venta llega como <strong>Pendiente</strong>. Al hacer clic en <strong>Confirmar Pedido</strong> pasa a <strong>Aprobado</strong> y se acreditan los puntos JeyClub al cliente.</p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <select onchange="setAdminOrdersMonth(this.value)" class="px-3 py-2 rounded-xl border border-neutral-300 text-xs font-bold bg-white focus:outline-none focus:border-black">
                  <option value="ALL" ${state.adminOrdersMonth === "ALL" ? "selected" : ""}>Todos los meses</option>
                  ${allMonthKeys.map(k => `<option value="${k}" ${state.adminOrdersMonth === k ? "selected" : ""}>${escapeHTML(formatMonthLabel(k))}</option>`).join("")}
                </select>
                <input id="adm-ord-search" type="search" value="${escapeHTML(state.adminOrdersQuery)}" oninput="setAdminOrdersQuery(this.value)" placeholder="Buscar pedido, cliente o SKU..." class="px-3.5 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-black" />
                <button type="button" onclick="exportAdminOrdersCSV()" class="btn-jeydixon-outline py-2 px-3.5 text-[11px] font-bold">Exportar CSV</button>
              </div>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-neutral-50 p-3.5 rounded-2xl border border-neutral-200 text-xs">
              <div>
                <span class="text-[10px] font-bold uppercase text-neutral-400 block">Total Vista Actual</span>
                <strong class="font-heading font-black text-base text-neutral-900">${formatPrice(filteredOrdersTotalPen)}</strong>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase text-green-700 block">Aprobadas en Vista</span>
                <strong class="font-heading font-black text-base text-green-800">${formatPrice(filteredOrdersApprovedPen)}</strong>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase text-amber-800 block">Pendientes en Vista</span>
                <strong class="font-heading font-black text-base text-amber-900">${formatPrice(filteredOrdersPendingPen)}</strong>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${["ALL", "APPROVED_ALL", "Pendiente", "Aprobado", "En Preparación", "Enviado", "Entregado", "Cancelado"].map(st => `
                <button type="button" onclick="setAdminOrdersFilter('${st}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold transition ${state.adminOrdersFilter === st ? "bg-black text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"}">
                  ${st === "ALL" ? `Todos (${state.adminOrders.length})` : st === "APPROVED_ALL" ? `Aprobadas / En curso (${approvedOrders.length})` : `${st} (${statusCounts[st] || 0})`}
                </button>
              `).join("")}
            </div>

            ${filteredOrders.length === 0 ? `
              <div class="py-12 text-center text-xs text-neutral-500 bg-neutral-50 rounded-2xl border border-neutral-200">
                No hay pedidos registrados con este filtro todavía.
              </div>
            ` : `
              <div class="space-y-4">
                ${filteredOrders.map(ord => {
                  const st = ord.status === "En Camino" ? "Enviado" : (ord.status || "Pendiente");
                  const custProf = state.adminProfiles.find(p => p.id === ord.user_id);
                  const custName = ord.customer_name || custProf?.full_name || "Cliente Jeydixon";
                  const custEmail = ord.customer_email || custProf?.email || "—";
                  const custPhone = ord.customer_phone || custProf?.phone || "No registrado";
                  const cleanDigits = String(custPhone).replace(/\D/g, "");
                  const custWaHref = cleanDigits.length >= 8
                    ? `https://wa.me/${cleanDigits.startsWith("51") ? cleanDigits : `51${cleanDigits}`}?text=${encodeURIComponent(`Hola ${custName}, te saludamos de Jeydixon Perú respecto a tu pedido ${ord.order_number} (Estado actual: ${st}).`)}`
                    : "";
                  const ptsEarned = Number(ord.points_earned || calculateJeyClubPointsForPurchase(ord.total || 0));
                  const badgeStyle = st === "Pendiente"
                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                    : st === "Cancelado"
                      ? "bg-red-100 text-red-800"
                      : "bg-green-100 text-green-800";

                  return `
                  <div class="p-5 rounded-2xl border ${st === "Pendiente" ? "border-amber-300 bg-amber-50/30" : "border-neutral-200 bg-neutral-50/60"} space-y-3">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div class="space-y-1 flex-1 min-w-[260px]">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="font-mono font-black text-sm text-neutral-900">${escapeHTML(ord.order_number)}</span>
                          <span class="${badgeStyle} font-bold px-2.5 py-0.5 rounded-full text-[11px]">${escapeHTML(st)}</span>
                          ${ord.currency_paid ? `<span class="bg-neutral-200 text-neutral-800 font-bold px-2 py-0.5 rounded text-[10px]">${escapeHTML(ord.currency_paid)}</span>` : ""}
                        </div>
                        <p class="text-xs text-neutral-600">
                          <strong>Cliente:</strong> ${escapeHTML(custName)} · ${escapeHTML(custEmail)} · <strong>Tel:</strong> ${escapeHTML(custPhone)} · <strong>Ciudad:</strong> ${escapeHTML(ord.shipping_address || "Lima, Perú")}
                        </p>
                        <p class="text-[11px] text-neutral-500">
                          ${new Date(ord.created_at).toLocaleString("es-PE")} ·
                          ${!custProf?.jeyclub_member
                            ? (st === "Cancelado"
                                ? `<strong class="text-red-700">Estado: Cancelado</strong> · <span>Sin afiliación JeyClub</span>`
                                : `<span>Estado: <strong>${escapeHTML(st)}</strong> · Sin afiliación JeyClub</span>`)
                            : ord.points_awarded
                              ? `<strong class="text-green-700">+${ptsEarned} pts JeyClub acreditados</strong>`
                              : st === "Cancelado"
                                ? `<strong class="text-red-700">Pedido cancelado · Sin puntos JeyClub</strong>`
                                : `<strong class="text-amber-800">+${ptsEarned} pts JeyClub pendientes (se suman al aprobar)</strong>`}
                        </p>
                        ${renderOrderTimelineHTML(st)}
                        ${ord.customer_notes ? `
                          <div class="mt-1.5 p-2.5 rounded-xl bg-white border border-neutral-200 text-xs text-neutral-700">
                            <strong>Indicaciones del cliente:</strong> ${escapeHTML(ord.customer_notes)}
                          </div>
                        ` : ""}
                      </div>
                      <div class="flex flex-col items-end gap-2">
                        <span class="font-heading font-black text-lg text-neutral-900">${formatPrice(Number(ord.total || 0))}</span>
                        <div class="flex flex-wrap items-center justify-end gap-2">
                          ${st === "Pendiente" ? `
                            <button type="button" onclick="approveAdminOrder('${ord.id}')" class="btn-jeydixon-black py-2 px-4 text-xs font-black uppercase tracking-wider shadow-sm">
                              ${custProf?.jeyclub_member && ptsEarned > 0 ? `✓ Aceptar y Aprobar (+${ptsEarned} pts)` : "✓ Aceptar y Aprobar"}
                            </button>
                            <button type="button" onclick="updateAdminOrderStatus('${ord.id}', 'Cancelado')" class="px-3 py-2 rounded-full border border-red-300 text-red-700 hover:bg-red-50 text-xs font-bold">
                              Cancelar
                            </button>
                          ` : st === "Aprobado" ? `
                            <button type="button" onclick="updateAdminOrderStatus('${ord.id}', 'En Preparación')" class="btn-jeydixon-black py-2 px-4 text-xs font-bold">
                              En Preparación →
                            </button>
                          ` : st === "En Preparación" ? `
                            <button type="button" onclick="updateAdminOrderStatus('${ord.id}', 'Enviado')" class="btn-jeydixon-black py-2 px-4 text-xs font-bold">
                              Marcar Enviado →
                            </button>
                          ` : st === "Enviado" ? `
                            <button type="button" onclick="updateAdminOrderStatus('${ord.id}', 'Entregado')" class="btn-jeydixon-black py-2 px-4 text-xs font-bold">
                              Marcar Entregado ✓
                            </button>
                          ` : ""}
                          <select aria-label="Cambiar estado de orden" onchange="updateAdminOrderStatus('${ord.id}', this.value)" class="px-3 py-2 rounded-xl border border-neutral-300 bg-white text-xs font-bold focus:outline-none focus:border-black">
                            ${["Pendiente", "Aprobado", "En Preparación", "Enviado", "Entregado", "Cancelado"].map(opt => `
                              <option value="${opt}" ${st === opt ? "selected" : ""}>${opt}</option>
                            `).join("")}
                          </select>
                          ${custWaHref ? `
                            <a href="${custWaHref}" target="_blank" rel="noopener noreferrer" class="px-3 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-bold whitespace-nowrap">
                              WhatsApp Cliente
                            </a>
                          ` : ""}
                        </div>
                      </div>
                    </div>
                    ${(ord.items || []).length > 0 ? `
                      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2 border-t border-neutral-200">
                        ${ord.items.map(it => {
                          const baseProd = PRODUCTS.find(p => p.id === it.product_id);
                          const itemSku = it.sku || baseProd?.sku || "—";
                          return `
                          <div class="flex items-center gap-2.5 bg-white p-2.5 rounded-xl border border-neutral-200 text-xs">
                            <img src="${escapeHTML(it.image)}" alt="${escapeHTML(it.product_name)}" class="w-11 h-11 rounded-lg object-cover bg-neutral-100 flex-shrink-0" />
                            <div class="min-w-0 flex-1">
                              <div class="font-bold text-neutral-900 truncate">${escapeHTML(it.product_name)}</div>
                              <div class="text-[10px] font-mono text-neutral-500">SKU: ${escapeHTML(itemSku)}</div>
                              <div class="text-[11px] text-neutral-600">${escapeHTML(it.size)} · x${it.quantity} · ${formatPrice(Number(it.unit_price) * it.quantity)}</div>
                            </div>
                          </div>
                        `;
                        }).join("")}
                      </div>
                    ` : ""}
                  </div>
                `;
                }).join("")}
              </div>
            `}
          </div>
        ` : state.adminTab === "promos" ? `
          <div class="space-y-6">
            <div class="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8">
              <div class="mb-5">
                <span class="text-[10px] font-black uppercase tracking-widest text-amber-700">Marketing y Fidelización</span>
                <h2 class="jeydixon-heavy text-2xl text-neutral-900 mt-0.5">CREAR CUPÓN O TARJETA DE REGALO</h2>
                <p class="text-xs text-neutral-500">Los códigos activos pueden usarse directamente en el carrito de compras por tus clientes.</p>
              </div>
              <form onsubmit="submitAdminPromoForm(event)" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label class="block text-[11px] font-bold uppercase text-neutral-700 mb-1">Tipo</label>
                  <select id="adm-promo-type" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold bg-white focus:outline-none focus:border-black">
                    <option value="giftcard">Tarjeta de Regalo (Gift Card)</option>
                    <option value="coupon">Cupón de Descuento</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-neutral-700 mb-1">Código</label>
                  <div class="flex gap-2">
                    <input id="adm-promo-code" type="text" required placeholder="JX-GIFT-200" class="flex-1 px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-mono font-bold uppercase focus:outline-none focus:border-black" />
                    <button type="button" onclick="generateRandomGiftCode()" class="px-3 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-[11px] font-bold whitespace-nowrap">Generar</button>
                  </div>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-neutral-700 mb-1">Modalidad de Descuento</label>
                  <select id="adm-promo-dtype" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold bg-white focus:outline-none focus:border-black">
                    <option value="fixed_pen">Monto fijo en Soles (S/)</option>
                    <option value="percent">Porcentaje (%)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-neutral-700 mb-1">Valor (S/ o %)</label>
                  <input id="adm-promo-value" type="number" step="0.01" min="1" required placeholder="150" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold focus:outline-none focus:border-black" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-neutral-700 mb-1">Compra mínima S/ (Cupones)</label>
                  <input id="adm-promo-min" type="number" step="1" min="0" value="0" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs font-bold focus:outline-none focus:border-black" />
                </div>
                <div>
                  <label class="block text-[11px] font-bold uppercase text-neutral-700 mb-1">Destinatario / Nota</label>
                  <input id="adm-promo-recipient" type="text" placeholder="Ej. Regalo VIP cliente" class="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-black" />
                </div>
                <input id="adm-promo-note" type="hidden" value="" />
                <div class="sm:col-span-2 lg:col-span-3 pt-1">
                  <button type="submit" class="btn-jeydixon-black py-3 px-6 text-xs uppercase tracking-wider font-black">
                    Guardar Tarjeta / Cupón
                  </button>
                </div>
              </form>
            </div>

            <div class="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-4">
              <h3 class="jeydixon-heavy text-xl text-neutral-900">TARJETAS Y CUPONES ACTIVOS (${state.promotions.length})</h3>
              <div class="overflow-x-auto rounded-2xl border border-neutral-200">
                <table class="w-full text-left border-collapse min-w-[600px] text-xs">
                  <thead>
                    <tr class="bg-[#111111] text-white uppercase tracking-wider text-[11px]">
                      <th class="py-3 px-4">Código</th>
                      <th class="py-3 px-4">Tipo</th>
                      <th class="py-3 px-4">Beneficio</th>
                      <th class="py-3 px-4">Mínimo</th>
                      <th class="py-3 px-4">Nota</th>
                      <th class="py-3 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-neutral-200">
                    ${state.promotions.map(pr => `
                      <tr class="hover:bg-neutral-50">
                        <td class="py-3 px-4 font-mono font-black text-neutral-900">${escapeHTML(pr.code)}</td>
                        <td class="py-3 px-4">
                          <span class="px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${pr.promo_type === "giftcard" ? "bg-amber-100 text-amber-900" : "bg-neutral-100 text-neutral-800"}">
                            ${pr.promo_type === "giftcard" ? "Tarjeta Regalo" : "Cupón"}
                          </span>
                        </td>
                        <td class="py-3 px-4 font-bold text-neutral-900">
                          ${pr.discount_type === "percent" ? `${Number(pr.discount_value)}% OFF` : formatPrice(Number(pr.discount_value))}
                        </td>
                        <td class="py-3 px-4 text-neutral-600">${Number(pr.min_subtotal_pen || 0) > 0 ? formatPrice(Number(pr.min_subtotal_pen)) : "Sin mínimo"}</td>
                        <td class="py-3 px-4 text-neutral-600">${escapeHTML(pr.recipient_name || pr.note || "—")}</td>
                        <td class="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                          <button type="button" onclick="toggleAdminPromo('${escapeHTML(pr.code)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold ${pr.active !== false ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-700"}">
                            ${pr.active !== false ? "Activo" : "Pausado"}
                          </button>
                          <button type="button" onclick="deleteAdminPromo('${escapeHTML(pr.code)}')" class="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-red-50 text-red-700 hover:bg-red-100">
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : state.adminTab === "customers" ? `
          <div class="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 pb-4">
              <div>
                <h2 class="jeydixon-heavy text-2xl text-neutral-900">USUARIOS Y SUSCRIPTORES JEYCLUB (${filteredCustomers.length})</h2>
                <p class="text-xs text-neutral-500">Total cuentas creadas: <strong>${totalUsersCount}</strong> · Suscritos a JeyClub: <strong class="text-amber-800">${jeyClubMembersCount}</strong> (${jeyClubAdoptionPct}%) · Sin JeyClub: <strong>${nonJeyMembersCount}</strong></p>
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <input id="adm-cust-search" type="search" value="${escapeHTML(state.adminCustomersQuery)}" oninput="setAdminCustomersQuery(this.value)" placeholder="Buscar usuario, correo o ciudad..." class="px-3.5 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-black" />
                <button type="button" onclick="exportAdminCustomersCSV()" class="btn-jeydixon-outline py-2 px-3.5 text-[11px] font-bold">Exportar CSV</button>
              </div>
            </div>

            <div class="flex flex-wrap gap-1.5">
              ${[
                { id: "ALL", label: `Todos (${totalUsersCount})` },
                { id: "JEYCLUB", label: `Suscritos JeyClub (${jeyClubMembersCount})` },
                { id: "NON_JEYCLUB", label: `Sin JeyClub (${nonJeyMembersCount})` },
                { id: "ADMIN", label: "Administradores" }
              ].map(f => `
                <button type="button" onclick="setAdminCustomersFilter('${f.id}')" class="px-3 py-1.5 rounded-full text-[11px] font-bold transition ${state.adminCustomersFilter === f.id ? "bg-black text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"}">
                  ${f.label}
                </button>
              `).join("")}
            </div>

            <div class="overflow-x-auto rounded-2xl border border-neutral-200">
              <table class="w-full text-left border-collapse min-w-[700px] text-xs">
                <thead>
                  <tr class="bg-[#111111] text-white uppercase tracking-wider text-[11px]">
                    <th class="py-3.5 px-4">Usuario</th>
                    <th class="py-3.5 px-4">Correo</th>
                    <th class="py-3.5 px-4">Ciudad / Celular</th>
                    <th class="py-3.5 px-4">Estado JeyClub</th>
                    <th class="py-3.5 px-4">Pedidos</th>
                    <th class="py-3.5 px-4 text-right">Rol</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-200">
                  ${filteredCustomers.length === 0 ? `
                    <tr><td colspan="6" class="py-8 text-center text-neutral-500">No se encontraron usuarios con ese filtro.</td></tr>
                  ` : filteredCustomers.map(prof => {
                    const isMem = Boolean(prof.jeyclub_member);
                    const pts = isMem ? Number(prof.jeyclub_points || 0) : 0;
                    const lvl = isMem ? getJeyClubStatus(pts).current.title : "Sin suscripción";
                    const userOrdersCount = state.adminOrders.filter(o => o.user_id === prof.id).length;
                    return `
                      <tr class="hover:bg-neutral-50">
                        <td class="py-3.5 px-4 font-bold text-neutral-900">${escapeHTML(prof.full_name || "Sin nombre")}</td>
                        <td class="py-3.5 px-4 font-mono text-neutral-600">${escapeHTML(prof.email)}</td>
                        <td class="py-3.5 px-4 text-neutral-600">${escapeHTML(prof.city || "Lima")} · ${escapeHTML(prof.phone || "—")}</td>
                        <td class="py-3.5 px-4">
                          ${isMem
                            ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-900">${pts.toLocaleString("es-PE")} pts · ${lvl}</span>`
                            : `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-neutral-100 text-neutral-600">No suscrito (0 pts)</span>`}
                        </td>
                        <td class="py-3.5 px-4 font-bold text-neutral-800">${userOrdersCount}</td>
                        <td class="py-3.5 px-4 text-right">
                          ${prof.is_admin || ADMIN_EMAILS.includes((prof.email || "").toLowerCase())
                            ? `<span class="bg-[#c5a059] text-black font-black px-2.5 py-0.5 rounded-full text-[10px] uppercase">Admin</span>`
                            : `<span class="bg-neutral-100 text-neutral-700 font-bold px-2.5 py-0.5 rounded-full text-[10px] uppercase">Cliente</span>`}
                        </td>
                      </tr>
                    `;
                  }).join("")}
                </tbody>
              </table>
            </div>
          </div>
        ` : state.adminTab === "catalog" ? `
          <div class="space-y-6">
            <div class="bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="jeydixon-heavy text-2xl text-neutral-900">GESTOR DE PRODUCTOS (${filteredCatalog.length})</h2>
                  <p class="text-xs text-neutral-500">Administra cada categoría por separado, sube imágenes directo desde tu dispositivo y gestiona inventario.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <input id="adm-cat-search" type="search" value="${escapeHTML(state.adminCatalogQuery)}" oninput="setAdminCatalogQuery(this.value)" placeholder="Buscar producto o SKU..." class="px-3.5 py-2 rounded-xl border border-neutral-300 text-xs focus:outline-none focus:border-black" />
                  <button type="button" onclick="openAdminProductForm(null)" class="btn-jeydixon-black py-2.5 px-5 text-xs uppercase tracking-wider font-black">
                    + Nuevo Producto
                  </button>
                </div>
              </div>

              <!-- Pestañas de Categoría en Catálogo -->
              <div class="flex flex-wrap gap-2">
                ${[
                  { id: "all", label: `Todos (${PRODUCTS.length})` },
                  { id: "zapatos", label: `Zapatos (${PRODUCTS.filter(p => p.categorySlug === "zapatos").length})` },
                  { id: "ropa", label: `Ropa (${PRODUCTS.filter(p => p.categorySlug === "ropa").length})` },
                  { id: "perfumes", label: `Perfumes (${PRODUCTS.filter(p => p.categorySlug === "perfumes").length})` },
                  { id: "cremas", label: `Cremas (${PRODUCTS.filter(p => p.categorySlug === "cremas").length})` },
                  { id: "low_stock", label: `Stock Bajo (${lowStockCount})` }
                ].map(cf => `
                  <button type="button" onclick="setAdminCatalogFilter('${cf.id}')" class="px-3.5 py-1.5 rounded-full text-[11px] font-bold transition ${state.adminCatalogFilter === cf.id ? "bg-black text-white shadow-xs" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"}">
                    ${cf.label}
                  </button>
                `).join("")}
              </div>

              ${["zapatos", "ropa", "perfumes", "cremas"].includes(state.adminCatalogFilter) ? (() => {
                const activeCfg = getCategoryConfig(state.adminCatalogFilter);
                return `
                  <div class="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                    <div class="flex items-center gap-3">
                      <div class="w-9 h-9 rounded-xl bg-black text-white flex items-center justify-center flex-shrink-0">
                        <i data-lucide="${activeCfg.icon}" class="w-4 h-4"></i>
                      </div>
                      <div>
                        <span class="text-xs font-black uppercase tracking-wider text-neutral-900 block">Apartado ${activeCfg.label}</span>
                        <span class="text-[11px] text-neutral-500">
                          ${activeCfg.supportsSizes ? activeCfg.sizeHelper : "Productos de cuidado personal sin selector de tallas."}
                        </span>
                      </div>
                    </div>
                    <button type="button" onclick="openAdminProductForm(null, '${activeCfg.label}')" class="px-4 py-2 rounded-full bg-white border border-neutral-300 hover:border-black text-xs font-bold text-neutral-900 transition">
                      + Agregar en ${activeCfg.label}
                    </button>
                  </div>
                `;
              })() : ""}

              <div class="overflow-x-auto rounded-2xl border border-neutral-200">
                <table class="w-full text-left border-collapse min-w-[760px] text-xs">
                  <thead>
                    <tr class="bg-[#111111] text-white uppercase tracking-wider text-[11px]">
                      <th class="py-3.5 px-4">Producto &amp; SKU</th>
                      <th class="py-3.5 px-4">Categoría</th>
                      <th class="py-3.5 px-4">Detalle / Tallas / ml</th>
                      <th class="py-3.5 px-4">Costo / Margen</th>
                      <th class="py-3.5 px-4">Precio Ahora / Antes</th>
                      <th class="py-3.5 px-4">Stock</th>
                      <th class="py-3.5 px-4 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-neutral-200">
                    ${filteredCatalog.length === 0 ? `
                      <tr><td colspan="7" class="py-10 text-center text-neutral-500">No hay productos en este apartado todavía.</td></tr>
                    ` : filteredCatalog.map(p => {
                      const sizeless = isProductSizeless(p);
                      const sizeSummary = sizeless
                        ? `<span class="text-[10px] font-semibold bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-full">Sin talla</span>`
                        : `<span class="text-[11px] text-neutral-600">${escapeHTML((p.sizes || []).slice(0, 2).join(", "))}${(p.sizes || []).length > 2 ? ` +${p.sizes.length - 2}` : ""}</span>`;
                      const hasCost = Number.isFinite(Number(p.costPrice)) && Number(p.costPrice) > 0;
                      const profitPen = hasCost ? Number(p.price) - Number(p.costPrice) : 0;
                      return `
                      <tr class="hover:bg-neutral-50">
                        <td class="py-3 px-4 flex items-center gap-3">
                          <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" class="w-10 h-10 rounded-lg object-cover bg-neutral-100 flex-shrink-0" />
                          <div>
                            <span class="font-bold text-neutral-900 block">${escapeHTML(p.name)}</span>
                            <span class="text-[10px] font-mono text-neutral-500">SKU: ${escapeHTML(p.sku || p.id)} ${p.badge ? `· <strong class="text-black">${escapeHTML(p.badge)}</strong>` : ""}</span>
                          </div>
                        </td>
                        <td class="py-3 px-4">
                          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-800">${escapeHTML(p.category)}</span>
                        </td>
                        <td class="py-3 px-4">
                          <div class="flex flex-col gap-0.5">
                            <span class="text-[11px] font-semibold text-neutral-700">${escapeHTML(p.subCategory || "Colección Oficial")}</span>
                            <div>${sizeSummary}</div>
                          </div>
                        </td>
                        <td class="py-3 px-4">
                          ${hasCost
                            ? `<span class="font-bold text-neutral-800 block">${formatPrice(p.costPrice)}</span><span class="text-[10px] font-bold ${profitPen >= 0 ? "text-green-700" : "text-red-700"}">${profitPen >= 0 ? "+" : "-"}${formatPrice(Math.abs(profitPen))}</span>`
                            : `<span class="text-[11px] text-neutral-400">—</span>`}
                        </td>
                        <td class="py-3 px-4">
                          <span class="font-bold text-neutral-900 block">${formatPrice(p.price)}</span>
                          ${p.originalPrice && p.originalPrice > p.price ? `<span class="text-[10px] text-neutral-400 line-through">${formatPrice(p.originalPrice)}</span>` : ""}
                        </td>
                        <td class="py-3 px-4 font-bold ${(p.stock || 0) <= 10 ? "text-red-600" : "text-green-700"}">${p.stock} u.</td>
                        <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                          <button type="button" onclick="openAdminProductForm('${escapeHTML(p.id)}')" class="px-3 py-1.5 rounded-lg bg-black text-white text-[11px] font-bold hover:bg-neutral-800">Editar</button>
                          <button type="button" onclick="deleteAdminProduct('${escapeHTML(p.id)}')" class="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-[11px] font-bold hover:bg-red-100">Eliminar</button>
                        </td>
                      </tr>
                    `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ` : `
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div class="lg:col-span-7 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 space-y-4">
              <span class="text-[10px] font-black uppercase tracking-widest text-green-700">Arquitectura Blindada</span>
              <h2 class="jeydixon-heavy text-2xl text-neutral-900">SEGURIDAD DEL PANEL Y PUERTOS</h2>
              <ul class="space-y-3 text-xs text-neutral-700 leading-relaxed">
                <li class="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <strong>1. Autenticación Criptográfica JWT (Supabase Auth):</strong> No existe ninguna contraseña ni llave secreta escrita en el código HTML o JavaScript público. Solo el correo administrador verificado por firma JWT puede iniciar sesión aquí.
                </li>
                <li class="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <strong>2. Row Level Security (RLS) + Trigger Anti-Escalación en Postgres:</strong> Aunque alguien manipule JavaScript en su navegador, Postgres bloquea cualquier lectura global, edición de pedidos, cambio de tipo de cambio o intento de asignarse <code>is_admin = true</code>.
                </li>
                <li class="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <strong>3. Servidor Local Aislado (Loopback 127.0.0.1:8080):</strong> El servidor local escucha únicamente en <code>127.0.0.1</code> (tu propia computadora), sin exponer el puerto 8080 a redes Wi-Fi externas ni a Internet.
                </li>
                <li class="p-3.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <strong>4. Protección Anti-XSS:</strong> Todos los datos ingresados por clientes (nombres, reseñas, direcciones y correos) se escapan antes de renderizarse en el navegador.
                </li>
              </ul>
            </div>

            <div class="lg:col-span-5 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8">
              <h3 class="font-heading font-black text-lg text-neutral-900 mb-3">Cambiar Contraseña de Administrador</h3>
              <form onsubmit="submitUpdatePasswordForm(event)" class="space-y-4">
                <div>
                  <div class="flex justify-between items-center mb-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Nueva contraseña (mín. 6 caracteres)</label>
                    <button type="button" onclick="togglePasswordVisibility('sec-new-pass', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
                  </div>
                  <input id="sec-new-pass" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                </div>
                <div>
                  <div class="flex justify-between items-center mb-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Confirmar nueva contraseña</label>
                    <button type="button" onclick="togglePasswordVisibility('sec-new-pass-confirm', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
                  </div>
                  <input id="sec-new-pass-confirm" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                </div>
                <button type="submit" class="w-full btn-jeydixon-black py-3.5 text-xs uppercase tracking-wider font-black">
                  Actualizar Mi Contraseña
                </button>
              </form>
            </div>
          </div>
        `}
      </div>
      <div id="admin-product-modal-root">${state.showProductForm ? renderAdminProductStudioHTML() : ""}</div>
    `;
  }

  function initAccountPage() {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab");
    const nextParam = params.get("next");
    if (nextParam) state.nextRoute = nextParam;

    if (tabParam && ["profile", "orders", "favorites", "cart", "jeyclub", "admin", "security"].includes(tabParam)) {
      state.accountTab = tabParam;
    }
    if (tabParam && ["login", "register", "reset"].includes(tabParam)) {
      state.authTab = tabParam;
    }

    renderAccountPage();
    initIcons();
  }

  window.switchAuthTab = function(tab) {
    state.authTab = tab;
    renderAccountPage();
    initIcons();
  };

  window.switchAccountTab = function(tab) {
    state.accountTab = tab;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
    renderAccountPage();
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

  async function saveAvatarToSupabase(dataUrl) {
    if (!sb || !state.user || !isUserJeyClubMember()) return;
    try {
      const { data: authData, error: authErr } = await sb.auth.updateUser({
        data: { avatar_url: dataUrl }
      });
      if (authErr) throw authErr;
      if (authData && authData.user) {
        state.user = authData.user;
      }

      // Guardar también en public.profiles solo si la columna avatar_url ya existe en la tabla
      if (state.profile && Object.prototype.hasOwnProperty.call(state.profile, "avatar_url")) {
        const { data: profData, error: profErr } = await sb
          .from("profiles")
          .update({ avatar_url: dataUrl, updated_at: new Date().toISOString() })
          .eq("id", state.user.id)
          .select()
          .maybeSingle();

        if (!profErr && profData) {
          state.profile = profData;
        } else {
          state.profile.avatar_url = dataUrl;
        }
      } else if (state.profile) {
        state.profile.avatar_url = dataUrl;
      }

      updateHeaderAuthUI();
      renderAccountPage();
      initIcons();
      showToast(dataUrl ? "✓ Foto de perfil actualizada." : "Foto de perfil eliminada.");
    } catch (err) {
      console.error("Error actualizando foto de perfil:", err);
      showAuthFeedback("No se pudo actualizar la foto de perfil: " + (err.message || "Error"), true, "account-feedback");
    }
  }

  window.triggerAvatarPicker = function() {
    const input = document.getElementById("avatar-file-input");
    if (input) input.click();
  };

  window.handleAvatarFileChange = function(inputEl) {
    const file = inputEl && inputEl.files && inputEl.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showAuthFeedback("Selecciona un archivo de imagen válido (JPG, PNG o WebP).", true, "account-feedback");
      return;
    }

    const reader = new FileReader();
    reader.onload = function(ev) {
      const img = new Image();
      img.onload = function() {
        const size = 240;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");

        // Recorte cuadrado centrado
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.82);
        saveAvatarToSupabase(compressedDataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.setPresetAvatar = function(url) {
    saveAvatarToSupabase(url);
  };

  window.removeUserAvatar = function() {
    saveAvatarToSupabase("");
  };

  function renderAccountPage() {
    const container = document.getElementById("account-page-container");
    if (!container) return;

    // Mientras se restaura la sesión guardada, evitar mostrar el formulario de login
    if (state.authChecking && !state.user) {
      container.innerHTML = `
        <div class="max-w-xl mx-auto bg-white rounded-3xl border border-neutral-200 shadow-sm p-10 text-center">
          <div class="w-10 h-10 border-4 border-neutral-200 border-t-black rounded-full animate-spin mx-auto mb-4"></div>
          <p class="text-xs font-bold uppercase tracking-widest text-neutral-500">Abriendo tu cuenta...</p>
        </div>
      `;
      return;
    }

    // VISTA INVITADO (No ha iniciado sesión)
    if (!state.user) {
      container.innerHTML = `
        <div class="max-w-xl mx-auto bg-white rounded-3xl border border-neutral-200 shadow-sm p-6 sm:p-10">
          <div class="mb-6">
            <div class="flex items-center gap-2.5 mb-2">
              <div class="w-9 h-9 bg-black rounded-lg flex items-center justify-center text-white font-black text-sm">JX</div>
              <span class="font-heading font-black text-xs uppercase tracking-widest text-neutral-500">JEYCLUB · CUENTA OFICIAL</span>
            </div>
            <h1 class="jeydixon-heavy text-3xl sm:text-4xl text-neutral-900">
              ${state.authTab === "register" ? "CREA TU CUENTA" : state.authTab === "reset" ? "RECUPERAR CLAVE" : "INICIAR SESIÓN"}
            </h1>
            <p class="text-xs sm:text-sm text-neutral-500 mt-1.5">
              Administra tu foto de perfil, contraseña, favoritos, carrito guardado e historial de compras en Supabase.
            </p>
          </div>

          <div class="flex gap-2 border-b border-neutral-200 pb-3 mb-6">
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

          <div id="auth-feedback" class="hidden mb-4 p-3.5 rounded-xl text-xs font-semibold"></div>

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
            <form id="register-form" onsubmit="submitRegisterForm(event)" class="space-y-4">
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
                Crear Cuenta y Entrar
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
        </div>
      `;
      return;
    }

    // VISTA PANEL COMPLETO DE USUARIO CON MENÚ LATERAL
    const displayName = (state.profile && state.profile.full_name)
      || (state.user.user_metadata && state.user.user_metadata.full_name)
      || (state.user.email ? state.user.email.split("@")[0] : "Cliente Jeydixon");
    const initials = (displayName || "JX").slice(0, 2).toUpperCase();
    const avatarUrl = getUserAvatarUrl();
    const favProducts = state.wishlist.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
    const totalCartUnits = state.cart.reduce((s, it) => s + it.quantity, 0);
    const cartSubtotal = state.cart.reduce((s, it) => s + (it.price * it.quantity), 0);

    const avatarBlock = avatarUrl
      ? `<img src="${avatarUrl}" alt="${displayName}" class="w-20 h-20 rounded-full object-cover border-2 border-neutral-200 shadow-sm" />`
      : `<div class="w-20 h-20 rounded-full bg-black text-white font-heading font-black text-2xl flex items-center justify-center shadow-md">${initials}</div>`;

    const isAdmin = isCurrentUserAdmin();
    if (state.accountTab === "admin" && !isAdmin) {
      state.accountTab = "profile";
    }
    const isJeyMember = isUserJeyClubMember();
    const jeyPts = getUserJeyClubPoints();
    const jeyStatus = getJeyClubStatus(jeyPts);
    const menuItems = [
      { id: "profile", label: "Mi Perfil y Foto", icon: "user" },
      { id: "jeyclub", label: "JeyClub y Puntos", icon: "crown", count: isJeyMember ? `${jeyPts.toLocaleString("es-PE")} pts` : "0 pts" },
      { id: "orders", label: "Historial de Compras", icon: "package", count: state.orders.length },
      { id: "favorites", label: "Mis Favoritos", icon: "heart", count: favProducts.length },
      { id: "cart", label: "Mi Bolsa Guardada", icon: "shopping-bag", count: totalCartUnits },
      ...(isAdmin ? [{ id: "admin", label: "Admin · Tipo de Cambio", icon: "sliders-horizontal" }] : []),
      { id: "security", label: "Cambiar Contraseña", icon: "shield" }
    ];

    const presetAvatars = [
      "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=240&q=80",
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80",
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80",
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80"
    ];

    container.innerHTML = `
      <input id="avatar-file-input" type="file" accept="image/*" class="hidden" onchange="handleAvatarFileChange(this)" />

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        <!-- MENÚ LATERAL DEL USUARIO (3 cols) -->
        <aside class="lg:col-span-3 bg-white rounded-3xl border border-neutral-200 p-6 shadow-xs">
          <div class="flex flex-col items-center text-center pb-6 border-b border-neutral-100">
            <div class="relative group cursor-pointer" onclick="triggerAvatarPicker()" title="Cambiar foto de perfil">
              ${avatarBlock}
              <button type="button" class="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-black text-white border-2 border-white flex items-center justify-center shadow-md group-hover:scale-110 transition">
                <i data-lucide="camera" class="w-3.5 h-3.5"></i>
              </button>
            </div>

            <h2 class="font-heading font-black text-lg text-neutral-900 mt-3 leading-tight">${displayName}</h2>
            <p class="text-xs text-neutral-500 truncate max-w-full mt-0.5">${state.user.email}</p>
            <span class="mt-2 inline-flex items-center gap-1.5 text-[10px] font-bold ${isJeyMember ? "bg-amber-50 text-amber-900 border-amber-300" : "bg-neutral-100 text-neutral-600 border-neutral-200"} border px-2.5 py-0.5 rounded-full uppercase">
              <span class="w-1.5 h-1.5 rounded-full ${isJeyMember ? "bg-[#c5a059]" : "bg-neutral-400"}"></span>
              ${isJeyMember ? `Miembro JeyClub · ${jeyStatus.current.title}` : "Sin afiliación JeyClub"}
            </span>
            <div class="mt-3 w-full bg-[#111111] text-white rounded-2xl p-3.5 text-left">
              <div class="flex items-center justify-between text-[10px] uppercase tracking-widest text-neutral-400 font-bold">
                <span>Saldo JeyClub</span>
                <span class="text-[#c5a059]">${isJeyMember ? jeyStatus.current.title : "No inscrito"}</span>
              </div>
              <div class="font-heading font-black text-xl text-white mt-0.5">${jeyPts.toLocaleString("es-PE")} <span class="text-xs text-[#c5a059]">PTS</span></div>
              ${isJeyMember ? `
                <div class="mt-2 w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                  <div class="h-full bg-[#c5a059] rounded-full" style="width: ${jeyStatus.progressPct}%"></div>
                </div>
                <button type="button" onclick="switchAccountTab('jeyclub')" class="mt-2.5 text-[11px] font-bold text-[#c5a059] hover:underline">
                  Ver niveles y beneficios →
                </button>
              ` : `
                <a href="jeyclub.html" class="mt-2.5 inline-block text-[11px] font-bold text-[#c5a059] hover:underline">
                  Unirme gratis a JeyClub (+300 pts) →
                </a>
              `}
            </div>
          </div>

          <nav class="mt-5 space-y-1.5" aria-label="Menú de Cuenta">
            ${menuItems.map(item => {
              const active = state.accountTab === item.id;
              return `
                <button 
                  type="button" 
                  onclick="switchAccountTab('${item.id}')" 
                  class="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all ${active ? 'bg-black text-white shadow-sm' : 'text-neutral-700 hover:bg-neutral-100'}"
                >
                  <span class="flex items-center gap-2.5">
                    <i data-lucide="${item.icon}" class="w-4 h-4"></i>
                    <span>${item.label}</span>
                  </span>
                  ${typeof item.count === "number" ? `
                    <span class="text-[11px] font-extrabold px-2 py-0.5 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-neutral-200 text-neutral-800'}">${item.count}</span>
                  ` : ""}
                </button>
              `;
            }).join("")}
          </nav>

          <div class="mt-6 pt-5 border-t border-neutral-100">
            <button type="button" onclick="logoutUser()" class="w-full flex items-center justify-center gap-2 text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 py-2.5 rounded-xl transition">
              <i data-lucide="log-out" class="w-4 h-4"></i>
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </aside>

        <!-- CONTENIDO PRINCIPAL DE LA SECCIÓN (9 cols) -->
        <section class="lg:col-span-9 bg-white rounded-3xl border border-neutral-200 p-6 sm:p-8 shadow-xs">
          
          ${!state.schemaReady ? `
            <div class="mb-6 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-900 space-y-1">
              <p class="font-extrabold">Falta ejecutar el SQL de tablas en Supabase:</p>
              <p>Ejecuta <code>supabase-schema.sql</code> en tu SQL Editor de Supabase para habilitar tablas de perfil, favoritos, carrito e historial.</p>
            </div>
          ` : ""}

          <div id="account-feedback" class="hidden mb-5 p-3.5 rounded-xl text-xs font-semibold"></div>

          ${state.accountTab === "profile" ? `
            <div>
              <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100 mb-6">
                <div>
                  <span class="text-[11px] font-bold uppercase tracking-widest text-neutral-400">Configuración Personal</span>
                  <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-0.5">MI PERFIL Y FOTO</h1>
                </div>
              </div>

              <!-- Resumen rápido -->
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 cursor-pointer hover:border-black transition" onclick="switchAccountTab('orders')">
                  <span class="text-[11px] font-bold uppercase text-neutral-500">Pedidos Realizados</span>
                  <p class="font-heading font-black text-2xl text-neutral-900 mt-1">${state.orders.length}</p>
                </div>
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 cursor-pointer hover:border-black transition" onclick="switchAccountTab('favorites')">
                  <span class="text-[11px] font-bold uppercase text-neutral-500">Productos Favoritos</span>
                  <p class="font-heading font-black text-2xl text-neutral-900 mt-1">${favProducts.length}</p>
                </div>
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 cursor-pointer hover:border-black transition" onclick="switchAccountTab('cart')">
                  <span class="text-[11px] font-bold uppercase text-neutral-500">Artículos en Bolsa</span>
                  <p class="font-heading font-black text-2xl text-neutral-900 mt-1">${totalCartUnits}</p>
                </div>
              </div>

              <!-- Bloque de Foto de Perfil -->
              <div class="p-5 sm:p-6 rounded-2xl bg-neutral-50 border border-neutral-200 mb-8">
                <h3 class="font-heading font-black text-sm uppercase tracking-wider text-neutral-900 mb-4">Foto de Perfil</h3>
                <div class="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                  <div class="flex-shrink-0">${avatarBlock}</div>
                  <div class="flex-1 space-y-3">
                    <div class="flex flex-wrap items-center gap-2.5">
                      <button type="button" onclick="triggerAvatarPicker()" class="btn-jeydixon-black py-2.5 px-5 text-xs uppercase tracking-wider flex items-center gap-2">
                        <i data-lucide="upload" class="w-4 h-4"></i>
                        <span>Subir Foto desde PC / Móvil</span>
                      </button>
                      ${avatarUrl ? `
                        <button type="button" onclick="removeUserAvatar()" class="btn-jeydixon-outline py-2.5 px-4 text-xs">
                          Quitar foto
                        </button>
                      ` : ""}
                    </div>
                    <div>
                      <span class="text-[11px] font-bold text-neutral-500 block mb-2">O elige un avatar rápido:</span>
                      <div class="flex items-center gap-2.5">
                        ${presetAvatars.map(url => `
                          <button type="button" onclick="setPresetAvatar('${url}')" class="w-10 h-10 rounded-full overflow-hidden border-2 ${avatarUrl === url ? 'border-black scale-110' : 'border-neutral-300 hover:border-black'} transition">
                            <img src="${url}" alt="Avatar" class="w-full h-full object-cover" />
                          </button>
                        `).join("")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Formulario de Datos Personales -->
              <form onsubmit="submitProfileForm(event)" class="space-y-4">
                <h3 class="font-heading font-black text-sm uppercase tracking-wider text-neutral-900">Datos de Contacto y Envío</h3>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Nombre completo</label>
                    <input id="prof-name" type="text" required value="${(state.profile && state.profile.full_name) || displayName}" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Correo electrónico</label>
                    <input type="email" disabled value="${state.user.email}" class="w-full px-4 py-3 rounded-xl border border-neutral-200 bg-neutral-100 text-neutral-500 text-sm cursor-not-allowed" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Teléfono / WhatsApp</label>
                    <input id="prof-phone" type="tel" value="${(state.profile && state.profile.phone) || ''}" placeholder="987 654 321" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Ciudad / Dirección de envío</label>
                    <input id="prof-city" type="text" value="${(state.profile && state.profile.city) || 'Lima'}" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                  </div>
                </div>
                <div class="pt-2">
                  <button type="submit" class="btn-jeydixon-black py-3 px-7 text-xs uppercase tracking-wider font-black shadow-md">
                    Guardar Cambios del Perfil
                  </button>
                </div>
              </form>
            </div>
          ` : state.accountTab === "orders" ? `
            <div>
              <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100 mb-6">
                <div>
                  <span class="text-[11px] font-bold uppercase tracking-widest text-neutral-400">Registro Permanente en Supabase</span>
                  <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-0.5">HISTORIAL DE COMPRAS (${state.orders.length})</h1>
                </div>
                <a href="index.html#seccion-catalogo" class="btn-jeydixon-outline text-xs py-2 px-4">Seguir comprando</a>
              </div>

              <div class="space-y-5">
                ${sessionStorage.getItem("jeydixon_last_wa_url") ? `
                  <div class="p-4 rounded-2xl bg-green-50 border border-green-200 flex flex-wrap items-center justify-between gap-3 text-xs text-green-900">
                    <div>
                      <strong class="block text-sm">¡Tu pedido fue generado como Pendiente!</strong>
                      <span>${isUserJeyClubMember()
                        ? "Envía el detalle a nuestro WhatsApp oficial (+51 981 280 225) para que el administrador lo confirme y acredite tus puntos JeyClub."
                        : "Envía el detalle a nuestro WhatsApp oficial (+51 981 280 225) para que el administrador confirme tu pedido."}</span>
                    </div>
                    <a href="${escapeHTML(sessionStorage.getItem("jeydixon_last_wa_url"))}" target="_blank" rel="noopener noreferrer" class="btn-jeydixon-black py-2.5 px-4 text-xs font-black whitespace-nowrap">
                      Abrir WhatsApp con mi pedido →
                    </a>
                  </div>
                ` : ""}
                ${state.orders.length === 0 ? `
                  <div class="py-14 text-center bg-neutral-50 rounded-2xl border border-neutral-200">
                    <i data-lucide="package" class="w-12 h-12 text-neutral-400 mx-auto mb-3"></i>
                    <h4 class="font-heading font-bold text-base text-neutral-900">Aún no tienes compras registradas</h4>
                    <p class="text-xs text-neutral-500 mt-1 mb-5">Cuando generes un pedido desde el carrito, aparecerá aquí como Pendiente hasta que el administrador lo apruebe.</p>
                    <a href="index.html#seccion-catalogo" class="btn-jeydixon-black text-xs py-2.5 px-6">Explorar Tienda</a>
                  </div>
                ` : state.orders.map(order => {
                  const st = order.status || "Pendiente";
                  const isPending = st === "Pendiente";
                  const badgeCls = isPending
                    ? "bg-amber-100 text-amber-900 border border-amber-300"
                    : st === "Cancelado"
                      ? "bg-red-100 text-red-800"
                      : "bg-green-100 text-green-800";
                  const isJeyClub = isUserJeyClubMember();
                  const ptsVal = isJeyClub ? Number(order.points_earned || calculateJeyClubPointsForPurchase(order.total || 0)) : 0;
                  return `
                  <div class="rounded-2xl border border-neutral-200 overflow-hidden bg-white shadow-xs">
                    <div class="bg-neutral-50 px-5 py-4 border-b border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div class="space-y-0.5">
                        <div class="flex flex-wrap items-center gap-2.5">
                          <span class="font-mono font-black text-sm text-neutral-900">${escapeHTML(order.order_number)}</span>
                          <span class="${badgeCls} font-bold px-2.5 py-0.5 rounded-full text-[11px]">${escapeHTML(st)}</span>
                        </div>
                        <p class="text-neutral-500">${new Date(order.created_at).toLocaleString("es-PE")} · Envío a: <strong class="text-neutral-700">${escapeHTML(order.shipping_address || "Lima, Perú")}</strong></p>
                        <p class="text-[11px] font-semibold ${isPending ? "text-amber-800" : st === "Cancelado" ? "text-red-700" : "text-green-700"}">
                          ${isPending
                            ? (isJeyClub && ptsVal > 0
                                ? `Estado: Pendiente · Esperando confirmación del administrador (+${ptsVal} pts JeyClub se sumarán al aprobarse).`
                                : "Estado: Pendiente · Esperando confirmación del administrador.")
                            : st === "Cancelado"
                              ? (isJeyClub ? "Estado: Cancelado · No acumuló puntos JeyClub." : "Estado: Cancelado.")
                              : (isJeyClub && ptsVal > 0
                                ? `Estado: ${escapeHTML(st)} · +${ptsVal} pts JeyClub acreditados.`
                                : `Estado: ${escapeHTML(st)}.`)}
                        </p>
                        ${renderOrderTimelineHTML(st)}
                      </div>
                      <div class="text-right">
                        <span class="text-[11px] text-neutral-500 block">Total</span>
                        <span class="font-heading font-black text-lg text-neutral-900">${formatPrice(Number(order.total))}</span>
                      </div>
                    </div>
                    <div class="p-5 divide-y divide-neutral-100">
                      ${(order.items || []).map(it => {
                        const baseProd = PRODUCTS.find(p => p.id === it.product_id);
                        const itemSku = it.sku || baseProd?.sku || "—";
                        const hideItemSize = isProductSizeless(baseProd || { category: it.category, size: it.size });
                        return `
                        <div class="py-3 first:pt-0 last:pb-0 flex items-center gap-4">
                          <img src="${escapeHTML(it.image)}" alt="${escapeHTML(it.product_name)}" class="w-16 h-16 rounded-xl object-cover bg-neutral-100 cursor-pointer flex-shrink-0" onclick="goToProduct('${it.product_id}')" />
                          <div class="flex-1 min-w-0">
                            <span class="text-[10px] font-bold uppercase text-neutral-400">${escapeHTML(it.brand)} · SKU: ${escapeHTML(itemSku)}</span>
                            <h5 class="font-heading font-black text-sm text-neutral-900 truncate cursor-pointer hover:underline" onclick="goToProduct('${it.product_id}')">${escapeHTML(it.product_name)}</h5>
                            <p class="text-xs text-neutral-500">${hideItemSize ? "" : `Talla: ${escapeHTML(it.size)} · `}Color: ${escapeHTML(it.color)} · Cantidad: ${it.quantity}</p>
                          </div>
                          <div class="text-right">
                            <span class="font-heading font-bold text-sm text-neutral-900">${formatPrice(Number(it.unit_price) * it.quantity)}</span>
                          </div>
                        </div>
                      `;
                      }).join("")}
                    </div>
                  </div>
                `;
                }).join("")}
              </div>
            </div>
          ` : state.accountTab === "favorites" ? `
            <div>
              <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100 mb-6">
                <div>
                  <span class="text-[11px] font-bold uppercase tracking-widest text-neutral-400">Guardados en tu Cuenta</span>
                  <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-0.5">MIS FAVORITOS (${favProducts.length})</h1>
                </div>
                <a href="index.html#seccion-catalogo" class="btn-jeydixon-outline text-xs py-2 px-4">Descubrir más</a>
              </div>

              ${favProducts.length === 0 ? `
                <div class="py-14 text-center bg-neutral-50 rounded-2xl border border-neutral-200">
                  <i data-lucide="heart" class="w-12 h-12 text-neutral-400 mx-auto mb-3"></i>
                  <h4 class="font-heading font-bold text-base text-neutral-900">Tu lista de favoritos está vacía</h4>
                  <p class="text-xs text-neutral-500 mt-1 mb-5">Marca el corazón en cualquier zapatilla, prenda o perfume para verlo aquí siempre.</p>
                  <a href="index.html#seccion-catalogo" class="btn-jeydixon-black text-xs py-2.5 px-6">Ir al Catálogo</a>
                </div>
              ` : `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  ${favProducts.map(prod => `
                    <div class="flex gap-4 p-4 rounded-2xl border border-neutral-200 hover:border-black transition bg-white">
                      <img src="${prod.image}" alt="${prod.name}" class="w-24 h-24 rounded-xl object-cover bg-neutral-100 cursor-pointer flex-shrink-0" onclick="goToProduct('${prod.id}')" />
                      <div class="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <span class="text-[10px] font-bold uppercase text-neutral-500">${prod.brand} · ${prod.category}</span>
                          <h4 class="font-heading font-black text-sm text-neutral-900 truncate cursor-pointer hover:underline" onclick="goToProduct('${prod.id}')">${prod.name}</h4>
                          <span class="font-heading font-black text-sm text-neutral-900 block mt-1">${formatPrice(prod.price)}</span>
                        </div>
                        <div class="flex items-center gap-2 mt-3">
                          <button type="button" onclick="quickAddToCart('${prod.id}')" class="btn-jeydixon-black py-1.5 px-3.5 text-[11px]">Añadir</button>
                          <a href="product.html?id=${encodeURIComponent(prod.id)}" class="text-[11px] font-bold underline text-neutral-700 hover:text-black px-2">Ver</a>
                          <button type="button" onclick="toggleWishlist('${prod.id}')" class="ml-auto p-1.5 text-neutral-400 hover:text-red-600" title="Quitar de favoritos">
                            <i data-lucide="trash-2" class="w-4 h-4"></i>
                          </button>
                        </div>
                      </div>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          ` : state.accountTab === "cart" ? `
            <div>
              <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100 mb-6">
                <div>
                  <span class="text-[11px] font-bold uppercase tracking-widest text-neutral-400">Sincronizado en la Nube</span>
                  <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-0.5">MI BOLSA GUARDADA (${totalCartUnits})</h1>
                </div>
                ${state.cart.length > 0 ? `
                  <button type="button" onclick="openCart()" class="btn-jeydixon-black text-xs py-2.5 px-5 uppercase tracking-wider">
                    Abrir Bolsa y Pagar · ${formatPrice(cartSubtotal)}
                  </button>
                ` : ""}
              </div>

              ${state.cart.length === 0 ? `
                <div class="py-14 text-center bg-neutral-50 rounded-2xl border border-neutral-200">
                  <i data-lucide="shopping-bag" class="w-12 h-12 text-neutral-400 mx-auto mb-3"></i>
                  <h4 class="font-heading font-bold text-base text-neutral-900">Tu bolsa guardada está vacía</h4>
                  <p class="text-xs text-neutral-500 mt-1 mb-5">Todo lo que agregues al carrito quedará guardado en tu cuenta aunque cierres el navegador.</p>
                  <a href="index.html#seccion-catalogo" class="btn-jeydixon-black text-xs py-2.5 px-6">Ir a Comprar</a>
                </div>
              ` : `
                <div class="space-y-3">
                  ${state.cart.map(item => `
                    <div class="flex items-center gap-4 p-4 rounded-2xl border border-neutral-200 bg-white">
                      <img src="${item.image}" alt="${item.name}" class="w-20 h-20 rounded-xl object-cover bg-neutral-100 cursor-pointer flex-shrink-0" onclick="goToProduct('${item.id}')" />
                      <div class="flex-1 min-w-0">
                        <span class="text-[10px] font-bold uppercase text-neutral-500">${item.brand} · ${item.category}</span>
                        <h4 class="font-heading font-black text-sm text-neutral-900 truncate cursor-pointer hover:underline" onclick="goToProduct('${item.id}')">${item.name}</h4>
                        <p class="text-xs text-neutral-500 mt-0.5">${isProductSizeless(item) ? "" : `Talla: ${escapeHTML(item.size)} · `}${escapeHTML(item.color)} · Cantidad: ${item.quantity}</p>
                      </div>
                      <div class="text-right">
                        <span class="font-heading font-black text-sm text-neutral-900 block">${formatPrice(item.price * item.quantity)}</span>
                        <button type="button" onclick="openCart()" class="text-[11px] font-bold underline text-neutral-600 hover:text-black mt-1">Editar en bolsa</button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          ` : state.accountTab === "jeyclub" ? `
            <div class="space-y-6">
              <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100">
                <div>
                  <span class="text-[11px] font-bold uppercase tracking-widest text-amber-700">Programa Oficial de Fidelización</span>
                  <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-0.5">MI MEMBRESÍA JEYCLUB</h1>
                </div>
                <a href="jeyclub.html" class="btn-jeydixon-outline text-xs py-2 px-4">Ver Página JeyClub</a>
              </div>

              <!-- Tarjeta de Puntos y Nivel Actual -->
              ${!isJeyMember ? `
                <div class="bg-[#111111] text-white rounded-3xl p-6 sm:p-8 shadow-lg">
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-black bg-neutral-800 text-neutral-200 px-3 py-1 rounded-full uppercase mb-3">
                    Cuenta Estándar · Aún no estás inscrito
                  </span>
                  <div class="jeydixon-heavy text-4xl sm:text-5xl text-white">
                    0 <span class="text-xl text-[#c5a059]">PUNTOS</span>
                  </div>
                  <p class="text-xs sm:text-sm text-neutral-300 mt-3 max-w-xl leading-relaxed">
                    Para empezar a acumular puntos con tus compras, reseñas y bonos de bienvenida, primero debes registrarte gratuitamente en <strong class="text-white">JeyClub</strong>.
                  </p>
                  <div class="mt-5">
                    <a href="jeyclub.html" class="btn-jeydixon-white text-xs font-black uppercase tracking-wider py-3 px-6">
                      Unirme Gratis a JeyClub (+300 pts) →
                    </a>
                  </div>
                </div>
              ` : `
                <div class="bg-[#111111] text-white rounded-3xl p-6 sm:p-8 shadow-lg">
                  <div class="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <span class="inline-flex items-center gap-1.5 text-[11px] font-black bg-[#c5a059] text-black px-3 py-1 rounded-full uppercase mb-3">
                        <i data-lucide="crown" class="w-3.5 h-3.5"></i>
                        Miembro Activo · ${jeyStatus.current.title}
                      </span>
                      <div class="jeydixon-heavy text-4xl sm:text-5xl text-white">
                        ${jeyPts.toLocaleString("es-PE")} <span class="text-xl text-[#c5a059]">PUNTOS</span>
                      </div>
                    </div>
                    <div class="text-left sm:text-right text-xs text-neutral-300 max-w-xs">
                      ${jeyStatus.nextLevel
                        ? `<p>Te faltan <strong class="text-white">${jeyStatus.pointsToNext.toLocaleString("es-PE")} puntos</strong> para alcanzar el <strong class="text-[#c5a059]">${jeyStatus.nextLevel.title}</strong> (${jeyStatus.nextLevel.rangeLabel}).</p>`
                        : `<p class="text-[#c5a059] font-bold">¡Has alcanzado el nivel máximo de JeyClub en Perú!</p>`}
                    </div>
                  </div>

                  <div class="mt-5 w-full h-3 bg-neutral-800 rounded-full overflow-hidden">
                    <div class="h-full bg-[#c5a059] rounded-full transition-all duration-500" style="width: ${jeyStatus.progressPct}%"></div>
                  </div>

                  <div class="mt-5 pt-4 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-300">
                    <span><strong class="text-white">Beneficio de tu nivel:</strong> ${jeyStatus.current.benefit}</span>
                    <span class="text-neutral-400">Vigencia: 12 meses</span>
                  </div>
                </div>
              `}

              <!-- Cómo seguir sumando -->
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <span class="text-[10px] font-black ${isJeyMember ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"} px-2 py-0.5 rounded-full uppercase">${isJeyMember ? "Acreditado" : "Al unirte"}</span>
                  <h4 class="font-heading font-black text-sm text-neutral-900 mt-2">+300 pts Registro</h4>
                  <p class="text-[11px] text-neutral-600 mt-1">Bono instantáneo al unirte gratis.</p>
                </div>
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <span class="text-[10px] font-black ${isJeyMember && hasJeyClubProfileBonus() ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-900"} px-2 py-0.5 rounded-full uppercase">${isJeyMember && hasJeyClubProfileBonus() ? "Acreditado" : "Disponible"}</span>
                  <h4 class="font-heading font-black text-sm text-neutral-900 mt-2">+100 pts Perfil</h4>
                  <p class="text-[11px] text-neutral-600 mt-1">${isJeyMember && hasJeyClubProfileBonus() ? "Datos completos guardados." : '<button type="button" onclick="switchAccountTab(\'profile\')" class="underline font-bold text-black">Completa tu perfil aquí</button>.'}</p>
                </div>
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <span class="text-[10px] font-black bg-black text-white px-2 py-0.5 rounded-full uppercase">${state.pointsPerUsd} pts / $1 USD</span>
                  <h4 class="font-heading font-black text-sm text-neutral-900 mt-2">Tus Compras</h4>
                  <p class="text-[11px] text-neutral-600 mt-1">5 pts por cada $1 USD (S/ ${state.exchangeRate.toFixed(2)} hoy). Web y tiendas.</p>
                </div>
                <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200">
                  <span class="text-[10px] font-black bg-neutral-900 text-amber-300 px-2 py-0.5 rounded-full uppercase">+50 pts c/u</span>
                  <h4 class="font-heading font-black text-sm text-neutral-900 mt-2">Tus Reseñas</h4>
                  <p class="text-[11px] text-neutral-600 mt-1">Opina en cualquier producto de la tienda.</p>
                </div>
              </div>

              <!-- Tabla Física de Niveles y Beneficios -->
              <div>
                <h3 class="font-heading font-black text-lg text-neutral-900 mb-3">Tabla de Niveles y Beneficios JeyClub</h3>
                ${renderJeyClubLevelsTableHTML(jeyPts, isJeyMember)}
                <p class="mt-3 text-[11px] text-neutral-500 leading-relaxed">
                  <strong>Tipo de cambio oficial del día:</strong> 1 USD = S/ ${state.exchangeRate.toFixed(2)} PEN (equivalente a ${state.pointsPerUsd} puntos JeyClub por cada $1.00 USD o cada S/ ${state.exchangeRate.toFixed(2)} de compra).
                  Los puntos tienen vigencia de 12 meses, no son canjeables directamente por dinero ni transferibles.
                </p>
              </div>
            </div>
          ` : state.accountTab === "admin" && isAdmin ? `
            <div class="space-y-6">
              <div class="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-neutral-100">
                <div>
                  <span class="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full">Acceso Exclusivo Administrador</span>
                  <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-1">TIPO DE CAMBIO Y PUNTOS</h1>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <a href="admin.html" class="btn-jeydixon-black text-xs py-2 px-4 uppercase tracking-wider font-black">Abrir Dashboard Completo →</a>
                  <span class="text-xs font-mono font-bold bg-neutral-100 text-neutral-800 px-3 py-1.5 rounded-full border border-neutral-200">
                    ${escapeHTML(state.user.email)}
                  </span>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="bg-[#111111] text-white rounded-2xl p-6">
                  <span class="text-[10px] font-bold uppercase tracking-widest text-neutral-400 block">Tipo de Cambio Vigente</span>
                  <div class="jeydixon-heavy text-3xl sm:text-4xl text-[#c5a059] mt-1">
                    1 USD = S/ ${state.exchangeRate.toFixed(2)}
                  </div>
                  <p class="text-xs text-neutral-300 mt-2">
                    Por cada compra equivalente a <strong>$1.00 USD</strong> (o <strong>S/ ${state.exchangeRate.toFixed(2)} PEN</strong>) el cliente acumula <strong>${state.pointsPerUsd} puntos JeyClub</strong>.
                  </p>
                </div>

                <div class="bg-neutral-50 rounded-2xl border border-neutral-200 p-6 flex flex-col justify-between">
                  <div>
                    <span class="text-[10px] font-bold uppercase tracking-widest text-neutral-500 block">Simulador Rápido al Tipo de Cambio Actual</span>
                    <ul class="mt-3 space-y-2 text-xs text-neutral-700">
                      <li class="flex justify-between"><span>Compra de <strong>$1.00 USD</strong> (S/ ${state.exchangeRate.toFixed(2)}):</span> <strong class="text-black">+5 pts</strong></li>
                      <li class="flex justify-between"><span>Compra de <strong>$10.00 USD</strong> (S/ ${(10 * state.exchangeRate).toFixed(2)}):</span> <strong class="text-black">+50 pts</strong></li>
                      <li class="flex justify-between"><span>Compra de <strong>S/ 349.00</strong> ($ ${(349 / state.exchangeRate).toFixed(2)} USD):</span> <strong class="text-black">+${calculateJeyClubPointsForPurchase(349)} pts</strong></li>
                    </ul>
                  </div>
                  <div class="mt-3 pt-3 border-t border-neutral-200 text-[11px] text-neutral-500">
                    ${state.storeSettingsReady
                      ? "Conectado a Supabase (`public.store_settings` con RLS exclusivo de administrador)."
                      : "Ejecuta `supabase-schema.sql` en Supabase SQL Editor para sincronizar este valor globalmente entre todos los visitantes."}
                  </div>
                </div>
              </div>

              <form id="admin-rate-form" onsubmit="submitAdminExchangeRateForm(event)" class="bg-white rounded-2xl border border-neutral-200 p-6 max-w-lg space-y-4">
                <div>
                  <label for="admin-rate-input" class="block text-xs font-bold uppercase tracking-wider text-neutral-800 mb-1.5">
                    Nuevo tipo de cambio del día (Soles por $1.00 USD)
                  </label>
                  <div class="flex items-center gap-3">
                    <span class="font-heading font-black text-sm text-neutral-500">1 USD = S/</span>
                    <input
                      id="admin-rate-input"
                      type="number"
                      step="0.01"
                      min="1"
                      max="20"
                      required
                      value="${state.exchangeRate.toFixed(2)}"
                      class="w-36 px-4 py-2.5 rounded-xl border border-neutral-300 font-heading font-black text-base focus:outline-none focus:border-black"
                    />
                    <span class="text-xs font-bold text-neutral-500">PEN</span>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-3">
                  <button id="admin-rate-save-btn" type="submit" class="btn-jeydixon-black py-3 px-6 text-xs uppercase tracking-wider font-black">
                    Guardar Tipo de Cambio Oficial
                  </button>
                  <button type="button" onclick="resetAdminExchangeRate()" class="btn-jeydixon-outline py-3 px-4 text-xs font-bold">
                    Restaurar a S/ 3.49
                  </button>
                </div>
              </form>
            </div>
          ` : `
            <div>
              <div class="pb-5 border-b border-neutral-100 mb-6">
                <span class="text-[11px] font-bold uppercase tracking-widest text-neutral-400">Seguridad de Cuenta</span>
                <h1 class="jeydixon-heavy text-2xl sm:text-3xl text-neutral-900 mt-0.5">CAMBIAR CONTRASEÑA</h1>
              </div>

              <form onsubmit="submitUpdatePasswordForm(event)" class="max-w-lg space-y-4">
                <p class="text-xs text-neutral-600 leading-relaxed">
                  Actualiza tu contraseña de acceso en cualquier momento. Supabase Auth cifra tu clave de forma segura antes de almacenarla.
                </p>
                <div>
                  <div class="flex justify-between items-center mb-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Nueva contraseña (mín. 6 caracteres)</label>
                    <button type="button" onclick="togglePasswordVisibility('sec-new-pass', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
                  </div>
                  <input id="sec-new-pass" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                </div>
                <div>
                  <div class="flex justify-between items-center mb-1">
                    <label class="text-xs font-bold uppercase tracking-wider text-neutral-700">Confirmar nueva contraseña</label>
                    <button type="button" onclick="togglePasswordVisibility('sec-new-pass-confirm', this)" class="text-[11px] font-bold text-neutral-500 hover:text-black underline">Mostrar</button>
                  </div>
                  <input id="sec-new-pass-confirm" type="password" required minlength="6" placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-neutral-300 text-sm focus:outline-none focus:border-black" />
                </div>
                <button type="submit" class="btn-jeydixon-black py-3.5 px-7 text-xs uppercase tracking-wider font-black shadow-md">
                  Actualizar Contraseña
                </button>
              </form>
            </div>
          `}

        </section>
      </div>
    `;
  }

  function showAuthFeedback(msg, isError = false, boxId = "auth-feedback") {
    const box = document.getElementById(boxId);
    if (!box) return;
    box.className = isError
      ? "mb-4 p-3.5 rounded-xl text-xs font-semibold bg-red-50 text-red-700 border border-red-200 block"
      : "mb-4 p-3.5 rounded-xl text-xs font-semibold bg-green-50 text-green-800 border border-green-200 block";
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
          ? "Tu correo aún no está confirmado. Revisa tu bandeja de entrada."
          : "Correo o contraseña incorrectos.",
        true
      );
      return;
    }

    if (data && data.user) {
      await handleSignedInUser(data.user);
      if (state.nextRoute === "checkout") {
        window.location.href = "index.html?openCart=1";
        return;
      }
      showToast("¡Bienvenido! Tu perfil, favoritos y carrito están sincronizados.");
      renderAccountPage();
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
        data: {
          full_name: fullName,
          phone,
          city,
          jeyclub_member: false,
          jeyclub_enrolled_v2: false,
          jeyclub_points: 0,
          jeyclub_profile_bonus: false,
          jeyclub_reviews: []
        },
        emailRedirectTo: new URL("account.html", window.location.href).href
      }
    });

    if (btn) { btn.disabled = false; btn.textContent = "Crear Cuenta y Entrar"; }

    if (error) {
      showAuthFeedback(error.message || "No se pudo registrar la cuenta.", true);
      return;
    }

    if (data && data.session && data.user) {
      await handleSignedInUser(data.user);
      if (state.nextRoute === "checkout") {
        window.location.href = "index.html?openCart=1";
        return;
      }
      showToast("¡Cuenta creada! Empiezas con 0 pts; únete a JeyClub para acumular puntos.");
      renderAccountPage();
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
      redirectTo: new URL("account.html?tab=security", window.location.href).href
    });
    if (error) {
      showAuthFeedback(error.message, true);
      return;
    }
    showAuthFeedback("Te enviamos un correo con el enlace para restablecer tu contraseña.", false);
  };

  window.submitProfileForm = async function(e) {
    e.preventDefault();
    if (!sb || !state.user || !isUserJeyClubMember()) return;
    const fullName = document.getElementById("prof-name").value.trim();
    const phone = document.getElementById("prof-phone").value.trim();
    const city = document.getElementById("prof-city").value.trim() || "Lima";

    const isMember = isUserJeyClubMember();
    const awardBonus = Boolean(isMember && fullName && phone && city && !hasJeyClubProfileBonus());
    const nextPoints = isMember ? getUserJeyClubPoints() + (awardBonus ? 100 : 0) : 0;
    const nextBonusState = isMember ? (hasJeyClubProfileBonus() || awardBonus) : false;

    const { data: updUser } = await sb.auth.updateUser({
      data: {
        full_name: fullName,
        phone,
        city,
        jeyclub_member: isMember,
        jeyclub_enrolled_v2: isMember,
        jeyclub_points: nextPoints,
        jeyclub_profile_bonus: nextBonusState
      }
    });
    if (updUser && updUser.user) {
      state.user = updUser.user;
    }
    updateHeaderAuthUI();
    if (awardBonus) {
      setTimeout(() => {
        showToast("¡Perfil completo! Ganaste +100 pts extra en JeyClub.");
      }, 150);
    }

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

    state.profile = { ...data, avatar_url: getUserAvatarUrl() };
    updateHeaderAuthUI();
    renderAccountPage();
    initIcons();
    showAuthFeedback("✓ Datos de perfil guardados correctamente en Supabase.", false, "account-feedback");
  };

  window.submitUpdatePasswordForm = async function(e) {
    e.preventDefault();
    if (!sb || !state.user || !isUserJeyClubMember()) return;
    const newPassword = document.getElementById("sec-new-pass").value;
    const confirmPassword = document.getElementById("sec-new-pass-confirm").value;

    if (newPassword !== confirmPassword) {
      showAuthFeedback("Las contraseñas no coinciden.", true, "account-feedback");
      showToast("Las contraseñas no coinciden.");
      return;
    }

    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) {
      showAuthFeedback(error.message, true, "account-feedback");
      showToast(error.message || "No se pudo actualizar la contraseña.");
      return;
    }
    document.getElementById("sec-new-pass").value = "";
    document.getElementById("sec-new-pass-confirm").value = "";
    showAuthFeedback("✓ Contraseña actualizada correctamente.", false, "account-feedback");
    showToast("Contraseña actualizada correctamente.");
  };

  window.logoutUser = async function() {
    stopUserRealtimeSync();
    stopAdminRealtimeSync();
    if (sb) {
      await sb.auth.signOut();
    }
    state.user = null;
    state.profile = null;
    state.orders = [];
    updateHeaderAuthUI();
    showToast("Has cerrado sesión.");
    if (document.getElementById("account-page-container")) {
      state.authTab = "login";
      renderAccountPage();
      initIcons();
    }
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
                <span class="font-black text-sm text-neutral-900 mt-1 block">${formatPrice(p.price)}</span>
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
        closeCart();
        window.location.href = "account.html?tab=login&next=checkout";
        return;
      }

      const subtotal = state.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      const discount = state.discountAmount || 0;
      const shippingFee = subtotal >= state.freeShippingThreshold ? 0 : 15.00;
      const total = Math.max(0, subtotal - discount + shippingFee);
      const orderNumber = `JX-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      const shippingCity = (state.profile && state.profile.city) || state.user.user_metadata?.city || "Lima, Perú";
      const customerName = (state.profile && state.profile.full_name) || state.user.user_metadata?.full_name || state.user.email.split("@")[0];
      const customerEmail = state.user.email || "";
      const customerPhone = (state.profile && state.profile.phone) || state.user.user_metadata?.phone || "No registrado";
      const customerNotes = document.getElementById("cart-order-notes")?.value.trim() || "";
      const pendingPts = isUserJeyClubMember() ? calculateJeyClubPointsForPurchase(total) : 0;

      checkoutBtn.disabled = true;
      checkoutBtn.textContent = "Generando pedido...";

      try {
        if (sb && state.schemaReady) {
          const fullOrderRow = {
            order_number: orderNumber,
            user_id: state.user.id,
            subtotal,
            discount,
            shipping: shippingFee,
            total,
            coupon_code: state.activeCoupon,
            status: "Pendiente",
            shipping_address: shippingCity,
            customer_name: customerName,
            customer_email: customerEmail,
            customer_phone: customerPhone,
            customer_notes: customerNotes,
            currency_paid: state.currency,
            exchange_rate_used: state.exchangeRate,
            points_earned: pendingPts,
            points_awarded: false
          };

          let { data: createdOrder, error: orderErr } = await sb
            .from("orders")
            .insert(fullOrderRow)
            .select()
            .single();

          // Fallback si el esquema SQL aún no tiene las columnas extendidas
          if (orderErr && (orderErr.code === "42703" || orderErr.code === "PGRST204" || (orderErr.message || "").includes("column"))) {
            const fallbackRes = await sb
              .from("orders")
              .insert({
                order_number: orderNumber,
                user_id: state.user.id,
                subtotal,
                discount,
                shipping: shippingFee,
                total,
                coupon_code: state.activeCoupon,
                status: "Pendiente",
                shipping_address: shippingCity
              })
              .select()
              .single();
            createdOrder = fallbackRes.data;
            orderErr = fallbackRes.error;
          }

          if (orderErr) {
            handleSupabaseTableError(orderErr);
            throw orderErr;
          }

          const fullItemsPayload = state.cart.map(item => {
            const prod = PRODUCTS.find(p => p.id === item.id);
            return {
              order_id: createdOrder.id,
              user_id: state.user.id,
              product_id: item.id,
              sku: item.sku || prod?.sku || "",
              product_name: item.name,
              brand: item.brand || "",
              size: item.size,
              color: item.color || "",
              unit_price: item.price,
              quantity: item.quantity,
              image: item.image || ""
            };
          });

          let { error: itemsErr } = await sb.from("order_items").insert(fullItemsPayload);
          if (itemsErr && (itemsErr.code === "42703" || itemsErr.code === "PGRST204" || (itemsErr.message || "").includes("sku"))) {
            const strippedItems = fullItemsPayload.map(({ sku: _s, ...rest }) => rest);
            const retryItems = await sb.from("order_items").insert(strippedItems);
            itemsErr = retryItems.error;
          }
          if (itemsErr) {
            handleSupabaseTableError(itemsErr);
            throw itemsErr;
          }

          await clearCartInSupabase();
          await loadUserOrders();
        }

        // Construir mensaje completo de WhatsApp con SKU, precios, cantidades, indicaciones y datos del cliente
        const itemLines = state.cart.map((item, idx) => {
          const prod = PRODUCTS.find(p => p.id === item.id);
          const sku = item.sku || prod?.sku || item.id.toUpperCase();
          const detailLine = isProductSizeless(prod || item)
            ? `Color/Edición: ${item.color || "Estándar"}`
            : `Talla/Pres.: ${item.size} | Color: ${item.color || "Estándar"}`;
          return `${idx + 1}. *${item.name}*\n   • SKU: ${sku}\n   • ${detailLine}\n   • Cantidad: ${item.quantity} x ${formatPrice(item.price)} = ${formatPrice(item.price * item.quantity)}`;
        }).join("\n");

        const waMessage = [
          `🛍️ *NUEVO PEDIDO JEYDIXON PERÚ — ${orderNumber}*`,
          `Estado: *PENDIENTE DE APROBACIÓN*`,
          ``,
          `👤 *DATOS DEL CLIENTE:*`,
          `• Nombre: ${customerName}`,
          `• Correo: ${customerEmail}`,
          `• Teléfono: ${customerPhone}`,
          `• Ciudad: ${shippingCity}`,
          ``,
          `📦 *DETALLE DE PRODUCTOS:*`,
          itemLines,
          ``,
          `💳 *RESUMEN DE PAGO (${state.currency === "USD" ? "DÓLARES $ USD" : "SOLES S/ PEN"}):*`,
          `• Subtotal: ${formatPrice(subtotal)}`,
          discount > 0 ? `• Cupón/Tarjeta (${state.activeCoupon}): -${formatPrice(discount)}` : null,
          `• Envío: ${shippingFee === 0 ? "GRATIS" : formatPrice(shippingFee)}`,
          `• *Total a pagar: ${formatPrice(total)}* (${formatSecondaryPrice(total)} · TC ${state.exchangeRate.toFixed(2)})`,
          `• Puntos JeyClub al aprobar pedido: *+${pendingPts} pts*`,
          ``,
          `📝 *INDICACIONES DEL CLIENTE:*`,
          customerNotes || "Sin indicaciones adicionales."
        ].filter(line => line !== null).join("\n");

        const waUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;
        sessionStorage.setItem("jeydixon_last_wa_url", waUrl);

        state.cart = [];
        state.activeCoupon = null;
        state.discountAmount = 0;
        const notesInput = document.getElementById("cart-order-notes");
        if (notesInput) notesInput.value = "";
        saveCart();
        updateCartUI();
        closeCart();
        showToast(`¡Pedido ${orderNumber} registrado como Pendiente! Abriendo WhatsApp...`);
        window.open(waUrl, "_blank", "noopener,noreferrer");
        goToAccount("orders");
      } catch (err) {
        console.error("Error registrando pedido:", err);
        showToast("No se pudo registrar el pedido en Supabase.");
      } finally {
        checkoutBtn.disabled = false;
        checkoutBtn.innerHTML = `<span>Generar Pedido por WhatsApp</span><i data-lucide="message-circle" class="w-3.5 h-3.5"></i>`;
        initIcons();
      }
    });
  }
});
