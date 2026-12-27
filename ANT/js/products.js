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

const productsData = [
  {
    id: "PNL-101",
    category: "PVX Panellar",
    name: "UV Marmar PVX Panel (Calacatta Gold)",
    model: "UV-Marble-01",
    price: 285000,
    priceUnit: "dona",
    dimensions: "1220 x 2440 x 3 mm",
    image: "marble-gold",
    description: "3 mm qalinlikdagi UV laklangan marmar PVX panel. Suvga chidamli, vanna va oshxona uchun qulay.",
    isFeatured: true,
    badge: "Xit sotuv",
    stock: 48,
    minStock: 15
  },
  {
    id: "PNL-102",
    category: "PVX Panellar",
    name: "UV Marmar PVX Panel (Black Marquina)",
    model: "UV-Marble-02",
    price: 295000,
    priceUnit: "dona",
    dimensions: "1220 x 2440 x 3 mm",
    image: "marble-black",
    description: "Qora marmar teksturali PVX list. TV zonasi va restoranlar uchun hashamatli ko'rinish.",
    isFeatured: true,
    badge: "Premium",
    stock: 22,
    minStock: 10
  },
  {
    id: "PNL-103",
    category: "PVX Panellar",
    name: "UV Marmar PVX Panel (Onyx Royal Emerald)",
    model: "UV-Onyx-05",
    price: 320000,
    priceUnit: "dona",
    dimensions: "1220 x 2440 x 3 mm",
    image: "marble-green",
    description: "Zumrad oniks teksturasi. Premium interyerlar uchun.",
    isFeatured: true,
    badge: "Kam qolgan",
    stock: 6,
    minStock: 10
  },
  {
    id: "PNL-104",
    category: "Dekorativ Plast 25 sm",
    name: "MDF Reykali Devor Paneli (Tabiiy Eman)",
    model: "MDF-Reyka-290",
    price: 135000,
    priceUnit: "dona",
    dimensions: "2900 x 160 x 22 mm",
    image: "wood-oak",
    description: "Tabiiy eman fakturali MDF reykali panel. Polidan shiftgacha bir butun tushadi.",
    isFeatured: true,
    badge: "Trend",
    stock: 140,
    minStock: 30
  },
  {
    id: "PNL-105",
    category: "Dekorativ Plast 25 sm",
    name: "MDF Reykali Devor Paneli (Qora Yong'oq)",
    model: "MDF-Reyka-291",
    price: 140000,
    priceUnit: "dona",
    dimensions: "2900 x 160 x 22 mm",
    image: "wood-walnut",
    description: "To'q yong'oq teksturali reykali panel. Loft va neoklassika uslubiga mos.",
    isFeatured: false,
    badge: "",
    stock: 95,
    minStock: 25
  },
  {
    id: "PNL-106",
    category: "Dekorativ Plast 25 sm",
    name: "Akustik Kigiz Asosli Reykali Panel (SoundProof)",
    model: "Acoustic-Panel-Pro",
    price: 420000,
    priceUnit: "dona",
    dimensions: "2400 x 600 x 21 mm",
    image: "acoustic-grey",
    description: "Shovqin yutuvchi kigiz asosli reykali panel. Studiya va dam olish xonalari uchun.",
    isFeatured: false,
    badge: "Akustik",
    stock: 18,
    minStock: 8
  },
  {
    id: "PNL-107",
    category: "Dekorativ Plast 25 sm",
    name: "3D Bambuk Tolali Devor Paneli (To'lqin Wave)",
    model: "3D-Bamboo-Wave",
    price: 105000,
    priceUnit: "m²",
    dimensions: "500 x 500 x 18 mm",
    image: "bamboo-wave",
    description: "Bambuk tolasidan 3D relyefli panel. O'rnatilgach istalgan rangga bo'yaladi.",
    isFeatured: false,
    badge: "Eko",
    stock: 45,
    minStock: 20
  },
  {
    id: "PNL-108",
    category: "PVX Panellar",
    name: "Shift uchun PVX Panel (Yaltiroq Oq + Kumush Lenta)",
    model: "PVC-Ceiling-Silver",
    price: 44000,
    priceUnit: "dona",
    dimensions: "3000 x 250 x 8 mm",
    image: "pvc-ceiling-white",
    description: "Vanna, oshxona va balkon shiftlari uchun namlikka chidamli PVX panel.",
    isFeatured: false,
    badge: "",
    stock: 260,
    minStock: 50
  },
  {
    id: "PNL-109",
    category: "PVX Panellar",
    name: "Shift uchun PVX Panel (Oltin chiziqli)",
    model: "PVC-Ceiling-Gold",
    price: 46000,
    priceUnit: "dona",
    dimensions: "3000 x 250 x 8 mm",
    image: "pvc-ceiling-gold",
    description: "Oltin chiziqli klassik shift paneli.",
    isFeatured: false,
    badge: "",
    stock: 8,
    minStock: 40
  },
  {
    id: "PNL-110",
    category: "Dekorativ Plast 25 sm",
    name: "PU Tosh Teksturali Devor Paneli (Tog' Qoyasi)",
    model: "PU-Stone-Cliff",
    price: 235000,
    priceUnit: "dona",
    dimensions: "1200 x 600 x 30 mm",
    image: "pu-stone",
    description: "Yengil poliuretan tosh relyefi. Devorga og'irlik bermaydi.",
    isFeatured: false,
    badge: "Yangi",
    stock: 32,
    minStock: 12
  },
  {
    id: "PNL-111",
    category: "Aksessuarlar",
    name: "Alyumin Birlashtiruvchi H-Profil (Oltin Yaltiroq)",
    model: "PROF-H-GOLD",
    price: 55000,
    priceUnit: "dona",
    dimensions: "2800 x 15 x 3.5 mm",
    image: "prof-gold",
    description: "PVX listlarni chiroyli ulash uchun anodlangan alyumin profil.",
    isFeatured: false,
    badge: "",
    stock: 85,
    minStock: 20
  },
  {
    id: "PNL-112",
    category: "Aksessuarlar",
    name: "Alyumin Burchak L-Profil (Mat Qora)",
    model: "PROF-L-BLACK",
    price: 52000,
    priceUnit: "dona",
    dimensions: "2800 x 20 x 20 mm",
    image: "prof-black",
    description: "Ichki va tashqi burchaklarni yopish uchun mat qora profil.",
    isFeatured: false,
    badge: "",
    stock: 70,
    minStock: 15
  },
  {
    id: "PNL-113",
    category: "Aksessuarlar",
    name: "Maxsus Montaj Yelimi (Panel Fix 310ml)",
    model: "GLUE-FIX-310",
    price: 40000,
    priceUnit: "dona",
    dimensions: "310 ml kartrij",
    image: "glue-tube",
    description: "PVX va MDF panellarni beton, gipsokarton va g'ishtga yopishtirish uchun.",
    isFeatured: false,
    badge: "",
    stock: 110,
    minStock: 30
  }
];

