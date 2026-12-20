/**
 * Har bir mahsulot quyidagi parametrlarga ega:
 * - id: Noyob raqam
 * - category: 'decorative' (Dekorativ panellar) yoki 'pvc' (PVX panellar)
 * - name: Mahsulot nomi
 * - model: Model kodi / artikuli
 * - price: Narxi (raqam yoki matn)
 * - priceUnit: O'lchov birligi (dona, mВІ, list)
 * - dimensions: O'lchamlari (masalan: 280 x 60 x 2.1 sm)
 * - image: Sifatli rasm havolasi
 * - description: Qisqa tavsifi
 * - isFeatured: true bo'lsa, Bosh sahifada "Saralangan mahsulotlar" qismida ham chiqadi
 * - badge: Kartochkadagi belgi (masalan: "Top mahsulot", "Yangi", "Ko'p sotilgan")
 */

const productsData = [
  // ----------------------------------------------------
  // DEKORATIV DEVOR PANELLARI (Decorative Wall Panels)
  // ----------------------------------------------------
  {
    id: 1,
    category: "Dekorativ Plast 25 sm",
    name: "Akustik Reyka Paneli (Yong'oq)",
    model: "DEC-W101",
    price: 185000,
    priceUnit: "dona",
    dimensions: "280 x 60 x 2.1 sm",
    image: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=1000&q=80",
    description: "Tabiiy yong'oq yog'ochi qoplamali, shovqin yutuvchi (akustik) namat asosli premium devor paneli. Mehmonxona va yotoqxona interyeri uchun ajoyib yechim.",
    isFeatured: true,
    badge: "Top Mahsulot"
  },
  {
    id: 2,
    category: "Dekorativ Plast 25 sm",
    name: "3D Geometrik Gips Paneli",
    model: "DEC-3D204",
    price: 95000,
    priceUnit: "m²",
    dimensions: "50 x 50 x 3 sm",
    image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80",
    description: "Toza ekologik gipsdan tayyorlangan 3D to'lqinli va geometrik devor paneli. Xohlagan rangga bo'yash mumkin va choksiz o'rnatiladi.",
    isFeatured: false,
    badge: "Eko Sifat"
  },
  {
    id: 3,
    category: "Dekorativ Plast 25 sm",
    name: "Eman Reykali Akustik Panel",
    model: "DEC-W105",
    price: 195000,
    priceUnit: "dona",
    dimensions: "280 x 60 x 2.1 sm",
    image: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80",
    description: "Och rangli skandinavcha eman (Oak) teksturasi. Xonaga tabiiy iliqlik va zamonaviy minimalizm bag'ishlaydi.",
    isFeatured: true,
    badge: "Trend"
  },
  {
    id: 4,
    category: "Dekorativ Plast 25 sm",
    name: "MDF Frezerlangan Relyef Paneli",
    model: "DEC-M302",
    price: 240000,
    priceUnit: "list",
    dimensions: "244 x 122 x 1.8 sm",
    image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80",
    description: "Yuqori zichlikdagi namga chidamli MDF panel. Vertikal kanallar va nozik bo'rtma chiziqlar bilan zamonaviy TV zonalar uchun ideal.",
    isFeatured: false,
    badge: "Yangi"
  },
  {
    id: 5,
    category: "Dekorativ Plast 25 sm",
    name: "To'q Grafit Akustik Panel",
    model: "DEC-W109",
    price: 210000,
    priceUnit: "dona",
    dimensions: "280 x 60 x 2.1 sm",
    image: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1000&q=80",
    description: "To'q qora va grafit ohangidagi hashamatli devor paneli. Ofis, studiya va zamonaviy restoranlar interyeriga o'zgacha ko'rk beradi.",
    isFeatured: true,
    badge: "Premium"
  },

  // ----------------------------------------------------
  // PVX DEVOR PANELLARI (PVC Wall Panels)
  // ----------------------------------------------------
  {
    id: 6,
    category: "PVC Panels",
    name: "Marmar Teksturali PVX List (Calacatta)",
    model: "PVC-M101",
    price: 165000,
    priceUnit: "list",
    dimensions: "244 x 122 x 0.3 sm",
    image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80",
    description: "Tabiiy oq Italiya marmari (Calacatta Gold) ko'rinishidagi yaltiroq UV-qoplamali PVX list. Vanna, oshxona va zallar uchun 100% suvga chidamli.",
    isFeatured: true,
    badge: "Xit Sotuv"
  },
  {
    id: 7,
    category: "PVC Panels",
    name: "Qora Oltin Marmar PVX Panel",
    model: "PVC-M108",
    price: 175000,
    priceUnit: "list",
    dimensions: "244 x 122 x 0.3 sm",
    image: "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1000&q=80",
    description: "Hashamatli qora rang va tilla tomirlar uyg'unligi (Black Gold Marble). Tirnalishga chidamli yuqori sifatli yaltiroq qoplama.",
    isFeatured: false,
    badge: "Eksklyuziv"
  },
  {
    id: 8,
    category: "PVC Panels",
    name: "Beton / Loft Teksturali PVX Panel",
    model: "PVC-L202",
    price: 145000,
    priceUnit: "list",
    dimensions: "244 x 122 x 0.3 sm",
    image: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1000&q=80",
    description: "Zamonaviy loft va minimalizm uslubidagi mot kulrang silliq beton tekstura. Oshxona fartuki va koridor devorlari uchun juda qulay.",
    isFeatured: false,
    badge: "Loft Style"
  },
  {
    id: 9,
    category: "PVC Panels",
    name: "Oq Mat PVX Choksiz Panel",
    model: "PVC-P015",
    price: 65000,
    priceUnit: "dona",
    dimensions: "300 x 25 x 0.8 sm",
    image: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1000&q=80",
    description: "Vanna xonalari, sanuzel va shiftlar uchun engillik va 100% suv o'tkazmaydigan choksiz qulflanuvchi PVX panel.",
    isFeatured: false,
    badge: "Ekonom"
  },
  {
    id: 10,
    category: "PVC Panels",
    name: "Zanglamas Bronza Metall PVX",
    model: "PVC-BR401",
    price: 190000,
    priceUnit: "list",
    dimensions: "244 x 122 x 0.3 sm",
    image: "https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?auto=format&fit=crop&w=1000&q=80",
    description: "Metallik jilo beruvchi bronza va cho'tkalangan oltin teksturasi. Mehmonxona qabulxonalari va restoran ustunlari uchun ajoyib dekor.",
    isFeatured: false,
    badge: "Yangi"
  }
];

