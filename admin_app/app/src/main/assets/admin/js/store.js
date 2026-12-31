/**
 * BOZOR - Dekorativ va PVX Panellar Boshqaruv Tizimi
 * Store / Ma'lumotlar Boshqaruvi va LocalStorage
 */

const STORAGE_KEYS = {
    PRODUCTS: 'bozor_products',
    SALES: 'bozor_sales',
    CUSTOMERS: 'bozor_customers',
    SUPPLIERS: 'bozor_suppliers',
    EXPENSES: 'bozor_expenses',
    SETTINGS: 'bozor_settings',
    DEBTS: 'bozor_debts',
    DEBT_PAYMENTS: 'bozor_debt_payments',
    RETURNS: 'bozor_returns',
    CATEGORIES: 'bozor_categories',
    INITIALIZED: 'bozor_initialized_v1',
    RECEIPT_COUNTER: 'bozor_receipt_counter_v1',
    MIGRATION_VERSION: 'bozor_migration_v1',
    MIGRATION_V2: 'bozor_migration_v2',
    MIGRATION_M2: 'bozor_migration_m2_v1',
    PRODUCTS_BACKUP_PRE_M2: 'bozor_products_backup_pre_m2',
    MIGRATION_USER_CATEGORIES: 'bozor_migration_user_cats_v1',
    BACKUP_PRE_USER_CATEGORIES: 'bozor_backup_pre_user_cats_v1',
    ACTIVE_STORE_ID: 'bozor_active_store_id'
};

