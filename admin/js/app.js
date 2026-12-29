/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Asosiy Dastur Boshqaruvi, Pastki Navigatsiya va SPA Router (App Controller)
 */

const App = {
    currentView: 'dashboard',
    historyStack: ['dashboard'],
    lastBackPressTime: 0,
    _initialized: false,

    init() {
        if (this._initialized) return;
        this._initialized = true;

        // Kun / Tun rejimini ishga tushirish
        try {
            if (window.Theme) {
                window.Theme.init();
            }
        } catch (e) {
            console.warn("Theme init error:", e);
        }

        try { this.initClock(); } catch (e) {}
        try { this.initRouting(); } catch (e) {}
        try { this.initKeyboardWatcher(); } catch (e) {}
        try { this.updateCounters(); } catch (e) {}
        try { this.initKeyboardShortcuts(); } catch (e) {}
        try { this.applyCompanyInfo(); } catch (e) {}
        
        // Dastlabki sahifani yuklash (URL hash yoki dashboard)
        const hash = window.location.hash.replace('#', '') || 'dashboard';
        this.navigateTo(hash, false, true);

        // Supabase Auth va Do'kon sessiyasini ishga tushirish
        try {
            if (window.Auth && typeof window.Auth.init === 'function') {
                window.Auth.init();
            }
        } catch (e) {
            console.warn("Auth init error:", e);
        }

        // Telegram kanaldan dollar kursini avtomatik yangilash (ochilganda, har 5 daqiqada va oynaga qaytganda)
        this.initUsdAutoSync();
    },

    initUsdAutoSync() {
        try {
            if (window.Store && typeof Store.syncUsdRateFromChannel === 'function') {
                Store.syncUsdRateFromChannel({ silent: true });
                setInterval(() => {
                    Store.syncUsdRateFromChannel({ silent: true });
                }, 5 * 60 * 1000);
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') {
                        Store.syncUsdRateFromChannel({ silent: true });
                    }
                });
            }
        } catch (e) {}
    },

    // Jonli soat va sana
    initClock() {
        const updateClock = () => {
            const now = new Date();
            const timeEl = document.getElementById('systemClockTime');
            const dateEl = document.getElementById('systemClockDate');
            
            if (timeEl) {
                const h = String(now.getHours()).padStart(2, '0');
                const m = String(now.getMinutes()).padStart(2, '0');
                const s = String(now.getSeconds()).padStart(2, '0');
                timeEl.textContent = `${h}:${m}:${s}`;
            }

            if (dateEl) {
                const day = String(now.getDate()).padStart(2, '0');
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const year = now.getFullYear();
                dateEl.textContent = `${day}.${month}.${year}`;
            }
        };

        updateClock();
        setInterval(updateClock, 1000);
    },

    // Klaviatura ochilganda pastki panelni yashirish monitoringi (1-vazifa)
    initKeyboardWatcher() {
        document.addEventListener('focusin', (e) => {
            if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
                document.body.classList.add('keyboard-open');
            }
        });

        document.addEventListener('focusout', () => {
            setTimeout(() => {
                const activeTag = document.activeElement ? document.activeElement.tagName : '';
                if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(activeTag)) {
                    document.body.classList.remove('keyboard-open');
                }
            }, 50);
        });
    },

    // Orqaga qaytish va navigatsiya tarixi boshqaruvi (7-vazifa)
    initRouting() {
        const initialHash = window.location.hash.replace('#', '') || 'dashboard';
        this.historyStack = [initialHash];
        
        try {
            if (window.history && window.history.replaceState) {
                window.history.replaceState({ view: initialHash }, '', '#' + initialHash);
            }
        } catch (e) {}

        window.addEventListener('popstate', (event) => {
            // 0. Agar mahsulot kartochkasi yoki filtr bottom-sheet ochiq bo'lsa - avval uni yopamiz
            const pdOverlay = document.getElementById('productDetailOverlay');
            if (pdOverlay && pdOverlay.classList.contains('active') && window.ProductsModule) {
                ProductsModule.closeProductDetail();
                return;
            }
            const sheetOverlay = document.getElementById('invFilterSheetOverlay');
            if (sheetOverlay && sheetOverlay.classList.contains('active') && window.ProductsModule) {
                ProductsModule.closeMobileFilterSheet();
                return;
            }
            const dynOverlay = document.getElementById('bzDynModalOverlay');
            if (dynOverlay && dynOverlay.classList.contains('active')) {
                dynOverlay.classList.remove('active');
                return;
            }

            // 1. Agar biron modal ochiq bo'lsa - faqat modalni yopamiz
            const activeModal = document.querySelector('.modal.active');
            if (activeModal) {
                Utils.closeModal(activeModal.id);
                // Agar tarixda modal bo'lsa shu bilan tugaydi
                return;
            }

            // 2. Agar modal yo'q bo'lsa - bo'limlar tarixida orqaga qaytamiz
            if (this.historyStack.length > 1) {
                this.historyStack.pop(); // Joriy bo'limni chiqaramiz
                const previousView = this.historyStack[this.historyStack.length - 1];
                this.navigateTo(previousView, true); // isFromBack = true
            } else {
                // 3. Eng birinchi ekranda bo'lsa - chiqishni tekshirish
                const now = Date.now();
                if (now - this.lastBackPressTime < 2000) {
                    // 2 soniya ichida ikkinchi marta bosildi - chiqish
                    if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'EXIT_APP' }));
                    }
                    return;
                } else {
                    this.lastBackPressTime = now;
                    Utils.showToast("Chiqish uchun yana bir marta bosing", "info");
                    // Brauzerda chiqib ketmaslik uchun qayta push qilamiz
                    try {
                        if (window.history && window.history.pushState) {
                            window.history.pushState({ view: this.currentView }, '', '#' + this.currentView);
                        }
                    } catch (e) {}
                }
            }
        });
    },

    // SPA Router / Sahifalar o'rtasida navigatsiya
    openProfile() {
        if (window.innerWidth < 1024) {
            this.navigateTo('profile');
        } else {
            this.navigateTo('settings');
        }
    },

    navigateTo(viewName, isFromBack = false, isInitial = false) {
        const validViews = ['dashboard', 'products', 'pos', 'sales', 'customers', 'debts', 'returns', 'suppliers', 'expenses', 'reports', 'settings', 'profile'];
        if (!validViews.includes(viewName)) {
            viewName = 'dashboard';
        }

        // Rollar va huquqlar tekshiruvi (xodim ruxsati yo'q bo'limga kira olmaydi)
        if (window.Auth && Auth.isAuthenticated() && !Auth.canView(viewName)) {
            if (window.Utils) {
                Utils.showToast(window.I18n ? I18n.t('app.accessDenied') : "Bu bo'limga ruxsat yo'q", "warning");
            }
            viewName = 'dashboard';
        }

        // Navigatsiya tarixi yozish (agar orqaga qaytish bo'lmasa va takroriy bosilmasa)
        if (!isFromBack && !isInitial) {
            if (this.currentView !== viewName) {
                this.historyStack.push(viewName);
                try {
                    if (window.history && window.history.pushState) {
                        window.history.pushState({ view: viewName }, '', '#' + viewName);
                    }
                } catch (e) {}
            }
        }

        this.currentView = viewName;
        window.location.hash = viewName;

        // Asosiy menyuda (Home) pastki navigatsiya panelini yashirish
        const isHome = viewName === 'dashboard';
        document.documentElement.classList.toggle('is-home-view', isHome);
        document.body.classList.toggle('is-home-view', isHome);

        // Barcha ko'rinishlarni yashirish
        document.querySelectorAll('.app-view').forEach(view => {
            view.classList.remove('active');
        });

        // Tanlangan ko'rinishni faollashtirish
        const targetView = document.getElementById(`${viewName}View`);
        if (targetView) {
            targetView.classList.add('active');
        }

        // Pastki navigatsiya paneli (Bottom Nav) tugmalarini faollashtirish va markazga keltirish
        const bottomNavItems = document.querySelectorAll('.bottom-nav-item');
        let activeBottomItem = null;
        bottomNavItems.forEach(item => {
            const itemMatch = item.getAttribute('data-view') === viewName;
            item.classList.toggle('active', itemMatch);
            if (itemMatch) {
                activeBottomItem = item;
            }
        });

        // Faol elementni pastki panel markaziga avtomatik keltirish (1-vazifa)
        if (activeBottomItem && viewName !== 'dashboard') {
            try {
                activeBottomItem.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            } catch (e) {
                try { activeBottomItem.scrollIntoView(); } catch (e2) {}
            }
        }

        // Sahifa sarlavhasi
        this.updatePageHeader(viewName);

        // Tegishli modulni ishga tushirish (POS savati xotirada saqlanadi!)
        try {
            switch (viewName) {
                case 'dashboard':
                    DashboardModule.init();
                    break;
                case 'products':
                    ProductsModule.init();
                    break;
                case 'pos':
                    POSModule.init();
                    break;
                case 'sales':
                    SalesModule.init();
                    break;
                case 'customers':
                    CustomersModule.init();
                    break;
                case 'debts':
                    if (window.DebtsModule) DebtsModule.init();
                    break;
                case 'returns':
                    if (window.ReturnsModule) ReturnsModule.init();
                    break;
                case 'suppliers':
                    SuppliersModule.init();
                    break;
                case 'expenses':
                    ExpensesModule.init();
                    break;
                case 'reports':
                    ReportsModule.init();
                    break;
                case 'settings':
                    SettingsModule.init();
                    break;
                case 'profile':
                    if (window.SettingsModule && typeof SettingsModule.renderProfileView === 'function') {
                        SettingsModule.renderProfileView();
                    }
                    break;
            }
        } catch (err) {
            console.error(`Error in module init for ${viewName}:`, err);
        }

        this.updateCounters();
        try {
            const cb = document.querySelector('.content-body');
            if (cb) cb.scrollTo({ top: 0, behavior: 'instant' });
            window.scrollTo(0, 0);
        } catch (e) {
            const cb = document.querySelector('.content-body');
            if (cb) cb.scrollTop = 0;
            window.scrollTo(0, 0);
        }
    },

    updatePageHeader(viewName) {
        const titles = {
            dashboard: { title: "Asosiy Menyu", sub: "BAZZAR savdo va ombor boshqaruvi" },
            products: { title: "Tovarlar Ombori", sub: "Mahsulotlar, tannarx, sotuv narxi va qoldiqlar" },
            pos: { title: "Sotuv (Kassa / POS)", sub: "Tezkor savdo, ikki valyuta va chek chiqarish" },
            sales: { title: "Savdolar Jurnali", sub: "Sanalar bo'yicha cheklar, foyda va to'lovlar" },
            customers: { title: "Mijozlar Bazasi", sub: "Mijozlar ro'yxati va batafsil profili" },
            debts: { title: "Qarzlar (Qarz Daftari)", sub: "Mijozlar qarzi, to'lovlar va nazorat" },
            returns: { title: "Qaytish (Vozvrat)", sub: "Qaytarilgan tovarlar va ombor kirimi" },
            suppliers: { title: "Ta'minot", sub: "Zavodlar va mahsulot yetkazib beruvchilar" },
            expenses: { title: "Kassa", sub: "Kassa aylanmasi, kirim-chiqim va biznes xarajatlari" },
            reports: { title: "Tahlil va Hisobotlar", sub: "Tanlangan kun, oy, yil bo'yicha moliyaviy tahlil" },
            settings: { title: "Sozlamalar", sub: "Do'kon, kassa, valyuta, chop etish va ko'rinish" },
            profile: { title: "Profil", sub: "Shaxsiy ma'lumotlar va do'kon boshqaruvi" }
        };

        const current = titles[viewName] || titles.dashboard;
        const titleEl = document.getElementById('pageMainTitle');
        const subEl = document.getElementById('pageSubTitle');

        if (titleEl) titleEl.textContent = current.title;
        if (subEl) subEl.textContent = current.sub;
    },

    async updateCounters() {
        const badge = document.getElementById('bottomNavLowStockBadge') || document.getElementById('sidebarLowStockBadge');
        if (badge) {
            try {
                const lowStockProducts = await Store.getLowStockProducts();
                const lowStockCount = lowStockProducts.length;
                if (lowStockCount > 0) {
                    badge.style.display = 'inline-block';
                    badge.textContent = lowStockCount;
                } else {
                    badge.style.display = 'none';
                }
            } catch (e) {
                badge.style.display = 'none';
            }
        }
        const debtBadge = document.getElementById('bottomNavDebtBadge');
        if (debtBadge) {
            try {
                const openDebts = Store.getUnifiedDebtEntries().filter(d => !d.isPaid && d.remainingUzs > 0);
                if (openDebts.length > 0) {
                    debtBadge.style.display = 'inline-block';
                    debtBadge.textContent = openDebts.length;
                } else {
                    debtBadge.style.display = 'none';
                }
            } catch (e) {
                debtBadge.style.display = 'none';
            }
        }
        if (window.Notifications && typeof Notifications.updateBadge === 'function') {
            try { Notifications.updateBadge(); } catch (e) {}
        }
    },

    // Eskirgan chaqiruvlarni qo'llab-quvvatlash
    updateSidebarCounters() {
        this.updateCounters();
    },

    async applyCompanyInfo() {
        try {
            const settings = await Store.getSettings();
            const storeName = (window.Auth && Auth.store && Auth.store.name) || settings.companyName || 'BAZZAR';
            document.querySelectorAll('.app-company-name').forEach(el => el.textContent = storeName);
            document.querySelectorAll('.app-user-name').forEach(el => el.textContent = settings.sellerName || 'Boshqaruvchi');
            const accLabel = document.getElementById('topbarAccountLabel');
            if (accLabel) accLabel.textContent = storeName;
            const profInit = document.getElementById('topbarProfileInitials');
            if (profInit && window.Utils && typeof Utils.getInitials === 'function') {
                const who = (window.Auth && Auth.profile && Auth.profile.full_name) || settings.sellerName || storeName;
                profInit.textContent = Utils.getInitials(who);
            }
        } catch (e) {
            console.warn("Could not load company info");
        }
    },

    initKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // ESC bosilganda barcha modallarni yopish
            if (e.key === 'Escape') {
                Utils.closeAllModals();
            }

            // F4 bosilganda Kassaga (POS) o'tish
            if (e.key === 'F4') {
                e.preventDefault();
                this.navigateTo('pos');
            }
        });
    },

    toggleMobileSidebar() {},
    closeMobileSidebar() {},

    // Mijozlar uchun veb-saytni ochish
    openWebsite(e) {
        if (e) e.preventDefault();
        try {
            window.open('../ANT/index.html', '_blank');
        } catch(err) {
            window.location.href = '../ANT/index.html';
        }
    }
};

window.App = App;

// DOM tayyor bo'lgach yoki darhol ilovani ishga tushirish
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}

// PWA Service Worker ro'yxatdan o'tkazish va real-time yangilanishni tekshirish
(function registerAdminPWA() {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const isSecureLocal = window.location.protocol === 'https:' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';
    if (!isSecureLocal) return;

    const hadController = Boolean(navigator.serviceWorker.controller);
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (hadController && !refreshing) {
            refreshing = true;
            window.location.reload();
        }
    });

    const register = () => {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
            .then((reg) => {
                reg.update().catch(() => {});
                document.addEventListener('visibilitychange', () => {
                    if (document.visibilityState === 'visible') {
                        reg.update().catch(() => {});
                    }
                });
            })
            .catch((err) => {
                console.warn('Admin Service Worker ulanishida ogohlantirish:', err);
            });
    };

    if (document.readyState === 'complete') {
        register();
    } else {
        window.addEventListener('load', register, { once: true });
    }
})();