// ==========================================
// REAL-TIME INTEGRATION WITH ADMIN LOCALSTORAGE
// ==========================================
window.ProductService = {
    getPublicProducts(category = 'all', searchQuery = '') {
        let products = this._readRawProducts();
        
        // MIGRATION: map old categories
        products = products.map(p => {
            if (p.category === 'Dekorativ panellar' || p.category === 'decorative') p.category = 'Dekorativ Plast 25 sm';
            if (p.category === 'PVX panellar' || p.category === 'pvc' || p.category === 'Aksessuarlar va profillar') p.category = 'PVC Panels';
            return p;
        });

        // Filter published
        products = products.filter(p => p.websiteStatus !== 'hidden' && p.isPublished !== false);
        
        if (category && category !== 'all') {
            products = products.filter(p => p.category === category);
        }
        
        if (searchQuery) {
            const query = searchQuery.toLowerCase().trim();
            products = products.filter(p => {
                const name = p.name ? p.name.toLowerCase() : '';
                const model = p.model ? p.model.toLowerCase() : '';
                const desc = p.description ? p.description.toLowerCase() : '';
                return name.includes(query) || model.includes(query) || desc.includes(query);
            });
        }
        return products;
    },
    
    _readRawProducts() {
        const fallback = typeof productsData !== 'undefined' ? productsData : [];
        try {
            const raw = localStorage.getItem('bozor_products');
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : fallback;
        } catch (err) {
            console.warn('Katalog ma\'lumotlarini o\'qishda xatolik, standart ro\'yxat ishlatiladi:', err);
            return fallback;
        }
    },

    getFeaturedProducts(limit = 4) {
        let products = this._readRawProducts();
        products = products.filter(p => p.websiteStatus !== 'hidden' && p.isPublished !== false);
        // Assuming no explicit isFeatured flag in admin products yet, or if it exists:
        const featured = products.filter(p => p.isFeatured);
        if (featured.length > 0) return featured.slice(0, limit);
        return products.slice(0, limit);
    },
    
    getProductById(id) {
        const products = this._readRawProducts();
        return products.find(p => String(p.id) === String(id)) || null;
    },

    onCatalogChange(callback) {
        window.addEventListener('storage', (e) => {
            if (e.key === 'bozor_products') {
                callback();
            }
        });
    }
};
