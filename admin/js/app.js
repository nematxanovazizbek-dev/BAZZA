/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Asosiy Dastur Boshqaruvi, Pastki Navigatsiya va SPA Router (App Controller)
 */

const App = {
    currentView: 'dashboard',
    historyStack: ['dashboard'],
    lastBackPressTime: 0,
    _initialized: false,
    _profileMenuOpen: false,

    init() {
        if (this._initialized) return;
        this._initialized = true;

        try {
            if (window.Theme) {
                window.Theme.init();
            }
        } catch (e) {
            console.warn("Theme init error:", e);
        }

        try { this.initClock(); } catch (e) {}
        try { this.initNetworkStatus(); } catch (e) {}
        try { this.initProfileMenuEvents(); } catch (e) {}
        try { this.initRouting(); } catch (e) {}
        try { this.initKeyboardWatcher(); } catch (e) {}
        try { this.updateCounters(); } catch (e) {}
        try { this.initKeyboardShortcuts(); } catch (e) {}
        try { this.applyCompanyInfo(); } catch (e) {}
        try { this.updateDockDividers(); } catch (e) {}

        const hash = window.location.hash.replace('#', '') || 'dashboard';
        this.navigateTo(hash, false, true);

        try {
            if (window.Auth && typeof window.Auth.init === 'function') {
                window.Auth.init();
            }
        } catch (e) {
            console.warn("Auth init error:", e);
        }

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

    // Jonli soat va sana ("Chorshanba, 30 dekabr", tabular-nums)
    initClock() {
        const WEEKDAYS_UZ = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
        const MONTHS_UZ = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];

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
                const weekday = WEEKDAYS_UZ[now.getDay()] || '';
                const day = now.getDate();
                const month = MONTHS_UZ[now.getMonth()] || '';
                dateEl.textContent = `${weekday}, ${day} ${month}`;
            }
        };

        updateClock();
        setInterval(updateClock, 1000);
    },

    // Internet onlayn / oflayn holati monitoringi (do'kon kapsulasi uchun)
    initNetworkStatus() {
        this.updateNetworkStatus();
        window.addEventListener('online', () => this.updateNetworkStatus());
        window.addEventListener('offline', () => this.updateNetworkStatus());
    },

    updateNetworkStatus() {
        const isOnline = typeof navigator !== 'undefined' ? navigator.onLine !== false : true;
        const pill = document.getElementById('topbarAccountBtn');
        const netLabel = document.getElementById('topbarNetLabel');

        if (pill) {
            pill.classList.toggle('is-online', isOnline);
            pill.classList.toggle('is-offline', !isOnline);
            pill.setAttribute('data-tooltip', isOnline ? "Do'kon holati: Onlayn" : "Do'kon holati: Oflayn");
        }
        if (netLabel) {
            netLabel.textContent = isOnline ? 'onlayn' : 'oflayn';
        }
    },

    // Tepa paneldagi Yangilash tugmasi
    async refreshApp(btnEl) {
        if (btnEl) {
            btnEl.classList.remove('is-spinning');
            void btnEl.offsetWidth;
            btnEl.classList.add('is-spinning');
            setTimeout(() => btnEl.classList.remove('is-spinning'), 660);
        }

        this.updateNetworkStatus();

        try {
            if (window.Store && typeof Store.syncAllFromCloud === 'function') {
                await Store.syncAllFromCloud(null, { silent: false });
            }
            if (navigator.onLine !== false && window.Store && typeof Store.syncUsdRateFromChannel === 'function') {
                await Store.syncUsdRateFromChannel({ silent: true });
            }
        } catch (e) {}

        try {
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistration().then(reg => {
                    if (reg) reg.update().catch(() => {});
                }).catch(() => {});
            }
        } catch (e) {}

        try { await this.applyCompanyInfo(); } catch (e) {}
        try { await this.updateCounters(); } catch (e) {}

        try {
            switch (this.currentView) {
                case 'dashboard': if (window.DashboardModule) DashboardModule.render(); break;
                case 'products': if (window.ProductsModule) ProductsModule.render(); break;
                case 'pos': if (window.POSModule) POSModule.render(); break;
                case 'sales': if (window.SalesModule) SalesModule.render(); break;
                case 'customers': if (window.CustomersModule) CustomersModule.render(); break;
                case 'debts': if (window.DebtsModule) DebtsModule.render(); break;
                case 'returns': if (window.ReturnsModule) ReturnsModule.render(); break;
                case 'suppliers': if (window.SuppliersModule) SuppliersModule.render(); break;
                case 'expenses': if (window.ExpensesModule) ExpensesModule.render(); break;
                case 'reports': if (window.ReportsModule) ReportsModule.render(); break;
                case 'settings': if (window.SettingsModule) SettingsModule.render(); break;
                case 'profile': if (window.SettingsModule && SettingsModule.renderProfileView) SettingsModule.renderProfileView(); break;
            }
        } catch (e) {}

        if (window.Utils && typeof Utils.showToast === 'function') {
            Utils.showToast("Ma'lumotlar yangilandi", "success", 2200);
        }
    },

    // Desktop Profil avatari menyusi (ism, rol, Sozlamalar)
    initProfileMenuEvents() {
        document.addEventListener('click', (e) => {
            if (!this._profileMenuOpen) return;
            const wrap = document.getElementById('topbarProfileWrap');
            if (wrap && !wrap.contains(e.target)) {
                this.closeProfileMenu();
            }
        });
        window.addEventListener('resize', () => {
            if (this._profileMenuOpen && window.innerWidth < 1024) {
                this.closeProfileMenu();
            }
        });
    },

    openProfile(event) {
        if (window.innerWidth < 1024) {
            this.closeProfileMenu();
            this.navigateTo('profile');
            return;
        }
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        this.toggleProfileMenu();
    },

    toggleProfileMenu() {
        if (this._profileMenuOpen) {
            this.closeProfileMenu();
        } else {
            this.renderProfileMenu();
            const wrap = document.getElementById('topbarProfileWrap');
            const btn = document.getElementById('topbarProfileBtn');
            if (wrap) wrap.classList.add('menu-open');
            if (btn) btn.setAttribute('aria-expanded', 'true');
            this._profileMenuOpen = true;
        }
    },

    closeProfileMenu() {
        const wrap = document.getElementById('topbarProfileWrap');
        const btn = document.getElementById('topbarProfileBtn');
        if (wrap) wrap.classList.remove('menu-open');
        if (btn) btn.setAttribute('aria-expanded', 'false');
        this._profileMenuOpen = false;
    },

    renderProfileMenu() {
        const menu = document.getElementById('topbarProfileMenu');
        if (!menu) return;

        let settings = {};
        try {
            if (window.Store && typeof Store.getSettings === 'function') {
                settings = Store.getSettings() || {};
            }
        } catch (e) {}

        const authOn = Boolean(window.Auth && Auth.isAuthenticated());
        const prof = (authOn && Auth.profile) || {};
        const store = (authOn && Auth.store) || {};
        const isOwner = authOn ? Auth.isOwner() : true;
        const storeName = store.name || settings.companyName || 'BAZZAR';
        const userName = prof.full_name || settings.sellerName || 'Boshqaruvchi';
        const roleLabel = isOwner ? 'Egasi' : 'Xodim';
        const initials = (window.Utils && typeof Utils.getInitials === 'function')
            ? Utils.getInitials(userName || storeName)
            : 'BZ';
        const esc = (s) => (window.Utils && typeof Utils.escapeHtml === 'function') ? Utils.escapeHtml(s) : String(s || '');

        menu.innerHTML = `
            <div class="prof-menu-head">
                <div class="prof-menu-avatar">${esc(initials)}</div>
                <div class="prof-menu-meta">
                    <div class="prof-menu-name">${esc(userName)}</div>
                    <div class="prof-menu-sub">
                        <span class="prof-menu-role">${esc(roleLabel)}</span>
                        <span class="prof-menu-store">${esc(storeName)}</span>
                    </div>
                </div>
            </div>
            <div class="prof-menu-sep"></div>
            <div class="prof-menu-list">
                <button type="button" class="prof-menu-item" role="menuitem" onclick="App.openSettingsSection('store')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                    <span>Sozlamalar</span>
                </button>
                <button type="button" class="prof-menu-item" role="menuitem" onclick="App.openSettingsSection('appearance')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                    <span>Ko'rinish va mavzu</span>
                </button>
                ${isOwner ? `
                <button type="button" class="prof-menu-item" role="menuitem" onclick="App.openSettingsSection('team')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    <span>Jamoa va ruxsatlar</span>
                </button>
                ` : ''}
                <button type="button" class="prof-menu-item" role="menuitem" onclick="App.openSettingsSection('backup')">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    <span>Zaxira nusxa</span>
                </button>
            </div>
            ${authOn ? `
            <div class="prof-menu-sep"></div>
            <button type="button" class="prof-menu-item is-danger" role="menuitem" onclick="App.closeProfileMenu(); if(window.SettingsModule && SettingsModule.handleLogout){SettingsModule.handleLogout();} else if(window.Auth){Auth.logout();}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                <span>Chiqish</span>
            </button>
            ` : ''}
        `;
    },

    openSettingsSection(sectionKey) {
        this.closeProfileMenu();
        this.navigateTo('settings');
        if (sectionKey && window.SettingsModule && typeof SettingsModule.scrollToSection === 'function') {
            setTimeout(() => {
                try { SettingsModule.scrollToSection(sectionKey); } catch (e) {}
            }, 60);
        }
    },

    updateDockDividers() {
        const isGroupVisible = (views) => views.some(v => {
            const btn = document.querySelector(`.bottom-nav-item[data-view="${v}"]`);
            return btn && btn.style.display !== 'none';
        });
        const g1 = isGroupVisible(['dashboard']);
        const g2 = isGroupVisible(['pos', 'sales', 'expenses', 'returns', 'customers', 'debts']);
        const g3 = isGroupVisible(['products', 'suppliers', 'reports', 'settings']);

        const d1 = document.getElementById('dockDivider1');
        const d2 = document.getElementById('dockDivider2');
        if (d1) d1.classList.toggle('is-hidden-group', !(g1 && (g2 || g3)));
        if (d2) d2.classList.toggle('is-hidden-group', !(g2 && g3));
    },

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

    initRouting() {
        const initialHash = window.location.hash.replace('#', '') || 'dashboard';
        this.historyStack = [initialHash];

        try {
            if (window.history && window.history.replaceState) {
                window.history.replaceState({ view: initialHash }, '', '#' + initialHash);
            }
        } catch (e) {}

        window.addEventListener('popstate', () => {
            if (this._profileMenuOpen) {
                this.closeProfileMenu();
                return;
            }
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

            const activeModal = document.querySelector('.modal.active');
            if (activeModal) {
                Utils.closeModal(activeModal.id);
                return;
            }

            if (this.historyStack.length > 1) {
                this.historyStack.pop();
                const previousView = this.historyStack[this.historyStack.length - 1];
                this.navigateTo(previousView, true);
            } else {
                const now = Date.now();
                if (now - this.lastBackPressTime < 2000) {
                    if (window.ReactNativeWebView) {
                        window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'EXIT_APP' }));
                    }
                    return;
                } else {
                    this.lastBackPressTime = now;
                    Utils.showToast("Chiqish uchun yana bir marta bosing", "info");
                    try {
                        if (window.history && window.history.pushState) {
                            window.history.pushState({ view: this.currentView }, '', '#' + this.currentView);
                        }
                    } catch (e) {}
                }
            }
        });
    },

    navigateTo(viewName, isFromBack = false, isInitial = false) {
        this.closeProfileMenu();

        const validViews = ['dashboard', 'products', 'pos', 'sales', 'customers', 'debts', 'returns', 'suppliers', 'expenses', 'reports', 'settings', 'profile'];
        if (!validViews.includes(viewName)) {
            viewName = 'dashboard';
        }

        if (window.Auth && Auth.isAuthenticated() && !Auth.canView(viewName)) {
            if (window.Utils) {
                Utils.showToast(window.I18n ? I18n.t('app.accessDenied') : "Bu bo'limga ruxsat yo'q", "warning");
            }
            viewName = 'dashboard';
        }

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

        const isHome = viewName === 'dashboard';
        document.documentElement.classList.toggle('is-home-view', isHome);
        document.body.classList.toggle('is-home-view', isHome);

        document.querySelectorAll('.app-view').forEach(view => {
            view.classList.remove('active');
        });

        const targetView = document.getElementById(`${viewName}View`);
        if (targetView) {
            targetView.classList.add('active');
        }

        const bottomNavItems = document.querySelectorAll('.bottom-nav-item');
        let activeBottomItem = null;
        bottomNavItems.forEach(item => {
            const itemMatch = item.getAttribute('data-view') === viewName;
            item.classList.toggle('active', itemMatch);
            if (itemMatch) {
                activeBottomItem = item;
            }
        });

        if (activeBottomItem && viewName !== 'dashboard' && window.innerWidth < 1024) {
            try {
                activeBottomItem.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            } catch (e) {
                try { activeBottomItem.scrollIntoView(); } catch (e2) {}
            }
        }

        this.updatePageHeader(viewName);

        try {
            switch (viewName) {
                case 'dashboard': DashboardModule.init(); break;
                case 'products': ProductsModule.init(); break;
                case 'pos': POSModule.init(); break;
                case 'sales': SalesModule.init(); break;
                case 'customers': CustomersModule.init(); break;
                case 'debts': if (window.DebtsModule) DebtsModule.init(); break;
                case 'returns': if (window.ReturnsModule) ReturnsModule.init(); break;
                case 'suppliers': SuppliersModule.init(); break;
                case 'expenses': ExpensesModule.init(); break;
                case 'reports': ReportsModule.init(); break;
                case 'settings': SettingsModule.init(); break;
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
            if (this._profileMenuOpen) {
                this.renderProfileMenu();
            }
        } catch (e) {
            console.warn("Could not load company info");
        }
    },

    initKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeProfileMenu();
                Utils.closeAllModals();
            }
            if (e.key === 'F4') {
                e.preventDefault();
                this.navigateTo('pos');
            }
        });
    },

    toggleMobileSidebar() {},
    closeMobileSidebar() {},

    openWebsite(e) {
        if (e) e.preventDefault();
        try {
            window.open('../ANT/index.html', '_blank');
        } catch (err) {
            window.location.href = '../ANT/index.html';
        }
    }
};

window.App = App;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}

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
