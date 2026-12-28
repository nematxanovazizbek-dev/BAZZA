/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Mahsulotlar va Ombor Moduli (OmborX uslubidagi zamonaviy dizayn)
 * - Ikki valyuta (so'm + $ USD)
 * - Veb-sayt holati (Saytda faol / Yashirin)
 * - Kategoriyalar, Min. qoldiq, Arxiv va Tez narx tahrirlash
 */

const ProductsModule = {
    archiveTab: 'active',          // 'active' | 'archived'
    currentCategory: 'all',
    currentStockFilter: 'all',     // 'all' | 'low' | 'out'
    currentWebsiteFilter: 'all',   // 'all' | 'published' | 'hidden'
    currentCurrencyFilter: 'all',  // 'all' | 'usd'
    currentSort: 'name_asc',       // 'name_asc' | 'stock_asc' | 'price_desc' | 'newest'
    searchQuery: '',
    viewMode: 'cards',             // 'cards' (2-ustun desktop / 1-ustun mobil) | 'grid' | 'table'

    init() {
        this.render();
    },

    _getBaseProducts(allProducts) {
        return (allProducts || []).filter(p => this.archiveTab === 'archived' ? !!p.isArchived : !p.isArchived);
    },

    _filterProducts(baseProducts) {
        let list = [...baseProducts];

        if (this.searchQuery) {
            const q = Utils.normalizeSearch(this.searchQuery);
            list = list.filter(p =>
                Utils.normalizeSearch(p.name).includes(q) ||
                Utils.normalizeSearch(p.id).includes(q) ||
                Utils.normalizeSearch(p.barcode).includes(q) ||
                Utils.normalizeSearch(p.model).includes(q) ||
                Utils.normalizeSearch(p.color).includes(q) ||
                Utils.normalizeSearch(p.size || p.dimensions).includes(q) ||
                Utils.normalizeSearch(p.category).includes(q) ||
                Utils.normalizeSearch(p.supplierName).includes(q)
            );
        }

        if (this.currentCategory !== 'all') {
            list = list.filter(p => p.category === this.currentCategory);
        }

        if (this.currentWebsiteFilter === 'published') {
            list = list.filter(p => p.isPublished !== false);
        } else if (this.currentWebsiteFilter === 'hidden') {
            list = list.filter(p => p.isPublished === false);
        }

        if (this.currentCurrencyFilter === 'usd') {
            list = list.filter(p => (p.priceCurrency || 'UZS').toUpperCase() === 'USD');
        }

        if (this.currentStockFilter === 'low') {
            list = list.filter(p => p.stock > 0 && p.stock <= p.minStock);
        } else if (this.currentStockFilter === 'out') {
            list = list.filter(p => p.stock <= 0);
        }

        list.sort((a, b) => {
            if (this.currentSort === 'name_asc') {
                return String(a.name || '').localeCompare(String(b.name || ''));
            }
            if (this.currentSort === 'stock_asc') {
                return (Number(a.stock) || 0) - (Number(b.stock) || 0);
            }
            if (this.currentSort === 'price_desc') {
                return (Store.getProductPrices(b).sellUzs || 0) - (Store.getProductPrices(a).sellUzs || 0);
            }
            if (this.currentSort === 'newest') {
                const ta = new Date(a.createdAt || 0).getTime();
                const tb = new Date(b.createdAt || 0).getTime();
                return tb - ta;
            }
            return 0;
        });

        return list;
    },

    async getFilteredProducts() {
        const all = await Store.getProducts();
        return this._filterProducts(this._getBaseProducts(all));
    },

    _computeKpi(baseProducts, settings) {
        const rate = Utils.getUsdRate(settings);
        let sellUzs = 0;
        let sellUsd = 0;
        let buyUzs = 0;
        let buyUsd = 0;
        let outCount = 0;
        let lowCount = 0;
        const unitTotals = {};

        baseProducts.forEach(p => {
            const stock = Math.max(0, Number(p.stock) || 0);
            const minStock = Math.max(0, Number(p.minStock) || 0);
            const prices = Store.getProductPrices(p, rate);

            sellUzs += prices.sellUzs * stock;
            sellUsd += prices.sellUsd * stock;
            buyUzs += prices.buyUzs * stock;
            buyUsd += prices.buyUsd * stock;

            if (stock <= 0) outCount++;
            else if (stock <= minStock) lowCount++;

            const rawUnit = String(p.unit || 'dona').trim() || 'dona';
            unitTotals[rawUnit] = (unitTotals[rawUnit] || 0) + stock;
        });

        sellUzs = Math.round(sellUzs);
        buyUzs = Math.round(buyUzs);
        sellUsd = Math.round(sellUsd * 100) / 100;
        buyUsd = Math.round(buyUsd * 100) / 100;
        const markupUzs = sellUzs - buyUzs;
        const markupUsd = Math.round((sellUsd - buyUsd) * 100) / 100;

        return {
            count: baseProducts.length,
            sellUzs,
            sellUsd,
            buyUzs,
            buyUsd,
            markupUzs,
            markupUsd,
            outCount,
            lowCount,
            unitTotals
        };
    },

    async render() {
        const container = document.getElementById('productsView');
        if (!container) return;

        const activeEl = document.activeElement;
        const wasSearchFocused = activeEl && activeEl.id === 'productSearchInput';
        const selStart = wasSearchFocused ? activeEl.selectionStart : null;
        const selEnd = wasSearchFocused ? activeEl.selectionEnd : null;

        try {
            const allProducts = await Store.getProducts();
            const settings = await Store.getSettings();
            const categories = Store.getCategories();

            const activeProducts = allProducts.filter(p => !p.isArchived);
            const archivedProducts = allProducts.filter(p => !!p.isArchived);
            const baseProducts = this.archiveTab === 'archived' ? archivedProducts : activeProducts;
            const filteredProducts = this._filterProducts(baseProducts);

            const lowAndOutActiveCount = activeProducts.filter(p => p.stock <= p.minStock).length;
            const lowCount = baseProducts.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
            const outCount = baseProducts.filter(p => p.stock <= 0).length;
            const pubCount = baseProducts.filter(p => p.isPublished !== false).length;
            const hiddenCount = baseProducts.filter(p => p.isPublished === false).length;
            const usdCount = baseProducts.filter(p => (p.priceCurrency || 'UZS').toUpperCase() === 'USD').length;

            const catCounts = {};
            baseProducts.forEach(p => {
                const c = p.category || '';
                catCounts[c] = (catCounts[c] || 0) + 1;
            });

            const kpi = this._computeKpi(baseProducts, settings);

            const donaTotal = kpi.unitTotals['dona'] || 0;
            const m2Total = kpi.unitTotals['m²'] || kpi.unitTotals['m2'] || 0;
            const extraUnits = Object.entries(kpi.unitTotals).filter(([u, val]) => u !== 'dona' && u !== 'm²' && u !== 'm2' && val > 0);

            container.innerHTML = `
                <div class="inv-page">
                    <!-- 1. Yuqori harakat tugmalari -->
                    <div class="inv-action-bar">
                        <button type="button" class="inv-action-btn" onclick="ProductsModule.openCategoriesModal()" title="Kategoriyalarni boshqarish">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>
                            <span>Kategoriyalar</span>
                        </button>

                        <button type="button" class="inv-action-btn" onclick="ProductsModule.openMinStockModal()" title="Kam qolgan tovar chegarasi">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                            <span>Min. qoldiq</span>
                            ${lowAndOutActiveCount > 0 ? `<span class="inv-btn-badge">${lowAndOutActiveCount}</span>` : ''}
                        </button>

                        <button type="button" class="inv-action-btn is-primary" onclick="ProductsModule.openAddProductModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            <span>+ Mahsulot</span>
                        </button>

                        <button type="button" class="inv-action-btn is-help" onclick="ProductsModule.openHelpModal()" aria-label="Sahifa haqida yordam" title="Sahifa haqida ma'lumot">
                            ?
                        </button>
                    </div>

                    <!-- 2. Zamonaviy 3 qatorli filtr va qidiruv kartochkasi -->
                    <div class="inv-filter-card">
                        <div class="inv-filter-row-1">
                            <div class="inv-search-wrap">
                                <svg class="inv-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                <input type="text" class="inv-search-input" id="productSearchInput" placeholder="Nomi, model, ID, artikul, rang yoki o'lcham bo'yicha qidirish" value="${Utils.escapeHtml(this.searchQuery)}">
                                ${this.searchQuery ? `<button type="button" class="inv-search-clear" onclick="ProductsModule.clearSearch()" title="Tozalash">&times;</button>` : ''}
                            </div>

                            <div class="inv-row1-controls">
                                <div class="inv-archive-switch" role="tablist">
                                    <button type="button" class="inv-archive-btn ${this.archiveTab === 'active' ? 'active' : ''}" onclick="ProductsModule.setArchiveTab('active')">
                                        Faollar <span class="inv-archive-cnt">${activeProducts.length}</span>
                                    </button>
                                    <button type="button" class="inv-archive-btn ${this.archiveTab === 'archived' ? 'active' : ''}" onclick="ProductsModule.setArchiveTab('archived')">
                                        Arxiv ${archivedProducts.length > 0 ? `<span class="inv-archive-cnt">${archivedProducts.length}</span>` : ''}
                                    </button>
                                </div>

                                <select class="inv-sort-select" id="productSortFilter" aria-label="Saralash">
                                    <option value="name_asc" ${this.currentSort === 'name_asc' ? 'selected' : ''}>Nomi bo'yicha</option>
                                    <option value="stock_asc" ${this.currentSort === 'stock_asc' ? 'selected' : ''}>Qoldiq bo'yicha</option>
                                    <option value="price_desc" ${this.currentSort === 'price_desc' ? 'selected' : ''}>Narx bo'yicha</option>
                                    <option value="newest" ${this.currentSort === 'newest' ? 'selected' : ''}>Yangi qo'shilgan</option>
                                </select>

                                <div class="inv-view-switch">
                                    <button type="button" class="inv-view-btn ${this.viewMode === 'cards' ? 'active' : ''}" onclick="ProductsModule.setViewMode('cards')" title="Ixcham kartochkalar">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/></svg>
                                    </button>
                                    <button type="button" class="inv-view-btn ${this.viewMode === 'grid' ? 'active' : ''}" onclick="ProductsModule.setViewMode('grid')" title="Rasm setkasi (Grid)">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                                    </button>
                                    <button type="button" class="inv-view-btn desktop-only-view ${this.viewMode === 'table' ? 'active' : ''}" onclick="ProductsModule.setViewMode('table')" title="Keng jadval">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div class="inv-pills-row">
                            <button type="button" class="inv-pill ${this.currentCategory === 'all' ? 'active' : ''}" onclick="ProductsModule.setCategory('all')">
                                <span>Barcha mahsulotlar</span>
                                <span class="inv-pill-cnt">${baseProducts.length}</span>
                            </button>
                            ${categories.map(cat => `
                                <button type="button" class="inv-pill ${this.currentCategory === cat.name ? 'active' : ''}" onclick="ProductsModule.setCategory('${Utils.escapeHtml(cat.name).replace(/'/g, "\\'")}')">
                                    <span class="inv-cat-dot" style="background-color: ${cat.color};"></span>
                                    <span>${Utils.escapeHtml(cat.name)}</span>
                                    <span class="inv-pill-cnt">${catCounts[cat.name] || 0}</span>
                                </button>
                            `).join('')}
                        </div>

                        <div class="inv-pills-row is-bordered">
                            <button type="button" class="inv-pill ${this.currentStockFilter === 'all' ? 'active' : ''}" onclick="ProductsModule.setStockFilter('all')">
                                <span>Hammasi</span>
                                <span class="inv-pill-cnt">${baseProducts.length}</span>
                            </button>
                            <button type="button" class="inv-pill is-warn ${this.currentStockFilter === 'low' ? 'active' : ''}" onclick="ProductsModule.setStockFilter('low')">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                                <span>Tugayapti</span>
                                <span class="inv-pill-cnt">${lowCount}</span>
                            </button>
                            <button type="button" class="inv-pill is-danger ${this.currentStockFilter === 'out' ? 'active' : ''}" onclick="ProductsModule.setStockFilter('out')">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                                <span>Mavjud emas</span>
                                <span class="inv-pill-cnt">${outCount}</span>
                            </button>

                            <span class="inv-pill-sep"></span>

                            <button type="button" class="inv-pill is-success ${this.currentWebsiteFilter === 'published' ? 'active' : ''}" onclick="ProductsModule.toggleWebsiteFilter('published')">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                                <span>Saytda faol</span>
                                <span class="inv-pill-cnt">${pubCount}</span>
                            </button>
                            <button type="button" class="inv-pill ${this.currentWebsiteFilter === 'hidden' ? 'active' : ''}" onclick="ProductsModule.toggleWebsiteFilter('hidden')">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                <span>Yashirin</span>
                                <span class="inv-pill-cnt">${hiddenCount}</span>
                            </button>
                            <button type="button" class="inv-pill ${this.currentCurrencyFilter === 'usd' ? 'active' : ''}" onclick="ProductsModule.toggleCurrencyFilter()">
                                <span>$ USD narx</span>
                                <span class="inv-pill-cnt">${usdCount}</span>
                            </button>
                        </div>
                    </div>

                    <!-- 3. Ombor KPI Xulosa Bloki -->
                    <div class="inv-kpi-card">
                        <div class="inv-kpi-main">
                            <div class="inv-kpi-main-label">OMBOR SOTUV NARXIDA</div>
                            <div class="inv-kpi-main-val">${Utils.formatMoney(kpi.sellUzs)}</div>
                            <div class="inv-kpi-main-usd">${Utils.formatUsd(kpi.sellUsd)}</div>
                            <div class="inv-kpi-main-markup">
                                <span>Ustama: ${kpi.markupUzs >= 0 ? '+' : ''}${Utils.formatMoney(kpi.markupUzs)}</span>
                                <span style="opacity: 0.85;">(${kpi.markupUsd >= 0 ? '+' : ''}${Utils.formatUsd(kpi.markupUsd)})</span>
                            </div>
                            <div class="inv-kpi-main-note">${this.archiveTab === 'archived' ? 'arxivlangan mahsulotlar' : 'butun faol ombor'}</div>
                        </div>

                        <div class="inv-kpi-cells">
                            <div class="inv-kpi-cell">
                                <span class="inv-kpi-cell-lbl">Ombor xarid narxida</span>
                                <span class="inv-kpi-cell-val is-amber">${Utils.formatMoney(kpi.buyUzs)}</span>
                                <span class="inv-kpi-cell-sub">${Utils.formatUsd(kpi.buyUsd)}</span>
                            </div>

                            <div class="inv-kpi-cell">
                                <span class="inv-kpi-cell-lbl">Mahsulotlar</span>
                                <span class="inv-kpi-cell-val">${Utils.formatNumber(kpi.count)}</span>
                                <span class="inv-kpi-cell-sub">${this.archiveTab === 'archived' ? 'arxiv' : 'faol'}</span>
                            </div>

                            <div class="inv-kpi-cell">
                                <span class="inv-kpi-cell-lbl">Omborda jami, dona</span>
                                <span class="inv-kpi-cell-val">${Utils.formatNumber(donaTotal)}</span>
                                <span class="inv-kpi-cell-sub">dona</span>
                            </div>

                            <div class="inv-kpi-cell">
                                <span class="inv-kpi-cell-lbl">Omborda jami, m²</span>
                                <span class="inv-kpi-cell-val">${Utils.formatNumber(m2Total)}</span>
                                <span class="inv-kpi-cell-sub">m²</span>
                            </div>

                            ${extraUnits.map(([unitName, total]) => `
                                <div class="inv-kpi-cell">
                                    <span class="inv-kpi-cell-lbl">Omborda jami, ${Utils.escapeHtml(unitName)}</span>
                                    <span class="inv-kpi-cell-val">${Utils.formatNumber(total)}</span>
                                    <span class="inv-kpi-cell-sub">${Utils.escapeHtml(unitName)}</span>
                                </div>
                            `).join('')}

                            <button type="button" class="inv-kpi-cell is-clickable ${this.currentStockFilter === 'out' ? 'is-active-danger' : ''}" onclick="ProductsModule.toggleStockFilterFromKpi('out')" title="Mavjud emas mahsulotlarni ko'rish">
                                <span class="inv-kpi-cell-lbl">Mavjud emas</span>
                                <span class="inv-kpi-cell-val is-danger">${kpi.outCount}</span>
                                <span class="inv-kpi-cell-sub">0 qoldiq</span>
                            </button>

                            <button type="button" class="inv-kpi-cell is-clickable ${this.currentStockFilter === 'low' ? 'is-active-warn' : ''}" onclick="ProductsModule.toggleStockFilterFromKpi('low')" title="Tugayotgan mahsulotlarni ko'rish">
                                <span class="inv-kpi-cell-lbl">Tugayapti</span>
                                <span class="inv-kpi-cell-val is-amber">${kpi.lowCount}</span>
                                <span class="inv-kpi-cell-sub">min. chegarada</span>
                            </button>
                        </div>
                    </div>

                    <!-- 4. Mahsulotlar Ro'yxati -->
                    <div id="invProductsListSlot">
                        ${filteredProducts.length === 0
                            ? this.renderEmptyState()
                            : (this.viewMode === 'table'
                                ? `<div class="card" style="margin-bottom: 0;">${this.renderTableView(filteredProducts, settings)}</div>`
                                : (this.viewMode === 'grid'
                                    ? this.renderGridView(filteredProducts, settings)
                                    : this.renderCardsView(filteredProducts, settings)))
                        }
                    </div>
                </div>
            `;

            this.attachEventListeners();

            if (wasSearchFocused) {
                const newInput = document.getElementById('productSearchInput');
                if (newInput) {
                    newInput.focus();
                    try {
                        if (selStart !== null && selEnd !== null) {
                            newInput.setSelectionRange(selStart, selEnd);
                        }
                    } catch (e) {}
                }
            }
        } catch (error) {
            console.error("Error loading products:", error);
            container.innerHTML = `<div class="empty-state">
                <div class="empty-icon" style="color:var(--danger)">⚠️</div>
                <h3>Xatolik yuz berdi</h3>
                <p>Ma'lumotlarni yuklashda xatolik yuz berdi. Sahifani qayta yangilang.</p>
            </div>`;
        }
    },

    setArchiveTab(tab) {
        this.archiveTab = tab === 'archived' ? 'archived' : 'active';
        this.currentStockFilter = 'all';
        this.render();
    },

    setCategory(cat) {
        this.currentCategory = cat;
        this.render();
    },

    setStockFilter(val) {
        this.currentStockFilter = val;
        this.render();
    },

    toggleStockFilterFromKpi(val) {
        this.currentStockFilter = this.currentStockFilter === val ? 'all' : val;
        this.render();
    },

    toggleWebsiteFilter(val) {
        this.currentWebsiteFilter = this.currentWebsiteFilter === val ? 'all' : val;
        this.render();
    },

    toggleCurrencyFilter() {
        this.currentCurrencyFilter = this.currentCurrencyFilter === 'usd' ? 'all' : 'usd';
        this.render();
    },

    setViewMode(mode) {
        this.viewMode = mode;
        this.render();
    },

    clearSearch() {
        this.searchQuery = '';
        this.render();
        const input = document.getElementById('productSearchInput');
        if (input) input.focus();
    },

    getProductThumbHTML(p, compact = false) {
        const hasUrl = p.image && (p.image.startsWith('http') || p.image.startsWith('./') || p.image.startsWith('data:') || p.image.startsWith('/'));
        if (compact) {
            if (hasUrl) {
                return `<div class="inv-thumb-box"><img src="${p.image}" alt="${Utils.escapeHtml(p.name)}"></div>`;
            }
            if (p.image && p.image !== 'default-panel' && !p.image.includes('/') && !p.image.includes(':')) {
                return `<div class="inv-thumb-box"><div class="product-thumb ${Utils.escapeHtml(p.image)}"></div></div>`;
            }
            return `
                <div class="inv-thumb-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="width: 22px; height: 22px;"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                </div>
            `;
        }

        if (hasUrl) {
            return `<img src="${p.image}" alt="${Utils.escapeHtml(p.name)}" class="product-thumb-img" style="width: 44px; height: 44px; border-radius: var(--radius); object-fit: cover; border: 1px solid var(--border-color); background-color: var(--surface-2);">`;
        }
        if (p.image && p.image !== 'default-panel' && !p.image.includes('/') && !p.image.includes(':')) {
            return `<div class="product-thumb ${Utils.escapeHtml(p.image)}"></div>`;
        }
        return `
            <div style="width: 44px; height: 44px; border-radius: var(--radius); background-color: var(--surface-2); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; color: var(--text-light); flex-shrink: 0;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 20px; height: 20px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
            </div>
        `;
    },

    _renderActionButtons(p) {
        const isPub = p.isPublished !== false;
        const globeSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`;
        const lockSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;
        const editSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
        const restoreSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`;

        if (p.isArchived) {
            return `
                <button type="button" class="inv-icon-btn is-pub" onclick="ProductsModule.toggleArchive('${p.id}')" title="Faol omborga qaytarish">${restoreSvg}</button>
                <button type="button" class="inv-icon-btn" onclick="ProductsModule.openEditProductModal('${p.id}')" title="Tahrirlash">${editSvg}</button>
            `;
        }

        return `
            <button type="button" class="inv-icon-btn ${isPub ? 'is-pub' : 'is-hidden'}" onclick="ProductsModule.togglePublish('${p.id}')" title="${isPub ? 'Saytda faol (yashirish uchun bosing)' : 'Yashirin (saytda faollashtirish uchun bosing)'}">
                ${isPub ? globeSvg : lockSvg}
            </button>
            <button type="button" class="inv-icon-btn" onclick="ProductsModule.openEditProductModal('${p.id}')" title="Tahrirlash">
                ${editSvg}
            </button>
        `;
    },

    renderCardsView(products, settings) {
        const mode = Utils.getCurrencyMode(settings);
        const editMiniSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;

        return `
            <div class="inv-cards-grid">
                ${products.map(p => {
                    const isOut = p.stock <= 0;
                    const isLow = !isOut && p.stock <= p.minStock;
                    const stockClass = isOut ? 'is-out' : (isLow ? 'is-low' : 'is-ok');
                    const prices = Store.getProductPrices(p);
                    const catColor = Store.getCategoryColor(p.category);
                    const specsParts = [];
                    if (p.color) specsParts.push(Utils.escapeHtml(p.color));
                    if (p.size || p.dimensions) specsParts.push(Utils.escapeHtml(p.size || p.dimensions));
                    const specsText = specsParts.join(' · ');

                    const sellPrimary = mode === 'usd' ? Utils.formatUsd(prices.sellUsd) : Utils.formatMoney(prices.sellUzs);
                    const sellSecondary = mode === 'both' ? Utils.formatUsd(prices.sellUsd) : '';
                    const buyLine = mode === 'usd'
                        ? `xarid ${Utils.formatUsd(prices.buyUsd)}`
                        : (mode === 'uzs'
                            ? `xarid ${Utils.formatMoney(prices.buyUzs)}`
                            : `xarid ${Utils.formatMoney(prices.buyUzs)} (${Utils.formatUsd(prices.buyUsd)})`);

                    const actionsHtml = this._renderActionButtons(p);

                    return `
                        <div class="inv-prod-card ${p.isArchived ? 'is-archived' : ''}">
                            <div class="inv-card-top">
                                ${this.getProductThumbHTML(p, true)}
                                <div class="inv-card-info">
                                    <div class="inv-card-name" title="${Utils.escapeHtml(p.name)}">${Utils.escapeHtml(p.name)}</div>
                                    <div class="inv-card-meta">
                                        <span class="inv-meta-cat">
                                            <span class="inv-cat-dot" style="background-color: ${catColor};"></span>
                                            <span>${Utils.escapeHtml(p.category || '-')}</span>
                                        </span>
                                        <span class="inv-meta-sep">·</span>
                                        <span>ID: ${Utils.escapeHtml(p.id)}</span>
                                        ${specsText ? `<span class="inv-meta-sep">·</span><span>${specsText}</span>` : ''}
                                        ${prices.currency === 'USD' ? `<span class="inv-meta-usd-tag">$ USD</span>` : ''}
                                    </div>
                                </div>
                                <div class="inv-card-top-actions mobile-actions-slot">
                                    ${actionsHtml}
                                </div>
                            </div>

                            <div class="inv-card-bottom">
                                <div class="inv-price-block">
                                    <div class="inv-sell-row">
                                        <span class="inv-sell-uzs">${sellPrimary}</span>
                                        ${sellSecondary ? `<span class="inv-sell-usd">· ${sellSecondary}</span>` : ''}
                                        <button type="button" class="inv-price-edit-btn" onclick="ProductsModule.openQuickPriceModal('${p.id}')" title="Narxni tez tahrirlash">
                                            ${editMiniSvg}
                                        </button>
                                    </div>
                                    <div class="inv-buy-row">${buyLine}</div>
                                </div>

                                <button type="button" class="inv-stock-pill ${stockClass}" onclick="ProductsModule.openStockAdjustModal('${p.id}')" title="Qoldiqni o'zgartirish (Kirim / Chiqim)">
                                    ${Utils.formatNumber(p.stock)} ${Utils.escapeHtml(p.unit || 'dona')}
                                </button>

                                <div class="inv-desktop-actions-slot">
                                    ${actionsHtml}
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderTableView(products, settings) {
        return `
            <div class="table-responsive">
                <table class="table products-table">
                    <thead>
                        <tr>
                            <th class="col-product">Mahsulot / Model</th>
                            <th class="col-category desktop-col">Kategoriya</th>
                            <th class="col-status desktop-col">Sayt Holati</th>
                            <th class="col-specs desktop-col">Rangi & O'lchami</th>
                            <th class="col-buy desktop-col">Tan narx</th>
                            <th class="col-price" style="white-space: nowrap;">Sotuv narxi</th>
                            <th class="col-stock" style="white-space: nowrap;">Qoldiq</th>
                            <th class="col-actions" style="text-align: right; white-space: nowrap;">Amallar</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${products.map(p => {
                            const isLow = p.stock <= p.minStock && p.stock > 0;
                            const isOut = p.stock <= 0;
                            const isPub = p.isPublished !== false;
                            const prices = Store.getProductPrices(p);
                            const catColor = Store.getCategoryColor(p.category);
                            return `
                                <tr>
                                    <td class="col-product">
                                        <div class="product-cell">
                                            ${this.getProductThumbHTML(p)}
                                            <div class="product-info-box">
                                                <div class="product-meta-name" style="font-weight: 700;">${Utils.escapeHtml(p.name)}</div>
                                                <div class="product-meta-sub">ID: ${Utils.escapeHtml(p.id)} ${p.barcode ? `| ${Utils.escapeHtml(p.barcode)}` : ''} ${p.model ? `| ${Utils.escapeHtml(p.model)}` : ''}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="col-category desktop-col">
                                        <span class="inv-meta-cat">
                                            <span class="inv-cat-dot" style="background-color: ${catColor};"></span>
                                            <span>${Utils.escapeHtml(p.category || '-')}</span>
                                        </span>
                                    </td>
                                    <td class="col-status desktop-col">
                                        <div style="display: flex; flex-direction: column; gap: 4px; align-items: flex-start;">
                                            <span class="badge ${isPub ? 'badge-success' : 'badge-gray'}" style="cursor: pointer;" onclick="ProductsModule.togglePublish('${p.id}')" title="Bosib o'zgartirish">
                                                ${isPub ? '🟢 Saytda faol' : '🔒 Yashirin'}
                                            </span>
                                            ${prices.currency === 'USD' ? '<span class="badge badge-info" style="font-size: 10px;">$ USD narx</span>' : ''}
                                        </div>
                                    </td>
                                    <td class="col-specs desktop-col">
                                        <div style="font-weight: 500;">${Utils.escapeHtml(p.color || '-')}</div>
                                        <small style="color: var(--text-muted);">${Utils.escapeHtml(p.size || '-')}</small>
                                    </td>
                                    <td class="col-buy desktop-col" style="color: var(--text-muted);">${Utils.formatDual(prices.buyUzs, prices.buyUsd, { html: true, settings })}</td>
                                    <td class="col-price" style="white-space: nowrap;">
                                        <strong style="color: var(--primary); font-size: 14.5px; white-space: nowrap;">${Utils.formatDual(prices.sellUzs, prices.sellUsd, { html: true, settings })}</strong>
                                    </td>
                                    <td class="col-stock" style="white-space: nowrap;">
                                        <button type="button" class="inv-stock-pill ${isOut ? 'is-out' : (isLow ? 'is-low' : 'is-ok')}" onclick="ProductsModule.openStockAdjustModal('${p.id}')">
                                            ${p.stock} ${p.unit}
                                        </button>
                                    </td>
                                    <td class="col-actions" style="text-align: right; white-space: nowrap;">
                                        <div class="table-actions" style="justify-content: flex-end;">
                                            ${this._renderActionButtons(p)}
                                            <button type="button" class="inv-icon-btn is-danger" onclick="ProductsModule.deleteProduct('${p.id}')" title="O'chirish">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    },

    renderGridView(products, settings) {
        return `
            <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px;">
                ${products.map(p => {
                    const isOut = p.stock <= 0;
                    const isLow = !isOut && p.stock <= p.minStock;
                    const isPub = p.isPublished !== false;
                    const prices = Store.getProductPrices(p);
                    const catColor = Store.getCategoryColor(p.category);
                    const hasUrlImg = p.image && (p.image.startsWith('http') || p.image.startsWith('./') || p.image.startsWith('data:'));

                    return `
                        <div class="pos-product-card" style="cursor: default;">
                            <div class="pos-card-texture ${hasUrlImg ? '' : (p.image || 'marble-gold')}" style="${hasUrlImg ? `background-image: url('${p.image}'); background-size: cover; background-position: center;` : ''}">
                                <div style="display: flex; gap: 4px;">
                                    <span class="badge ${isPub ? 'badge-success' : 'badge-gray'}" style="font-size: 10px; padding: 2px 6px;">
                                        ${isPub ? '🌐 Saytda' : '🔒 Yashirin'}
                                    </span>
                                    <span class="pos-stock-tag ${isOut ? 'badge-danger' : (isLow ? 'badge-warning' : '')}">
                                        ${p.stock} ${p.unit}
                                    </span>
                                </div>
                            </div>
                            <div class="inv-card-meta" style="margin-bottom: 4px;">
                                <span class="inv-meta-cat">
                                    <span class="inv-cat-dot" style="background-color: ${catColor};"></span>
                                    <span>${Utils.escapeHtml(p.category || '-')}</span>
                                </span>
                                ${prices.currency === 'USD' ? '<span class="inv-meta-usd-tag">$ USD</span>' : ''}
                            </div>
                            <div class="pos-product-name" style="height: auto; margin-bottom: 6px;">${Utils.escapeHtml(p.name)}</div>
                            <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 8px;">
                                ${Utils.escapeHtml([p.color, p.size].filter(Boolean).join(' · ') || 'ID: ' + p.id)}
                            </div>
                            <div style="margin-top: auto; padding-top: 8px; border-top: 1px solid var(--border-light); display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                                <div>
                                    <div class="pos-product-price">${Utils.formatDual(prices.sellUzs, prices.sellUsd, { html: true, settings })}</div>
                                </div>
                                <div style="display: flex; gap: 5px;">
                                    ${this._renderActionButtons(p)}
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderEmptyState() {
        const isArch = this.archiveTab === 'archived';
        return `
            <div class="card">
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/></svg>
                    </div>
                    <div class="empty-state-title">${isArch ? "Arxivda mahsulot yo'q" : "Mahsulot topilmadi"}</div>
                    <div class="empty-state-desc">${isArch ? "Arxivlangan mahsulotlar shu yerda ko'rinadi." : "Tanlangan qidiruv yoki filtr mezonlariga mos mahsulot topilmadi."}</div>
                    ${!isArch ? `<button type="button" class="btn btn-primary" onclick="ProductsModule.openAddProductModal()">+ Mahsulot Qo'shish</button>` : ''}
                </div>
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('productSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
            }, 200));
        }

        const sortFilter = document.getElementById('productSortFilter');
        if (sortFilter) {
            sortFilter.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.render();
            });
        }
    },

    // ==========================================
    // YORDAM, KATEGORIYALAR, MIN. QOLDIQ, TEZ NARX
    // ==========================================
    openHelpModal() {
        Utils.openModal('productsHelpModal');
    },

    syncCategorySelect(selectedCategory = '') {
        const select = document.getElementById('prodFormCategory');
        if (!select) return;
        const cats = Store.getCategories();
        const names = cats.map(c => c.name);
        if (selectedCategory && !names.includes(selectedCategory)) {
            names.push(selectedCategory);
        }
        select.innerHTML = names.map(name =>
            `<option value="${Utils.escapeHtml(name)}" ${name === selectedCategory ? 'selected' : ''}>${Utils.escapeHtml(name)}</option>`
        ).join('');
    },

    openCategoriesModal() {
        this.renderCategoriesModalBody();
        Utils.openModal('categoriesModal');
    },

    renderCategoriesModalBody() {
        const body = document.getElementById('categoriesModalBody');
        if (!body) return;
        const cats = Store.getCategories();
        const products = Store.getProducts().filter(p => !p.isArchived);

        body.innerHTML = `
            <form class="inv-cat-add-form" onsubmit="ProductsModule.addCategoryFromModal(event)">
                <input type="color" id="newCatColorInput" class="inv-cat-color-input" value="#2563eb" title="Kategoriya rangi">
                <input type="text" id="newCatNameInput" class="form-control" style="flex: 1; min-width: 160px;" placeholder="Yangi kategoriya nomi..." required>
                <button type="submit" class="btn btn-primary btn-sm" style="min-height: 42px;">+ Qo'shish</button>
            </form>

            <div class="inv-cat-list">
                ${cats.map(c => {
                    const cnt = products.filter(p => p.category === c.name).length;
                    const escaped = Utils.escapeHtml(c.name).replace(/'/g, "\\'");
                    return `
                        <div class="inv-cat-row">
                            <div class="inv-cat-row-left">
                                <span class="inv-cat-dot" style="width: 12px; height: 12px; background-color: ${c.color};"></span>
                                <span style="font-weight: 600; font-size: 14px; color: var(--text-main);">${Utils.escapeHtml(c.name)}</span>
                                <span class="inv-pill-cnt">${cnt} ta</span>
                            </div>
                            <button type="button" class="inv-icon-btn is-danger" onclick="ProductsModule.deleteCategoryFromModal('${escaped}')" title="Ro'yxatdan o'chirish">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    addCategoryFromModal(event) {
        if (event) event.preventDefault();
        const nameInput = document.getElementById('newCatNameInput');
        const colorInput = document.getElementById('newCatColorInput');
        const name = (nameInput?.value || '').trim();
        const color = colorInput?.value || '#2563eb';
        if (!name) return;

        Store.addCategory(name, color);
        Utils.showToast(`"${name}" kategoriyasi saqlandi`, "success");
        this.renderCategoriesModalBody();
        this.render();
    },

    deleteCategoryFromModal(name) {
        const products = Store.getProducts().filter(p => p.category === name);
        if (products.length > 0) {
            Utils.showToast(`Bu kategoriyada ${products.length} ta mahsulot bor. Avval ularning kategoriyasini o'zgartiring.`, "warning");
            return;
        }
        Store.deleteCategory(name);
        if (this.currentCategory === name) this.currentCategory = 'all';
        Utils.showToast("Kategoriya o'chirildi", "success");
        this.renderCategoriesModalBody();
        this.render();
    },

    openMinStockModal() {
        this.renderMinStockModalBody();
        Utils.openModal('minStockModal');
    },

    renderMinStockModalBody() {
        const body = document.getElementById('minStockModalBody');
        if (!body) return;
        const active = Store.getProducts().filter(p => !p.isArchived);
        const lowList = active
            .filter(p => p.stock <= p.minStock)
            .sort((a, b) => (a.stock || 0) - (b.stock || 0));

        body.innerHTML = `
            <div class="inv-minstock-global">
                <div style="flex: 1; min-width: 170px;">
                    <label class="form-label" style="margin-bottom: 4px;">Barcha faol tovarlar uchun umumiy chegara</label>
                    <input type="number" id="globalMinStockInput" class="form-control" min="0" placeholder="Masalan: 10" value="10">
                </div>
                <button type="button" class="btn btn-primary btn-sm" style="min-height: 44px;" onclick="ProductsModule.applyGlobalMinStock()">Hammaga qo'llash</button>
            </div>

            <div style="font-size: 13px; font-weight: 700; color: var(--text-muted); margin-bottom: 8px; text-transform: uppercase;">
                Kam qolgan va tugagan tovarlar (${lowList.length} ta)
            </div>

            ${lowList.length === 0 ? `
                <div class="cp-empty-note" style="text-align: center;">Barcha mahsulotlar qoldig'i yetarli darajada!</div>
            ` : `
                <div class="inv-minstock-list">
                    ${lowList.map(p => `
                        <div class="inv-minstock-row">
                            <div style="min-width: 0; flex: 1;">
                                <div style="font-weight: 700; font-size: 13.5px; color: var(--text-main);">${Utils.escapeHtml(p.name)}</div>
                                <div style="font-size: 12px; color: var(--text-muted);">
                                    Qoldiq: <strong style="color: ${p.stock <= 0 ? 'var(--danger)' : 'var(--warning)'};">${p.stock} ${Utils.escapeHtml(p.unit || 'dona')}</strong>
                                </div>
                            </div>
                            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                                <label style="font-size: 11.5px; color: var(--text-muted);">Min:</label>
                                <input type="number" min="0" value="${p.minStock}" style="width: 68px; min-height: 34px; padding: 4px 8px;" class="form-control" onchange="ProductsModule.updateSingleMinStock('${p.id}', this.value)">
                            </div>
                        </div>
                    `).join('')}
                </div>
            `}
        `;
    },

    applyGlobalMinStock() {
        const val = Number(document.getElementById('globalMinStockInput')?.value);
        if (isNaN(val) || val < 0) {
            Utils.showToast("Minimal chegarani to'g'ri kiriting", "warning");
            return;
        }
        const active = Store.getProducts().filter(p => !p.isArchived);
        active.forEach(p => Store.updateProduct(p.id, { minStock: val }));
        Utils.showToast(`Barcha faol tovarlar minimal chegarasi ${val} qilib belgilandi`, "success");
        this.renderMinStockModalBody();
        this.render();
        if (window.App) App.updateCounters();
    },

    updateSingleMinStock(id, val) {
        const num = Math.max(0, Number(val) || 0);
        Store.updateProduct(id, { minStock: num });
        Utils.showToast("Minimal chegara yangilandi", "success");
        this.renderMinStockModalBody();
        this.render();
        if (window.App) App.updateCounters();
    },

    openQuickPriceModal(id) {
        const product = Store.getProductById(id);
        if (!product) return;
        const pCur = (product.priceCurrency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        const prices = Store.getProductPrices(product);

        document.getElementById('qpProductId').value = product.id;
        document.getElementById('qpProductName').textContent = product.name;
        document.getElementById('qpCurrency').value = pCur;
        document.getElementById('qpBuyPrice').value = pCur === 'USD' ? prices.buyUsd : prices.buyUzs;
        document.getElementById('qpSellPrice').value = pCur === 'USD' ? prices.sellUsd : prices.sellUzs;
        this.updateQuickPricePreview();
        Utils.openModal('quickPriceModal');
    },

    updateQuickPricePreview() {
        const cur = document.getElementById('qpCurrency')?.value || 'UZS';
        const isUsd = cur === 'USD';
        const rate = Utils.getUsdRate();
        const buyRaw = Number(document.getElementById('qpBuyPrice')?.value) || 0;
        const sellRaw = Number(document.getElementById('qpSellPrice')?.value) || 0;
        const buyUzs = isUsd ? Utils.toUzs(buyRaw, rate) : Math.round(buyRaw);
        const sellUzs = isUsd ? Utils.toUzs(sellRaw, rate) : Math.round(sellRaw);
        const buyUsd = isUsd ? buyRaw : Utils.toUsd(buyRaw, rate);
        const sellUsd = isUsd ? sellRaw : Utils.toUsd(sellRaw, rate);
        const diffUzs = sellUzs - buyUzs;
        const diffUsd = Math.round((sellUsd - buyUsd) * 100) / 100;

        const box = document.getElementById('qpPreviewBox');
        if (box) {
            box.innerHTML = `
                <div><strong>Sotuv:</strong> ${Utils.formatMoney(sellUzs)} (${Utils.formatUsd(sellUsd)})</div>
                <div><strong>Xarid:</strong> ${Utils.formatMoney(buyUzs)} (${Utils.formatUsd(buyUsd)})</div>
                <div style="color: ${diffUzs >= 0 ? 'var(--success)' : 'var(--danger)'}; font-weight: 700;">
                    Ustama: ${diffUzs >= 0 ? '+' : ''}${Utils.formatMoney(diffUzs)} (${diffUsd >= 0 ? '+' : ''}${Utils.formatUsd(diffUsd)})
                </div>
            `;
        }
    },

    async saveQuickPrice(event) {
        if (event) event.preventDefault();
        const id = document.getElementById('qpProductId')?.value;
        const cur = (document.getElementById('qpCurrency')?.value || 'UZS').toUpperCase();
        const buyRaw = Number(document.getElementById('qpBuyPrice')?.value) || 0;
        const sellRaw = Number(document.getElementById('qpSellPrice')?.value) || 0;
        if (!id || sellRaw <= 0) {
            Utils.showToast("Sotuv narxini to'g'ri kiriting", "warning");
            return;
        }
        const updates = cur === 'USD'
            ? { priceCurrency: 'USD', buyPriceUsd: buyRaw, sellPriceUsd: sellRaw }
            : { priceCurrency: 'UZS', buyPrice: buyRaw, sellPrice: sellRaw };
        await Store.updateProduct(id, updates);
        Utils.closeModal('quickPriceModal');
        Utils.showToast("Narx muvaffaqiyatli yangilandi", "success");
        this.render();
    },

    async toggleArchive(id) {
        const product = await Store.getProductById(id);
        if (!product) return;
        const nextArchived = !product.isArchived;
        await Store.updateProduct(id, { isArchived: nextArchived });
        Utils.showToast(nextArchived ? "Mahsulot arxivga o'tkazildi" : "Mahsulot faol omborga qaytarildi", "success");
        this.render();
        if (window.App) App.updateCounters();
    },

    async toggleArchiveFromForm() {
        const id = (document.getElementById('prodFormId')?.value || '').trim();
        if (!id) return;
        await this.toggleArchive(id);
        Utils.closeModal('productFormModal');
    },

    // ==========================================
    // MAHSULOT QO'SHISH / TAHRIRLASH MODALLARI
    // ==========================================
    openAddProductModal() {
        const form = document.getElementById('productForm');
        if (form) form.reset();

        this.syncCategorySelect(this.currentCategory !== 'all' ? this.currentCategory : '');

        document.getElementById('productFormModalTitle').innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; color: var(--primary);"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
            Yangi Mahsulot Qo'shish
        `;
        document.getElementById('prodFormSubmitBtn').innerHTML = `➕ Mahsulotni Qo‘shish`;

        const archBtn = document.getElementById('prodFormArchiveBtn');
        if (archBtn) archBtn.style.display = 'none';

        this._editingProduct = null;
        document.getElementById('prodFormId').value = '';
        document.getElementById('prodFormCustomId').value = `PNL-${Math.floor(100 + Math.random() * 900)}`;
        if (document.getElementById('prodFormBarcode')) document.getElementById('prodFormBarcode').value = '';
        if (document.getElementById('prodFormModel')) document.getElementById('prodFormModel').value = '';
        if (document.getElementById('prodFormIsPublished')) document.getElementById('prodFormIsPublished').value = 'true';
        if (document.getElementById('prodFormIsFeatured')) document.getElementById('prodFormIsFeatured').value = 'false';
        if (document.getElementById('prodFormBadge')) document.getElementById('prodFormBadge').value = '';

        const curSel = document.getElementById('prodFormPriceCurrency');
        if (curSel) curSel.value = 'UZS';
        this.onFormCurrencyChange();

        this.removeImage();

        document.getElementById('prodFormBuyPrice').value = '';
        document.getElementById('prodFormSellPrice').value = '';
        this.calculateFormProfit();

        document.getElementById('prodFormStock').value = '50';
        document.getElementById('prodFormMinStock').value = '10';
        document.getElementById('prodFormDescription').value = '';

        this.populateSuppliersSelect('prodFormSupplier');
        Utils.openModal('productFormModal');
    },

    quickAdjustFormStock(delta) {
        const input = document.getElementById('prodFormStock');
        if (input) {
            const current = Number(input.value) || 0;
            input.value = Math.max(0, current + Number(delta));
        }
    },

    async openEditProductModal(id) {
        const product = await Store.getProductById(id);
        if (!product) {
            Utils.showToast("Mahsulot topilmadi", "error");
            return;
        }

        this.syncCategorySelect(product.category);

        document.getElementById('productFormModalTitle').innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; color: var(--primary);"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Mahsulotni Tahrirlash
        `;
        document.getElementById('prodFormSubmitBtn').innerHTML = `💾 O‘zgarishlarni Saqlash`;

        const archBtn = document.getElementById('prodFormArchiveBtn');
        if (archBtn) {
            archBtn.style.display = 'inline-flex';
            archBtn.textContent = product.isArchived ? '♻️ Faollashtirish' : '📦 Arxivlash';
        }

        this._editingProduct = product;
        document.getElementById('prodFormId').value = product.id;
        document.getElementById('prodFormCustomId').value = product.id;
        document.getElementById('prodFormName').value = product.name;
        if (document.getElementById('prodFormBarcode')) document.getElementById('prodFormBarcode').value = product.barcode || '';
        document.getElementById('prodFormCategory').value = product.category;
        if (document.getElementById('prodFormModel')) document.getElementById('prodFormModel').value = product.model || '';
        document.getElementById('prodFormColor').value = product.color || '';
        document.getElementById('prodFormSize').value = product.size || product.dimensions || '';
        document.getElementById('prodFormUnit').value = product.unit || 'dona';

        const pCur = (product.priceCurrency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        const curSel = document.getElementById('prodFormPriceCurrency');
        if (curSel) curSel.value = pCur;
        const prices = Store.getProductPrices(product);
        document.getElementById('prodFormBuyPrice').value = pCur === 'USD' ? prices.buyUsd : prices.buyUzs;
        document.getElementById('prodFormSellPrice').value = pCur === 'USD' ? prices.sellUsd : prices.sellUzs;
        this.onFormCurrencyChange();

        document.getElementById('prodFormStock').value = product.stock;
        document.getElementById('prodFormMinStock').value = product.minStock;

        if (document.getElementById('prodFormIsPublished')) document.getElementById('prodFormIsPublished').value = product.isPublished !== false ? 'true' : 'false';
        if (document.getElementById('prodFormIsFeatured')) document.getElementById('prodFormIsFeatured').value = product.isFeatured ? 'true' : 'false';
        if (document.getElementById('prodFormBadge')) document.getElementById('prodFormBadge').value = product.badge || '';

        const imgVal = product.image || '';
        document.getElementById('prodFormImage').value = imgVal;
        this.updateImagePreview(imgVal);
        if (imgVal) {
            document.getElementById('prodFormImageFileName').textContent = "Mavjud rasm saqlangan";
            document.getElementById('prodFormImageRemoveBtn').style.display = "inline-flex";
        } else {
            document.getElementById('prodFormImageFileName').textContent = "Rasm tanlanmagan (ixtiyoriy)";
            document.getElementById('prodFormImageRemoveBtn').style.display = "none";
        }

        document.getElementById('prodFormDescription').value = product.description || '';

        this.calculateFormProfit();
        this.populateSuppliersSelect('prodFormSupplier', product.supplierId);
        Utils.openModal('productFormModal');
    },

    async handleImageUpload(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type.toLowerCase())) {
            Utils.showToast("Faqat JPG, PNG yoki WEBP formatdagi rasmlar qabul qilinadi!", "warning");
            event.target.value = '';
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            Utils.showToast("Rasm hajmi juda katta! 5MB dan kichik rasm tanlang.", "warning");
            event.target.value = '';
            return;
        }

        const fileNameEl = document.getElementById('prodFormImageFileName');
        if (fileNameEl) {
            fileNameEl.innerHTML = `<span style="color:var(--primary)">Yuklanmoqda... ⏳</span>`;
        }

        try {
            const result = await Utils.compressImageFile(file);
            document.getElementById('prodFormImage').value = result.dataUrl;
            this.updateImagePreview(result.dataUrl);

            if (fileNameEl) {
                fileNameEl.innerHTML = `<span style="color:var(--success)">✅ Yuklandi: ${file.name}</span>`;
            }

            Utils.showToast("Rasm muvaffaqiyatli yuklandi!", "success");
        } catch (error) {
            console.error('Image upload failed:', error);
            Utils.showToast("Rasmni yuklashda xatolik yuz berdi. Qaytadan urunib ko'ring.", "error");
            if (fileNameEl) fileNameEl.textContent = 'Xatolik yuz berdi.';
        }
    },

    removeImage() {
        const imageInput = document.getElementById('prodFormImage');
        if (imageInput) imageInput.value = '';

        const fileInput = document.getElementById('prodFormImageFile');
        if (fileInput) fileInput.value = '';

        const preview = document.getElementById('prodFormImagePreview');
        if (preview) {
            preview.style.backgroundImage = 'none';
            preview.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 32px; height: 32px; color: var(--text-light); margin-bottom: 4px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <span style="font-size: 11px; color: var(--text-muted); font-weight: 600;">Rasm tanlash</span>
            `;
        }

        const fileNameEl = document.getElementById('prodFormImageFileName');
        if (fileNameEl) fileNameEl.textContent = 'Rasm tanlanmagan (ixtiyoriy)';

        const removeBtn = document.getElementById('prodFormImageRemoveBtn');
        if (removeBtn) removeBtn.style.display = 'none';
    },

    updateImagePreview(url) {
        const preview = document.getElementById('prodFormImagePreview');
        if (!preview) return;

        if (url && (url.startsWith('http') || url.startsWith('./') || url.startsWith('data:'))) {
            preview.style.backgroundImage = `url('${url}')`;
            preview.innerHTML = '';
        } else {
            preview.style.backgroundImage = 'none';
            preview.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 32px; height: 32px; color: var(--text-light); margin-bottom: 4px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                <span style="font-size: 11px; color: var(--text-muted); font-weight: 600;">Rasm tanlash</span>
            `;
        }
    },

    onFormCurrencyChange() {
        const cur = document.getElementById('prodFormPriceCurrency')?.value || 'UZS';
        const isUsd = cur === 'USD';
        const buyBadge = document.getElementById('prodFormBuyBadge');
        const sellBadge = document.getElementById('prodFormSellBadge');
        const buyInput = document.getElementById('prodFormBuyPrice');
        const sellInput = document.getElementById('prodFormSellPrice');
        if (buyBadge) buyBadge.textContent = isUsd ? '$' : "so'm";
        if (sellBadge) sellBadge.textContent = isUsd ? '$' : "so'm";
        if (buyInput) buyInput.placeholder = isUsd ? '10.50' : '120000';
        if (sellInput) sellInput.placeholder = isUsd ? '15.00' : '185000';
        this.calculateFormProfit();
    },

    calculateFormProfit() {
        const cur = document.getElementById('prodFormPriceCurrency')?.value || 'UZS';
        const isUsd = cur === 'USD';
        const rate = Utils.getUsdRate();
        const buyInput = document.getElementById('prodFormBuyPrice');
        const sellInput = document.getElementById('prodFormSellPrice');
        const buyHelper = document.getElementById('prodFormBuyPriceHelper');
        const sellHelper = document.getElementById('prodFormSellPriceHelper');
        const profitCard = document.getElementById('prodFormProfitCard');
        const profitAmountEl = document.getElementById('prodFormUnitProfitAmount');
        const profitMarginEl = document.getElementById('prodFormUnitProfitMargin');

        const buyRaw = Number(buyInput ? buyInput.value : 0) || 0;
        const sellRaw = Number(sellInput ? sellInput.value : 0) || 0;

        const buyUzs = isUsd ? Utils.toUzs(buyRaw, rate) : buyRaw;
        const buyUsd = isUsd ? buyRaw : Utils.toUsd(buyRaw, rate);
        const sellUzs = isUsd ? Utils.toUzs(sellRaw, rate) : sellRaw;
        const sellUsd = isUsd ? sellRaw : Utils.toUsd(sellRaw, rate);

        if (buyHelper) {
            buyHelper.textContent = `${Utils.formatMoney(buyUzs)} · ${Utils.formatUsd(buyUsd)}`;
        }
        if (sellHelper) {
            sellHelper.textContent = `${Utils.formatMoney(sellUzs)} · ${Utils.formatUsd(sellUsd)}`;
        }

        const unitProfitUzs = sellUzs - buyUzs;
        const unitProfitUsd = Math.round((sellUsd - buyUsd) * 100) / 100;
        let marginPercent = 0;
        if (buyRaw > 0) {
            marginPercent = Math.round(((sellRaw - buyRaw) / buyRaw) * 100);
        } else if (sellRaw > 0) {
            marginPercent = 100;
        }

        if (profitAmountEl) {
            profitAmountEl.textContent = `${Utils.formatMoney(unitProfitUzs)} (${Utils.formatUsd(unitProfitUsd)})`;
        }

        if (profitMarginEl) {
            profitMarginEl.textContent = `${unitProfitUzs >= 0 ? '+' : ''}${marginPercent}% ustama`;
        }

        if (profitCard) {
            if (unitProfitUzs < 0) {
                profitCard.classList.add('profit-negative');
            } else {
                profitCard.classList.remove('profit-negative');
            }
        }
    },

    async togglePublish(id) {
        try {
            const product = await Store.getProductById(id);
            if (product) {
                const newStatus = product.isPublished === false ? true : false;
                await Store.updateProduct(id, { isPublished: newStatus });
                Utils.showToast(newStatus ? "Saytda faollashtirildi" : "Saytdan yashirildi", "success");
                this.render();
            }
        } catch (e) {
            console.error("Publish error:", e);
            Utils.showToast("Xatolik yuz berdi", "error");
        }
    },

    populateSuppliersSelect(selectElementId, selectedId = '') {
        const select = document.getElementById(selectElementId);
        if (!select) return;

        const suppliers = Store.getSuppliers();
        select.innerHTML = '<option value="">-- Ta\'minotchini tanlang (ixtiyoriy) --</option>' +
            suppliers.map(s => `<option value="${s.id}" ${s.id === selectedId ? 'selected' : ''}>${s.name} (${s.company})</option>`).join('');
    },

    async saveProductFromForm(event) {
        if (event) event.preventDefault();

        try {
            const id = (document.getElementById('prodFormId')?.value || '').trim();
            const customId = (document.getElementById('prodFormCustomId')?.value || '').trim();
            const name = (document.getElementById('prodFormName')?.value || '').trim();
            const barcode = (document.getElementById('prodFormBarcode')?.value || '').trim();
            const category = (document.getElementById('prodFormCategory')?.value || '').trim();
            const priceCurrency = (document.getElementById('prodFormPriceCurrency')?.value || 'UZS').toUpperCase();
            const modelEl = document.getElementById('prodFormModel');
            const isPublishedEl = document.getElementById('prodFormIsPublished');
            const isFeaturedEl = document.getElementById('prodFormIsFeatured');
            const badgeEl = document.getElementById('prodFormBadge');

            const model = modelEl ? modelEl.value.trim() : (this._editingProduct ? (this._editingProduct.model || '') : '');
            const isPublished = isPublishedEl ? (isPublishedEl.value === 'true') : (this._editingProduct ? (this._editingProduct.isPublished !== false) : true);
            const isFeatured = isFeaturedEl ? (isFeaturedEl.value === 'true') : (this._editingProduct ? !!this._editingProduct.isFeatured : false);
            const badge = badgeEl ? badgeEl.value.trim() : (this._editingProduct ? (this._editingProduct.badge || '') : '');

            const color = (document.getElementById('prodFormColor')?.value || '').trim();
            const size = (document.getElementById('prodFormSize')?.value || '').trim();
            const unit = document.getElementById('prodFormUnit')?.value || 'dona';

            const buyPriceInput = document.getElementById('prodFormBuyPrice')?.value;
            const sellPriceInput = document.getElementById('prodFormSellPrice')?.value;
            const stockInput = document.getElementById('prodFormStock')?.value;
            const minStockInput = document.getElementById('prodFormMinStock')?.value;

            const buyPrice = buyPriceInput !== undefined && buyPriceInput !== '' ? Number(buyPriceInput) : 0;
            const sellPrice = sellPriceInput !== undefined && sellPriceInput !== '' ? Number(sellPriceInput) : 0;
            const stock = stockInput !== undefined && stockInput !== '' ? Number(stockInput) : 0;
            const minStock = minStockInput !== undefined && minStockInput !== '' ? Number(minStockInput) : 5;

            const image = (document.getElementById('prodFormImage')?.value || '').trim();
            const supplierId = (document.getElementById('prodFormSupplier')?.value || '').trim();
            const description = (document.getElementById('prodFormDescription')?.value || '').trim();

            if (!name) {
                Utils.showToast("Mahsulot nomini kiriting!", "warning");
                document.getElementById('prodFormName')?.focus();
                return;
            }
            if (!category) {
                Utils.showToast("Kategoriyani tanlang!", "warning");
                document.getElementById('prodFormCategory')?.focus();
                return;
            }
            if (isNaN(buyPrice) || buyPrice < 0) {
                Utils.showToast("Keltirilgan narxni (tan narx) to'g'ri kiriting!", "warning");
                document.getElementById('prodFormBuyPrice')?.focus();
                return;
            }
            if (isNaN(sellPrice) || sellPrice <= 0) {
                Utils.showToast("Sotish narxini to'g'ri kiriting (0 dan katta bo'lishi kerak)!", "warning");
                document.getElementById('prodFormSellPrice')?.focus();
                return;
            }
            if (isNaN(stock) || stock < 0) {
                Utils.showToast("Ombordagi qoldiq sonini to'g'ri kiriting!", "warning");
                document.getElementById('prodFormStock')?.focus();
                return;
            }
            if (isNaN(minStock) || minStock < 0) {
                Utils.showToast("Minimal chegarani to'g'ri kiriting!", "warning");
                document.getElementById('prodFormMinStock')?.focus();
                return;
            }

            let supplierName = '';
            if (supplierId) {
                const sup = Store.getSupplierById(supplierId);
                if (sup) supplierName = sup.name;
            }

            const rate = Utils.getUsdRate();
            const isUsd = priceCurrency === 'USD';
            const normBuyUzs = isUsd ? Utils.toUzs(buyPrice, rate) : Math.round(buyPrice);
            const normSellUzs = isUsd ? Utils.toUzs(sellPrice, rate) : Math.round(sellPrice);
            const normBuyUsd = isUsd ? Math.round(buyPrice * 100) / 100 : Utils.toUsd(buyPrice, rate);
            const normSellUsd = isUsd ? Math.round(sellPrice * 100) / 100 : Utils.toUsd(sellPrice, rate);

            const productData = {
                id: id || customId || `PNL-${Math.floor(100 + Math.random() * 900)}`,
                name,
                barcode,
                category,
                model,
                color,
                size,
                dimensions: size,
                unit,
                priceUnit: unit,
                priceCurrency,
                buyPrice: normBuyUzs,
                sellPrice: normSellUzs,
                buyPriceUsd: normBuyUsd,
                sellPriceUsd: normSellUsd,
                price: normSellUzs,
                stock,
                minStock,
                isPublished,
                isFeatured,
                badge,
                image,
                supplierId,
                supplierName,
                description
            };

            if (id) {
                await Store.updateProduct(id, productData);
                Utils.showToast("Mahsulot muvaffaqiyatli yangilandi!", "success");
            } else {
                await Store.addProduct(productData);
                Utils.showToast("Mahsulot muvaffaqiyatli qo‘shildi!", "success");
            }

            Utils.closeModal('productFormModal');

            if (!id) {
                this.archiveTab = 'active';
                this.searchQuery = '';
                if (this.currentCategory !== 'all' && this.currentCategory !== category) {
                    this.currentCategory = 'all';
                }
                if (this.currentStockFilter !== 'all') {
                    this.currentStockFilter = 'all';
                }
                if (this.currentWebsiteFilter === 'hidden') {
                    this.currentWebsiteFilter = 'all';
                }
            }

            await this.render();

            if (window.App && typeof App.updateCounters === 'function') {
                App.updateCounters();
            }
        } catch (error) {
            console.error("Save product error:", error);
            Utils.showToast("Mahsulotni saqlashda xatolik: " + (error?.message || error), "error");
        }
    },

    async deleteProduct(id) {
        const product = await Store.getProductById(id);
        if (!product) return;

        Utils.confirmDialog({
            title: "Mahsulotni o'chirish",
            message: `Haqiqatan ham <strong>"${Utils.escapeHtml(product.name)}"</strong> mahsulotini ombordan va veb-saytdan o'chirmoqchimisiz?`,
            confirmText: "Ha, o'chirilsin",
            type: "danger",
            onConfirm: async () => {
                try {
                    await Store.deleteProduct(id);
                    Utils.showToast("Mahsulot o'chirildi", "success");
                    this.render();
                    App.updateSidebarCounters();
                } catch (e) {
                    Utils.showToast("Xatolik yuz berdi", "error");
                }
            }
        });
    },

    async openStockAdjustModal(id) {
        const product = await Store.getProductById(id);
        if (!product) return;

        document.getElementById('stockAdjustProdId').value = product.id;
        document.getElementById('stockAdjustProdName').textContent = product.name;
        document.getElementById('stockAdjustCurrentStock').textContent = `${product.stock} ${product.unit}`;
        document.getElementById('stockAdjustDelta').value = '';
        document.getElementById('stockAdjustType').value = 'add';
        document.getElementById('stockAdjustReason').value = '';

        Utils.openModal('stockAdjustModal');
    },

    async saveStockAdjust(event) {
        if (event) event.preventDefault();

        const id = document.getElementById('stockAdjustProdId').value;
        const type = document.getElementById('stockAdjustType').value;
        const quantity = Number(document.getElementById('stockAdjustDelta').value);
        const reason = document.getElementById('stockAdjustReason').value.trim();

        if (!quantity || quantity <= 0) {
            Utils.showToast("Miqdorni musbat son ko'rinishida kiriting!", "warning");
            return;
        }

        const delta = type === 'add' ? quantity : -quantity;
        const updated = await Store.adjustStock(id, delta, reason);

        if (updated) {
            Utils.showToast(`Ombor qoldig'i yangilandi: ${updated.stock} ${updated.unit}`, "success");
            Utils.closeModal('stockAdjustModal');
            this.render();
            App.updateSidebarCounters();
        }
    }
};

window.ProductsModule = ProductsModule;