function normalizeCategory(category) {
  const value = String(category || "").trim();
  if (!value) return "PVX Panellar";
  if (["decorative", "Dekorativ panellar", "Dekorativ Plast 25 sm"].includes(value)) {
    return "Dekorativ Plast 25 sm";
  }
  if (["pvc", "PVX panellar", "PVC Panels", "PVX Panellar"].includes(value)) {
    return "PVX Panellar";
  }
  if (["accessories", "Aksessuarlar va profillar", "Aksessuarlar"].includes(value)) {
    return "Aksessuarlar";
  }
  return value;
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
    isPublished: raw.isPublished
  };
}

window.ProductService = {
  getCategoryDisplayName(category) {
    return normalizeCategory(category);
  },

  resolveImage(image) {
    return resolveProductImage(image);
  },

  getPublicProducts(category = "all", searchQuery = "") {
    let products = this._readRawProducts();

    products = products.filter(
      (p) => p.websiteStatus !== "hidden" && p.isPublished !== false
    );

    if (category && category !== "all") {
      const wanted = normalizeCategory(category);
      products = products.filter((p) => p.category === wanted);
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
      if (e.key === "bozor_products" || e.key === "bozor_settings") callback();
    });
    window.addEventListener("bazzar:rate-updated", () => callback());
  }
};