// Kategoriya ranglari palitrasi (hech qanday tayyor kategoriya mavjud emas — to'liq foydalanuvchi boshqaradi)
const CATEGORY_COLOR_PALETTE = ['#2563eb', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#ef4444', '#14b8a6', '#6366f1'];

// Faqat bir martalik migratsiyada mahsuloti yo'q eski avto-kategoriyalarni tozalash uchun
const LEGACY_SEEDED_CATEGORY_KEYS = new Set([
    'pvc panels',
    'pvc panellar',
    'pvx panellar',
    'dekorativ panellar',
    'dekorativ plast 25 sm',
    'dekorativ plast 30 sm',
    'dekorativ plast 40 sm',
    "qovurg'ali dekorativ plast"
]);

const SEED_DATA = {
    settings: {
        companyName: "BAZZAR",
        companyTagline: "Dekorativ plast va PVC panellari",
        phone: "+998 (91) 346-35-32",
        phoneSecondary: "",
        address: "Toshkent",
        currency: "so'm",
        currencyMode: "both", // 'uzs', 'usd', 'both'
        usdRate: 12850,
        autoUsdSync: true,
        usdRateType: "sell", // 'sell' (Sotilish ⤴️) | 'buy' (Olinish ⤵️)
        usdChannelUrl: "https://t.me/Namangan_Dollar_rasmiy",
        usdBuyRate: null,
        usdSellRate: null,
        usdPostTime: "",
        usdRateUpdatedAt: null,
        receiptFooter: "Xaridingiz uchun tashakkur!",
        taxRate: 0,
        sellerName: "Boshqaruvchi (Kassir)",
        themeMode: "system",
        textScale: 100,
        posBarcodeEnabled: true,
        showCartProfit: false,
        allowNegativeStock: false,
        showCostOnReceipt: false,
        receiptWidth: "80",
        showReceiptQr: false,
        autoPrintReceipt: false
    },

    suppliers: [],
    customers: [],
    products: [],
    expenses: [],
    sales: []
};

// Store Klasi
class StoreManager {
    constructor() {
        this._saleLock = false;
        this.init();
    }

    init() {
        // 1. Agar localStorage bo'sh bo'lsa va AndroidBridge mavjud bo'lsa, zaxiradan tiklaymiz
        if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
            if (window.AndroidBridge && window.AndroidBridge.getData) {
                try {
                    const initFlag = window.AndroidBridge.getData(STORAGE_KEYS.INITIALIZED);
                    if (initFlag === 'true') {
                        [
                            STORAGE_KEYS.PRODUCTS,
                            STORAGE_KEYS.SALES,
                            STORAGE_KEYS.CUSTOMERS,
                            STORAGE_KEYS.SUPPLIERS,
                            STORAGE_KEYS.EXPENSES,
                            STORAGE_KEYS.SETTINGS,
                            STORAGE_KEYS.DEBTS,
                            STORAGE_KEYS.DEBT_PAYMENTS,
                            STORAGE_KEYS.RETURNS,
                            STORAGE_KEYS.CATEGORIES,
                            STORAGE_KEYS.MIGRATION_USER_CATEGORIES,
                            STORAGE_KEYS.BACKUP_PRE_USER_CATEGORIES,
                            STORAGE_KEYS.ACTIVE_STORE_ID,
                            STORAGE_KEYS.RECEIPT_COUNTER
                        ].forEach(key => {
                            const val = window.AndroidBridge.getData(key);
                            if (val) localStorage.setItem(key, val);
                        });
                        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
                    }
                } catch (e) {
                    console.warn("AndroidBridge tiklashda ogohlantirish:", e);
                }
            }
        }

        // 1.5. Production boshlanishi uchun eski demo/test ma'lumotlarini bir martalik tozalash (sozlamalar va akkauntga tegmasdan)
        try {
            const CLEAN_KEY = 'bazzar_production_clean_v1';
            const alreadyCleaned = localStorage.getItem(CLEAN_KEY) === 'true' ||
                (window.AndroidBridge && window.AndroidBridge.getData && window.AndroidBridge.getData(CLEAN_KEY) === 'true');
            if (!alreadyCleaned) {
                [
                    STORAGE_KEYS.PRODUCTS,
                    STORAGE_KEYS.SALES,
                    STORAGE_KEYS.CUSTOMERS,
                    STORAGE_KEYS.SUPPLIERS,
                    STORAGE_KEYS.EXPENSES,
                    STORAGE_KEYS.DEBTS,
                    STORAGE_KEYS.DEBT_PAYMENTS,
                    STORAGE_KEYS.RETURNS
                ].forEach(k => {
                    localStorage.setItem(k, '[]');
                    this._persistToAndroidBridge(k, '[]');
                });
                localStorage.setItem(STORAGE_KEYS.RECEIPT_COUNTER, '0');
                this._persistToAndroidBridge(STORAGE_KEYS.RECEIPT_COUNTER, '0');
                localStorage.setItem(CLEAN_KEY, 'true');
                this._persistToAndroidBridge(CLEAN_KEY, 'true');
                localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
                this._persistToAndroidBridge(STORAGE_KEYS.INITIALIZED, 'true');
                if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
                    try { window.AndroidBridge.setReceiptCounter(0); } catch (e) {}
                }
            }
        } catch (e) {
            console.warn("Clean launch reset warning:", e);
        }

        // 2. Dastlabki ma'lumotlar bilan initsializatsiya
        if (!localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
            this.resetToSeedData();
        }

        // 3. Mavjud eski savdolarni yagona ketma-ketlikka o'tkazish (Avtomatik migratsiya)
        this.migrateExistingSales();

        // 4. Ikki valyuta, qarzlar va vozvratlarni xavfsiz migratsiya qilish (mavjud ma'lumotni buzmasdan)
        this.migrateV2();

        // 5. Eski mahsulotlarni zaxiralab, dona + m² o'lchamlariga xavfsiz o'tkazish
        this.migrateProductsM2();

        // 6. Kategoriyalarni zaxiralab, faqat foydalanuvchi kategoriyalari va mahsuloti bor kategoriyalarni saqlab qolish
        this.migrateUserCategoriesV1();

        // 7. Akkaunt ulanganda foydalanuvchi kategoriyalarini Supabase bilan sinxronlash
        this._initCloudCategorySync();
    }

    // Standart ma'lumotlarni qayta tiklash
    resetToSeedData() {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(SEED_DATA.products));
        localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(SEED_DATA.sales));
        localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(SEED_DATA.customers));
        localStorage.setItem(STORAGE_KEYS.SUPPLIERS, JSON.stringify(SEED_DATA.suppliers));
        localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(SEED_DATA.expenses));
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(SEED_DATA.settings));
        localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.DEBT_PAYMENTS, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.RETURNS, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify([]));
        localStorage.setItem(STORAGE_KEYS.RECEIPT_COUNTER, String(SEED_DATA.sales.length));
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');

        // Android Native Bridge ga ham zaxiralash
        [
            STORAGE_KEYS.PRODUCTS,
            STORAGE_KEYS.SALES,
            STORAGE_KEYS.CUSTOMERS,
            STORAGE_KEYS.SUPPLIERS,
            STORAGE_KEYS.EXPENSES,
            STORAGE_KEYS.SETTINGS,
            STORAGE_KEYS.DEBTS,
            STORAGE_KEYS.DEBT_PAYMENTS,
            STORAGE_KEYS.RETURNS,
            STORAGE_KEYS.CATEGORIES
        ].forEach(k => {
            this._persistToAndroidBridge(k, localStorage.getItem(k));
        });
        this._persistToAndroidBridge(STORAGE_KEYS.RECEIPT_COUNTER, String(SEED_DATA.sales.length));
        this._persistToAndroidBridge(STORAGE_KEYS.INITIALIZED, 'true');
    }

    // Helper metodlar
    _get(key) {
        try {
            let data = localStorage.getItem(key);
            if (!data && window.AndroidBridge && window.AndroidBridge.getData) {
                const bData = window.AndroidBridge.getData(key);
                if (bData) {
                    data = bData;
                    localStorage.setItem(key, data);
                }
            }
            if (!data || data === 'null' || data === 'undefined') {
                return [];
            }
            const parsed = JSON.parse(data);
            return parsed !== null && parsed !== undefined ? parsed : [];
        } catch (e) {
            console.error(`Error reading ${key} from localStorage:`, e);
            return [];
        }
    }

    _set(key, data) {
        try {
            const jsonStr = JSON.stringify(data);
            localStorage.setItem(key, jsonStr);
            this._persistToAndroidBridge(key, jsonStr);
            return true;
        } catch (e) {
            console.error(`Error saving ${key} to localStorage:`, e);
            return false;
        }
    }

    _getRaw(key) {
        try {
            let val = localStorage.getItem(key);
            if ((val === null || val === undefined) && window.AndroidBridge && window.AndroidBridge.getData) {
                val = window.AndroidBridge.getData(key);
                if (val !== null && val !== undefined) {
                    localStorage.setItem(key, String(val));
                }
            }
            return val;
        } catch (e) {
            return null;
        }
    }

    _setRaw(key, val) {
        try {
            const strVal = String(val);
            localStorage.setItem(key, strVal);
            this._persistToAndroidBridge(key, strVal);
            return true;
        } catch (e) {
            return false;
        }
    }

    _persistToAndroidBridge(key, stringValue) {
        try {
            if (window.AndroidBridge && window.AndroidBridge.saveData) {
                window.AndroidBridge.saveData(key, stringValue);
            }
        } catch (e) {
            console.warn("AndroidBridge saveData failed:", e);
        }
    }

    _formatReceiptNumber(sequence) {
        if (typeof Utils !== 'undefined' && typeof Utils.formatReceiptNumber === 'function') {
            return Utils.formatReceiptNumber(sequence);
        }
        if (!sequence && sequence !== 0) return 'CH-001';
        const num = Math.max(1, parseInt(sequence, 10) || 1);
        return num < 1000 ? `CH-${String(num).padStart(3, '0')}` : `CH-${num}`;
    }

    _generateId(prefix = 'ID') {
        if (typeof Utils !== 'undefined' && typeof Utils.generateId === 'function') {
            return Utils.generateId(prefix);
        }
        const random = Math.floor(1000 + Math.random() * 9000);
        const timestamp = Date.now().toString().slice(-4);
        return `${prefix}-${timestamp}${random}`;
    }

    _getTodayDate() {
        if (typeof Utils !== 'undefined' && typeof Utils.getTodayDate === 'function') {
            return Utils.getTodayDate();
        }
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    // ==========================================
    // CHEK KETMA-KETLIGI VA MIGRATSIYA
    // ==========================================
    getReceiptCounter() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getReceiptCounter === 'function') {
            try {
                const nativeCount = window.AndroidBridge.getReceiptCounter();
                if (nativeCount !== null && nativeCount !== undefined && !isNaN(nativeCount) && Number(nativeCount) > 0) {
                    return Number(nativeCount);
                }
            } catch (e) {}
        }
        let counter = parseInt(this._getRaw(STORAGE_KEYS.RECEIPT_COUNTER), 10);
        if (isNaN(counter) || counter < 0) {
            const sales = this.getSales();
            counter = sales.reduce((max, s) => Math.max(max, Number(s.receiptSequence) || 0), 0);
            this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(counter));
        }
        return counter;
    }

    async getNextReceiptSequence() {
        if (window.AndroidBridge && typeof window.AndroidBridge.getNextReceiptSequence === 'function') {
            try {
                const nativeSeq = window.AndroidBridge.getNextReceiptSequence();
                if (nativeSeq !== null && nativeSeq !== undefined && !isNaN(nativeSeq) && Number(nativeSeq) > 0) {
                    this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(nativeSeq));
                    return Number(nativeSeq);
                }
            } catch (e) {
                console.warn("AndroidBridge getNextReceiptSequence failed, falling back to local counter:", e);
            }
        }
        let counter = this.getReceiptCounter();
        counter += 1;
        this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(counter));
        if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
            try { window.AndroidBridge.setReceiptCounter(counter); } catch (e) {}
        }
        return counter;
    }

    // Mavjud savdolarni asl sanasi bo'yicha ketma-ket qayta tartiblash va migratsiya qilish
    migrateExistingSales() {
        try {
            let sales = this.getSales();
            if (!Array.isArray(sales) || sales.length === 0) {
                return { total: 0, migrated: 0, lastNumber: 'CH-000', nextNumber: 'CH-001' };
            }

            // Asl yaratilgan sanasi bo'yicha eng eskisidan eng yangisigacha tartiblaymiz (stabil tie-breaker: id)
            const sortedAscending = [...sales].sort((a, b) => {
                const timeA = new Date(a.date || a.createdAt || 0).getTime();
                const timeB = new Date(b.date || b.createdAt || 0).getTime();
                if (timeA !== timeB) return timeA - timeB;
                return String(a.id || '').localeCompare(String(b.id || ''));
            });

            let migratedCount = 0;
            let maxSeq = 0;

            sortedAscending.forEach((sale, index) => {
                const seq = index + 1;
                maxSeq = seq;
                if (!sale.receiptSequence || sale.receiptSequence !== seq || !sale.receiptNumber) {
                    migratedCount++;
                    if (!sale.legacyReceiptNumber) {
                        sale.legacyReceiptNumber = sale.receiptNumber || sale.id;
                    }
                    sale.receiptSequence = seq;
                    sale.receiptNumber = this._formatReceiptNumber(seq);
                }
            });

            // Doimiy counter ni yangilaymiz (hech qachon maxSeq dan kam bo'lmasin)
            let currentCounter = parseInt(this._getRaw(STORAGE_KEYS.RECEIPT_COUNTER), 10);
            const targetCounter = Math.max(isNaN(currentCounter) ? 0 : currentCounter, maxSeq);
            this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(targetCounter));
            if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
                try { window.AndroidBridge.setReceiptCounter(targetCounter); } catch (e) {}
            }

            // UI uchun eng yangi savdo birinchi ko'rinishi uchun teskari tartibda saqlaymiz
            const displaySorted = sortedAscending.sort((a, b) => {
                const timeA = new Date(a.date || a.createdAt || 0).getTime();
                const timeB = new Date(b.date || b.createdAt || 0).getTime();
                if (timeA !== timeB) return timeB - timeA;
                return (b.receiptSequence || 0) - (a.receiptSequence || 0);
            });

            this._set(STORAGE_KEYS.SALES, displaySorted);
            this._setRaw(STORAGE_KEYS.MIGRATION_VERSION, '1');

            const lastSeq = this.getReceiptCounter();
            const lastNumber = this._formatReceiptNumber(lastSeq);
            const nextNumber = this._formatReceiptNumber(lastSeq + 1);

            const report = {
                total: sortedAscending.length,
                migrated: migratedCount,
                lastSequence: lastSeq,
                lastNumber: lastNumber,
                nextNumber: nextNumber,
                timestamp: new Date().toISOString()
            };

            window._salesMigrationReport = report;
            return report;
        } catch (e) {
            console.error("Savdolarni migratsiya qilishda xatolik:", e);
            return null;
        }
    }

    // ==========================================
    // SOZLAMALAR VA VALYUTA KURSI (SETTINGS)
    // ==========================================
    getSettings() {
        try {
            const settings = this._get(STORAGE_KEYS.SETTINGS);
            if (settings && typeof settings === 'object' && !Array.isArray(settings) && Object.keys(settings).length > 0) {
                return { ...SEED_DATA.settings, ...settings };
            }
        } catch (e) {
            console.error("Error reading settings:", e);
        }
        return { ...SEED_DATA.settings };
    }

    getUsdRate() {
        const s = this.getSettings();
        const r = Number(s.usdRate);
        return Number.isFinite(r) && r > 0 ? r : 12850;
    }

    updateSettings(newSettings) {
        const current = this.getSettings();
        const updated = { ...current, ...newSettings };
        updated.usdRate = Math.max(1, Number(updated.usdRate) || 12850);
        if (!['uzs', 'usd', 'both'].includes(updated.currencyMode)) {
            updated.currencyMode = 'both';
        }
        this._set(STORAGE_KEYS.SETTINGS, updated);

        const rateChanged = Number(updated.usdRate) !== Number(current.usdRate);
        const metaChanged = Number(updated.usdBuyRate) !== Number(current.usdBuyRate) ||
            Number(updated.usdSellRate) !== Number(current.usdSellRate) ||
            (updated.usdPostTime || '') !== (current.usdPostTime || '');

        // Dollar kursi o'zgarganda USD narxli mahsulotlarning so'm ekvivalentini yangilash
        const rate = updated.usdRate;
        const products = this.getProducts();
        let touched = false;
        const syncedProducts = products.map(p => {
            if (p.priceCurrency === 'USD') {
                const buyUsd = Number(p.buyPriceUsd ?? p.buyPriceOrig ?? 0) || 0;
                const sellUsd = Number(p.sellPriceUsd ?? p.sellPriceOrig ?? 0) || 0;
                const newBuy = Math.round(buyUsd * rate);
                const newSell = Math.round(sellUsd * rate);
                if (rateChanged || p.buyPrice !== newBuy || p.sellPrice !== newSell || p.price !== newSell) {
                    touched = true;
                    return {
                        ...p,
                        buyPrice: newBuy,
                        sellPrice: newSell,
                        price: newSell
                    };
                }
            }
            return p;
        });
        if (touched) {
            this._set(STORAGE_KEYS.PRODUCTS, syncedProducts);
        }

        if ((rateChanged || metaChanged || touched) && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
                window.dispatchEvent(new CustomEvent('bazzar:rate-updated', {
                    detail: { usdRate: updated.usdRate, settings: updated }
                }));
            } catch (e) {}
        }
        return updated;
    }

    _decodeHtmlEntities(str) {
        return String(str || '')
            .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
            .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
            .replace(/&nbsp;/g, ' ');
    }

    _cleanRateNumber(raw) {
        if (!raw) return 0;
        const digits = String(raw).replace(/[^0-9]/g, '');
        const num = parseInt(digits, 10);
        return Number.isFinite(num) ? num : 0;
    }

    _parseTelegramCurrencyPost(rawInput, postDateIso = '') {
        let text = this._decodeHtmlEntities(
            String(rawInput || '')
                .replace(/<br\s*\/?>/gi, '\n')
                .replace(/<[^>]+>/g, '')
        );
        text = text
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
            .replace(/[*_~`]/g, '');

        const isCurrencyPost = /#валютакурси/i.test(text) ||
            /АҚШ\s*Доллари/i.test(text) ||
            (/Олиниши/i.test(text) && /Сотилиши/i.test(text));
        if (!isCurrencyPost) return null;

        const usdIdx = text.search(/АҚШ\s*Доллари/i);
        const usdSection = usdIdx >= 0 ? text.slice(usdIdx) : text;

        let buyRate = 0;
        let sellRate = 0;

        const buyEmojiMatch = usdSection.match(/⤵️[^\n\d]{0,25}(\d{2}[\s'’.,]?\d{3})/);
        const sellEmojiMatch = usdSection.match(/⤴️[^\n\d]{0,25}(\d{2}[\s'’.,]?\d{3})/);

        if (buyEmojiMatch) buyRate = this._cleanRateNumber(buyEmojiMatch[1]);
        if (sellEmojiMatch) sellRate = this._cleanRateNumber(sellEmojiMatch[1]);

        if (!buyRate) {
            const m = usdSection.match(/Олиниши[^\n]*?100\s*\$\s*=\s*([\d\s'’.,]+)/i);
            if (m) {
                const per100 = this._cleanRateNumber(m[1]);
                if (per100 >= 500000) buyRate = Math.round(per100 / 100);
            }
        }
        if (!sellRate) {
            const m = usdSection.match(/Сотилиши[^\n]*?100\s*\$\s*=\s*([\d\s'’.,]+)/i);
            if (m) {
                const per100 = this._cleanRateNumber(m[1]);
                if (per100 >= 500000) sellRate = Math.round(per100 / 100);
            }
        }

        if (buyRate < 5000 || buyRate > 50000) buyRate = 0;
        if (sellRate < 5000 || sellRate > 50000) sellRate = 0;

        if (!buyRate && !sellRate) return null;
        if (!sellRate) sellRate = buyRate;
        if (!buyRate) buyRate = sellRate;

        const timeMatch = text.match(/(\d{1,2}:\d{2}\s*,\s*\d{2}\/\d{2}\/\d{4})/);
        return {
            buyRate,
            sellRate,
            postTime: timeMatch ? timeMatch[1] : '',
            postDateIso: postDateIso || ''
        };
    }

    _extractRateFromTelegramText(payload) {
        const raw = String(payload || '');
        if (!raw) return null;

        if (raw.includes('class="tgme_widget_message_wrap')) {
            const blocks = raw.split(/class="tgme_widget_message_wrap/i);
            for (let i = blocks.length - 1; i >= 1; i--) {
                const block = blocks[i];
                const textMatch = block.match(/<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
                if (!textMatch) continue;
                const dateMatch = block.match(/<time[^>]*datetime="([^"]+)"/i);
                const parsed = this._parseTelegramCurrencyPost(textMatch[1], dateMatch ? dateMatch[1] : '');
                if (parsed) return parsed;
            }
            return null;
        }

        let chunks = raw.split(/(?=\[#валютакурси|#валютакурси)/i);
        if (chunks.length <= 1) {
            chunks = raw.split(/(?=АҚШ\s*Доллари)/i);
        }
        for (let i = chunks.length - 1; i >= 0; i--) {
            const parsed = this._parseTelegramCurrencyPost(chunks[i].slice(0, 1800), '');
            if (parsed) return parsed;
        }
        return null;
    }

    async _fetchWithTimeout(url, timeoutMs = 5000) {
        const hasAbort = typeof AbortController !== 'undefined';
        const ac = hasAbort ? new AbortController() : null;
        const timer = hasAbort ? setTimeout(() => { try { ac.abort(); } catch (e) {} }, timeoutMs) : null;
        try {
            const opts = { cache: 'no-store' };
            if (ac) opts.signal = ac.signal;
            return await fetch(url, opts);
        } finally {
            if (timer) clearTimeout(timer);
        }
    }

    async syncUsdRateFromChannel({ force = false, silent = true } = {}) {
        if (this._usdSyncInFlight && !force) {
            return this._usdSyncInFlight;
        }

        const run = async () => {
            try {
                const settings = this.getSettings();
                if (!force && settings.autoUsdSync === false) {
                    return null;
                }
                if (typeof fetch !== 'function') return null;

                const encodedTgUrl = encodeURIComponent('https://t.me/s/Namangan_Dollar_rasmiy');
                const ts = Date.now();
                const sources = [];

                if (typeof window === 'undefined' || window.location.protocol !== 'file:') {
                    sources.push({ kind: 'json-api', url: `/api/usd-rate?_=${ts}`, timeout: 2500 });
                }
                // Jina Reader — no query string, no custom headers (avoids CORS preflight)
                sources.push({ kind: 'raw-text', url: 'https://r.jina.ai/https://t.me/s/Namangan_Dollar_rasmiy', timeout: 6500 });
                sources.push({ kind: 'json-api', url: `https://bazzar-uz.vercel.app/api/usd-rate?_=${ts}`, timeout: 3500 });
                sources.push({ kind: 'json-api', url: `https://bazzar-admin-pwa.vercel.app/api/usd-rate?_=${ts}`, timeout: 3500 });
                sources.push({ kind: 'raw-text', url: `https://api.allorigins.win/raw?url=${encodedTgUrl}&_=${ts}`, timeout: 7500 });
                sources.push({ kind: 'allorigins-get', url: `https://api.allorigins.win/get?url=${encodedTgUrl}&_=${ts}`, timeout: 7500 });

                let data = null;
                for (const src of sources) {
                    try {
                        const resp = await this._fetchWithTimeout(src.url, src.timeout);
                        if (!resp || !resp.ok) continue;

                        if (src.kind === 'json-api') {
                            const json = await resp.json();
                            if (json && json.ok && (json.sellRate || json.buyRate)) {
                                data = {
                                    buyRate: Number(json.buyRate) || Number(json.sellRate),
                                    sellRate: Number(json.sellRate) || Number(json.buyRate),
                                    postTime: json.postTime || ''
                                };
                                break;
                            }
                        } else if (src.kind === 'raw-text') {
                            const text = await resp.text();
                            const parsed = this._extractRateFromTelegramText(text);
                            if (parsed && (parsed.sellRate || parsed.buyRate)) {
                                data = parsed;
                                break;
                            }
                        } else if (src.kind === 'allorigins-get') {
                            const json = await resp.json();
                            const parsed = this._extractRateFromTelegramText(json && json.contents);
                            if (parsed && (parsed.sellRate || parsed.buyRate)) {
                                data = parsed;
                                break;
                            }
                        }
                    } catch (e) {}
                }

                if (!data) {
                    return null;
                }

                const rateType = (settings.usdRateType || 'sell') === 'buy' ? 'buy' : 'sell';
                const chosenRate = rateType === 'buy'
                    ? (Number(data.buyRate) || Number(data.sellRate))
                    : (Number(data.sellRate) || Number(data.buyRate));

                if (!chosenRate || chosenRate < 5000) return null;

                const prevRate = Number(settings.usdRate) || 0;
                const changed = prevRate !== chosenRate;
                const metaChanged = Number(settings.usdBuyRate) !== Number(data.buyRate) ||
                    Number(settings.usdSellRate) !== Number(data.sellRate) ||
                    (settings.usdPostTime || '') !== (data.postTime || '');

                this.updateSettings({
                    usdRate: chosenRate,
                    usdBuyRate: Number(data.buyRate) || chosenRate,
                    usdSellRate: Number(data.sellRate) || chosenRate,
                    usdPostTime: data.postTime || '',
                    usdRateUpdatedAt: new Date().toISOString()
                });

                // Ochiq bo'limlarni avtomatik yangilash
                if (typeof window !== 'undefined') {
                    const view = window.App ? window.App.currentView : '';
                    if (view === 'settings' && window.SettingsModule) {
                        if (typeof SettingsModule.refreshUsdDomFromStore === 'function') {
                            SettingsModule.refreshUsdDomFromStore();
                        } else if (changed || metaChanged) {
                            SettingsModule.render();
                        }
                    } else if (changed) {
                        if (view === 'products' && window.ProductsModule) ProductsModule.render();
                        else if (view === 'pos' && window.POSModule) POSModule.render();
                        else if (view === 'sales' && window.SalesModule) SalesModule.render();
                        else if (view === 'debts' && window.DebtsModule) DebtsModule.render();
                        else if (view === 'returns' && window.ReturnsModule) ReturnsModule.render();
                        else if (view === 'expenses' && window.ExpensesModule) ExpensesModule.render();
                        else if (view === 'reports' && window.ReportsModule) ReportsModule.render();
                        else if (view === 'customers' && window.CustomersModule) CustomersModule.render();
                    }

                    if (changed && typeof Utils !== 'undefined') {
                        Utils.showToast(`Dollar kursi yangilandi: 1 $ = ${Utils.formatMoney(chosenRate)}`, "info");
                    } else if (!silent && typeof Utils !== 'undefined') {
                        Utils.showToast(`Kurs yangilandi: 1 $ = ${Utils.formatMoney(chosenRate)}`, "success");
                    }
                }

                return {
                    changed,
                    rate: chosenRate,
                    buyRate: data.buyRate,
                    sellRate: data.sellRate,
                    postTime: data.postTime
                };
            } catch (err) {
                console.warn("syncUsdRateFromChannel error:", err);
                return null;
            }
        };

        const promise = run().finally(() => {
            if (this._usdSyncInFlight === promise) {
                this._usdSyncInFlight = null;
            }
        });
        this._usdSyncInFlight = promise;
        return promise;
    }

    // ==========================================
    // MAHSULOTLAR (PRODUCTS & INVENTORY)
    // ==========================================
    getProductPrices(product, customRate = null) {
        const rate = Number(customRate) > 0 ? Number(customRate) : this.getUsdRate();
        if (!product) {
            return { currency: 'UZS', buyUzs: 0, buyUsd: 0, sellUzs: 0, sellUsd: 0, profitUzs: 0, profitUsd: 0 };
        }
        const cur = (product.priceCurrency || 'UZS').toUpperCase();
        let buyUzs, buyUsd, sellUzs, sellUsd;
        if (cur === 'USD') {
            buyUsd = Number(product.buyPriceUsd ?? 0) || Math.round(((Number(product.buyPrice) || 0) / rate) * 100) / 100;
            sellUsd = Number(product.sellPriceUsd ?? 0) || Math.round(((Number(product.sellPrice) || 0) / rate) * 100) / 100;
            buyUzs = Math.round(buyUsd * rate);
            sellUzs = Math.round(sellUsd * rate);
        } else {
            buyUzs = Number(product.buyPrice) || 0;
            sellUzs = Number(product.sellPrice) || 0;
            buyUsd = Math.round((buyUzs / rate) * 100) / 100;
            sellUsd = Math.round((sellUzs / rate) * 100) / 100;
        }
        return {
            currency: cur,
            buyUzs,
            buyUsd,
            sellUzs,
            sellUsd,
            profitUzs: sellUzs - buyUzs,
            profitUsd: Math.round((sellUsd - buyUsd) * 100) / 100
        };
    }

    getProducts() {
        const products = this._get(STORAGE_KEYS.PRODUCTS);
        return Array.isArray(products) ? products : [];
    }

    getProductById(id) {
        return this.getProducts().find(p => p.id === id) || null;
    }

    _normalizeProductPrices(productData, fallbackProduct = null) {
        const rate = this.getUsdRate();
        const cur = (productData.priceCurrency || fallbackProduct?.priceCurrency || 'UZS').toUpperCase();
        if (cur === 'USD') {
            const buyUsd = productData.buyPriceUsd !== undefined
                ? Number(productData.buyPriceUsd) || 0
                : (productData.buyPrice !== undefined ? Number(productData.buyPrice) || 0 : Number(fallbackProduct?.buyPriceUsd || 0));
            const sellUsd = productData.sellPriceUsd !== undefined
                ? Number(productData.sellPriceUsd) || 0
                : (productData.sellPrice !== undefined ? Number(productData.sellPrice) || 0 : Number(fallbackProduct?.sellPriceUsd || 0));
            return {
                priceCurrency: 'USD',
                buyPriceUsd: buyUsd,
                sellPriceUsd: sellUsd,
                buyPrice: Math.round(buyUsd * rate),
                sellPrice: Math.round(sellUsd * rate),
                price: Math.round(sellUsd * rate)
            };
        }
        const buyUzs = productData.buyPrice !== undefined ? Number(productData.buyPrice) || 0 : (fallbackProduct?.buyPrice || 0);
        const sellUzs = productData.sellPrice !== undefined ? Number(productData.sellPrice) || 0 : (fallbackProduct?.sellPrice || 0);
        return {
            priceCurrency: 'UZS',
            buyPriceUsd: Math.round((buyUzs / rate) * 100) / 100,
            sellPriceUsd: Math.round((sellUzs / rate) * 100) / 100,
            buyPrice: Math.round(buyUzs),
            sellPrice: Math.round(sellUzs),
            price: Math.round(sellUzs)
        };
    }

    addProduct(productData) {
        const products = this.getProducts();
        const normPrices = this._normalizeProductPrices(productData);
        const lengthM = typeof Utils !== 'undefined' ? Utils.parseDecimal(productData.lengthM) : (Number(productData.lengthM) || 0);
        const widthCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(productData.widthCm) : (Number(productData.widthCm) || 0);
        const thicknessCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(productData.thicknessCm) : (Number(productData.thicknessCm) || 0);
        const pieceM2 = (lengthM > 0 && widthCm > 0)
            ? (typeof Utils !== 'undefined' ? Utils.calcPieceM2(lengthM, widthCm) : Math.round(((lengthM * widthCm) / 100) * 1e6) / 1e6)
            : (Number(productData.pieceM2) || 0);
        const formattedSize = (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined')
            ? Utils.formatDimensionsLabel(lengthM, widthCm, thicknessCm)
            : (productData.size || '');
        const priceUnit = (productData.priceUnit || productData.unit) === 'm²' ? 'm²' : 'dona';
        const newProduct = {
            id: productData.id || this._generateId('PNL'),
            name: productData.name || '',
            category: (() => {
                const rawCat = this.normalizeCategoryName(productData.category);
                if (!rawCat) return '';
                const existingCat = this.findCategoryByName(rawCat);
                if (existingCat) return existingCat.name;
                const created = this.addCategory(rawCat);
                return created ? created.name : rawCat;
            })(),
            model: productData.model || '',
            barcode: productData.barcode || '',
            color: productData.color || '',
            lengthM: lengthM > 0 ? lengthM : null,
            widthCm: widthCm > 0 ? widthCm : null,
            thicknessCm: thicknessCm > 0 ? thicknessCm : null,
            pieceM2,
            size: formattedSize,
            dimensions: formattedSize,
            unit: priceUnit,
            priceUnit,
            ...normPrices,
            stock: Math.max(0, Math.round(Number(productData.stock) || 0)),
            minStock: Math.max(0, Math.round(Number(productData.minStock) || 5)),
            isPublished: productData.isPublished !== undefined ? productData.isPublished : true,
            isArchived: !!productData.isArchived,
            isFeatured: !!productData.isFeatured,
            badge: productData.badge || '',
            supplierId: productData.supplierId || '',
            supplierName: productData.supplierName || '',
            image: productData.image || 'default-panel',
            description: productData.description || '',
            createdAt: new Date().toISOString()
        };
        products.unshift(newProduct);
        this._set(STORAGE_KEYS.PRODUCTS, products);
        return newProduct;
    }

    updateProduct(id, updates) {
        const products = this.getProducts();
        const index = products.findIndex(p => p.id === id);
        if (index === -1) return null;

        const existing = products[index];
        const hasPriceUpdate = updates.priceCurrency !== undefined || updates.buyPrice !== undefined ||
            updates.sellPrice !== undefined || updates.buyPriceUsd !== undefined || updates.sellPriceUsd !== undefined;
        const normPrices = hasPriceUpdate ? this._normalizeProductPrices(updates, existing) : {};

        const hasDimUpdate = updates.lengthM !== undefined || updates.widthCm !== undefined || updates.thicknessCm !== undefined;
        let dimPatch = {};
        if (hasDimUpdate) {
            const lengthM = typeof Utils !== 'undefined' ? Utils.parseDecimal(updates.lengthM !== undefined ? updates.lengthM : existing.lengthM) : (Number(updates.lengthM ?? existing.lengthM) || 0);
            const widthCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(updates.widthCm !== undefined ? updates.widthCm : existing.widthCm) : (Number(updates.widthCm ?? existing.widthCm) || 0);
            const thicknessCm = typeof Utils !== 'undefined' ? Utils.parseDecimal(updates.thicknessCm !== undefined ? updates.thicknessCm : existing.thicknessCm) : (Number(updates.thicknessCm ?? existing.thicknessCm) || 0);
            const pieceM2 = (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined') ? Utils.calcPieceM2(lengthM, widthCm) : 0;
            const formattedSize = (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined') ? Utils.formatDimensionsLabel(lengthM, widthCm, thicknessCm) : (updates.size || existing.size || '');
            dimPatch = {
                lengthM: lengthM > 0 ? lengthM : null,
                widthCm: widthCm > 0 ? widthCm : null,
                thicknessCm: thicknessCm > 0 ? thicknessCm : null,
                pieceM2,
                size: formattedSize,
                dimensions: formattedSize
            };
        }

        const nextPriceUnit = (updates.priceUnit || updates.unit)
            ? ((updates.priceUnit || updates.unit) === 'm²' ? 'm²' : 'dona')
            : (existing.priceUnit || existing.unit || 'dona');

        if (updates.category !== undefined) {
            const rawCat = this.normalizeCategoryName(updates.category);
            if (!rawCat) {
                updates = { ...updates, category: '' };
            } else {
                const existingCat = this.findCategoryByName(rawCat);
                if (existingCat) {
                    updates = { ...updates, category: existingCat.name };
                } else {
                    const created = this.addCategory(rawCat);
                    updates = { ...updates, category: created ? created.name : rawCat };
                }
            }
        }

        products[index] = {
            ...existing,
            ...updates,
            ...normPrices,
            ...dimPatch,
            unit: nextPriceUnit,
            priceUnit: nextPriceUnit,
            stock: updates.stock !== undefined ? Math.max(0, Math.round(Number(updates.stock) || 0)) : Math.max(0, Math.round(Number(existing.stock) || 0)),
            minStock: updates.minStock !== undefined ? Math.max(0, Math.round(Number(updates.minStock) || 0)) : existing.minStock,
            updatedAt: new Date().toISOString()
        };

        this._set(STORAGE_KEYS.PRODUCTS, products);
        return products[index];
    }

    migrateProductsM2() {
        try {
            if (this._getRaw(STORAGE_KEYS.MIGRATION_M2) === '1') return null;
            const products = this._get(STORAGE_KEYS.PRODUCTS);
            if (!Array.isArray(products) || products.length === 0) return null;

            // O'zgartirishdan oldin avtomatik zaxira nusxa saqlash
            if (!localStorage.getItem(STORAGE_KEYS.PRODUCTS_BACKUP_PRE_M2)) {
                localStorage.setItem(STORAGE_KEYS.PRODUCTS_BACKUP_PRE_M2, JSON.stringify({
                    backedUpAt: new Date().toISOString(),
                    products
                }));
            }

            const unparsed = [];
            const migrated = products.map(p => {
                if (!p) return p;
                // Eski miqdor HAR DOIM dona (butun son) — bo'linmaydi va ko'paytirilmaydi!
                const safeStock = Math.max(0, Math.round(Number(p.stock) || 0));
                const priceUnit = (p.priceUnit || p.unit) === 'm²' ? 'm²' : 'dona';

                let lengthM = p.lengthM || null;
                let widthCm = p.widthCm || null;
                let thicknessCm = p.thicknessCm || null;
                let pieceM2 = Number(p.pieceM2) || 0;

                if (!(lengthM > 0 && widthCm > 0) && typeof Utils !== 'undefined' && typeof Utils.parseLegacySizeText === 'function') {
                    const parsed = Utils.parseLegacySizeText(p.size || p.dimensions || '');
                    if (parsed) {
                        lengthM = parsed.lengthM;
                        widthCm = parsed.widthCm;
                        thicknessCm = parsed.thicknessCm > 0 ? parsed.thicknessCm : null;
                        pieceM2 = Utils.calcPieceM2(lengthM, widthCm);
                    } else {
                        unparsed.push({ id: p.id, name: p.name, size: p.size || p.dimensions || '' });
                    }
                } else if (lengthM > 0 && widthCm > 0 && typeof Utils !== 'undefined') {
                    pieceM2 = Utils.calcPieceM2(lengthM, widthCm);
                }

                return {
                    ...p,
                    stock: safeStock,
                    unit: priceUnit,
                    priceUnit,
                    lengthM,
                    widthCm,
                    thicknessCm,
                    pieceM2
                };
            });

            this._set(STORAGE_KEYS.PRODUCTS, migrated);
            this._setRaw(STORAGE_KEYS.MIGRATION_M2, '1');
            if (typeof window !== 'undefined') {
                window._unparsedLegacyProducts = unparsed;
            }
            return { total: migrated.length, unparsed };
        } catch (e) {
            console.warn('migrateProductsM2 error:', e);
            return null;
        }
    }

    deleteProduct(id) {
        let products = this.getProducts();
        products = products.filter(p => p.id !== id);
        this._set(STORAGE_KEYS.PRODUCTS, products);
        return true;
    }

    // Ombordagi qoldiqni tezkor o'zgartirish (Kirim / Chiqim)
    adjustStock(id, quantityDelta, reason = '') {
        const product = this.getProductById(id);
        if (!product) return null;

        const delta = Number(quantityDelta) || 0;
        const newStock = Math.max(0, Math.round(Number(product.stock) || 0) + delta);
        const entry = {
            id: this._generateId('STK'),
            date: new Date().toISOString(),
            type: delta >= 0 ? 'in' : 'out',
            delta,
            stockAfter: newStock,
            reason: reason || (delta >= 0 ? 'Kirim' : 'Chiqim')
        };
        const prevHistory = Array.isArray(product.stockHistory) ? product.stockHistory : [];
        return this.updateProduct(id, {
            stock: newStock,
            stockHistory: [entry, ...prevHistory].slice(0, 100)
        });
    }

    // Kam qolgan tovarlarni olish
    getLowStockProducts() {
        return this.getProducts().filter(p => !p.isArchived && p.stock <= p.minStock);
    }

    // ==========================================
    // KATEGORIYALAR (TO'LIQ FOYDALANUVCHI BOSHQARADIGAN YAGONA MANBA)
    // ==========================================
    normalizeCategoryName(name) {
        return String(name || '').trim().replace(/\s+/g, ' ');
    }

    normalizeCategoryKey(name) {
        return this.normalizeCategoryName(name)
            .replace(/[‘’ʼ`´]/g, "'")
            .toLowerCase();
    }

    isSameCategory(a, b) {
        const ka = this.normalizeCategoryKey(a);
        const kb = this.normalizeCategoryKey(b);
        return Boolean(ka && kb && ka === kb);
    }

    getNextCategoryColor() {
        const cats = this.getCategories();
        const used = new Set(cats.map(c => String(c.color || '').toLowerCase()));
        const unused = CATEGORY_COLOR_PALETTE.find(col => !used.has(col.toLowerCase()));
        return unused || CATEGORY_COLOR_PALETTE[cats.length % CATEGORY_COLOR_PALETTE.length];
    }

    migrateUserCategoriesV1() {
        try {
            if (this._getRaw(STORAGE_KEYS.MIGRATION_USER_CATEGORIES) === '1') return null;

            const rawCatsStr = this._getRaw(STORAGE_KEYS.CATEGORIES);
            const rawProdsStr = this._getRaw(STORAGE_KEYS.PRODUCTS);

            // O'zgartirishdan oldin ma'lumotlarning to'liq zaxira nusxasini saqlash
            if (!this._getRaw(STORAGE_KEYS.BACKUP_PRE_USER_CATEGORIES)) {
                const backupPayload = JSON.stringify({
                    backedUpAt: new Date().toISOString(),
                    categoriesRaw: rawCatsStr || '[]',
                    productsRaw: rawProdsStr || '[]'
                });
                this._setRaw(STORAGE_KEYS.BACKUP_PRE_USER_CATEGORIES, backupPayload);
            }

            const products = this.getProducts();
            const stored = this._get(STORAGE_KEYS.CATEGORIES);

            // Hozir mahsuloti bor barcha kategoriyalarni aniqlash
            const usedKeys = new Set();
            products.forEach(p => {
                if (!p) return;
                const clean = this.normalizeCategoryName(p.category);
                if (clean) {
                    usedKeys.add(this.normalizeCategoryKey(clean));
                }
            });

            const finalMap = new Map();

            // 1. Oldin saqlangan kategoriyalardan: foydalanuvchi o'zi yaratganlarini VA mahsuloti borlarini olib qolamiz
            if (Array.isArray(stored)) {
                stored.forEach((c, idx) => {
                    const name = this.normalizeCategoryName(typeof c === 'string' ? c : (c && c.name));
                    if (!name) return;
                    const key = this.normalizeCategoryKey(name);
                    if (finalMap.has(key)) return;
                    const isLegacyDefault = LEGACY_SEEDED_CATEGORY_KEYS.has(key);
                    if (!isLegacyDefault || usedKeys.has(key)) {
                        const color = (typeof c === 'object' && c && c.color)
                            ? c.color
                            : CATEGORY_COLOR_PALETTE[idx % CATEGORY_COLOR_PALETTE.length];
                        finalMap.set(key, { name, color });
                    }
                });
            }

            // 2. Mahsulotlarda ishlatilgan har qanday kategoriya yo'qolib qolmasligini kafolatlash
            let productsTouched = false;
            products.forEach(p => {
                if (!p) return;
                const clean = this.normalizeCategoryName(p.category);
                if (!clean) {
                    if (p.category !== '') {
                        p.category = '';
                        productsTouched = true;
                    }
                    return;
                }
                const key = this.normalizeCategoryKey(clean);
                if (!finalMap.has(key)) {
                    finalMap.set(key, {
                        name: clean,
                        color: CATEGORY_COLOR_PALETTE[finalMap.size % CATEGORY_COLOR_PALETTE.length]
                    });
                }
                const canonical = finalMap.get(key).name;
                if (p.category !== canonical) {
                    p.category = canonical;
                    productsTouched = true;
                }
            });

            if (productsTouched) {
                this._set(STORAGE_KEYS.PRODUCTS, products);
            }

            const finalCategories = Array.from(finalMap.values());
            this._set(STORAGE_KEYS.CATEGORIES, finalCategories);
            this._setRaw(STORAGE_KEYS.MIGRATION_USER_CATEGORIES, '1');
            return finalCategories;
        } catch (err) {
            console.warn('migrateUserCategoriesV1 warning:', err);
            return null;
        }
    }

    getCategories() {
        const stored = this._get(STORAGE_KEYS.CATEGORIES);
        if (!Array.isArray(stored) || stored.length === 0) {
            return [];
        }
        const map = new Map();
        stored.forEach((c, idx) => {
            const name = this.normalizeCategoryName(typeof c === 'string' ? c : (c && c.name));
            if (!name) return;
            const key = this.normalizeCategoryKey(name);
            if (map.has(key)) return;
            const color = (typeof c === 'object' && c && c.color)
                ? c.color
                : CATEGORY_COLOR_PALETTE[idx % CATEGORY_COLOR_PALETTE.length];
            map.set(key, { name, color });
        });
        return Array.from(map.values());
    }

    findCategoryByName(name) {
        const key = this.normalizeCategoryKey(name);
        if (!key) return null;
        return this.getCategories().find(c => this.normalizeCategoryKey(c.name) === key) || null;
    }

    validateCategoryName(rawName, excludeOldName = null) {
        const cleanName = this.normalizeCategoryName(rawName);
        if (!cleanName) {
            return {
                valid: false,
                reason: 'empty',
                message: "Kategoriya nomini kiriting!"
            };
        }
        const key = this.normalizeCategoryKey(cleanName);
        if (key === 'kategoriyasiz') {
            return {
                valid: false,
                reason: 'reserved',
                message: '"Kategoriyasiz" tizim holati hisoblanadi — boshqa nom kiriting!'
            };
        }
        const excludeKey = excludeOldName ? this.normalizeCategoryKey(excludeOldName) : null;
        const conflict = this.getCategories().find(c => {
            const ck = this.normalizeCategoryKey(c.name);
            return ck === key && ck !== excludeKey;
        });
        if (conflict) {
            return {
                valid: false,
                reason: 'duplicate',
                existing: conflict,
                message: `"${conflict.name}" nomli kategoriya allaqachon mavjud!`
            };
        }
        return { valid: true, cleanName, key };
    }

    _emitCategoriesUpdated(categories) {
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            try {
                window.dispatchEvent(new CustomEvent('bazzar:categories-updated', {
                    detail: { categories }
                }));
            } catch (e) {}
        }
    }

    saveCategories(list, { skipCloudPush = false } = {}) {
        const map = new Map();
        (Array.isArray(list) ? list : []).forEach((c, idx) => {
            const name = this.normalizeCategoryName(typeof c === 'string' ? c : (c && c.name));
            if (!name) return;
            const key = this.normalizeCategoryKey(name);
            if (map.has(key)) return;
            const color = (typeof c === 'object' && c && c.color)
                ? c.color
                : CATEGORY_COLOR_PALETTE[idx % CATEGORY_COLOR_PALETTE.length];
            map.set(key, { name, color });
        });
        const clean = Array.from(map.values());
        this._set(STORAGE_KEYS.CATEGORIES, clean);

        const activeStoreId = this._getActiveAuthStoreId();
        if (activeStoreId) {
            this._set(`bozor_categories_store_${activeStoreId}`, clean);
            if (!skipCloudPush) {
                this._setRaw(`bozor_categories_dirty_${activeStoreId}`, '1');
                this._pushCategoriesToCloud(activeStoreId, clean);
            }
        }

        this._emitCategoriesUpdated(clean);
        return clean;
    }

    addCategory(name, color = null) {
        const check = this.validateCategoryName(name);
        if (!check.valid) return null;
        const cats = this.getCategories();
        const chosenColor = color || this.getNextCategoryColor();
        const entry = { name: check.cleanName, color: chosenColor };
        cats.push(entry);
        this.saveCategories(cats);
        return entry;
    }
    renameCategory(oldName, newName, newColor = null) {
        if (!this.normalizeCategoryName(oldName)) {
            return { ok: false, reason: 'invalid_old', message: "Eski kategoriya topilmadi!" };
        }
        const check = this.validateCategoryName(newName, oldName);
        if (!check.valid) {
            return { ok: false, reason: check.reason, message: check.message };
        }

        const cats = this.getCategories();
        const target = cats.find(c => this.isSameCategory(c.name, oldName));
        if (!target) {
            return { ok: false, reason: 'not_found', message: "Kategoriya topilmadi!" };
        }

        const prevCanonical = target.name;
        target.name = check.cleanName;
        if (newColor) target.color = newColor;
        this.saveCategories(cats);

        // Barcha bog'langan mahsulotlarda ham kategoriya nomini yangilash
        const products = this.getProducts();
        let updatedProductsCount = 0;
        products.forEach(p => {
            if (p && this.isSameCategory(p.category, prevCanonical)) {
                p.category = check.cleanName;
                updatedProductsCount++;
            }
        });
        if (updatedProductsCount > 0) {
            this._set(STORAGE_KEYS.PRODUCTS, products);
        }

        // Savdolar va vozvratlardagi keshlangan kategoriya nomini ham yangilash (Tahlil uchun)
        const sales = this.getSales();
        let salesTouched = false;
        sales.forEach(s => {
            (s && Array.isArray(s.items) ? s.items : []).forEach(it => {
                if (it && this.isSameCategory(it.category, prevCanonical)) {
                    it.category = check.cleanName;
                    salesTouched = true;
                }
            });
        });
        if (salesTouched) this._set(STORAGE_KEYS.SALES, sales);

        const returns = this.getReturns();
        let returnsTouched = false;
        returns.forEach(r => {
            (r && Array.isArray(r.items) ? r.items : []).forEach(it => {
                if (it && this.isSameCategory(it.category, prevCanonical)) {
                    it.category = check.cleanName;
                    returnsTouched = true;
                }
            });
        });
        if (returnsTouched) this._set(STORAGE_KEYS.RETURNS, returns);

        return {
            ok: true,
            oldName: prevCanonical,
            newName: check.cleanName,
            updatedProductsCount
        };
    }

    deleteCategory(name, options = {}) {
        const cleanTarget = this.normalizeCategoryName(name);
        if (!cleanTarget) return { ok: false, message: "Kategoriya tanlanmagan!" };

        const action = options.action === 'move' ? 'move' : 'uncategorize';
        let moveDestName = '';

        const products = this.getProducts();
        const affected = products.filter(p => p && this.isSameCategory(p.category, cleanTarget));

        if (affected.length > 0) {
            if (action === 'move') {
                const destCat = this.findCategoryByName(options.targetCategory);
                if (!destCat || this.isSameCategory(destCat.name, cleanTarget)) {
                    return { ok: false, message: "Ko'chirish uchun boshqa kategoriyani tanlang!" };
                }
                moveDestName = destCat.name;
            }

            // Mahsulotlar HECH QACHON o'chmaydi — boshqa kategoriyaga ko'chiriladi yoki "Kategoriyasiz" ('') qoldiriladi
            products.forEach(p => {
                if (p && this.isSameCategory(p.category, cleanTarget)) {
                    p.category = action === 'move' ? moveDestName : '';
                }
            });
            this._set(STORAGE_KEYS.PRODUCTS, products);
        }

        const remainingCats = this.getCategories().filter(c => !this.isSameCategory(c.name, cleanTarget));
        this.saveCategories(remainingCats);

        return {
            ok: true,
            affectedCount: affected.length,
            action,
            targetCategory: moveDestName
        };
    }

    getCategoryColor(name) {
        if (!name) return '#94a3b8';
        const found = this.findCategoryByName(name);
        return found ? found.color : '#64748b';
    }

    _getActiveAuthStoreId() {
        try {
            if (typeof window !== 'undefined' && window.Auth && typeof window.Auth.isAuthenticated === 'function' && window.Auth.isAuthenticated()) {
                return window.Auth.getStoreId() || null;
            }
        } catch (e) {}
        return null;
    }

    _getSupabaseClient() {
        try {
            if (typeof window !== 'undefined' && window.BazzarSupabase && typeof window.BazzarSupabase.getClient === 'function') {
                return window.BazzarSupabase.getClient();
            }
        } catch (e) {}
        return null;
    }

    _initCloudCategorySync() {
        if (typeof window === 'undefined') return;
        window.addEventListener('bazzar:auth-ready', () => {
            const storeId = this._getActiveAuthStoreId();
            if (storeId) {
                this.syncCategoriesWithCloud(storeId);
            }
        });
    }

    async _pushCategoriesToCloud(storeId, categoriesList = null) {
        const sb = this._getSupabaseClient();
        if (!sb || !storeId) return false;
        const list = Array.isArray(categoriesList) ? categoriesList : this.getCategories();

        try {
            const { data: existingRows, error: selErr } = await sb
                .from('categories')
                .select('id, name')
                .eq('store_id', storeId);
            if (selErr) throw selErr;

            const wantedNames = new Set(list.map(c => c.name));
            const toDeleteIds = (existingRows || [])
                .filter(row => !wantedNames.has(row.name))
                .map(row => row.id);

            if (toDeleteIds.length > 0) {
                const { error: delErr } = await sb
                    .from('categories')
                    .delete()
                    .in('id', toDeleteIds);
                if (delErr) throw delErr;
            }

            if (list.length > 0) {
                const payload = list.map((c, idx) => ({
                    store_id: storeId,
                    name: c.name,
                    color: c.color || '#2563eb',
                    sort_order: idx + 1
                }));
                const { error: upErr } = await sb
                    .from('categories')
                    .upsert(payload, { onConflict: 'store_id,name' });
                if (upErr) throw upErr;
            }

            this._setRaw(`bozor_categories_dirty_${storeId}`, '0');
            this._setRaw(`bozor_categories_synced_${storeId}`, '1');
            return true;
        } catch (err) {
            console.warn('Cloud categories push warning:', err);
            return false;
        }
    }

    async syncCategoriesWithCloud(storeId) {
        if (!storeId) return;
        const prevStoreId = this._getRaw(STORAGE_KEYS.ACTIVE_STORE_ID);
        const isStoreSwitch = Boolean(prevStoreId && prevStoreId !== storeId);
        const isBrandNewStore = Boolean(typeof window !== 'undefined' && window.Auth && window.Auth.createdStoreName);
        this._setRaw(STORAGE_KEYS.ACTIVE_STORE_ID, storeId);

        if (isStoreSwitch || isBrandNewStore) {
            const scopedRaw = this._getRaw(`bozor_categories_store_${storeId}`);
            let scopedCats = [];
            if (scopedRaw && !isBrandNewStore) {
                try {
                    const parsed = JSON.parse(scopedRaw);
                    if (Array.isArray(parsed)) scopedCats = parsed;
                } catch (e) {}
            }
            this.saveCategories(scopedCats, { skipCloudPush: true });
            this._refreshCategoryViews();
        }

        const sb = this._getSupabaseClient();
        if (!sb) return;

        const isDirty = this._getRaw(`bozor_categories_dirty_${storeId}`) === '1';
        if (isDirty) {
            await this._pushCategoriesToCloud(storeId);
            return;
        }

        try {
            const { data: cloudRows, error } = await sb
                .from('categories')
                .select('name, color, sort_order')
                .eq('store_id', storeId)
                .order('sort_order', { ascending: true })
                .order('created_at', { ascending: true });
            if (error) throw error;

            const cloudCats = (cloudRows || []).map((r, idx) => ({
                name: this.normalizeCategoryName(r.name),
                color: r.color || CATEGORY_COLOR_PALETTE[idx % CATEGORY_COLOR_PALETTE.length]
            })).filter(c => c.name);

            const alreadySynced = this._getRaw(`bozor_categories_synced_${storeId}`) === '1';

            if (!alreadySynced && !isStoreSwitch && !isBrandNewStore) {
                const mergedMap = new Map();
                cloudCats.forEach(c => mergedMap.set(this.normalizeCategoryKey(c.name), c));
                this.getCategories().forEach(c => {
                    const k = this.normalizeCategoryKey(c.name);
                    if (!mergedMap.has(k)) mergedMap.set(k, c);
                });
                const merged = Array.from(mergedMap.values());
                this.saveCategories(merged, { skipCloudPush: true });
                await this._pushCategoriesToCloud(storeId, merged);
                this._refreshCategoryViews();
                return;
            }

            const finalMap = new Map();
            cloudCats.forEach(c => finalMap.set(this.normalizeCategoryKey(c.name), c));
            if (!isStoreSwitch && !isBrandNewStore) {
                this.getProducts().forEach(p => {
                    const pCat = this.normalizeCategoryName(p && p.category);
                    if (!pCat) return;
                    const k = this.normalizeCategoryKey(pCat);
                    if (!finalMap.has(k)) {
                        finalMap.set(k, {
                            name: pCat,
                            color: CATEGORY_COLOR_PALETTE[finalMap.size % CATEGORY_COLOR_PALETTE.length]
                        });
                    }
                });
            }

            const nextList = Array.from(finalMap.values());
            const prevJson = JSON.stringify(this.getCategories());
            this.saveCategories(nextList, { skipCloudPush: true });
            this._setRaw(`bozor_categories_synced_${storeId}`, '1');
            if (JSON.stringify(nextList) !== prevJson) {
                this._refreshCategoryViews();
            }
        } catch (err) {
            console.warn('Cloud categories sync warning:', err);
        }
    }

    _refreshCategoryViews() {
        if (typeof window === 'undefined') return;
        try {
            if (window.ProductsModule && window.App && window.App.currentView === 'products') {
                window.ProductsModule.render();
            }
            if (window.POSModule && window.App && window.App.currentView === 'pos') {
                window.POSModule.render();
            }
        } catch (e) {}
    }


    // ==========================================
    // SAVDOLAR VA KASSA (SALES & POS)
    // ==========================================
    getSales() {
        const sales = this._get(STORAGE_KEYS.SALES);
        return Array.isArray(sales) ? sales : [];
    }

    getSaleById(idOrReceipt) {
        if (!idOrReceipt) return null;
        const sales = this.getSales();
        return sales.find(s => 
            s.id === idOrReceipt || 
            s.receiptNumber === idOrReceipt || 
            s.legacyReceiptNumber === idOrReceipt ||
            (s.receiptSequence && String(s.receiptSequence) === String(idOrReceipt))
        ) || null;
    }

    async addSale(saleData) {
        // Concurrency lock / mutex: parallel so'rovlar bitta raqam olib qolmasligini kafolatlaydi
        while (this._saleLock) {
            await new Promise(r => setTimeout(r, 20));
        }
        this._saleLock = true;

        try {
            const sales = this.getSales();
            const settings = this.getSettings();
            const rate = Number(saleData.exchangeRate) > 0 ? Number(saleData.exchangeRate) : this.getUsdRate();

            // Yagona, uzluksiz butun tizim bo'yicha ketma-ket counter
            const nextSeq = await this.getNextReceiptSequence();
            const receiptNumber = this._formatReceiptNumber(nextSeq);
            const internalId = saleData.id || `SALE-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

            const subtotal = Number(saleData.subtotal) || 0;
            const discount = Number(saleData.discount) || 0;
            const totalAmount = Number(saleData.totalAmount) || 0;
            const totalCost = Number(saleData.totalCost) || 0;
            const profit = saleData.profit !== undefined ? Number(saleData.profit) : (totalAmount - totalCost);

            const subtotalUsd = saleData.subtotalUsd !== undefined ? Number(saleData.subtotalUsd) : Math.round((subtotal / rate) * 100) / 100;
            const discountUsd = saleData.discountUsd !== undefined ? Number(saleData.discountUsd) : Math.round((discount / rate) * 100) / 100;
            const totalAmountUsd = saleData.totalAmountUsd !== undefined ? Number(saleData.totalAmountUsd) : Math.round((totalAmount / rate) * 100) / 100;
            const totalCostUsd = saleData.totalCostUsd !== undefined ? Number(saleData.totalCostUsd) : Math.round((totalCost / rate) * 100) / 100;
            const profitUsd = saleData.profitUsd !== undefined ? Number(saleData.profitUsd) : Math.round((profit / rate) * 100) / 100;

            const paymentMethod = saleData.paymentMethod || 'cash';
            const saleCurrency = (saleData.saleCurrency || 'UZS').toUpperCase();

            // Qarz summasini aniqlash ('debt' to'liq qarz, 'mixed' qisman qarz bo'lishi mumkin)
            let debtTotal = 0;
            let debtTotalUsd = 0;
            if (paymentMethod === 'debt') {
                debtTotal = totalAmount;
                debtTotalUsd = totalAmountUsd;
            } else if (paymentMethod === 'mixed' && Number(saleData.debtAmount) > 0) {
                debtTotal = Math.min(totalAmount, Number(saleData.debtAmount) || 0);
                debtTotalUsd = saleData.debtAmountUsd !== undefined
                    ? Number(saleData.debtAmountUsd)
                    : Math.round((debtTotal / rate) * 100) / 100;
            }

            const paidAmount = Math.max(0, totalAmount - debtTotal);
            const paidAmountUsd = Math.max(0, Math.round((totalAmountUsd - debtTotalUsd) * 100) / 100);

            const newSale = {
                id: internalId,
                receiptSequence: nextSeq,
                receiptNumber: receiptNumber,
                legacyReceiptNumber: saleData.legacyReceiptNumber || null,
                date: saleData.date || new Date().toISOString(),
                customerId: saleData.customerId || null,
                customerName: saleData.customerName || 'Chakana xaridor',
                customerPhone: saleData.customerPhone || '',
                items: saleData.items || [],
                saleCurrency,
                exchangeRate: rate,
                subtotal,
                subtotalUsd,
                discount,
                discountUsd,
                totalAmount,
                totalAmountUsd,
                totalCost,
                totalCostUsd,
                profit,
                profitUsd,
                paidAmount,
                paidAmountUsd,
                debtTotal,
                debtTotalUsd,
                debtPaid: 0,
                debtPaidUsd: 0,
                isDebtPaid: debtTotal <= 0,
                paymentMethod,
                paymentBreakdown: saleData.paymentBreakdown || null,
                seller: saleData.seller || settings.sellerName || 'Kassir',
                notes: saleData.notes || '',
                status: 'completed'
            };

            // 2. Ombordagi mahsulotlar qoldig'ini kamaytirish
            newSale.items.forEach(item => {
                const product = this.getProductById(item.productId);
                if (product) {
                    const updatedStock = Math.max(0, product.stock - Number(item.quantity));
                    this.updateProduct(product.id, { stock: updatedStock });
                }
            });

            // 3. Mijozni bog'lash (yoki telefon orqali topish/yaratish) va statistikasini yangilash
            let resolvedCustomer = null;
            if (newSale.customerId) {
                resolvedCustomer = this.getCustomerById(newSale.customerId);
            } else if (newSale.customerName && newSale.customerPhone && newSale.customerName !== 'Chakana xaridor') {
                resolvedCustomer = this.getCustomers().find(c => c.phone === newSale.customerPhone);
                if (!resolvedCustomer) {
                    resolvedCustomer = this.addCustomer({
                        name: newSale.customerName,
                        phone: newSale.customerPhone,
                        totalSpent: 0,
                        ordersCount: 0,
                        debt: 0,
                        lastPurchase: newSale.date,
                        notes: "Kassa orqali avtomatik kiritilgan mijoz."
                    });
                }
                newSale.customerId = resolvedCustomer.id;
            }

            // 4. Savdolar ro'yxatiga qo'shish (eng yangi savdo birinchi o'rinda)
            sales.unshift(newSale);
            this._set(STORAGE_KEYS.SALES, sales);

            // 5. Mijoz balansi va qarzini sinxronlash
            if (resolvedCustomer) {
                this.updateCustomer(resolvedCustomer.id, {
                    totalSpent: (resolvedCustomer.totalSpent || 0) + newSale.totalAmount,
                    ordersCount: (resolvedCustomer.ordersCount || 0) + 1,
                    debt: Math.max(0, (Number(resolvedCustomer.debt) || 0) + debtTotal),
                    lastPurchase: newSale.date
                });
                this.syncCustomerDebtField(resolvedCustomer.id);
            }

            return newSale;
        } finally {
            this._saleLock = false;
        }
    }

    // Savdoni to'liq yoki qisman qaytarish (Vozvrat)
    returnSaleItems(saleId, itemsToReturn = null, reason = '') {
        const sales = this.getSales();
        const saleIndex = sales.findIndex(s => s.id === saleId || s.receiptNumber === saleId);
        if (saleIndex === -1) return null;

        const sale = sales[saleIndex];
        if (sale.status === 'refunded') return null;

        const rate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : this.getUsdRate();
        const nowIso = new Date().toISOString();
        const saleItems = Array.isArray(sale.items) ? sale.items.map(i => ({ ...i })) : [];

        // Agar itemsToReturn ko'rsatilmagan bo'lsa -> qolgan barcha tovarlar qaytariladi
        let normalizedReturns = [];
        if (!Array.isArray(itemsToReturn) || itemsToReturn.length === 0) {
            saleItems.forEach((item, idx) => {
                const avail = Math.max(0, (Number(item.quantity) || 0) - (Number(item.returnedQuantity) || 0));
                if (avail > 0) {
                    normalizedReturns.push({ index: idx, quantity: avail });
                }
            });
        } else {
            normalizedReturns = itemsToReturn
                .map(r => ({
                    index: typeof r.index === 'number' ? r.index : saleItems.findIndex(si => si.productId === r.productId),
                    quantity: Number(r.quantity) || 0
                }))
                .filter(r => r.index >= 0 && r.index < saleItems.length && r.quantity > 0);
        }

        if (normalizedReturns.length === 0) return null;

        const returnedLineDetails = [];
        let returnedGross = 0;
        let returnedCost = 0;

        normalizedReturns.forEach(({ index, quantity }) => {
            const item = saleItems[index];
            const alreadyRet = Number(item.returnedQuantity) || 0;
            const maxAvail = Math.max(0, (Number(item.quantity) || 0) - alreadyRet);
            const qty = Math.min(maxAvail, quantity);
            if (qty <= 0) return;

            item.returnedQuantity = alreadyRet + qty;

            // Tovarni omborga qaytarish
            const product = this.getProductById(item.productId);
            if (product) {
                this.updateProduct(product.id, {
                    stock: (Number(product.stock) || 0) + qty
                });
            }

            const unitSell = Number(item.sellPrice) || (Number(item.quantity) > 0 ? (Number(item.total) || 0) / Number(item.quantity) : 0);
            const unitBuy = Number(item.buyPrice) || 0;
            const calcRef = product || item;
            const lineTotal = typeof Utils !== 'undefined' && typeof Utils.calcLineAmount === 'function'
                ? Math.round(Utils.calcLineAmount(calcRef, qty, unitSell))
                : Math.round(unitSell * qty);
            const lineCost = typeof Utils !== 'undefined' && typeof Utils.calcLineAmount === 'function'
                ? Math.round(Utils.calcLineAmount(calcRef, qty, unitBuy))
                : Math.round(unitBuy * qty);
            const lineTotalUsd = Math.round((lineTotal / rate) * 100) / 100;

            returnedGross += lineTotal;
            returnedCost += lineCost;

            returnedLineDetails.push({
                productId: item.productId,
                productName: item.productName,
                category: item.category || '',
                unit: item.unit || 'dona',
                quantity: qty,
                sellPrice: unitSell,
                sellPriceUsd: Math.round((unitSell / rate) * 100) / 100,
                total: lineTotal,
                totalUsd: lineTotalUsd
            });
        });

        if (returnedLineDetails.length === 0) return null;

        // Proporsional chegirma ulushini hisoblash
        const subtotal = Number(sale.subtotal) || saleItems.reduce((s, i) => s + (Number(i.total) || 0), 0);
        const discountRatio = subtotal > 0 ? Math.max(0, (subtotal - (Number(sale.discount) || 0)) / subtotal) : 1;
        const returnedTotal = Math.min(
            Math.max(0, (Number(sale.totalAmount) || 0) - (Number(sale.returnedTotal) || 0)),
            Math.round(returnedGross * discountRatio)
        );
        const returnedTotalUsd = Math.round((returnedTotal / rate) * 100) / 100;

        // Hamma tovar qaytarilgan-qaytarilmaganini tekshirish
        const isFullyReturned = saleItems.every(i => (Number(i.returnedQuantity) || 0) >= (Number(i.quantity) || 0));

        sale.items = saleItems;
        sale.returnedTotal = (Number(sale.returnedTotal) || 0) + returnedTotal;
        sale.returnedTotalUsd = Math.round(((sale.returnedTotal) / rate) * 100) / 100;

        const customer = sale.customerId
            ? this.getCustomerById(sale.customerId)
            : (sale.customerPhone ? this.getCustomers().find(c => c.phone === sale.customerPhone) : null);

        if (isFullyReturned) {
            sale.status = 'refunded';
            sale.refundedAt = nowIso;
            sale.debtPaid = Number(sale.debtTotal ?? (sale.paymentMethod === 'debt' ? sale.totalAmount : 0)) || 0;
            sale.isDebtPaid = true;
        } else {
            sale.hasPartialReturn = true;
            sale.lastReturnAt = nowIso;
            const prevDebtTotal = Number(sale.debtTotal ?? (sale.paymentMethod === 'debt' ? sale.totalAmount : 0)) || 0;
            const prevDebtPaid = Number(sale.debtPaid) || 0;
            const openDebt = Math.max(0, prevDebtTotal - prevDebtPaid);
            if (openDebt > 0) {
                const debtReduction = Math.min(openDebt, returnedTotal);
                sale.debtTotal = Math.max(prevDebtPaid, prevDebtTotal - debtReduction);
                sale.debtTotalUsd = Math.round((sale.debtTotal / rate) * 100) / 100;
                if (sale.debtTotal <= prevDebtPaid) sale.isDebtPaid = true;
            }
        }

        sales[saleIndex] = sale;
        this._set(STORAGE_KEYS.SALES, sales);

        // Return (Vozvrat) yozuvini saqlash
        const returnRecord = {
            id: this._generateId('RET'),
            saleId: sale.id,
            receiptNumber: sale.receiptNumber || this._formatReceiptNumber(sale.receiptSequence) || sale.id,
            date: nowIso,
            customerId: customer ? customer.id : (sale.customerId || null),
            customerName: sale.customerName || (customer ? customer.name : 'Chakana xaridor'),
            customerPhone: sale.customerPhone || (customer ? customer.phone : ''),
            currency: (sale.saleCurrency || 'UZS').toUpperCase(),
            exchangeRate: rate,
            items: returnedLineDetails,
            totalQuantity: returnedLineDetails.reduce((s, i) => s + i.quantity, 0),
            totalAmount: returnedTotal,
            totalAmountUsd: returnedTotalUsd,
            reason: reason || (isFullyReturned ? "To'liq chek qaytarish (Vozvrat)" : "Qisman tovar qaytarish (Vozvrat)")
        };

        const returnsList = this.getReturns();
        returnsList.unshift(returnRecord);
        this._set(STORAGE_KEYS.RETURNS, returnsList);

        // Mijoz hisobini yangilash
        if (customer) {
            this.updateCustomer(customer.id, {
                totalSpent: Math.max(0, (Number(customer.totalSpent) || 0) - returnedTotal),
                ordersCount: isFullyReturned ? Math.max(0, (Number(customer.ordersCount) || 1) - 1) : (Number(customer.ordersCount) || 0)
            });
            this.syncCustomerDebtField(customer.id);
        }

        return returnRecord;
    }

    // Savdoni bekor qilish / To'liq qaytarish (Refund / Return)
    refundSale(saleId, reason = '') {
        return Boolean(this.returnSaleItems(saleId, null, reason));
    }

    // Mavjud savdo ma'lumotlarini qisman yangilash
    updateSale(saleId, updates) {
        const sales = this.getSales();
        const saleIndex = sales.findIndex(s => s.id === saleId || s.receiptNumber === saleId);
        if (saleIndex === -1) return null;

        sales[saleIndex] = {
            ...sales[saleIndex],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.SALES, sales);
        return sales[saleIndex];
    }

    // Nasiya savdosi to'lov holatini almashtirish (To'landi / Nasiya Qarz)
    toggleSaleDebtStatus(saleId) {
        const sale = this.getSaleById(saleId);
        if (!sale || sale.paymentMethod !== 'debt') return null;

        const rate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : this.getUsdRate();
        const isCurrentlyPaid = Boolean(sale.isDebtPaid);
        const newPaidStatus = !isCurrentlyPaid;
        const saleDebtTotal = Number(sale.debtTotal ?? sale.totalAmount) || 0;
        const saleDebtTotalUsd = Number(sale.debtTotalUsd ?? Math.round((saleDebtTotal / rate) * 100) / 100) || 0;

        const customer = sale.customerId
            ? this.getCustomerById(sale.customerId)
            : (sale.customerPhone ? this.getCustomers().find(c => c.phone === sale.customerPhone) : null);

        // Payment log yangilash
        let globalPayments = this.getDebtPayments();
        if (newPaidStatus) {
            const alreadyPaid = Number(sale.debtPaid) || 0;
            const payDelta = Math.max(0, saleDebtTotal - alreadyPaid);
            if (payDelta > 0) {
                const payEntry = {
                    id: this._generateId('PAY'),
                    targetUid: `sale:${sale.id}`,
                    saleId: sale.id,
                    receiptNumber: sale.receiptNumber || sale.id,
                    customerId: customer ? customer.id : (sale.customerId || null),
                    customerName: sale.customerName || (customer ? customer.name : 'Mijoz'),
                    customerPhone: sale.customerPhone || (customer ? customer.phone : ''),
                    currency: (sale.saleCurrency || 'UZS').toUpperCase(),
                    exchangeRate: rate,
                    amount: payDelta,
                    amountUsd: Math.round((payDelta / rate) * 100) / 100,
                    paymentMethod: 'cash',
                    date: new Date().toISOString(),
                    note: `${sale.receiptNumber || sale.id}-sonli chek bo'yicha nasiya to'landi (berildi)`
                };
                globalPayments.unshift(payEntry);
                this._set(STORAGE_KEYS.DEBT_PAYMENTS, globalPayments);
                if (customer) {
                    const custPayments = Array.isArray(customer.debtPayments) ? [...customer.debtPayments] : [];
                    custPayments.unshift(payEntry);
                    this.updateCustomer(customer.id, { debtPayments: custPayments });
                }
            }
        } else {
            globalPayments = globalPayments.filter(p => p.saleId !== sale.id);
            this._set(STORAGE_KEYS.DEBT_PAYMENTS, globalPayments);
            if (customer) {
                const custPayments = (Array.isArray(customer.debtPayments) ? customer.debtPayments : []).filter(p => p.saleId !== sale.id);
                this.updateCustomer(customer.id, { debtPayments: custPayments });
            }
        }

        const updatedSale = this.updateSale(sale.id, {
            debtTotal: saleDebtTotal,
            debtTotalUsd: saleDebtTotalUsd,
            debtPaid: newPaidStatus ? saleDebtTotal : 0,
            debtPaidUsd: newPaidStatus ? saleDebtTotalUsd : 0,
            isDebtPaid: newPaidStatus,
            debtPaidAt: newPaidStatus ? new Date().toISOString() : null
        });

        if (customer) {
            this.syncCustomerDebtField(customer.id);
        }
        return updatedSale;
    }

    // ==========================================
    // QAYTARISHLAR / VOZVRAT (RETURNS)
    // ==========================================
    getReturns() {
        const ret = this._get(STORAGE_KEYS.RETURNS);
        return Array.isArray(ret) ? ret : [];
    }

    // ==========================================
    // QARZLAR VA TO'LOVLAR (DEBTS LEDGER)
    // ==========================================
    getDebts() {
        const debts = this._get(STORAGE_KEYS.DEBTS);
        return Array.isArray(debts) ? debts : [];
    }

    getDebtPayments() {
        const payments = this._get(STORAGE_KEYS.DEBT_PAYMENTS);
        return Array.isArray(payments) ? payments : [];
    }

    // Savdo qarz cheklari + qo'lda kiritilgan qarzlar bitta yagona ro'yxatda
    getUnifiedDebtEntries() {
        const rate = this.getUsdRate();
        const nowMs = Date.now();
        const customersById = new Map(this.getCustomers().map(c => [c.id, c]));
        const entries = [];

        // 1. Savdo bo'yicha qarz cheklari
        this.getSales().forEach(sale => {
            if (!sale || sale.status === 'refunded') return;
            const hasDebt = sale.paymentMethod === 'debt' || (Number(sale.debtTotal) || 0) > 0;
            if (!hasDebt) return;

            const saleRate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : rate;
            const cur = (sale.saleCurrency || 'UZS').toUpperCase();
            const originalUzs = Number(sale.debtTotal ?? sale.totalAmount) || 0;
            const originalUsd = Number(sale.debtTotalUsd ?? Math.round((originalUzs / saleRate) * 100) / 100) || 0;
            const paidUzs = sale.isDebtPaid ? originalUzs : Math.min(originalUzs, Number(sale.debtPaid) || 0);
            const paidUsd = sale.isDebtPaid ? originalUsd : Math.min(originalUsd, Number(sale.debtPaidUsd ?? Math.round((paidUzs / saleRate) * 100) / 100) || 0);
            const remainingUzs = Math.max(0, Math.round(originalUzs - paidUzs));
            const remainingUsd = Math.max(0, Math.round((originalUsd - paidUsd) * 100) / 100);
            const cust = sale.customerId ? customersById.get(sale.customerId) : null;
            const dtMs = new Date(sale.date || sale.createdAt || nowMs).getTime();
            const ageDays = Math.max(0, Math.floor((nowMs - dtMs) / (1000 * 60 * 60 * 24)));

            entries.push({
                uid: `sale:${sale.id}`,
                sourceType: 'sale',
                sourceId: sale.id,
                receiptNumber: sale.receiptNumber || this._formatReceiptNumber(sale.receiptSequence) || sale.id,
                customerId: sale.customerId || (cust ? cust.id : null),
                customerName: (cust && cust.name) || sale.customerName || 'Mijoz',
                customerPhone: (cust && cust.phone) || sale.customerPhone || '',
                currency: cur === 'USD' ? 'USD' : 'UZS',
                exchangeRate: saleRate,
                originalUzs,
                originalUsd,
                paidUzs,
                paidUsd,
                remainingUzs,
                remainingUsd,
                isPaid: Boolean(sale.isDebtPaid) || remainingUzs <= 0,
                date: sale.date || sale.createdAt,
                ageDays,
                note: sale.notes || `${sale.receiptNumber || sale.id}-sonli savdo cheki bo'yicha qarz`
            });
        });

        // 2. Qo'lda kiritilgan qarzlar
        this.getDebts().forEach(d => {
            if (!d) return;
            const dRate = Number(d.exchangeRate) > 0 ? Number(d.exchangeRate) : rate;
            const cur = (d.currency || 'UZS').toUpperCase();
            const originalUzs = Number(d.amount) || 0;
            const originalUsd = Number(d.amountUsd ?? Math.round((originalUzs / dRate) * 100) / 100) || 0;
            const paidUzs = d.status === 'paid' ? originalUzs : Math.min(originalUzs, Number(d.paidAmount) || 0);
            const paidUsd = d.status === 'paid' ? originalUsd : Math.min(originalUsd, Number(d.paidAmountUsd ?? Math.round((paidUzs / dRate) * 100) / 100) || 0);
            const remainingUzs = Math.max(0, Math.round(originalUzs - paidUzs));
            const remainingUsd = Math.max(0, Math.round((originalUsd - paidUsd) * 100) / 100);
            const cust = d.customerId ? customersById.get(d.customerId) : null;
            const dtMs = new Date(d.date || d.createdAt || nowMs).getTime();
            const ageDays = Math.max(0, Math.floor((nowMs - dtMs) / (1000 * 60 * 60 * 24)));

            entries.push({
                uid: `manual:${d.id}`,
                sourceType: 'manual',
                sourceId: d.id,
                receiptNumber: d.legacyBalance ? 'Qoldiq' : (d.receiptNumber || "Qo'lda"),
                customerId: d.customerId || null,
                customerName: (cust && cust.name) || d.customerName || 'Mijoz',
                customerPhone: (cust && cust.phone) || d.customerPhone || '',
                currency: cur === 'USD' ? 'USD' : 'UZS',
                exchangeRate: dRate,
                originalUzs,
                originalUsd,
                paidUzs,
                paidUsd,
                remainingUzs,
                remainingUsd,
                isPaid: d.status === 'paid' || remainingUzs <= 0,
                date: d.date || d.createdAt,
                ageDays,
                note: d.note || "Qo'lda kiritilgan qarz",
                legacyBalance: Boolean(d.legacyBalance)
            });
        });

        return entries;
    }

    syncCustomerDebtField(customerId) {
        if (!customerId) return null;
        const customer = this.getCustomerById(customerId);
        if (!customer) return null;

        const entries = this.getUnifiedDebtEntries().filter(e =>
            e.customerId === customerId ||
            (!e.customerId && customer.phone && e.customerPhone === customer.phone)
        );
        const totalOpenUzs = entries.reduce((sum, e) => sum + (e.isPaid ? 0 : e.remainingUzs), 0);
        const totalOpenUsd = Math.round(entries.reduce((sum, e) => sum + (e.isPaid ? 0 : e.remainingUsd), 0) * 100) / 100;

        return this.updateCustomer(customer.id, {
            debt: Math.max(0, Math.round(totalOpenUzs)),
            debtUsd: Math.max(0, totalOpenUsd)
        });
    }

    addManualDebt(debtData) {
        const rate = this.getUsdRate();
        const cur = (debtData.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        const rawAmt = Number(debtData.rawAmount ?? debtData.amount ?? 0) || 0;
        if (rawAmt <= 0) return null;

        const amountUzs = cur === 'USD' ? Math.round(rawAmt * rate) : Math.round(rawAmt);
        const amountUsd = cur === 'USD' ? Math.round(rawAmt * 100) / 100 : Math.round((amountUzs / rate) * 100) / 100;

        let customer = debtData.customerId ? this.getCustomerById(debtData.customerId) : null;
        const cName = (debtData.customerName || (customer && customer.name) || '').trim();
        const cPhone = (debtData.customerPhone || (customer && customer.phone) || '').trim();

        if (!customer && cName) {
            if (cPhone) {
                customer = this.getCustomers().find(c => c.phone === cPhone) || null;
            }
            if (!customer) {
                customer = this.addCustomer({
                    name: cName,
                    phone: cPhone,
                    shopName: debtData.shopName || '',
                    address: debtData.address || '',
                    notes: "Qarz daftari orqali qo'shilgan mijoz"
                });
            }
        }

        const newDebt = {
            id: debtData.id || this._generateId('DEBT'),
            customerId: customer ? customer.id : null,
            customerName: customer ? customer.name : (cName || 'Mijoz'),
            customerPhone: customer ? customer.phone : cPhone,
            currency: cur,
            exchangeRate: rate,
            amount: amountUzs,
            amountUsd: amountUsd,
            paidAmount: 0,
            paidAmountUsd: 0,
            status: 'open',
            date: debtData.date || new Date().toISOString(),
            note: (debtData.note || '').trim(),
            legacyBalance: Boolean(debtData.legacyBalance),
            createdAt: new Date().toISOString()
        };

        const debts = this.getDebts();
        debts.unshift(newDebt);
        this._set(STORAGE_KEYS.DEBTS, debts);

        if (customer) {
            this.syncCustomerDebtField(customer.id);
        }
        return newDebt;
    }

    // Qarz to'lovini qayd etish (bitta qarz, mijoz bo'yicha FIFO, yoki tanlangan qarzlar ro'yxati)
    payDebtTarget({ customerId = null, targetUids = null, payAmount = 0, payCurrency = 'UZS', paymentMethod = 'cash', note = '', payFullSelected = false }) {
        const rate = this.getUsdRate();
        const cur = (payCurrency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        let budgetUzs = payFullSelected ? Number.MAX_SAFE_INTEGER : (cur === 'USD' ? Math.round((Number(payAmount) || 0) * rate) : Math.round(Number(payAmount) || 0));

        if (!payFullSelected && budgetUzs <= 0) return null;

        let openEntries = this.getUnifiedDebtEntries().filter(e => !e.isPaid && e.remainingUzs > 0);
        if (Array.isArray(targetUids) && targetUids.length > 0) {
            const set = new Set(targetUids);
            openEntries = openEntries.filter(e => set.has(e.uid));
        } else if (customerId) {
            const customer = this.getCustomerById(customerId);
            openEntries = openEntries.filter(e =>
                e.customerId === customerId ||
                (!e.customerId && customer && customer.phone && e.customerPhone === customer.phone)
            );
        }

        if (openEntries.length === 0) return null;

        // Eng eski qarzdan boshlab yopamiz (FIFO)
        openEntries.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

        const sales = this.getSales();
        const debts = this.getDebts();
        const payments = this.getDebtPayments();
        const touchedCustomerIds = new Set();
        let totalAppliedUzs = 0;
        let totalAppliedUsd = 0;
        const nowIso = new Date().toISOString();
        let salesTouched = false;
        let debtsTouched = false;

        openEntries.forEach(entry => {
            if (budgetUzs <= 0) return;
            const applyUzs = payFullSelected ? entry.remainingUzs : Math.min(entry.remainingUzs, budgetUzs);
            if (applyUzs <= 0) return;

            const entryRate = entry.exchangeRate || rate;
            const applyUsd = Math.round((applyUzs / entryRate) * 100) / 100;
            const fullyClosed = applyUzs >= entry.remainingUzs;

            if (entry.sourceType === 'sale') {
                const idx = sales.findIndex(s => s.id === entry.sourceId);
                if (idx !== -1) {
                    const s = sales[idx];
                    const dTotal = Number(s.debtTotal ?? s.totalAmount) || 0;
                    const dTotalUsd = Number(s.debtTotalUsd ?? Math.round((dTotal / entryRate) * 100) / 100) || 0;
                    const newPaid = fullyClosed ? dTotal : Math.min(dTotal, (Number(s.debtPaid) || 0) + applyUzs);
                    const newPaidUsd = fullyClosed ? dTotalUsd : Math.min(dTotalUsd, (Number(s.debtPaidUsd) || 0) + applyUsd);
                    sales[idx] = {
                        ...s,
                        debtTotal: dTotal,
                        debtTotalUsd: dTotalUsd,
                        debtPaid: newPaid,
                        debtPaidUsd: newPaidUsd,
                        isDebtPaid: fullyClosed || newPaid >= dTotal,
                        debtPaidAt: (fullyClosed || newPaid >= dTotal) ? nowIso : (s.debtPaidAt || null),
                        updatedAt: nowIso
                    };
                    salesTouched = true;
                }
            } else {
                const idx = debts.findIndex(d => d.id === entry.sourceId);
                if (idx !== -1) {
                    const d = debts[idx];
                    const newPaid = fullyClosed ? d.amount : Math.min(d.amount, (Number(d.paidAmount) || 0) + applyUzs);
                    const newPaidUsd = fullyClosed ? d.amountUsd : Math.min(d.amountUsd, (Number(d.paidAmountUsd) || 0) + applyUsd);
                    debts[idx] = {
                        ...d,
                        paidAmount: newPaid,
                        paidAmountUsd: newPaidUsd,
                        status: (fullyClosed || newPaid >= d.amount) ? 'paid' : 'open',
                        paidAt: (fullyClosed || newPaid >= d.amount) ? nowIso : (d.paidAt || null),
                        updatedAt: nowIso
                    };
                    debtsTouched = true;
                }
            }

            const paymentRecord = {
                id: this._generateId('PAY'),
                targetUid: entry.uid,
                saleId: entry.sourceType === 'sale' ? entry.sourceId : null,
                debtId: entry.sourceType === 'manual' ? entry.sourceId : null,
                receiptNumber: entry.receiptNumber || '',
                customerId: entry.customerId || null,
                customerName: entry.customerName || 'Mijoz',
                customerPhone: entry.customerPhone || '',
                currency: cur,
                exchangeRate: rate,
                amount: applyUzs,
                amountUsd: cur === 'USD' ? Math.round((applyUzs / rate) * 100) / 100 : applyUsd,
                paymentMethod: paymentMethod || 'cash',
                date: nowIso,
                note: note || (entry.receiptNumber ? `${entry.receiptNumber} chek qarzi to'lovi` : 'Qarz to\'lovi')
            };
            payments.unshift(paymentRecord);

            if (entry.customerId) {
                const cust = this.getCustomerById(entry.customerId);
                if (cust) {
                    const custPayments = Array.isArray(cust.debtPayments) ? [...cust.debtPayments] : [];
                    custPayments.unshift(paymentRecord);
                    this.updateCustomer(cust.id, { debtPayments: custPayments });
                    touchedCustomerIds.add(cust.id);
                }
            }

            if (!payFullSelected) budgetUzs -= applyUzs;
            totalAppliedUzs += applyUzs;
            totalAppliedUsd = Math.round((totalAppliedUsd + applyUsd) * 100) / 100;
        });

        if (salesTouched) this._set(STORAGE_KEYS.SALES, sales);
        if (debtsTouched) this._set(STORAGE_KEYS.DEBTS, debts);
        this._set(STORAGE_KEYS.DEBT_PAYMENTS, payments);

        touchedCustomerIds.forEach(cid => this.syncCustomerDebtField(cid));

        return {
            paidUzs: totalAppliedUzs,
            paidUsd: totalAppliedUsd,
            closedCount: openEntries.length
        };
    }

    // ==========================================
    // MIJOZLAR (CUSTOMERS)
    // ==========================================
    getCustomers() {
        return this._get(STORAGE_KEYS.CUSTOMERS);
    }

    getCustomerById(id) {
        return this.getCustomers().find(c => c.id === id) || null;
    }

    addCustomer(customerData) {
        const customers = this.getCustomers();
        const newCustomer = {
            id: customerData.id || this._generateId('CUST'),
            name: customerData.name || '',
            phone: customerData.phone || '',
            shopName: customerData.shopName || '',
            address: customerData.address || '',
            status: customerData.status || 'active',
            debt: Math.max(0, Number(customerData.debt) || 0),
            debtUsd: Math.max(0, Number(customerData.debtUsd) || 0),
            totalSpent: Number(customerData.totalSpent) || 0,
            ordersCount: Number(customerData.ordersCount) || 0,
            lastPurchase: customerData.lastPurchase || null,
            notes: customerData.notes || '',
            debtPayments: Array.isArray(customerData.debtPayments) ? customerData.debtPayments : [],
            createdAt: new Date().toISOString()
        };
        customers.unshift(newCustomer);
        this._set(STORAGE_KEYS.CUSTOMERS, customers);
        return newCustomer;
    }

    payCustomerDebt(customerId, amount, note = '', payCurrency = 'UZS') {
        const res = this.payDebtTarget({
            customerId,
            payAmount: amount,
            payCurrency,
            note
        });
        if (!res) return null;
        const customer = this.getCustomerById(customerId);
        return {
            customer,
            paid: res.paidUzs,
            paidUsd: res.paidUsd,
            remainingDebt: customer ? (Number(customer.debt) || 0) : 0
        };
    }

    updateCustomer(id, updates) {
        const customers = this.getCustomers();
        const index = customers.findIndex(c => c.id === id);
        if (index === -1) return null;

        customers[index] = {
            ...customers[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.CUSTOMERS, customers);
        return customers[index];
    }

    deleteCustomer(id) {
        let customers = this.getCustomers();
        customers = customers.filter(c => c.id !== id);
        this._set(STORAGE_KEYS.CUSTOMERS, customers);
        return true;
    }

    // ==========================================
    // TA'MINOTCHILAR (SUPPLIERS)
    // ==========================================
    getSuppliers() {
        return this._get(STORAGE_KEYS.SUPPLIERS);
    }

    getSupplierById(id) {
        return this.getSuppliers().find(s => s.id === id) || null;
    }

    addSupplier(supplierData) {
        const suppliers = this.getSuppliers();
        const newSupplier = {
            id: supplierData.id || this._generateId('SUP'),
            name: supplierData.name || '',
            contactPerson: supplierData.contactPerson || '',
            phone: supplierData.phone || '',
            company: supplierData.company || '',
            productTypes: supplierData.productTypes || '',
            address: supplierData.address || '',
            notes: supplierData.notes || '',
            createdAt: new Date().toISOString()
        };
        suppliers.unshift(newSupplier);
        this._set(STORAGE_KEYS.SUPPLIERS, suppliers);
        return newSupplier;
    }

    updateSupplier(id, updates) {
        const suppliers = this.getSuppliers();
        const index = suppliers.findIndex(s => s.id === id);
        if (index === -1) return null;

        suppliers[index] = {
            ...suppliers[index],
            ...updates,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.SUPPLIERS, suppliers);
        return suppliers[index];
    }

    deleteSupplier(id) {
        let suppliers = this.getSuppliers();
        suppliers = suppliers.filter(s => s.id !== id);
        this._set(STORAGE_KEYS.SUPPLIERS, suppliers);
        return true;
    }

    // ==========================================
    // XARAJATLAR (EXPENSES)
    // ==========================================
    getExpenses() {
        return this._get(STORAGE_KEYS.EXPENSES);
    }

    getExpenseById(id) {
        return this.getExpenses().find(e => e.id === id) || null;
    }

    addExpense(expenseData) {
        const expenses = this.getExpenses();
        const rate = this.getUsdRate();
        const cur = (expenseData.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        const rawAmt = Number(expenseData.rawAmount ?? expenseData.amount) || 0;
        const amountUzs = cur === 'USD' ? Math.round(rawAmt * rate) : Math.round(rawAmt);
        const amountUsd = cur === 'USD' ? Math.round(rawAmt * 100) / 100 : Math.round((amountUzs / rate) * 100) / 100;

        const newExpense = {
            id: expenseData.id || this._generateId('EXP'),
            title: expenseData.title || '',
            category: expenseData.category || 'Boshqa',
            currency: cur,
            exchangeRate: rate,
            amount: amountUzs,
            amountUsd: amountUsd,
            date: expenseData.date || this._getTodayDate(),
            note: expenseData.note || '',
            createdAt: new Date().toISOString()
        };
        expenses.unshift(newExpense);
        this._set(STORAGE_KEYS.EXPENSES, expenses);
        return newExpense;
    }

    updateExpense(id, updates) {
        const expenses = this.getExpenses();
        const index = expenses.findIndex(e => e.id === id);
        if (index === -1) return null;

        const existing = expenses[index];
        const rate = this.getUsdRate();
        const cur = (updates.currency || existing.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        let amountUzs = existing.amount;
        let amountUsd = existing.amountUsd ?? Math.round((amountUzs / rate) * 100) / 100;

        if (updates.rawAmount !== undefined || updates.amount !== undefined || updates.currency !== undefined) {
            const rawAmt = Number(updates.rawAmount ?? updates.amount ?? existing.amount) || 0;
            amountUzs = cur === 'USD' ? Math.round(rawAmt * rate) : Math.round(rawAmt);
            amountUsd = cur === 'USD' ? Math.round(rawAmt * 100) / 100 : Math.round((amountUzs / rate) * 100) / 100;
        }

        expenses[index] = {
            ...existing,
            ...updates,
            currency: cur,
            exchangeRate: rate,
            amount: amountUzs,
            amountUsd: amountUsd,
            updatedAt: new Date().toISOString()
        };
        this._set(STORAGE_KEYS.EXPENSES, expenses);
        return expenses[index];
    }

    deleteExpense(id) {
        let expenses = this.getExpenses();
        expenses = expenses.filter(e => e.id !== id);
        this._set(STORAGE_KEYS.EXPENSES, expenses);
        return true;
    }

    // Mavjud eski qaytarishlar, qarzlar va mijoz to'lovlarini xavfsiz sinxronlash (v2 migratsiya)
    migrateV2() {
        try {
            if (this._getRaw(STORAGE_KEYS.MIGRATION_V2) === '1') return;

            const rate = this.getUsdRate();
            const sales = this.getSales();
            const returns = this.getReturns();
            const existingRetSaleIds = new Set(returns.map(r => r.saleId));
            let returnsTouched = false;

            // 1. Oldindan 'refunded' bo'lgan savdolarni bozor_returns ga o'tkazish
            sales.forEach(s => {
                if (s && s.status === 'refunded' && !existingRetSaleIds.has(s.id)) {
                    const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
                    returns.push({
                        id: this._generateId('RET'),
                        saleId: s.id,
                        receiptNumber: s.receiptNumber || this._formatReceiptNumber(s.receiptSequence) || s.id,
                        date: s.refundedAt || s.date || new Date().toISOString(),
                        customerId: s.customerId || null,
                        customerName: s.customerName || 'Chakana xaridor',
                        customerPhone: s.customerPhone || '',
                        currency: (s.saleCurrency || 'UZS').toUpperCase(),
                        exchangeRate: sRate,
                        items: (s.items || []).map(i => ({
                            productId: i.productId,
                            productName: i.productName,
                            category: i.category || '',
                            unit: i.unit || 'dona',
                            quantity: Number(i.quantity) || 0,
                            sellPrice: Number(i.sellPrice) || 0,
                            sellPriceUsd: Math.round(((Number(i.sellPrice) || 0) / sRate) * 100) / 100,
                            total: Number(i.total) || 0,
                            totalUsd: Math.round(((Number(i.total) || 0) / sRate) * 100) / 100
                        })),
                        totalQuantity: (s.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0),
                        totalAmount: Number(s.totalAmount) || 0,
                        totalAmountUsd: Math.round(((Number(s.totalAmount) || 0) / sRate) * 100) / 100,
                        reason: "Chek qaytarish (Vozvrat)"
                    });
                    existingRetSaleIds.add(s.id);
                    returnsTouched = true;
                }
            });
            if (returnsTouched) this._set(STORAGE_KEYS.RETURNS, returns);

            // 2. Mijozlarning avvalgi debtPayments yozuvlarini bozor_debt_payments ga ko'chirish
            const payments = this.getDebtPayments();
            const existingPayIds = new Set(payments.map(p => p.id));
            let paysTouched = false;
            this.getCustomers().forEach(c => {
                (Array.isArray(c.debtPayments) ? c.debtPayments : []).forEach(p => {
                    if (p && p.id && !existingPayIds.has(p.id)) {
                        payments.push({
                            ...p,
                            customerId: c.id,
                            customerName: c.name || 'Mijoz',
                            customerPhone: c.phone || '',
                            currency: p.currency || 'UZS',
                            amountUsd: p.amountUsd ?? Math.round(((Number(p.amount) || 0) / rate) * 100) / 100,
                            paymentMethod: p.paymentMethod || 'cash'
                        });
                        existingPayIds.add(p.id);
                        paysTouched = true;
                    }
                });
            });
            if (paysTouched) {
                payments.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
                this._set(STORAGE_KEYS.DEBT_PAYMENTS, payments);
            }

            // 3. Mijozlarning mavjud debt balansini cheklar va qo'lda qarzlar bilan moslashtirish
            const debts = this.getDebts();
            let debtsTouched = false;
            let salesTouched = false;
            this.getCustomers().forEach(c => {
                const storedDebt = Math.max(0, Number(c.debt) || 0);
                const custOpenSales = sales.filter(s =>
                    s && s.status !== 'refunded' && s.paymentMethod === 'debt' && !s.isDebtPaid &&
                    (s.customerId === c.id || (!s.customerId && c.phone && s.customerPhone === c.phone))
                );
                const custOpenManual = debts.filter(d => d && d.status !== 'paid' && d.customerId === c.id);

                const openSalesSum = custOpenSales.reduce((sum, s) => sum + Math.max(0, (Number(s.debtTotal ?? s.totalAmount) || 0) - (Number(s.debtPaid) || 0)), 0);
                const openManualSum = custOpenManual.reduce((sum, d) => sum + Math.max(0, (Number(d.amount) || 0) - (Number(d.paidAmount) || 0)), 0);
                const trackedSum = openSalesSum + openManualSum;

                if (storedDebt > trackedSum) {
                    const diff = Math.round(storedDebt - trackedSum);
                    debts.push({
                        id: this._generateId('DEBT'),
                        customerId: c.id,
                        customerName: c.name,
                        customerPhone: c.phone || '',
                        currency: 'UZS',
                        exchangeRate: rate,
                        amount: diff,
                        amountUsd: Math.round((diff / rate) * 100) / 100,
                        paidAmount: 0,
                        paidAmountUsd: 0,
                        status: 'open',
                        date: c.lastPurchase || c.createdAt || new Date().toISOString(),
                        note: "Avvalgi qarz qoldig'i",
                        legacyBalance: true,
                        createdAt: new Date().toISOString()
                    });
                    debtsTouched = true;
                } else if (storedDebt < openSalesSum && openSalesSum > 0) {
                    // Avval qisman to'lov bo'lgan bo'lsa, eng eski cheklarga taqsimlaymiz
                    let paidCredit = openSalesSum - storedDebt;
                    const sortedOldest = [...custOpenSales].sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
                    sortedOldest.forEach(s => {
                        if (paidCredit <= 0) return;
                        const dTotal = Number(s.debtTotal ?? s.totalAmount) || 0;
                        const already = Number(s.debtPaid) || 0;
                        const rem = Math.max(0, dTotal - already);
                        const apply = Math.min(rem, paidCredit);
                        if (apply > 0) {
                            s.debtTotal = dTotal;
                            s.debtPaid = already + apply;
                            s.debtPaidUsd = Math.round((s.debtPaid / rate) * 100) / 100;
                            if (s.debtPaid >= dTotal) s.isDebtPaid = true;
                            paidCredit -= apply;
                            salesTouched = true;
                        }
                    });
                }
            });
            if (debtsTouched) this._set(STORAGE_KEYS.DEBTS, debts);
            if (salesTouched) this._set(STORAGE_KEYS.SALES, sales);

            this._setRaw(STORAGE_KEYS.MIGRATION_V2, '1');
        } catch (err) {
            console.warn("migrateV2 ogohlantirish:", err);
        }
    }

    // ==========================================
    // BARCHA MA'LUMOTLARNI EKSPORT / IMPORT
    // ==========================================
    exportAllData() {
        return {
            version: '2.0',
            exportedAt: new Date().toISOString(),
            receiptCounter: this.getReceiptCounter(),
            settings: this.getSettings(),
            categories: this.getCategories(),
            products: this.getProducts(),
            sales: this.getSales(),
            customers: this.getCustomers(),
            suppliers: this.getSuppliers(),
            expenses: this.getExpenses(),
            debts: this.getDebts(),
            debtPayments: this.getDebtPayments(),
            returns: this.getReturns()
        };
    }

    importAllData(importedData) {
        if (!importedData || typeof importedData !== 'object') {
            throw new Error("Noto'g'ri fayl formati!");
        }

        if (importedData.settings) {
            this._set(STORAGE_KEYS.SETTINGS, importedData.settings);
            const sc = Number(importedData.settings.textScale);
            if (sc === 90 || sc === 100 || sc === 110) {
                this._setRaw('bazzar_text_scale', String(sc));
                if (typeof window !== 'undefined' && window.Theme && typeof window.Theme.applyTextScale === 'function') {
                    window.Theme.applyTextScale(sc);
                }
            }
        }
        if (Array.isArray(importedData.products)) this._set(STORAGE_KEYS.PRODUCTS, importedData.products);
        {
            const importedCats = Array.isArray(importedData.categories) ? [...importedData.categories] : [];
            const prods = Array.isArray(importedData.products) ? importedData.products : this.getProducts();
            const catKeys = new Set(importedCats.map(c => this.normalizeCategoryKey(typeof c === 'string' ? c : (c && c.name))).filter(Boolean));
            prods.forEach(p => {
                const cName = this.normalizeCategoryName(p && p.category);
                const cKey = this.normalizeCategoryKey(cName);
                if (cName && cKey && !catKeys.has(cKey)) {
                    catKeys.add(cKey);
                    importedCats.push({ name: cName, color: CATEGORY_COLOR_PALETTE[importedCats.length % CATEGORY_COLOR_PALETTE.length] });
                }
            });
            this.saveCategories(importedCats);
        }
        if (Array.isArray(importedData.sales)) this._set(STORAGE_KEYS.SALES, importedData.sales);
        if (Array.isArray(importedData.customers)) this._set(STORAGE_KEYS.CUSTOMERS, importedData.customers);
        if (Array.isArray(importedData.suppliers)) this._set(STORAGE_KEYS.SUPPLIERS, importedData.suppliers);
        if (Array.isArray(importedData.expenses)) this._set(STORAGE_KEYS.EXPENSES, importedData.expenses);
        if (Array.isArray(importedData.debts)) this._set(STORAGE_KEYS.DEBTS, importedData.debts);
        if (Array.isArray(importedData.debtPayments)) this._set(STORAGE_KEYS.DEBT_PAYMENTS, importedData.debtPayments);
        if (Array.isArray(importedData.returns)) this._set(STORAGE_KEYS.RETURNS, importedData.returns);
        
        if (importedData.receiptCounter) {
            const count = parseInt(importedData.receiptCounter, 10);
            if (!isNaN(count)) {
                const current = this.getReceiptCounter();
                const target = Math.max(current, count);
                this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(target));
                if (window.AndroidBridge && typeof window.AndroidBridge.setReceiptCounter === 'function') {
                    try { window.AndroidBridge.setReceiptCounter(target); } catch (e) {}
                }
            }
        }
        
        localStorage.removeItem(STORAGE_KEYS.MIGRATION_V2);
        this.migrateExistingSales();
        this.migrateV2();
        return true;
    }

    // Butun bazani tozalash
    clearAllData() {
        localStorage.removeItem(STORAGE_KEYS.PRODUCTS);
        localStorage.removeItem(STORAGE_KEYS.SALES);
        localStorage.removeItem(STORAGE_KEYS.CUSTOMERS);
        localStorage.removeItem(STORAGE_KEYS.SUPPLIERS);
        localStorage.removeItem(STORAGE_KEYS.EXPENSES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        localStorage.removeItem(STORAGE_KEYS.DEBTS);
        localStorage.removeItem(STORAGE_KEYS.DEBT_PAYMENTS);
        localStorage.removeItem(STORAGE_KEYS.RETURNS);
        localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
        localStorage.removeItem(STORAGE_KEYS.RECEIPT_COUNTER);
        localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
        localStorage.removeItem(STORAGE_KEYS.MIGRATION_V2);
        this.resetToSeedData();
    }
}

// Global Store ob'ektini yaratish
window.Store = new StoreManager();
// ==========================================
// REAL-TIME CROSS-TAB SYNC (ANT public site)
// ==========================================
if (typeof window !== 'undefined') {
    StoreManager.prototype.listeners = [];
    StoreManager.prototype.subscribe = function(callback) {
        if (typeof callback === 'function') {
            this.listeners.push(callback);
        }
    };
    StoreManager.prototype.notify = function() {
        this.listeners.forEach(cb => cb());
    };

    // Override _set to trigger notify on same-tab changes
    const originalSet = StoreManager.prototype._set;
    StoreManager.prototype._set = function(key, data) {
        const result = originalSet.call(this, key, data);
        if (key === STORAGE_KEYS.PRODUCTS || key === STORAGE_KEYS.CATEGORIES) {
            this.notify();
        }
        return result;
    };

    // Listen to changes from other tabs (admin <-> public)
    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEYS.PRODUCTS || e.key === STORAGE_KEYS.CATEGORIES) {
            if (window.Store) window.Store.notify();
        }
    });
}
