/**
 * UNIVERSAL XARID M — ochiq katalog (mijozlar uchun)
 * Tannarx, yetkazib beruvchi va mijoz ma'lumotlari bu yerda yo'q.
 */

const PRODUCT_IMAGE_PRESETS = {
  "marble-gold": "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80",
  "marble-black": "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1000&q=80",
  "marble-green": "https://images.unsplash.com/photo-1615876236407-a6b0c5e0b0e7?auto=format&fit=crop&w=1000&q=80",
  "wood-oak": "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80",
  "wood-walnut": "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80",
  "acoustic-grey": "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80",
  "bamboo-wave": "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80",
  "pvc-ceiling-white": "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80",
  "pvc-ceiling-gold": "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
  "pu-stone": "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80",
  "prof-gold": "https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?auto=format&fit=crop&w=1000&q=80",
  "prof-black": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?auto=format&fit=crop&w=1000&q=80",
  "glue-tube": "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=1000&q=80"
};

const productsData = [];

function normalizeCategory(category) {
  return String(category || "").trim().replace(/\s+/g, " ");
}

function normalizeCategoryKey(category) {
  return normalizeCategory(category).replace(/[‘’ʼ`´]/g, "'").toLowerCase();
}

function resolveProductImage(image) {
  if (!image || typeof image !== "string") {
    return { type: "placeholder", value: "" };
  }
  const trimmed = image.trim();
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:")
  ) {
    return { type: "url", value: trimmed };
  }
  if (PRODUCT_IMAGE_PRESETS[trimmed]) {
    return { type: "url", value: PRODUCT_IMAGE_PRESETS[trimmed], texture: trimmed };
  }
  return { type: "texture", value: trimmed };
}

function getCurrentUsdRate() {
  try {
    if (window.Store && typeof window.Store.getUsdRate === "function") {
      const r = Number(window.Store.getUsdRate());
      if (Number.isFinite(r) && r > 0) return r;
    }
    const rawSettings = localStorage.getItem("bozor_settings");
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      const r = Number(parsed && parsed.usdRate);
      if (Number.isFinite(r) && r > 0) return r;
    }
  } catch (e) {}
  return 12850;
}

function toPublicProduct(raw) {
  if (!raw || typeof raw !== "object") return null;

  let price = Number(raw.sellPrice !== undefined ? raw.sellPrice : raw.price);
  if (String(raw.priceCurrency || "").toUpperCase() === "USD") {
    const sellUsd = Number(raw.sellPriceUsd !== undefined ? raw.sellPriceUsd : raw.sellPriceOrig);
    if (Number.isFinite(sellUsd) && sellUsd > 0) {
      price = Math.round(sellUsd * getCurrentUsdRate());
    }
  }
  const stock = Number(raw.stock !== undefined ? raw.stock : 0);

  return {
    id: raw.id,
    name: raw.name || "Mahsulot",
    category: normalizeCategory(raw.category),
    model: raw.model || String(raw.id || ""),
    price: Number.isFinite(price) ? price : 0,
    priceUnit: raw.unit || raw.priceUnit || "dona",
    dimensions: raw.dimensions || raw.size || "-",
    image: raw.image || "",
    description: raw.description || "",
    isFeatured: Boolean(raw.isFeatured),
    badge: raw.badge || "",
    stock: Number.isFinite(stock) ? stock : 0,
    minStock: Number(raw.minStock) || 5,
    websiteStatus: raw.websiteStatus,
    isPublished: raw.isPublished,
    isArchived: Boolean(raw.isArchived)
  };
}

window.ProductService = {
  getCategoryDisplayName(category) {
    return normalizeCategory(category) || "Kategoriyasiz";
  },

  getPublicCategories() {
    const map = new Map();
    if (window.Store && typeof window.Store.getCategories === "function") {
      window.Store.getCategories().forEach((c) => {
        const name = normalizeCategory(c && c.name);
        const key = normalizeCategoryKey(name);
        if (name && key && !map.has(key)) map.set(key, name);
      });
    } else {
      try {
        const raw = localStorage.getItem("bozor_categories");
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) {
          parsed.forEach((c) => {
            const name = normalizeCategory(typeof c === "string" ? c : (c && c.name));
            const key = normalizeCategoryKey(name);
            if (name && key && !map.has(key)) map.set(key, name);
          });
        }
      } catch (e) {}
    }
    this.getPublicProducts("all", "").forEach((p) => {
      const name = normalizeCategory(p && p.category);
      const key = normalizeCategoryKey(name);
      if (name && key && !map.has(key)) map.set(key, name);
    });
    return Array.from(map.values());
  },

  resolveImage(image) {
    return resolveProductImage(image);
  },

  getPublicProducts(category = "all", searchQuery = "") {
    let products = this._readRawProducts();

    products = products.filter(
      (p) => !p.isArchived && p.websiteStatus !== "hidden" && p.isPublished !== false
    );

    if (category && category !== "all") {
      const wantedKey = normalizeCategoryKey(category);
      products = products.filter((p) => normalizeCategoryKey(p.category) === wantedKey);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase().trim();
      products = products.filter((p) => {
        const haystack = [p.name, p.model, p.description, p.category, p.dimensions]
          .join(" ")
          .toLowerCase();
        return haystack.includes(query);
      });
    }

    return products;
  },

  _readRawProducts() {
    const fallback = productsData.map(toPublicProduct).filter(Boolean);

    try {
      const raw = localStorage.getItem("bozor_products");
      if (!raw) return fallback;

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.length) return fallback;

      const cleaned = parsed.map(toPublicProduct).filter(Boolean);
      return cleaned.length ? cleaned : fallback;
    } catch (err) {
      console.warn("Katalog o'qishda xatolik, standart ro'yxat ishlatiladi:", err);
      return fallback;
    }
  },

  getFeaturedProducts(limit = 4) {
    const products = this.getPublicProducts("all", "");
    const featured = products.filter((p) => p.isFeatured);
    if (featured.length > 0) return featured.slice(0, limit);
    return products.slice(0, limit);
  },

  getProductById(id) {
    return this._readRawProducts().find((p) => String(p.id) === String(id)) || null;
  },

  onCatalogChange(callback) {
    window.addEventListener("storage", (e) => {
      if (e.key === "bozor_products" || e.key === "bozor_settings" || e.key === "bozor_categories") callback();
    });
    window.addEventListener("bazzar:rate-updated", () => callback());
    window.addEventListener("bazzar:categories-updated", () => callback());
    if (window.Store && typeof window.Store.subscribe === "function") {
      window.Store.subscribe(() => callback());
    }
  }
};

// Supabase sessiyasi mavjud bo'lsa, do'kon katalogini bulutdan yangilash (RLS himoyalangan)
(async function _syncCatalogFromSupabase() {
  try {
    if (!window.BazzarSupabase || typeof window.BazzarSupabase.getClient !== "function") return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const sb = window.BazzarSupabase.getClient();
    if (!sb) return;
    const { data: sessData } = await sb.auth.getSession();
    const user = sessData && sessData.session && sessData.session.user;
    if (!user) return;

    const { data: members } = await sb
      .from("store_members")
      .select("store_id, stores(usd_rate)")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .limit(1);
    const member = Array.isArray(members) && members[0];
    if (!member || !member.store_id) return;

    const storeId = member.store_id;
    const [catsRes, prodsRes] = await Promise.all([
      sb.from("categories").select("name, color, sort_order").eq("store_id", storeId).order("sort_order", { ascending: true }),
      sb.from("products").select("*").eq("store_id", storeId).order("created_at", { ascending: false })
    ]);

    let changed = false;
    if (!catsRes.error && Array.isArray(catsRes.data)) {
      const cats = catsRes.data.map(c => ({ name: normalizeCategory(c.name), color: c.color || "#2563eb" })).filter(c => c.name);
      localStorage.setItem("bozor_categories", JSON.stringify(cats));
      changed = true;
    }
    if (!prodsRes.error && Array.isArray(prodsRes.data)) {
      const prods = prodsRes.data.map(r => ({
        id: r.client_id,
        name: r.name || "",
        category: r.category || "",
        model: r.model || "",
        size: r.size || "",
        dimensions: r.size || "",
        unit: (r.price_unit || r.unit) === "m²" ? "m²" : "dona",
        priceUnit: (r.price_unit || r.unit) === "m²" ? "m²" : "dona",
        priceCurrency: (r.price_currency || "UZS").toUpperCase(),
        sellPriceUsd: Number(r.sell_price_usd) || 0,
        sellPrice: Number(r.sell_price) || 0,
        price: Number(r.sell_price) || 0,
        stock: Number(r.stock) || 0,
        minStock: Number(r.min_stock ?? 5),
        isPublished: r.is_published !== false,
        isArchived: Boolean(r.is_archived),
        isFeatured: Boolean(r.is_featured),
        badge: r.badge || "",
        image: r.image || "default-panel",
        description: r.description || ""
      }));
      localStorage.setItem("bozor_products", JSON.stringify(prods));
      changed = true;
    }
    if (changed) {
      window.dispatchEvent(new CustomEvent("bazzar:categories-updated"));
      if (window.Store && typeof window.Store.notify === "function") window.Store.notify();
    }
  } catch (e) {}
})();
