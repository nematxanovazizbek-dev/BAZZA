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
    detailProductId: null,
    detailMonth: null,
    detailTab: 'chart',            // 'chart' | 'history' | 'audit' | 'returns'
    detailMetric: 'qty',           // 'qty' | 'amount'
    detailShowStockHistory: false,
    _editingCategoryName: null,
    _deletingCategoryName: null,

    init() {
        if (!this.detailMonth) {
            this.detailMonth = Utils.getTodayDate().slice(0, 7);
        }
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

        if (this.currentCategory === '__uncategorized__') {
            list = list.filter(p => !String(p.category || '').trim());
        } else if (this.currentCategory !== 'all') {
            list = list.filter(p => Store.isSameCategory(p.category, this.currentCategory));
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
        let totalDona = 0;
        let totalM2 = 0;

        baseProducts.forEach(p => {
            const stock = Math.max(0, Math.round(Number(p.stock) || 0));
            const minStock = Math.max(0, Number(p.minStock) || 0);
            const prices = Store.getProductPrices(p, rate);

            sellUzs += Utils.calcLineAmount(p, stock, prices.sellUzs);
            sellUsd += Utils.calcLineAmount(p, stock, prices.sellUsd);
            buyUzs += Utils.calcLineAmount(p, stock, prices.buyUzs);
            buyUsd += Utils.calcLineAmount(p, stock, prices.buyUsd);

            if (stock <= 0) outCount++;
            else if (stock <= minStock) lowCount++;

            totalDona += stock;
            const pieceM2 = Utils.getProductPieceM2(p);
            if (pieceM2 > 0) {
                totalM2 += Utils.calcTotalM2(stock, pieceM2);
            }
        });

        sellUzs = Math.round(sellUzs);
        buyUzs = Math.round(buyUzs);
        sellUsd = Math.round(sellUsd * 100) / 100;
        buyUsd = Math.round(buyUsd * 100) / 100;
        totalM2 = Math.round(totalM2 * 100) / 100;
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
            unitTotals: {
                dona: totalDona,
                'm²': totalM2
            }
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
            let uncatCount = 0;
            baseProducts.forEach(p => {
                const c = String(p.category || '').trim();
                if (!c) {
                    uncatCount++;
                } else {
                    const key = Store.normalizeCategoryKey(c);
                    catCounts[key] = (catCounts[key] || 0) + 1;
                }
            });

            if (this.currentCategory !== 'all') {
                const validFilter = this.currentCategory === '__uncategorized__'
                    ? uncatCount > 0
                    : categories.some(cat => Store.isSameCategory(cat.name, this.currentCategory));
                if (!validFilter) {
                    this.currentCategory = 'all';
                }
            }

            const kpi = this._computeKpi(baseProducts, settings);

            const donaTotal = kpi.unitTotals['dona'] || 0;
            const m2Total = kpi.unitTotals['m²'] || kpi.unitTotals['m2'] || 0;
            const extraUnits = Object.entries(kpi.unitTotals).filter(([u, val]) => u !== 'dona' && u !== 'm²' && u !== 'm2' && val > 0);
            const markupPct = kpi.buyUzs > 0 ? Math.round(((kpi.sellUzs - kpi.buyUzs) / kpi.buyUzs) * 100) : 0;
            const mode = Utils.getCurrencyMode(settings);
            const activeExtraFilters =
                (this.archiveTab === 'archived' ? 1 : 0) +
                (this.currentWebsiteFilter !== 'all' ? 1 : 0) +
                (this.currentCurrencyFilter !== 'all' ? 1 : 0) +
                (this.currentSort !== 'name_asc' ? 1 : 0);

            container.innerHTML = `
                <div class="inv-page">
                    <!-- MOBIL IXCHAM TOVARLAR OMBORI (< 768px) -->
                    <div class="inv-mob-only">
                        <div class="inv-mob-summary">
                            <div class="inv-mob-summary-head">
                                <span class="inv-mob-summary-title">${this.archiveTab === 'archived' ? 'Arxiv qiymati' : 'Ombor xulosasi'}</span>
                                <span class="inv-mob-markup-pill">Ustama ${markupPct >= 0 ? '+' : ''}${markupPct}%</span>
                            </div>
                            <div class="inv-mob-summary-vals">
                                <div class="inv-mob-val-box">
                                    <div class="inv-mob-val-lbl">Tannarxda</div>
                                    <div class="inv-mob-val-main">${mode === 'usd' ? Utils.formatUsd(kpi.buyUsd) : Utils.formatMoney(kpi.buyUzs)}</div>
                                    ${mode === 'both' ? `<div class="inv-mob-val-usd">${Utils.formatUsd(kpi.buyUsd)}</div>` : ''}
                                </div>
                                <div class="inv-mob-val-box">
                                    <div class="inv-mob-val-lbl">Sotuvda</div>
                                    <div class="inv-mob-val-main is-primary">${mode === 'usd' ? Utils.formatUsd(kpi.sellUsd) : Utils.formatMoney(kpi.sellUzs)}</div>
                                    ${mode === 'both' ? `<div class="inv-mob-val-usd">${Utils.formatUsd(kpi.sellUsd)}</div>` : ''}
                                </div>
                            </div>
                            <div class="inv-mob-status-row">
                                <button type="button" class="inv-mob-status-pill is-all ${this.currentStockFilter === 'all' ? 'active' : ''}" onclick="ProductsModule.setStockFilter('all')">
                                    <strong>${baseProducts.length}</strong>
                                    <span>Barchasi</span>
                                </button>
                                <button type="button" class="inv-mob-status-pill is-low ${this.currentStockFilter === 'low' ? 'active' : ''}" onclick="ProductsModule.setStockFilter('low')">
                                    <strong>${lowCount}</strong>
                                    <span>Kam</span>
                                </button>
                                <button type="button" class="inv-mob-status-pill is-out ${this.currentStockFilter === 'out' ? 'active' : ''}" onclick="ProductsModule.setStockFilter('out')">
                                    <strong>${outCount}</strong>
                                    <span>Mavjud emas</span>
                                </button>
                            </div>
                            <div class="inv-mob-stock-foot">
                                Qoldiq: ${Utils.formatNumber(donaTotal)} dona · ${Utils.formatAreaNumber(m2Total)} m²
                            </div>
                        </div>

                        <div class="inv-mob-actions">
                            <button type="button" class="inv-mob-act-btn is-primary" onclick="ProductsModule.openAddProductModal()">
                                <span>+ Mahsulot</span>
                            </button>
                            <button type="button" class="inv-mob-act-btn" onclick="ProductsModule.openCategoriesModal()">
                                <span>Kategoriyalar</span>
                            </button>
                            <button type="button" class="inv-mob-act-btn" onclick="ProductsModule.openMinStockModal()">
                                <span>Min. qoldiq</span>
                                ${lowAndOutActiveCount > 0 ? `<span class="inv-mob-act-badge">${lowAndOutActiveCount}</span>` : ''}
                            </button>
                        </div>

                        <div class="inv-mob-search-row">
                            <div class="inv-mob-search-wrap">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                <input type="text" class="inv-mob-search-input" id="productSearchInputMob" placeholder="Mahsulot, ID, artikul yoki kod..." value="${Utils.escapeHtml(this.searchQuery)}">
                            </div>
                            <button type="button" class="inv-mob-filter-btn ${activeExtraFilters > 0 ? 'has-filters' : ''}" onclick="ProductsModule.openMobileFilterSheet()">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:15px;height:15px;"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                                <span>Filtr${activeExtraFilters > 0 ? ` (${activeExtraFilters})` : ''}</span>
                            </button>
                            <button type="button" class="inv-mob-help-btn" onclick="ProductsModule.openHelpModal()" aria-label="Yordam">?</button>
                        </div>

                        <div class="inv-mob-cats">
                            <button type="button" class="inv-pill ${this.currentCategory === 'all' ? 'active' : ''}" onclick="ProductsModule.setCategory('all')">
                                <span>Barchasi</span>
                                <span class="inv-pill-cnt">${baseProducts.length}</span>
                            </button>
                            ${categories.map(cat => `
                                <button type="button" class="inv-pill ${Store.isSameCategory(this.currentCategory, cat.name) ? 'active' : ''}" data-cat="${Utils.escapeHtml(cat.name)}" onclick="ProductsModule.setCategory(this.dataset.cat)">
                                    <span class="inv-cat-dot" style="background-color: ${Utils.escapeHtml(cat.color)};"></span>
                                    <span>${Utils.escapeHtml(cat.name)}</span>
                                    <span class="inv-pill-cnt">${catCounts[Store.normalizeCategoryKey(cat.name)] || 0}</span>
                                </button>
                            `).join('')}
                            ${uncatCount > 0 ? `
                                <button type="button" class="inv-pill ${this.currentCategory === '__uncategorized__' ? 'active' : ''}" onclick="ProductsModule.setCategory('__uncategorized__')">
                                    <span>Kategoriyasiz</span>
                                    <span class="inv-pill-cnt">${uncatCount}</span>
                                </button>
                            ` : ''}
                        </div>

                        ${filteredProducts.length === 0
                            ? this.renderEmptyState()
                            : this.renderMobileListView(filteredProducts, settings)
                        }
                    </div>

                    <!-- DESKTOP OMBOR (>= 768px) -->
                    <div class="inv-desktop-only">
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
                            <span>Mahsulot</span>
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
                                <button type="button" class="inv-pill ${Store.isSameCategory(this.currentCategory, cat.name) ? 'active' : ''}" data-cat="${Utils.escapeHtml(cat.name)}" onclick="ProductsModule.setCategory(this.dataset.cat)">
                                    <span class="inv-cat-dot" style="background-color: ${Utils.escapeHtml(cat.color)};"></span>
                                    <span>${Utils.escapeHtml(cat.name)}</span>
                                    <span class="inv-pill-cnt">${catCounts[Store.normalizeCategoryKey(cat.name)] || 0}</span>
                                </button>
                            `).join('')}
                            ${uncatCount > 0 ? `
                                <button type="button" class="inv-pill ${this.currentCategory === '__uncategorized__' ? 'active' : ''}" onclick="ProductsModule.setCategory('__uncategorized__')">
                                    <span>Kategoriyasiz</span>
                                    <span class="inv-pill-cnt">${uncatCount}</span>
                                </button>
                            ` : ''}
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
                </div>
            `;

            this.attachEventListeners();

            if (this.detailProductId && document.getElementById('productDetailOverlay')?.classList.contains('active')) {
                this.renderProductDetail();
            }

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
                <button type="button" class="inv-icon-btn is-pub" onclick="event.stopPropagation(); ProductsModule.toggleArchive('${p.id}')" title="Faol omborga qaytarish">${restoreSvg}</button>
                <button type="button" class="inv-icon-btn" onclick="event.stopPropagation(); ProductsModule.openEditProductModal('${p.id}')" title="Tahrirlash">${editSvg}</button>
            `;
        }

        return `
            <button type="button" class="inv-icon-btn ${isPub ? 'is-pub' : 'is-hidden'}" onclick="event.stopPropagation(); ProductsModule.togglePublish('${p.id}')" title="${isPub ? 'Saytda faol (yashirish uchun bosing)' : 'Yashirin (saytda faollashtirish uchun bosing)'}">
                ${isPub ? globeSvg : lockSvg}
            </button>
            <button type="button" class="inv-icon-btn" onclick="event.stopPropagation(); ProductsModule.openEditProductModal('${p.id}')" title="Tahrirlash">
                ${editSvg}
            </button>
        `;
    },

    renderMobileListView(products, settings) {
        const mode = Utils.getCurrencyMode(settings);
        return `
            <div class="inv-mob-list">
                ${products.map(p => {
                    const isOut = p.stock <= 0;
                    const isLow = !isOut && p.stock <= p.minStock;
                    const isPub = p.isPublished !== false;
                    const prices = Store.getProductPrices(p);
                    const hasUrl = p.image && (p.image.startsWith('http') || p.image.startsWith('./') || p.image.startsWith('data:') || p.image.startsWith('/'));
                    const thumbInner = hasUrl
                        ? `<img src="${p.image}" alt="${Utils.escapeHtml(p.name)}">`
                        : (p.image && p.image !== 'default-panel' && !p.image.includes('/') && !p.image.includes(':')
                            ? `<div class="product-thumb ${Utils.escapeHtml(p.image)}" style="width:100%;height:100%;border:none;"></div>`
                            : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="width:20px;height:20px;"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`);
                    const stockTxt = Utils.formatStockDual(p);
                    const stockCls = isOut ? 'is-out' : (isLow ? 'is-low' : '');
                    const stockIco = isOut ? '● ' : (isLow ? '⚠ ' : '');
                    const primaryPrice = mode === 'usd' ? Utils.formatUsd(prices.sellUsd) : Utils.formatMoney(prices.sellUzs);
                    const secondaryPrice = mode === 'both' ? Utils.formatUsd(prices.sellUsd) : '';
                    const metaBit = Utils.escapeHtml(p.size || p.dimensions || p.id || '');
                    return `
                        <button type="button" class="inv-mob-row" onclick="ProductsModule.openProductDetail('${p.id}')">
                            <div class="inv-mob-thumb">${thumbInner}</div>
                            <div class="inv-mob-mid">
                                <div class="inv-mob-name">${Utils.escapeHtml(p.name)}</div>
                                <div class="inv-mob-sub">
                                    <span class="inv-mob-stock-txt ${stockCls}">${stockIco}${stockTxt}</span>
                                    ${metaBit ? `<span>· ${metaBit}</span>` : ''}
                                    <span title="${isPub ? 'Saytda faol' : 'Yashirin'}">${isPub ? '🌐' : '🔒'}</span>
                                </div>
                            </div>
                            <div class="inv-mob-right">
                                <div class="inv-mob-price">${primaryPrice}</div>
                                ${secondaryPrice ? `<div class="inv-mob-price-usd">${secondaryPrice}</div>` : ''}
                            </div>
                        </button>
                    `;
                }).join('')}
            </div>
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
                        <div class="inv-prod-card ${p.isArchived ? 'is-archived' : ''}" onclick="ProductsModule.openProductDetail('${p.id}')">
                            <div class="inv-card-top">
                                ${this.getProductThumbHTML(p, true)}
                                <div class="inv-card-info">
                                    <div class="inv-card-name" title="${Utils.escapeHtml(p.name)}">${Utils.escapeHtml(p.name)}</div>
                                    <div class="inv-card-meta">
                                        <span class="inv-meta-cat">
                                            <span class="inv-cat-dot" style="background-color: ${catColor};"></span>
                                            <span>${Utils.escapeHtml(p.category || 'Kategoriyasiz')}</span>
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
                                        <button type="button" class="inv-price-edit-btn" onclick="event.stopPropagation(); ProductsModule.openQuickPriceModal('${p.id}')" title="Narxni tez tahrirlash">
                                            ${editMiniSvg}
                                        </button>
                                    </div>
                                    <div class="inv-buy-row">${buyLine}</div>
                                </div>

                                <button type="button" class="inv-stock-pill ${stockClass}" onclick="event.stopPropagation(); ProductsModule.openStockAdjustModal('${p.id}')" title="Qoldiqni o'zgartirish (Kirim / Chiqim)">
                                    ${Utils.formatStockDual(p)}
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
                                <tr onclick="ProductsModule.openProductDetail('${p.id}')">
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
                                            <span>${Utils.escapeHtml(p.category || 'Kategoriyasiz')}</span>
                                        </span>
                                    </td>
                                    <td class="col-status desktop-col">
                                        <div style="display: flex; flex-direction: column; gap: 4px; align-items: flex-start;">
                                            <span class="badge ${isPub ? 'badge-success' : 'badge-gray'}" style="cursor: pointer;" onclick="event.stopPropagation(); ProductsModule.togglePublish('${p.id}')" title="Bosib o'zgartirish">
                                                ${isPub ? '🟢 Saytda faol' : '🔒 Yashirin'}
                                            </span>
                                            ${prices.currency === 'USD' ? '<span class="badge badge-info" style="font-size: 0.625rem;">$ USD narx</span>' : ''}
                                        </div>
                                    </td>
                                    <td class="col-specs desktop-col">
                                        <div style="font-weight: 500;">${Utils.escapeHtml(p.color || '-')}</div>
                                        <small style="color: var(--text-muted);">${Utils.escapeHtml(p.size || '-')}</small>
                                    </td>
                                    <td class="col-buy desktop-col" style="color: var(--text-muted);">${Utils.formatDual(prices.buyUzs, prices.buyUsd, { html: true, settings })}</td>
                                    <td class="col-price" style="white-space: nowrap;">
                                        <strong style="color: var(--primary); font-size: 0.90625rem; white-space: nowrap;">${Utils.formatDual(prices.sellUzs, prices.sellUsd, { html: true, settings })}</strong>
                                    </td>
                                    <td class="col-stock" style="white-space: nowrap;">
                                        <button type="button" class="inv-stock-pill ${isOut ? 'is-out' : (isLow ? 'is-low' : 'is-ok')}" onclick="event.stopPropagation(); ProductsModule.openStockAdjustModal('${p.id}')">
                                            ${Utils.formatStockDual(p)}
                                        </button>
                                    </td>
                                    <td class="col-actions" style="text-align: right; white-space: nowrap;">
                                        <div class="table-actions" style="justify-content: flex-end;">
                                            ${this._renderActionButtons(p)}
                                            <button type="button" class="inv-icon-btn is-danger" onclick="event.stopPropagation(); ProductsModule.deleteProduct('${p.id}')" title="O'chirish">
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
                        <div class="pos-product-card" style="cursor: pointer;" onclick="ProductsModule.openProductDetail('${p.id}')">
                            <div class="pos-card-texture ${hasUrlImg ? '' : (p.image || 'marble-gold')}" style="${hasUrlImg ? `background-image: url('${p.image}'); background-size: cover; background-position: center;` : ''}">
                                <div style="display: flex; gap: 4px;">
                                    <span class="badge ${isPub ? 'badge-success' : 'badge-gray'}" style="font-size: 0.625rem; padding: 2px 6px;">
                                        ${isPub ? '🌐 Saytda' : '🔒 Yashirin'}
                                    </span>
                                    <span class="pos-stock-tag ${isOut ? 'badge-danger' : (isLow ? 'badge-warning' : '')}">
                                        ${Utils.formatStockDual(p)}
                                    </span>
                                </div>
                            </div>
                            <div class="inv-card-meta" style="margin-bottom: 4px;">
                                <span class="inv-meta-cat">
                                    <span class="inv-cat-dot" style="background-color: ${catColor};"></span>
                                    <span>${Utils.escapeHtml(p.category || 'Kategoriyasiz')}</span>
                                </span>
                                ${prices.currency === 'USD' ? '<span class="inv-meta-usd-tag">$ USD</span>' : ''}
                            </div>
                            <div class="pos-product-name" style="height: auto; margin-bottom: 6px;">${Utils.escapeHtml(p.name)}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 8px;">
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

        const searchInputMob = document.getElementById('productSearchInputMob');
        if (searchInputMob) {
            searchInputMob.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const nextMob = document.getElementById('productSearchInputMob');
                if (nextMob) {
                    nextMob.focus();
                    try {
                        const len = nextMob.value.length;
                        nextMob.setSelectionRange(len, len);
                    } catch (err) {}
                }
            }, 220));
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
        const isEditingUncat = Boolean(this._editingProduct && !String(this._editingProduct.category || '').trim());

        if (cats.length === 0) {
            select.innerHTML = `<option value="">Birinchi kategoriyangizni yarating</option>`;
            select.value = '';
            return;
        }

        const optionsList = cats.map(c => c.name);
        let targetVal = '';

        if (selectedCategory) {
            const found = Store.findCategoryByName(selectedCategory);
            if (found) {
                targetVal = found.name;
            } else {
                const cleanSel = Store.normalizeCategoryName(selectedCategory);
                if (cleanSel) {
                    optionsList.push(cleanSel);
                    targetVal = cleanSel;
                }
            }
        } else if (!isEditingUncat) {
            targetVal = optionsList[0] || '';
        }

        let html = '';
        if (isEditingUncat && !targetVal) {
            html += `<option value="" selected>Kategoriyasiz</option>`;
        }
        html += optionsList.map(name =>
            `<option value="${Utils.escapeHtml(name)}" ${name === targetVal ? 'selected' : ''}>${Utils.escapeHtml(name)}</option>`
        ).join('');

        select.innerHTML = html;
        select.value = targetVal;
    },

    onFormCategoryChange() {
        this.updateDimensionPreview();
    },

    onFormCategorySelectClick() {
        if (Store.getCategories().length === 0) {
            const box = document.getElementById('prodFormInlineCatBox');
            if (box && box.style.display === 'none') {
                this.toggleInlineCategoryBox(true);
            }
        }
    },

    toggleInlineCategoryBox(forceState = null) {
        const box = document.getElementById('prodFormInlineCatBox');
        const input = document.getElementById('prodFormInlineCatInput');
        if (!box) return;

        const isCurrentlyOpen = box.style.display !== 'none';
        const nextOpen = forceState !== null ? Boolean(forceState) : !isCurrentlyOpen;

        this.clearInlineCategoryError();
        if (nextOpen) {
            box.style.display = 'block';
            if (input) {
                setTimeout(() => input.focus(), 30);
            }
        } else {
            box.style.display = 'none';
            if (input) input.value = '';
        }
    },

    clearInlineCategoryError() {
        const errEl = document.getElementById('prodFormInlineCatError');
        if (errEl) {
            errEl.style.display = 'none';
            errEl.textContent = '';
        }
    },

    showInlineCategoryError(msg) {
        const errEl = document.getElementById('prodFormInlineCatError');
        if (errEl) {
            errEl.textContent = msg;
            errEl.style.display = 'block';
        }
    },

    onInlineCategoryKeydown(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            event.stopPropagation();
            this.submitInlineCategory();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            this.toggleInlineCategoryBox(false);
        }
    },

    submitInlineCategory() {
        const input = document.getElementById('prodFormInlineCatInput');
        const rawName = input ? input.value : '';
        const check = Store.validateCategoryName(rawName);

        if (!check.valid) {
            this.showInlineCategoryError(check.message);
            Utils.showToast(check.message, 'warning');
            if (input) input.focus();
            return;
        }

        const created = Store.addCategory(check.cleanName);
        if (!created) {
            this.showInlineCategoryError("Kategoriyani saqlashda xatolik yuz berdi");
            return;
        }

        this.syncCategorySelect(created.name);
        this.updateDimensionPreview();
        this.toggleInlineCategoryBox(false);
        Utils.showToast(`"${created.name}" kategoriyasi yaratildi va tanlandi`, 'success');

        this.render();
        if (window.POSModule) POSModule.render();
    },

    _syncExternalCategoryConsumers() {
        const modal = document.getElementById('productFormModal');
        if (modal && modal.classList.contains('active')) {
            const curVal = document.getElementById('prodFormCategory')?.value || '';
            this.syncCategorySelect(curVal);
        }
        if (window.POSModule) {
            POSModule.render();
        }
        if (window.ReportsModule && window.App && window.App.currentView === 'reports') {
            ReportsModule.render();
        }
    },
    openCategoriesModal() {
        this._editingCategoryName = null;
        this._deletingCategoryName = null;
        this.renderCategoriesModalBody();
        Utils.openModal('categoriesModal');
    },

    renderCategoriesModalBody() {
        const body = document.getElementById('categoriesModalBody');
        if (!body) return;
        const cats = Store.getCategories();
        const allProducts = Store.getProducts();
        const uncatCount = allProducts.filter(p => !String(p.category || '').trim()).length;
        const nextColor = Store.getNextCategoryColor();

        const editSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
        const trashSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

        body.innerHTML = `
            <form class="inv-cat-add-form" onsubmit="ProductsModule.addCategoryFromModal(event)" novalidate>
                <input type="color" id="newCatColorInput" class="inv-cat-color-input" value="${Utils.escapeHtml(nextColor)}" title="Kategoriya rangi">
                <input type="text" id="newCatNameInput" class="form-control" style="flex: 1; min-width: 160px;" placeholder="Yangi kategoriya nomi..." autocomplete="off" oninput="const el=document.getElementById('catModalAddError'); if(el) el.style.display='none';">
                <button type="submit" class="btn btn-primary btn-sm" style="min-height: 42px;">+ Qo'shish</button>
            </form>
            <div id="catModalAddError" class="inline-cat-error" style="display: none; margin-top: -8px; margin-bottom: 12px;"></div>

            ${cats.length === 0 ? `
                <div class="inv-cat-empty">
                    <div style="font-weight: 700; font-size: 0.90625rem; color: var(--text-main); margin-bottom: 4px;">Hozircha kategoriyalar yo'q</div>
                    <div style="font-size: 0.8125rem; color: var(--text-muted);">Birinchi kategoriyangizni yuqoridagi maydon orqali qo'shing.</div>
                </div>
            ` : `
                <div class="inv-cat-list">
                    ${cats.map(c => {
                        const cnt = allProducts.filter(p => Store.isSameCategory(p.category, c.name)).length;
                        const isEditing = Boolean(this._editingCategoryName && Store.isSameCategory(this._editingCategoryName, c.name));
                        const isDeleting = Boolean(this._deletingCategoryName && Store.isSameCategory(this._deletingCategoryName, c.name));

                        if (isEditing) {
                            return `
                                <div class="inv-cat-row is-editing">
                                    <div class="inv-cat-edit-bar">
                                        <input type="color" id="editCatColorInput" class="inv-cat-color-input" value="${Utils.escapeHtml(c.color)}" title="Kategoriya rangi">
                                        <input type="text" id="editCatNameInput" class="form-control" style="flex: 1; min-width: 150px;" value="${Utils.escapeHtml(c.name)}" autocomplete="off" onkeydown="ProductsModule.onRenameCategoryKeydown(event)" oninput="const el=document.getElementById('catModalRenameError'); if(el) el.style.display='none';">
                                        <button type="button" class="btn btn-primary btn-sm" onclick="ProductsModule.saveRenameCategory()">Saqlash</button>
                                        <button type="button" class="btn btn-secondary btn-sm" onclick="ProductsModule.cancelRenameCategory()">Bekor</button>
                                    </div>
                                    <div id="catModalRenameError" class="inline-cat-error" style="display: none;"></div>
                                </div>
                            `;
                        }

                        if (isDeleting) {
                            const otherCats = cats.filter(o => !Store.isSameCategory(o.name, c.name));
                            const hasOthers = otherCats.length > 0;
                            return `
                                <div class="inv-cat-row is-deleting">
                                    <div>
                                        <div class="inv-cat-del-head">"${Utils.escapeHtml(c.name)}" ichida ${cnt} ta mahsulot mavjud</div>
                                        <div class="inv-cat-del-sub">Mahsulotlar o'chmaydi. Ularni qanday saqlaymiz?</div>
                                    </div>
                                    <div class="inv-cat-del-options">
                                        <label class="inv-cat-del-opt" style="${!hasOthers ? 'opacity: 0.55; cursor: not-allowed;' : ''}">
                                            <span class="inv-cat-del-opt-head">
                                                <input type="radio" name="catDelAction" value="move" ${hasOthers ? 'checked' : 'disabled'}>
                                                <span>Boshqa kategoriyaga ko'chirish</span>
                                            </span>
                                            ${hasOthers ? `
                                                <select id="delCatMoveSelect" class="form-select" onclick="const r=this.closest('label').querySelector('input[type=radio]'); if(r) r.checked=true;">
                                                    ${otherCats.map(o => `<option value="${Utils.escapeHtml(o.name)}">${Utils.escapeHtml(o.name)}</option>`).join('')}
                                                </select>
                                            ` : `<span style="font-size: 0.75rem; color: var(--text-muted); margin-left: 24px;">Ko'chirish uchun boshqa kategoriya mavjud emas</span>`}
                                        </label>
                                        <label class="inv-cat-del-opt">
                                            <span class="inv-cat-del-opt-head">
                                                <input type="radio" name="catDelAction" value="uncategorize" ${!hasOthers ? 'checked' : ''}>
                                                <span>"Kategoriyasiz" qoldirish</span>
                                            </span>
                                            <span style="font-size: 0.75rem; color: var(--text-muted); margin-left: 24px;">${cnt} ta mahsulot o'chirilmasdan "Kategoriyasiz" holatda qoladi</span>
                                        </label>
                                    </div>
                                    <div class="inv-cat-del-actions">
                                        <button type="button" class="btn btn-secondary btn-sm" onclick="ProductsModule.cancelDeleteCategory()">Bekor qilish</button>
                                        <button type="button" class="btn btn-danger btn-sm" onclick="ProductsModule.confirmDeleteCategoryWithProducts()">O'chirishni tasdiqlash</button>
                                    </div>
                                </div>
                            `;
                        }

                        return `
                            <div class="inv-cat-row">
                                <div class="inv-cat-row-left">
                                    <span class="inv-cat-dot" style="width: 12px; height: 12px; background-color: ${Utils.escapeHtml(c.color)};"></span>
                                    <span style="font-weight: 600; font-size: 0.875rem; color: var(--text-main); word-break: break-word;">${Utils.escapeHtml(c.name)}</span>
                                    <span class="inv-pill-cnt">${cnt} ta</span>
                                </div>
                                <div class="inv-cat-row-actions">
                                    <button type="button" class="inv-icon-btn" data-cat="${Utils.escapeHtml(c.name)}" onclick="ProductsModule.startRenameCategory(this.dataset.cat)" title="Nomini o'zgartirish">
                                        ${editSvg}
                                    </button>
                                    <button type="button" class="inv-icon-btn is-danger" data-cat="${Utils.escapeHtml(c.name)}" onclick="ProductsModule.promptDeleteCategory(this.dataset.cat)" title="O'chirish">
                                        ${trashSvg}
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            `}

            ${uncatCount > 0 ? `
                <div style="margin-top: 12px; padding: 9px 12px; border-radius: var(--radius); background-color: var(--surface-2); border: 1px solid var(--border-light); display: flex; align-items: center; justify-content: space-between; font-size: 0.8125rem; color: var(--text-muted);">
                    <span>Kategoriyasiz mahsulotlar</span>
                    <span class="inv-pill-cnt">${uncatCount} ta</span>
                </div>
            ` : ''}
        `;
    },

    addCategoryFromModal(event) {
        if (event) event.preventDefault();
        const nameInput = document.getElementById('newCatNameInput');
        const colorInput = document.getElementById('newCatColorInput');
        const errEl = document.getElementById('catModalAddError');
        const rawName = nameInput ? nameInput.value : '';
        const color = colorInput?.value || Store.getNextCategoryColor();

        const check = Store.validateCategoryName(rawName);
        if (!check.valid) {
            if (errEl) {
                errEl.textContent = check.message;
                errEl.style.display = 'block';
            }
            Utils.showToast(check.message, 'warning');
            if (nameInput) nameInput.focus();
            return;
        }

        const created = Store.addCategory(check.cleanName, color);
        if (!created) return;

        this._editingCategoryName = null;
        this._deletingCategoryName = null;
        Utils.showToast(`"${created.name}" kategoriyasi qo'shildi`, 'success');
        this.renderCategoriesModalBody();
        this.render();
        this._syncExternalCategoryConsumers();
        const nextInput = document.getElementById('newCatNameInput');
        if (nextInput) nextInput.focus();
    },

    startRenameCategory(name) {
        this._editingCategoryName = name;
        this._deletingCategoryName = null;
        this.renderCategoriesModalBody();
        const input = document.getElementById('editCatNameInput');
        if (input) {
            setTimeout(() => {
                input.focus();
                try { input.select(); } catch (e) {}
            }, 30);
        }
    },

    cancelRenameCategory() {
        this._editingCategoryName = null;
        this.renderCategoriesModalBody();
    },

    onRenameCategoryKeydown(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            this.saveRenameCategory();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.cancelRenameCategory();
        }
    },

    saveRenameCategory() {
        const oldName = this._editingCategoryName;
        if (!oldName) return;
        const input = document.getElementById('editCatNameInput');
        const colorInput = document.getElementById('editCatColorInput');
        const errEl = document.getElementById('catModalRenameError');
        const rawNew = input ? input.value : '';
        const newColor = colorInput ? colorInput.value : null;

        const res = Store.renameCategory(oldName, rawNew, newColor);
        if (!res.ok) {
            if (errEl) {
                errEl.textContent = res.message;
                errEl.style.display = 'block';
            }
            Utils.showToast(res.message, 'warning');
            if (input) input.focus();
            return;
        }

        if (Store.isSameCategory(this.currentCategory, res.oldName)) {
            this.currentCategory = res.newName;
        }
        if (window.POSModule && Store.isSameCategory(POSModule.activeCategory, res.oldName)) {
            POSModule.activeCategory = res.newName;
        }

        this._editingCategoryName = null;
        const msg = res.updatedProductsCount > 0
            ? `"${res.newName}" saqlandi (${res.updatedProductsCount} ta mahsulotda yangilandi)`
            : `"${res.newName}" nomi yangilandi`;
        Utils.showToast(msg, 'success');

        this.renderCategoriesModalBody();
        this.render();
        this._syncExternalCategoryConsumers();
    },

    promptDeleteCategory(name) {
        const cnt = Store.getProducts().filter(p => Store.isSameCategory(p.category, name)).length;
        if (cnt > 0) {
            this._deletingCategoryName = name;
            this._editingCategoryName = null;
            this.renderCategoriesModalBody();
            return;
        }

        const res = Store.deleteCategory(name);
        if (!res.ok) {
            Utils.showToast(res.message || "O'chirishda xatolik", 'error');
            return;
        }
        if (Store.isSameCategory(this.currentCategory, name)) {
            this.currentCategory = 'all';
        }
        if (window.POSModule && Store.isSameCategory(POSModule.activeCategory, name)) {
            POSModule.activeCategory = 'all';
        }
        this._deletingCategoryName = null;
        Utils.showToast(`"${name}" kategoriyasi o'chirildi`, 'success');
        this.renderCategoriesModalBody();
        this.render();
        this._syncExternalCategoryConsumers();
    },

    cancelDeleteCategory() {
        this._deletingCategoryName = null;
        this.renderCategoriesModalBody();
    },

    confirmDeleteCategoryWithProducts() {
        const name = this._deletingCategoryName;
        if (!name) return;

        const checkedRadio = document.querySelector('input[name="catDelAction"]:checked');
        const action = checkedRadio ? checkedRadio.value : 'uncategorize';
        const targetSelect = document.getElementById('delCatMoveSelect');
        const targetCategory = action === 'move' ? (targetSelect ? targetSelect.value : '') : '';

        const res = Store.deleteCategory(name, { action, targetCategory });
        if (!res.ok) {
            Utils.showToast(res.message || "O'chirishda xatolik", 'warning');
            return;
        }

        if (Store.isSameCategory(this.currentCategory, name)) {
            this.currentCategory = (action === 'move' && res.targetCategory) ? res.targetCategory : 'all';
        }
        if (window.POSModule && Store.isSameCategory(POSModule.activeCategory, name)) {
            POSModule.activeCategory = (action === 'move' && res.targetCategory) ? res.targetCategory : 'all';
        }

        this._deletingCategoryName = null;
        if (action === 'move') {
            Utils.showToast(`"${name}" o'chirildi, ${res.affectedCount} ta mahsulot "${res.targetCategory}" ga ko'chirildi`, 'success');
        } else {
            Utils.showToast(`"${name}" o'chirildi, ${res.affectedCount} ta mahsulot "Kategoriyasiz" qoldirildi`, 'success');
        }

        this.renderCategoriesModalBody();
        this.render();
        this._syncExternalCategoryConsumers();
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

            <div style="font-size: 0.8125rem; font-weight: 700; color: var(--text-muted); margin-bottom: 8px; text-transform: uppercase;">
                Kam qolgan va tugagan tovarlar (${lowList.length} ta)
            </div>

            ${lowList.length === 0 ? `
                <div class="cp-empty-note" style="text-align: center;">Barcha mahsulotlar qoldig'i yetarli darajada!</div>
            ` : `
                <div class="inv-minstock-list">
                    ${lowList.map(p => `
                        <div class="inv-minstock-row">
                            <div style="min-width: 0; flex: 1;">
                                <div style="font-weight: 700; font-size: 0.84375rem; color: var(--text-main);">${Utils.escapeHtml(p.name)}</div>
                                <div style="font-size: 0.75rem; color: var(--text-muted);">
                                    Qoldiq: <strong style="color: ${p.stock <= 0 ? 'var(--danger)' : 'var(--warning)'};">${p.stock} ${Utils.escapeHtml(p.unit || 'dona')}</strong>
                                </div>
                            </div>
                            <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                                <label style="font-size: 0.71875rem; color: var(--text-muted);">Min:</label>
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

        this._editingProduct = null;
        this.toggleInlineCategoryBox(false);
        const preselectCat = (this.currentCategory !== 'all' && this.currentCategory !== '__uncategorized__')
            ? this.currentCategory
            : '';
        this.syncCategorySelect(preselectCat);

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
        if (document.getElementById('prodFormLengthM')) document.getElementById('prodFormLengthM').value = '';
        if (document.getElementById('prodFormWidthCm')) document.getElementById('prodFormWidthCm').value = '';
        if (document.getElementById('prodFormThicknessCm')) document.getElementById('prodFormThicknessCm').value = '';
        if (document.getElementById('prodFormUnit')) document.getElementById('prodFormUnit').value = 'dona';
        this.updateDimensionPreview();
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

        this._editingProduct = product;
        this.toggleInlineCategoryBox(false);
        this.syncCategorySelect(product.category || '');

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
        document.getElementById('prodFormId').value = product.id;
        document.getElementById('prodFormCustomId').value = product.id;
        document.getElementById('prodFormName').value = product.name;
        if (document.getElementById('prodFormBarcode')) document.getElementById('prodFormBarcode').value = product.barcode || '';
        document.getElementById('prodFormCategory').value = product.category || '';
        if (document.getElementById('prodFormModel')) document.getElementById('prodFormModel').value = product.model || '';
        document.getElementById('prodFormColor').value = product.color || '';
        document.getElementById('prodFormSize').value = product.size || product.dimensions || '';
        if (document.getElementById('prodFormLengthM')) document.getElementById('prodFormLengthM').value = product.lengthM ? Utils.formatAreaNumber(product.lengthM) : '';
        if (document.getElementById('prodFormWidthCm')) document.getElementById('prodFormWidthCm').value = product.widthCm ? Utils.formatAreaNumber(product.widthCm) : '';
        if (document.getElementById('prodFormThicknessCm')) document.getElementById('prodFormThicknessCm').value = product.thicknessCm ? Utils.formatAreaNumber(product.thicknessCm) : '';
        document.getElementById('prodFormUnit').value = (product.priceUnit || product.unit) === 'm²' ? 'm²' : 'dona';
        this.updateDimensionPreview();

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
            let finalImageUrl = result.dataUrl;
            if (window.BazzarSupabase && typeof window.BazzarSupabase.uploadImage === 'function' && window.Auth && Auth.isAuthenticated()) {
                if (fileNameEl) {
                    fileNameEl.innerHTML = `<span style="color:var(--primary)">Bulutga yuklanmoqda... ⏳</span>`;
                }
                finalImageUrl = await window.BazzarSupabase.uploadImage(result.dataUrl, 'products', file.name);
            }
            document.getElementById('prodFormImage').value = finalImageUrl;
            this.updateImagePreview(finalImageUrl);

            if (fileNameEl) {
                fileNameEl.innerHTML = `<span style="color:var(--success)">✅ Yuklandi: ${file.name}</span>`;
            }

            Utils.showToast("Rasm Supabase Storage'ga muvaffaqiyatli yuklandi!", "success");
        } catch (error) {
            console.error('Image upload failed:', error);
            const msg = (window.BazzarSupabase && window.BazzarSupabase.formatError)
                ? window.BazzarSupabase.formatError(error, "Rasmni yuklashda xatolik yuz berdi.")
                : (error && error.message ? error.message : "Rasmni yuklashda xatolik yuz berdi.");
            Utils.showToast(msg, "error", 5000);
            if (fileNameEl) fileNameEl.textContent = 'Yuklash amalga oshmadi.';
            event.target.value = '';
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
                <span style="font-size: 0.6875rem; color: var(--text-muted); font-weight: 600;">Rasm tanlash</span>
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
                <span style="font-size: 0.6875rem; color: var(--text-muted); font-weight: 600;">Rasm tanlash</span>
            `;
        }
    },

    updateDimensionPreview() {
        const lRaw = document.getElementById('prodFormLengthM')?.value || '';
        const wRaw = document.getElementById('prodFormWidthCm')?.value || '';
        const tRaw = document.getElementById('prodFormThicknessCm')?.value || '';
        const cat = document.getElementById('prodFormCategory')?.value || '';

        const lengthM = Utils.parseDecimal(lRaw);
        const widthCm = Utils.parseDecimal(wRaw);
        const thicknessCm = Utils.parseDecimal(tRaw);
        const pieceM2 = Utils.calcPieceM2(lengthM, widthCm);

        const sizeHidden = document.getElementById('prodFormSize');
        if (sizeHidden && lengthM > 0 && widthCm > 0) {
            sizeHidden.value = Utils.formatDimensionsLabel(lengthM, widthCm, thicknessCm);
        }

        const previewEl = document.getElementById('prodFormAreaPreview');
        if (previewEl) {
            previewEl.textContent = pieceM2 > 0
                ? `1 dona = ${Utils.formatAreaNumber(pieceM2)} m²`
                : '';
        }

        const warnEl = document.getElementById('prodFormWidthWarning');
        if (warnEl) {
            const catWidth = Utils.extractCategoryWidthCm(cat);
            if (catWidth && widthCm > 0 && Math.abs(widthCm - catWidth) > 0.01) {
                warnEl.style.display = 'block';
                warnEl.textContent = `⚠️ Ogohlantirish: "${cat}" kategoriyasi kengligi (${catWidth} sm) kiritilgan kenglikka (${Utils.formatAreaNumber(widthCm)} sm) mos kelmaydi.`;
            } else {
                warnEl.style.display = 'none';
                warnEl.textContent = '';
            }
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
            const lengthM = Utils.parseDecimal(document.getElementById('prodFormLengthM')?.value);
            const widthCm = Utils.parseDecimal(document.getElementById('prodFormWidthCm')?.value);
            const thicknessCm = Utils.parseDecimal(document.getElementById('prodFormThicknessCm')?.value);
            const pieceM2 = Utils.calcPieceM2(lengthM, widthCm);
            const size = (lengthM > 0 && widthCm > 0)
                ? Utils.formatDimensionsLabel(lengthM, widthCm, thicknessCm)
                : ((document.getElementById('prodFormSize')?.value || '').trim());
            const unit = (document.getElementById('prodFormUnit')?.value || 'dona') === 'm²' ? 'm²' : 'dona';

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
            const wasAlreadyUncat = Boolean(id && this._editingProduct && !String(this._editingProduct.category || '').trim());
            if (!category && !wasAlreadyUncat) {
                if (Store.getCategories().length === 0) {
                    Utils.showToast("Birinchi kategoriyangizni yarating!", "warning");
                    this.toggleInlineCategoryBox(true);
                } else {
                    Utils.showToast("Kategoriyani tanlang!", "warning");
                    document.getElementById('prodFormCategory')?.focus();
                }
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
                lengthM: lengthM > 0 ? lengthM : null,
                widthCm: widthCm > 0 ? widthCm : null,
                thicknessCm: thicknessCm > 0 ? thicknessCm : null,
                pieceM2,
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
            if (this.detailProductId === id) this.renderProductDetail();
            App.updateSidebarCounters();
        }
    },

    // ==========================================
    // MOBIL FILTR BOTTOM-SHEET
    // ==========================================
    openMobileFilterSheet() {
        let overlay = document.getElementById('invFilterSheetOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'invFilterSheetOverlay';
            overlay.className = 'inv-sheet-overlay';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.closeMobileFilterSheet();
            });
            document.body.appendChild(overlay);
        }
        this._renderMobileFilterSheet();
        overlay.classList.add('active');
    },

    closeMobileFilterSheet() {
        const overlay = document.getElementById('invFilterSheetOverlay');
        if (overlay) overlay.classList.remove('active');
    },

    _renderMobileFilterSheet() {
        const overlay = document.getElementById('invFilterSheetOverlay');
        if (!overlay) return;
        overlay.innerHTML = `
            <div class="inv-sheet">
                <div class="inv-sheet-head">
                    <div class="inv-sheet-title">Filtrlar va saralash</div>
                    <button type="button" class="notif-close-btn" onclick="ProductsModule.closeMobileFilterSheet()">&times;</button>
                </div>

                <div>
                    <div class="inv-sheet-section-lbl">Ro'yxat turi</div>
                    <div class="inv-sheet-pills">
                        <button type="button" class="inv-pill ${this.archiveTab === 'active' ? 'active' : ''}" onclick="ProductsModule.archiveTab='active'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Faollar</button>
                        <button type="button" class="inv-pill ${this.archiveTab === 'archived' ? 'active' : ''}" onclick="ProductsModule.archiveTab='archived'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Arxiv</button>
                    </div>
                </div>

                <div>
                    <div class="inv-sheet-section-lbl">Saralash</div>
                    <div class="inv-sheet-pills">
                        <button type="button" class="inv-pill ${this.currentSort === 'name_asc' ? 'active' : ''}" onclick="ProductsModule.currentSort='name_asc'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Nomi bo'yicha</button>
                        <button type="button" class="inv-pill ${this.currentSort === 'stock_asc' ? 'active' : ''}" onclick="ProductsModule.currentSort='stock_asc'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Qoldiq bo'yicha</button>
                        <button type="button" class="inv-pill ${this.currentSort === 'price_desc' ? 'active' : ''}" onclick="ProductsModule.currentSort='price_desc'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Narx bo'yicha</button>
                        <button type="button" class="inv-pill ${this.currentSort === 'newest' ? 'active' : ''}" onclick="ProductsModule.currentSort='newest'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Yangi qo'shilgan</button>
                    </div>
                </div>

                <div>
                    <div class="inv-sheet-section-lbl">Veb-sayt holati va valyuta</div>
                    <div class="inv-sheet-pills">
                        <button type="button" class="inv-pill ${this.currentWebsiteFilter === 'all' ? 'active' : ''}" onclick="ProductsModule.currentWebsiteFilter='all'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">Hammasi</button>
                        <button type="button" class="inv-pill is-success ${this.currentWebsiteFilter === 'published' ? 'active' : ''}" onclick="ProductsModule.currentWebsiteFilter='published'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">🌐 Saytda faol</button>
                        <button type="button" class="inv-pill ${this.currentWebsiteFilter === 'hidden' ? 'active' : ''}" onclick="ProductsModule.currentWebsiteFilter='hidden'; ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">🔒 Yashirin</button>
                        <button type="button" class="inv-pill ${this.currentCurrencyFilter === 'usd' ? 'active' : ''}" onclick="ProductsModule.currentCurrencyFilter=(ProductsModule.currentCurrencyFilter==='usd'?'all':'usd'); ProductsModule._renderMobileFilterSheet(); ProductsModule.render();">$ USD narx</button>
                    </div>
                </div>

                <div style="display:flex;gap:8px;margin-top:4px;">
                    <button type="button" class="btn btn-outline" style="flex:1;" onclick="ProductsModule.resetMobileFilters()">Tozalash</button>
                    <button type="button" class="btn btn-primary" style="flex:1;" onclick="ProductsModule.closeMobileFilterSheet()">Tayyor</button>
                </div>
            </div>
        `;
    },

    resetMobileFilters() {
        this.archiveTab = 'active';
        this.currentCategory = 'all';
        this.currentStockFilter = 'all';
        this.currentWebsiteFilter = 'all';
        this.currentCurrencyFilter = 'all';
        this.currentSort = 'name_asc';
        this._renderMobileFilterSheet();
        this.render();
    },

    // ==========================================
    // MAHSULOT KARTOCHKASI (PRODUCT DETAIL VIEW)
    // ==========================================
    openProductDetail(productId) {
        const product = Store.getProductById(productId);
        if (!product) return;
        this.detailProductId = productId;
        this.detailMonth = this.detailMonth || Utils.getTodayDate().slice(0, 7);
        this.detailTab = 'chart';
        this.detailMetric = 'qty';
        this.detailShowStockHistory = false;

        let overlay = document.getElementById('productDetailOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'productDetailOverlay';
            overlay.className = 'pd-overlay';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.closeProductDetail();
            });
            overlay.innerHTML = `<div class="pd-drawer" id="productDetailDrawer"></div>`;
            document.body.appendChild(overlay);
        }
        overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
        this.renderProductDetail();
    },

    closeProductDetail() {
        this.detailProductId = null;
        this.detailShowStockHistory = false;
        const overlay = document.getElementById('productDetailOverlay');
        if (overlay) overlay.classList.remove('active');
        document.body.style.overflow = '';
    },

    stepDetailMonth(delta) {
        const base = this.detailMonth || Utils.getTodayDate().slice(0, 7);
        const [y, m] = base.split('-').map(Number);
        const d = new Date(y, (m - 1) + delta, 1);
        this.detailMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        this.renderProductDetail();
    },

    setDetailTab(tab) {
        this.detailTab = tab;
        this.renderProductDetail();
    },

    setDetailMetric(metric) {
        this.detailMetric = metric;
        this.renderProductDetail();
    },

    toggleDetailStockHistory(show) {
        this.detailShowStockHistory = Boolean(show);
        this.renderProductDetail();
    },

    openWholesalePriceModal(productId) {
        const p = Store.getProductById(productId);
        if (!p) return;
        const rate = Utils.getUsdRate();
        const currentVal = Number(p.wholesalePrice) || 0;
        let overlay = document.getElementById('bzDynModalOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'bzDynModalOverlay';
            overlay.className = 'bz-dyn-modal-overlay';
            overlay.addEventListener('click', (e) => { if (e.target === overlay) overlay.classList.remove('active'); });
            document.body.appendChild(overlay);
        }
        overlay.innerHTML = `
            <div class="bz-dyn-modal">
                <div class="bz-dyn-modal-head">
                    <div class="bz-dyn-modal-title">Ulgurji narx</div>
                    <button type="button" class="notif-close-btn" onclick="document.getElementById('bzDynModalOverlay').classList.remove('active')">&times;</button>
                </div>
                <form onsubmit="ProductsModule.saveWholesalePrice(event, '${p.id}')">
                    <div class="bz-dyn-modal-body">
                        <div style="font-size: 0.8125rem;color:var(--text-muted);margin-bottom:10px;">${Utils.escapeHtml(p.name)}</div>
                        <div class="form-group">
                            <label class="form-label">Ulgurji narx (so'm)</label>
                            <input type="number" min="0" step="any" class="form-control" id="pdWholesaleInput" value="${currentVal || ''}" placeholder="Masalan: 95000">
                            <div class="input-hint">Joriy kurs: 1 $ = ${Utils.formatMoney(rate)}. Bo'sh qoldirsangiz "—" bo'lib turadi.</div>
                        </div>
                    </div>
                    <div class="bz-dyn-modal-foot">
                        <button type="button" class="btn btn-outline" onclick="document.getElementById('bzDynModalOverlay').classList.remove('active')">Bekor qilish</button>
                        <button type="submit" class="btn btn-primary">Saqlash</button>
                    </div>
                </form>
            </div>
        `;
        overlay.classList.add('active');
    },

    saveWholesalePrice(event, productId) {
        if (event) event.preventDefault();
        const raw = Number(document.getElementById('pdWholesaleInput')?.value) || 0;
        const rate = Utils.getUsdRate();
        Store.updateProduct(productId, {
            wholesalePrice: raw > 0 ? Math.round(raw) : null,
            wholesalePriceUsd: raw > 0 ? Utils.toUsd(raw, rate) : null
        });
        document.getElementById('bzDynModalOverlay')?.classList.remove('active');
        Utils.showToast("Ulgurji narx saqlandi", "success");
        this.renderProductDetail();
    },

    _buildProductStockMovements(product) {
        const movements = [];
        const manual = Array.isArray(product.stockHistory) ? product.stockHistory : [];
        manual.forEach(m => {
            movements.push({
                date: m.date,
                type: m.type === 'in' ? 'in' : 'out',
                label: m.type === 'in' ? 'Kirim' : 'Chiqim / Tuzatish',
                reason: m.reason || '',
                delta: Number(m.delta) || 0,
                stockAfter: m.stockAfter
            });
        });

        const sales = Store.getSales() || [];
        sales.forEach(s => {
            (s.items || []).forEach(it => {
                if (it.productId === product.id) {
                    const qty = Number(it.quantity) || 0;
                    movements.push({
                        date: s.date,
                        type: 'sale',
                        label: `Sotuv · ${s.receiptNumber || s.id}`,
                        reason: s.customerName || 'Oddiy mijoz',
                        delta: -qty,
                        stockAfter: null
                    });
                }
            });
        });

        const returns = (typeof Store.getReturns === 'function' ? Store.getReturns() : []) || [];
        returns.forEach(r => {
            (r.items || []).forEach(it => {
                if (it.productId === product.id) {
                    const qty = Number(it.quantity) || 0;
                    movements.push({
                        date: r.date,
                        type: 'return',
                        label: `Qaytarish · ${r.receiptNumber || r.id}`,
                        reason: r.reason || r.customerName || '',
                        delta: qty,
                        stockAfter: null
                    });
                }
            });
        });

        return movements.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
    },

    _computeProductMonthAnalytics(product, ym) {
        const rate = Utils.getUsdRate();
        const [yearStr, monthStr] = ym.split('-');
        const daysInMonth = new Date(Number(yearStr), Number(monthStr), 0).getDate();
        const dayQty = new Array(daysInMonth).fill(0);
        const dayAmt = new Array(daysInMonth).fill(0);

        let soldQty = 0;
        let revenueUzs = 0;
        let profitUzs = 0;
        let returnedQty = 0;
        let returnedUzs = 0;
        const saleEntries = [];
        const returnEntries = [];

        const prices = Store.getProductPrices(product, rate);
        (Store.getSales() || []).forEach(s => {
            const dk = Utils.formatLocalDateKey(s.date);
            if (!dk || !dk.startsWith(ym)) return;
            const dayIdx = Math.max(0, Math.min(daysInMonth - 1, parseInt(dk.slice(8, 10), 10) - 1));
            (s.items || []).forEach(it => {
                if (it.productId !== product.id) return;
                const qty = Number(it.quantity) || 0;
                const lineTot = Number(it.total) || Utils.calcLineAmount(product, qty, Number(it.sellPrice) || prices.sellUzs);
                const buyUnit = Number(it.buyPrice) || prices.buyUzs;
                const lineCost = Utils.calcLineAmount(product, qty, buyUnit);
                const lineProfit = lineTot - lineCost;

                soldQty += qty;
                revenueUzs += lineTot;
                profitUzs += lineProfit;
                dayQty[dayIdx] += qty;
                dayAmt[dayIdx] += lineTot;
                saleEntries.push({
                    date: s.date,
                    receipt: s.receiptNumber || s.id,
                    customer: s.customerName || 'Oddiy mijoz',
                    qty,
                    totalUzs: lineTot,
                    profitUzs: lineProfit
                });
            });
        });

        ((typeof Store.getReturns === 'function' ? Store.getReturns() : []) || []).forEach(r => {
            const dk = Utils.formatLocalDateKey(r.date);
            if (!dk || !dk.startsWith(ym)) return;
            (r.items || []).forEach(it => {
                if (it.productId !== product.id) return;
                const qty = Number(it.quantity) || 0;
                const amt = Number(it.total) || Utils.calcLineAmount(product, qty, prices.sellUzs);
                returnedQty += qty;
                returnedUzs += amt;
                returnEntries.push({
                    date: r.date,
                    receipt: r.receiptNumber || r.id,
                    customer: r.customerName || 'Mijoz',
                    reason: r.reason || '',
                    qty,
                    totalUzs: amt
                });
            });
        });

        return {
            daysInMonth,
            dayQty,
            dayAmt,
            soldQty,
            revenueUzs: Math.round(revenueUzs),
            revenueUsd: Utils.toUsd(revenueUzs, rate),
            profitUzs: Math.round(profitUzs),
            profitUsd: Utils.toUsd(profitUzs, rate),
            returnedQty,
            returnedUzs: Math.round(returnedUzs),
            saleEntries: saleEntries.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)),
            returnEntries: returnEntries.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0))
        };
    },

    renderProductDetail() {
        const drawer = document.getElementById('productDetailDrawer');
        if (!drawer || !this.detailProductId) return;
        const p = Store.getProductById(this.detailProductId);
        if (!p) {
            this.closeProductDetail();
            return;
        }

        const settings = Store.getSettings();
        const rate = Utils.getUsdRate(settings);
        const prices = Store.getProductPrices(p, rate);
        const isPub = p.isPublished !== false;
        const marginUzs = prices.sellUzs - prices.buyUzs;
        const marginPct = prices.buyUzs > 0 ? Math.round((marginUzs / prices.buyUzs) * 100) : 0;
        const wholesaleUzs = Number(p.wholesalePrice) || 0;
        const movements = this._buildProductStockMovements(p);

        if (this.detailShowStockHistory) {
            drawer.innerHTML = `
                <div class="pd-topbar">
                    <div class="pd-topbar-left">
                        <button type="button" class="pd-back-btn" onclick="ProductsModule.toggleDetailStockHistory(false)">←</button>
                        <div class="pd-topbar-title">Qoldiq tarixi</div>
                    </div>
                    <button type="button" class="btn btn-sm btn-primary" onclick="ProductsModule.openStockAdjustModal('${p.id}')">± Tuzatish</button>
                </div>
                <div class="pd-body">
                    <div class="pd-card">
                        <div style="font-size: 0.875rem;font-weight:800;margin-bottom:4px;">${Utils.escapeHtml(p.name)}</div>
                        <div style="font-size: 0.8125rem;color:var(--text-muted);">Joriy qoldiq: <strong style="color:var(--text-main);">${Utils.formatStockDual(p)}</strong></div>
                    </div>
                    <div class="pd-card">
                        <div class="pd-sec-title">Harakatlar (${movements.length})</div>
                        ${movements.length === 0 ? `<div style="font-size: 0.8125rem;color:var(--text-muted);text-align:center;padding:16px 0;">Harakatlar tarixi hozircha bo'sh</div>` : movements.map(m => {
                            const isPos = m.delta >= 0;
                            const color = m.type === 'sale' ? 'var(--primary)' : (isPos ? '#10b981' : '#ef4444');
                            return `
                                <div class="pd-hist-item">
                                    <div>
                                        <div class="pd-hist-title">${Utils.escapeHtml(m.label)}</div>
                                        <div class="pd-hist-sub">${Utils.escapeHtml(Utils.formatDateTime(m.date))}${m.reason ? ` · ${Utils.escapeHtml(m.reason)}` : ''}</div>
                                    </div>
                                    <div style="text-align:right;flex-shrink:0;">
                                        <div style="font-size: 0.875rem;font-weight:800;color:${color};">${isPos ? '+' : ''}${m.delta} dona</div>
                                        ${m.stockAfter !== null && m.stockAfter !== undefined ? `<div class="pd-hist-sub">qoldi: ${m.stockAfter}</div>` : ''}
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
            return;
        }

        const ym = this.detailMonth || Utils.getTodayDate().slice(0, 7);
        const [yNum, mNum] = ym.split('-').map(Number);
        const monthLabel = `${Utils.getMonthNamesUz()[Math.max(0, mNum - 1)] || mNum} ${yNum}`;
        const analytics = this._computeProductMonthAnalytics(p, ym);
        const series = this.detailMetric === 'amount' ? analytics.dayAmt : analytics.dayQty;
        const maxVal = Math.max(1, ...series);

        const inMovements = movements.filter(m => m.type === 'in');
        const lastInDate = inMovements.length > 0 ? Utils.formatDate(inMovements[0].date) : (p.updatedAt ? Utils.formatDate(p.updatedAt) : '—');
        const hasUrl = p.image && (p.image.startsWith('http') || p.image.startsWith('./') || p.image.startsWith('data:') || p.image.startsWith('/'));
        const heroImg = hasUrl
            ? `<img src="${p.image}" alt="${Utils.escapeHtml(p.name)}">`
            : (p.image && p.image !== 'default-panel' && !p.image.includes('/') && !p.image.includes(':')
                ? `<div class="product-thumb ${Utils.escapeHtml(p.image)}" style="width:100%;height:100%;border:none;"></div>`
                : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" style="width:28px;height:28px;"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>`);

        let tabBodyHtml = '';
        if (this.detailTab === 'chart') {
            tabBodyHtml = `
                <div class="pd-metric-switch">
                    <button type="button" class="${this.detailMetric === 'qty' ? 'active' : ''}" onclick="ProductsModule.setDetailMetric('qty')">Miqdor</button>
                    <button type="button" class="${this.detailMetric === 'amount' ? 'active' : ''}" onclick="ProductsModule.setDetailMetric('amount')">Summa</button>
                </div>
                <div class="pd-bar-chart">
                    ${series.map((v, i) => {
                        const pct = v > 0 ? Math.max(8, Math.round((v / maxVal) * 100)) : 3;
                        const dayNum = i + 1;
                        const showLbl = dayNum === 1 || dayNum % 5 === 0 || dayNum === series.length;
                        return `
                            <div class="pd-bar-col" title="${dayNum}-${Utils.getMonthNamesUz()[mNum - 1]}: ${this.detailMetric === 'amount' ? Utils.formatMoney(v) : v + ' dona'}">
                                <div class="pd-bar-fill ${v <= 0 ? 'is-zero' : ''}" style="height:${pct}%;"></div>
                                ${showLbl ? `<span class="pd-bar-lbl">${dayNum}</span>` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
        } else if (this.detailTab === 'history') {
            tabBodyHtml = analytics.saleEntries.length === 0
                ? `<div style="font-size: 0.8125rem;color:var(--text-muted);text-align:center;padding:12px 0;">Bu oyda sotuvlar yo'q</div>`
                : analytics.saleEntries.map(e => `
                    <div class="pd-hist-item">
                        <div>
                            <div class="pd-hist-title">${Utils.escapeHtml(e.receipt)} · ${Utils.escapeHtml(e.customer)}</div>
                            <div class="pd-hist-sub">${Utils.escapeHtml(Utils.formatDateTime(e.date))} · ${e.qty} dona</div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size: 0.84375rem;font-weight:800;color:var(--text-main);">${Utils.formatMoney(e.totalUzs)}</div>
                            <div class="pd-hist-sub" style="color:#10b981;">+${Utils.formatMoney(e.profitUzs)}</div>
                        </div>
                    </div>
                `).join('');
        } else if (this.detailTab === 'audit') {
            const monthMoves = movements.filter(m => (Utils.formatLocalDateKey(m.date) || '').startsWith(ym));
            tabBodyHtml = monthMoves.length === 0
                ? `<div style="font-size: 0.8125rem;color:var(--text-muted);text-align:center;padding:12px 0;">Bu oyda audit yozuvlari yo'q</div>`
                : monthMoves.map(m => `
                    <div class="pd-hist-item">
                        <div>
                            <div class="pd-hist-title">${Utils.escapeHtml(m.label)}</div>
                            <div class="pd-hist-sub">${Utils.escapeHtml(Utils.formatDateTime(m.date))}${m.reason ? ` · ${Utils.escapeHtml(m.reason)}` : ''}</div>
                        </div>
                        <div style="font-size: 0.84375rem;font-weight:800;color:${m.delta >= 0 ? '#10b981' : '#ef4444'};">${m.delta >= 0 ? '+' : ''}${m.delta}</div>
                    </div>
                `).join('');
        } else {
            tabBodyHtml = analytics.returnEntries.length === 0
                ? `<div style="font-size: 0.8125rem;color:var(--text-muted);text-align:center;padding:12px 0;">Bu oyda qaytarishlar yo'q</div>`
                : analytics.returnEntries.map(r => `
                    <div class="pd-hist-item">
                        <div>
                            <div class="pd-hist-title">${Utils.escapeHtml(r.receipt)} · ${Utils.escapeHtml(r.customer)}</div>
                            <div class="pd-hist-sub">${Utils.escapeHtml(Utils.formatDateTime(r.date))}${r.reason ? ` · ${Utils.escapeHtml(r.reason)}` : ''}</div>
                        </div>
                        <div style="text-align:right;">
                            <div style="font-size: 0.84375rem;font-weight:800;color:#ef4444;">-${r.qty} dona</div>
                            <div class="pd-hist-sub">${Utils.formatMoney(r.totalUzs)}</div>
                        </div>
                    </div>
                `).join('');
        }

        drawer.innerHTML = `
            <div class="pd-topbar">
                <div class="pd-topbar-left">
                    <button type="button" class="pd-back-btn" onclick="ProductsModule.closeProductDetail()">←</button>
                    <div class="pd-topbar-title">Mahsulot kartochkasi</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline-primary" onclick="ProductsModule.openEditProductModal('${p.id}')">O'zgartirish</button>
            </div>

            <div class="pd-body">
                <!-- Asosiy ma'lumotlar -->
                <div class="pd-card">
                    <div class="pd-hero">
                        <div class="pd-hero-img">${heroImg}</div>
                        <div class="pd-hero-info">
                            <div class="pd-hero-name">${Utils.escapeHtml(p.name)}</div>
                            <div class="pd-hero-meta">
                                <span>${Utils.escapeHtml(p.category || 'Kategoriyasiz')}</span>
                                <span>· ID: ${Utils.escapeHtml(p.id)}</span>
                                ${(p.color || p.size) ? `<span>· ${Utils.escapeHtml([p.color, p.size].filter(Boolean).join(' · '))}</span>` : ''}
                            </div>
                            <div style="margin-top:6px;">
                                <span class="badge ${isPub ? 'badge-success' : 'badge-gray'}" style="cursor:pointer;" onclick="ProductsModule.togglePublish('${p.id}')">
                                    ${isPub ? '🌐 Saytda faol' : '🔒 Yashirin'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div class="pd-metrics-2">
                        <div class="pd-metric-box">
                            <div class="pd-metric-lbl">
                                <span>Sotuv narxi</span>
                                <button type="button" class="inv-price-edit-btn" onclick="ProductsModule.openQuickPriceModal('${p.id}')" title="Narxni tahrirlash">✎</button>
                            </div>
                            <div class="pd-metric-val is-primary">${Utils.formatMoney(prices.sellUzs)}</div>
                            <div class="pd-metric-sub">${Utils.formatUsd(prices.sellUsd)}</div>
                        </div>
                        <div class="pd-metric-box" style="cursor:pointer;" onclick="ProductsModule.openStockAdjustModal('${p.id}')">
                            <div class="pd-metric-lbl">
                                <span>Qoldiq</span>
                                <span style="font-size: 0.6875rem;color:var(--primary);">±</span>
                            </div>
                            <div class="pd-metric-val" style="color:${p.stock <= 0 ? '#ef4444' : (p.stock <= p.minStock ? '#f59e0b' : 'var(--text-main)')};">${Utils.formatNumber(p.stock)} dona</div>
                            <div class="pd-metric-sub">${Utils.getProductPieceM2(p) > 0 ? `${Utils.formatAreaNumber(Utils.calcTotalM2(p.stock, Utils.getProductPieceM2(p)))} m²` : `Min: ${p.minStock}`}</div>
                        </div>
                    </div>

                    <div class="pd-strip-3">
                        <div class="pd-strip-item">
                            <div class="pd-strip-lbl">Xarid</div>
                            <div class="pd-strip-val">${Utils.formatMoney(prices.buyUzs)}</div>
                            <div class="pd-strip-sub">${Utils.formatUsd(prices.buyUsd)}</div>
                        </div>
                        <div class="pd-strip-item">
                            <div class="pd-strip-lbl">Marja</div>
                            <div class="pd-strip-val is-green">${marginUzs >= 0 ? '+' : ''}${Utils.formatMoney(marginUzs)}</div>
                            <div class="pd-strip-sub" style="color:#10b981;">${marginPct >= 0 ? '+' : ''}${marginPct}%</div>
                        </div>
                        <button type="button" class="pd-strip-item is-clickable" onclick="ProductsModule.openWholesalePriceModal('${p.id}')">
                            <div class="pd-strip-lbl">Ulgurji ✎</div>
                            <div class="pd-strip-val">${wholesaleUzs > 0 ? Utils.formatMoney(wholesaleUzs) : '—'}</div>
                            <div class="pd-strip-sub">${wholesaleUzs > 0 ? Utils.formatUsd(Utils.toUsd(wholesaleUzs, rate)) : 'Belgilash'}</div>
                        </button>
                    </div>
                </div>

                <!-- Qoldiq tarixi -->
                <button type="button" class="pd-nav-row" onclick="ProductsModule.toggleDetailStockHistory(true)">
                    <span>Qoldiq tarixi (${movements.length})</span>
                    <span class="set-chevron">›</span>
                </button>

                <!-- Ta'minotchi -->
                <div class="pd-card">
                    <div class="pd-sec-title">TA'MINOTCHI</div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Yetkazib beruvchi</span>
                        <span class="pd-kv-v">${Utils.escapeHtml(p.supplierName || '—')}</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Oxirgi kirim sanasi</span>
                        <span class="pd-kv-v">${Utils.escapeHtml(lastInDate)}</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Jami kirimlar soni</span>
                        <span class="pd-kv-v">${inMovements.length} ta</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Oxirgi xarid narxi</span>
                        <span class="pd-kv-v">${Utils.formatMoney(prices.buyUzs)} (${Utils.formatUsd(prices.buyUsd)})</span>
                    </div>
                </div>

                <!-- Qo'shimcha -->
                <div class="pd-card">
                    <div class="pd-sec-title">QO'SHIMCHA</div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Shtrix-kod</span>
                        <span class="pd-kv-v">${Utils.escapeHtml(p.barcode || '—')}</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">ID / Artikul</span>
                        <span class="pd-kv-v">${Utils.escapeHtml(p.id)}${p.model ? ` · ${Utils.escapeHtml(p.model)}` : ''}</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">O'lchov birligi</span>
                        <span class="pd-kv-v">${Utils.escapeHtml(p.priceUnit || p.unit || 'dona')}</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Rang va o'lcham</span>
                        <span class="pd-kv-v">${Utils.escapeHtml([p.color, p.size || p.dimensions].filter(Boolean).join(' · ') || '—')}</span>
                    </div>
                    <div class="pd-kv-row">
                        <span class="pd-kv-k">Saytdagi holati</span>
                        <span class="pd-kv-v">${isPub ? 'Saytda faol' : 'Yashirin'}</span>
                    </div>
                </div>

                <!-- Analitika -->
                <div class="pd-card">
                    <div class="pd-sec-title">ANALITIKA</div>
                    <div class="pd-month-bar">
                        <button type="button" class="pd-month-btn" onclick="ProductsModule.stepDetailMonth(-1)">‹</button>
                        <div class="pd-month-label">${monthLabel}</div>
                        <button type="button" class="pd-month-btn" onclick="ProductsModule.stepDetailMonth(1)">›</button>
                    </div>
                    <div class="pd-seg-tabs">
                        <button type="button" class="pd-seg-tab ${this.detailTab === 'chart' ? 'active' : ''}" onclick="ProductsModule.setDetailTab('chart')">Grafik</button>
                        <button type="button" class="pd-seg-tab ${this.detailTab === 'history' ? 'active' : ''}" onclick="ProductsModule.setDetailTab('history')">Tarix</button>
                        <button type="button" class="pd-seg-tab ${this.detailTab === 'audit' ? 'active' : ''}" onclick="ProductsModule.setDetailTab('audit')">Audit</button>
                        <button type="button" class="pd-seg-tab ${this.detailTab === 'returns' ? 'active' : ''}" onclick="ProductsModule.setDetailTab('returns')">Qaytarishlar</button>
                    </div>
                    <div class="pd-kpi-4">
                        <div class="pd-kpi-tile">
                            <div class="pd-kpi-tile-lbl">Sotildi</div>
                            <div class="pd-kpi-tile-val">${Utils.formatNumber(analytics.soldQty)} dona</div>
                        </div>
                        <div class="pd-kpi-tile">
                            <div class="pd-kpi-tile-lbl">Tushum</div>
                            <div class="pd-kpi-tile-val is-green">${Utils.formatMoney(analytics.revenueUzs)}</div>
                            <div class="pd-strip-sub">${Utils.formatUsd(analytics.revenueUsd)}</div>
                        </div>
                        <div class="pd-kpi-tile">
                            <div class="pd-kpi-tile-lbl">Foyda</div>
                            <div class="pd-kpi-tile-val is-amber">${Utils.formatMoney(analytics.profitUzs)}</div>
                            <div class="pd-strip-sub">${Utils.formatUsd(analytics.profitUsd)}</div>
                        </div>
                        <div class="pd-kpi-tile">
                            <div class="pd-kpi-tile-lbl">Qaytarishlar</div>
                            <div class="pd-kpi-tile-val is-danger">${Utils.formatNumber(analytics.returnedQty)}</div>
                            <div class="pd-strip-sub">${Utils.formatMoney(analytics.returnedUzs)}</div>
                        </div>
                    </div>
                    ${tabBodyHtml}
                </div>
            </div>
        `;
    }
};

window.ProductsModule = ProductsModule;
