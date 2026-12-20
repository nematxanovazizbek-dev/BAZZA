/**
 * BOZOR - Dekorativ va PVX Devor Panellari Boshqaruv Tizimi
 * Mahsulotlar va Ombor Moduli (Products & Inventory)
 * - Veb-sayt Integratsiyasi (Chop etilgan / Yashirin / Vitrina)
 * - Rasm URL va oldindan ko'rish
 * - Qoldiq va Narx Boshqaruvi
 */

const ProductsModule = {
    currentCategory: 'all',
    currentStockFilter: 'all',
    currentWebsiteFilter: 'all', // 'all', 'published', 'hidden'
    currentSort: 'name_asc',
    searchQuery: '',
    viewMode: 'table', // 'table' yoki 'grid'

    init() {
        this.render();
    },

    async render() {
        const container = document.getElementById('productsView');
        if (!container) return;

        container.innerHTML = `<div class="empty-state">
            <div class="empty-icon">⏳</div>
            <h3>Yuklanmoqda...</h3>
            <p>Mahsulotlar ro'yxati bazadan olinmoqda.</p>
        </div>`;

        try {
            const products = await this.getFilteredProducts();
            const settings = await Store.getSettings();

            container.innerHTML = `
                <!-- Toolbar: Qidiruv, Tartibli Filtrlar va Qo'shish tugmasi -->
                <div class="products-toolbar">
                    <div class="products-filter-group">
                        <div class="search-box">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <input type="text" id="productSearchInput" placeholder="Nomi, model, rang yoki o'lcham bo'yicha qidirish..." value="${this.searchQuery}">
                        </div>

                        <div class="products-selects-grid">
                            <select class="form-select" id="productCategoryFilter">
                                <option value="all" ${this.currentCategory === 'all' ? 'selected' : ''}>Barcha kategoriyalar</option>
                                <option value="PVC Panels" ${this.currentCategory === 'PVC Panels' ? 'selected' : ''}>PVC Panels</option>
                                <option value="Dekorativ Plast 25 sm" ${this.currentCategory === 'Dekorativ Plast 25 sm' ? 'selected' : ''}>Dekorativ Plast 25 sm</option>
                                <option value="Dekorativ Plast 30 sm" ${this.currentCategory === 'Dekorativ Plast 30 sm' ? 'selected' : ''}>Dekorativ Plast 30 sm</option>
                                <option value="Dekorativ Plast 40 sm" ${this.currentCategory === 'Dekorativ Plast 40 sm' ? 'selected' : ''}>Dekorativ Plast 40 sm</option>
                                <option value="Qovurg‘ali Dekorativ Plast" ${this.currentCategory === 'Qovurg‘ali Dekorativ Plast' ? 'selected' : ''}>Qovurg‘ali Dekorativ Plast</option>
                            </select>

                            <select class="form-select" id="productWebsiteFilter">
                                <option value="all" ${this.currentWebsiteFilter === 'all' ? 'selected' : ''}>Barcha statuslar</option>
                                <option value="published" ${this.currentWebsiteFilter === 'published' ? 'selected' : ''}>🟢 Saytda faol</option>
                                <option value="hidden" ${this.currentWebsiteFilter === 'hidden' ? 'selected' : ''}>🔒 Yashirin</option>
                            </select>

                            <select class="form-select" id="productStockFilter">
                                <option value="all" ${this.currentStockFilter === 'all' ? 'selected' : ''}>Barcha qoldiqlar</option>
                                <option value="low" ${this.currentStockFilter === 'low' ? 'selected' : ''}>Kam qolganlar (<= Min)</option>
                                <option value="out" ${this.currentStockFilter === 'out' ? 'selected' : ''}>Tugaganlar (0 dona)</option>
                                <option value="in_stock" ${this.currentStockFilter === 'in_stock' ? 'selected' : ''}>Yetarli qoldiq</option>
                            </select>

                            <select class="form-select" id="productSortFilter">
                                <option value="name_asc" ${this.currentSort === 'name_asc' ? 'selected' : ''}>Nomi (A - Z)</option>
                                <option value="name_desc" ${this.currentSort === 'name_desc' ? 'selected' : ''}>Nomi (Z - A)</option>
                                <option value="price_asc" ${this.currentSort === 'price_asc' ? 'selected' : ''}>Narxi: Arzondan</option>
                                <option value="price_desc" ${this.currentSort === 'price_desc' ? 'selected' : ''}>Narxi: Qimmatdan</option>
                                <option value="stock_asc" ${this.currentSort === 'stock_asc' ? 'selected' : ''}>Qoldiq: Kamdan</option>
                                <option value="stock_desc" ${this.currentSort === 'stock_desc' ? 'selected' : ''}>Qoldiq: Ko'pdan</option>
                            </select>
                        </div>
                    </div>

                    <div class="products-actions-group">
                        <div class="view-toggle-btns" style="display: flex; border: 1px solid var(--border-color); border-radius: var(--radius); overflow: hidden;">
                            <button class="btn btn-icon ${this.viewMode === 'table' ? 'btn-primary' : 'btn-outline'}" id="btnViewTable" title="Jadval ko'rinishi">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                            </button>
                            <button class="btn btn-icon ${this.viewMode === 'grid' ? 'btn-primary' : 'btn-outline'}" id="btnViewGrid" title="Kartochka ko'rinishi">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
                            </button>
                        </div>

                        <button class="btn btn-primary btn-add-product" onclick="ProductsModule.openAddProductModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            Yangi Panel Qo'shish
                        </button>
                    </div>
                </div>

            <!-- Mahsulotlar Ro'yxati / Kartalari -->
            <div class="card" style="margin-bottom: 20px;">
                ${products.length === 0 ? this.renderEmptyState() : (this.viewMode === 'table' ? this.renderTableView(products, settings) : this.renderGridView(products, settings))}
            </div>
        `;

            this.attachEventListeners();
        } catch (error) {
            console.error("Error loading products:", error);
            container.innerHTML = `<div class="empty-state">
                <div class="empty-icon" style="color:var(--danger)">⚠️</div>
                <h3>Xatolik yuz berdi</h3>
                <p>Ma'lumotlarni yuklashda xatolik yuz berdi. Sahifani qayta yangilang.</p>
            </div>`;
        }
    },

    async getFilteredProducts() {
        let products = await Store.getProducts();

        // 1. Matnli qidiruv
        if (this.searchQuery) {
            const q = Utils.normalizeSearch(this.searchQuery);
            products = products.filter(p => 
                Utils.normalizeSearch(p.name).includes(q) ||
                Utils.normalizeSearch(p.id).includes(q) ||
                Utils.normalizeSearch(p.barcode).includes(q) ||
                Utils.normalizeSearch(p.model).includes(q) ||
                Utils.normalizeSearch(p.color).includes(q) ||
                Utils.normalizeSearch(p.size).includes(q) ||
                Utils.normalizeSearch(p.supplierName).includes(q)
            );
        }

        // 2. Kategoriya filtri
        if (this.currentCategory !== 'all') {
            products = products.filter(p => p.category === this.currentCategory);
        }

        // 3. Veb-sayt statusi filtri
        if (this.currentWebsiteFilter === 'published') {
            products = products.filter(p => p.isPublished !== false);
        } else if (this.currentWebsiteFilter === 'hidden') {
            products = products.filter(p => p.isPublished === false);
        }

        // 4. Qoldiq filtri
        if (this.currentStockFilter === 'low') {
            products = products.filter(p => p.stock <= p.minStock && p.stock > 0);
        } else if (this.currentStockFilter === 'out') {
            products = products.filter(p => p.stock === 0);
        } else if (this.currentStockFilter === 'in_stock') {
            products = products.filter(p => p.stock > p.minStock);
        }

        // 5. Saralash
        products.sort((a, b) => {
            if (this.currentSort === 'name_asc') return a.name.localeCompare(b.name);
            if (this.currentSort === 'name_desc') return b.name.localeCompare(a.name);
            if (this.currentSort === 'price_asc') return a.sellPrice - b.sellPrice;
            if (this.currentSort === 'price_desc') return b.sellPrice - a.sellPrice;
            if (this.currentSort === 'stock_asc') return a.stock - b.stock;
            if (this.currentSort === 'stock_desc') return b.stock - a.stock;
            return 0;
        });

        return products;
    },

    getProductThumbHTML(p) {
        if (p.image && (p.image.startsWith('http') || p.image.startsWith('./') || p.image.startsWith('data:') || p.image.startsWith('/'))) {
            return `<img src="${p.image}" alt="${p.name}" class="product-thumb-img" style="width: 44px; height: 44px; border-radius: var(--radius); object-fit: cover; border: 1px solid var(--border-color); background-color: var(--surface-2);">`;
        }
        if (p.image && !p.image.includes('/') && !p.image.includes(':')) {
            return `<div class="product-thumb ${p.image}"></div>`;
        }
        return `
            <div style="width: 44px; height: 44px; border-radius: var(--radius); background-color: var(--surface-2); border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; color: var(--text-light); flex-shrink: 0;">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="width: 20px; height: 20px;"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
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
                            const isLow = p.stock <= p.minStock;
                            const isOut = p.stock === 0;
                            const isPub = p.isPublished !== false;
                            const prices = Store.getProductPrices(p);
                            return `
                                <tr>
                                    <td class="col-product">
                                        <div class="product-cell">
                                            ${this.getProductThumbHTML(p)}
                                            <div class="product-info-box">
                                                <div class="product-meta-name" style="font-weight: 700;">${Utils.escapeHtml(p.name)}</div>
                                                <div class="product-meta-sub">ID: ${Utils.escapeHtml(p.id)} ${p.barcode ? `| 📊 ${Utils.escapeHtml(p.barcode)}` : ''} ${p.model ? `| ${Utils.escapeHtml(p.model)}` : ''}</div>
                                                <div class="product-meta-mobile-specs mobile-only">
                                                    <span>${Utils.getCategoryBadge(p.category)}</span>
                                                    ${p.color ? `<span style="margin-left: 4px;">${Utils.escapeHtml(p.color)}</span>` : ''}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td class="col-category desktop-col">${Utils.getCategoryBadge(p.category)}</td>
                                    <td class="col-status desktop-col">
                                        <div style="display: flex; flex-direction: column; gap: 4px; align-items: flex-start;">
                                            <span class="badge ${isPub ? 'badge-success' : 'badge-gray'}" style="cursor: pointer;" onclick="ProductsModule.togglePublish('${p.id}')" title="Bosib o'zgartirish">
                                                ${isPub ? '🟢 Saytda faol' : '🔒 Yashirin'}
                                            </span>
                                            ${prices.currency === 'USD' ? '<span class="badge badge-info" style="font-size: 10px;">$ USD narx</span>' : ''}
                                            ${p.isFeatured ? '<span class="badge badge-warning" style="font-size: 10px;">⭐ Vitrina</span>' : ''}
                                            ${p.badge ? `<span class="badge badge-purple" style="font-size: 10px;">${Utils.escapeHtml(p.badge)}</span>` : ''}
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
                                        <span class="badge ${isOut ? 'badge-danger' : (isLow ? 'badge-warning' : 'badge-success')}" style="font-size: 12px; padding: 4px 10px; white-space: nowrap;">
                                            ${p.stock} ${p.unit}
                                        </span>
                                        ${isLow ? `<div style="font-size: 10px; color: var(--danger); font-weight: 700; margin-top: 2px;">Min: ${p.minStock}</div>` : ''}
                                    </td>
                                    <td class="col-actions" style="text-align: right; white-space: nowrap;">
                                        <div class="table-actions" style="justify-content: flex-end;">
                                            <button class="btn btn-sm btn-outline desktop-col" onclick="ProductsModule.togglePublish('${p.id}')" title="${isPub ? 'Saytdan yashirish' : 'Saytda ko\'rsatish'}">
                                                ${isPub ? '🌐' : '🔒'}
                                            </button>
                                            <button class="btn btn-sm btn-outline" onclick="ProductsModule.openEditProductModal('${p.id}')" title="Tahrirlash / Qoldiqni o'zgartirish">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                            </button>
                                            <button class="btn btn-sm btn-outline" style="color: var(--danger); border-color: var(--danger);" onclick="ProductsModule.deleteProduct('${p.id}')" title="O'chirish">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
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
            <div style="padding: 24px; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 20px;">
                ${products.map(p => {
                    const isLow = p.stock <= p.minStock;
                    const isOut = p.stock === 0;
                    const isPub = p.isPublished !== false;
                    const prices = Store.getProductPrices(p);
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
                            <div style="display: flex; gap: 4px; margin-bottom: 6px; flex-wrap: wrap;">
                                ${Utils.getCategoryBadge(p.category)}
                                ${prices.currency === 'USD' ? '<span class="badge badge-info" style="font-size: 10px;">$ USD</span>' : ''}
                                ${p.isFeatured ? '<span class="badge badge-warning" style="font-size: 10px;">⭐ Vitrina</span>' : ''}
                            </div>
                            <div class="pos-product-name" style="height: auto; margin-bottom: 6px;">${Utils.escapeHtml(p.name)}</div>
                            <div class="pos-product-details">
                                <div><strong>Rang:</strong> ${Utils.escapeHtml(p.color || '-')}</div>
                                <div><strong>O'lcham:</strong> ${Utils.escapeHtml(p.size || '-')}</div>
                                <div><strong>Model:</strong> ${Utils.escapeHtml(p.model || '-')}</div>
                            </div>
                            <div style="margin-top: auto; padding-top: 10px; border-top: 1px dashed var(--border-color); display: flex; align-items: center; justify-content: space-between; gap: 8px;">
                                <div>
                                    <div style="font-size: 11px; color: var(--text-muted);">Sotuv narxi:</div>
                                    <div class="pos-product-price">${Utils.formatDual(prices.sellUzs, prices.sellUsd, { html: true, settings })}</div>
                                </div>
                                <div style="display: flex; gap: 4px;">
                                    <button class="btn btn-sm btn-outline" onclick="ProductsModule.togglePublish('${p.id}')" title="Sayt holatini o'zgartirish">${isPub ? '🌐' : '🔒'}</button>
                                    <button class="btn btn-sm btn-outline" onclick="ProductsModule.openEditProductModal('${p.id}')">Tahrirlash</button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderEmptyState() {
        return `
            <div class="empty-state">
                <div class="empty-state-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/></svg>
                </div>
                <div class="empty-state-title">Mahsulot topilmadi</div>
                <div class="empty-state-desc">Berilgan qidiruv yoki filtr mezonlariga mos keluvchi mahsulot topilmadi. Qidiruvni tozalang yoki yangi panel qo'shing.</div>
                <button class="btn btn-primary" onclick="ProductsModule.openAddProductModal()">
                    + Yangi Mahsulot Qo'shish
                </button>
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('productSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
            }, 250));
        }

        const catFilter = document.getElementById('productCategoryFilter');
        if (catFilter) {
            catFilter.addEventListener('change', (e) => {
                this.currentCategory = e.target.value;
                this.render();
            });
        }

        const webFilter = document.getElementById('productWebsiteFilter');
        if (webFilter) {
            webFilter.addEventListener('change', (e) => {
                this.currentWebsiteFilter = e.target.value;
                this.render();
            });
        }

        const stockFilter = document.getElementById('productStockFilter');
        if (stockFilter) {
            stockFilter.addEventListener('change', (e) => {
                this.currentStockFilter = e.target.value;
                this.render();
            });
        }

        const sortFilter = document.getElementById('productSortFilter');
        if (sortFilter) {
            sortFilter.addEventListener('change', (e) => {
                this.currentSort = e.target.value;
                this.render();
            });
        }

        const btnTable = document.getElementById('btnViewTable');
        const btnGrid = document.getElementById('btnViewGrid');
        if (btnTable) {
            btnTable.addEventListener('click', () => {
                this.viewMode = 'table';
                this.render();
            });
        }
        if (btnGrid) {
            btnGrid.addEventListener('click', () => {
                this.viewMode = 'grid';
                this.render();
            });
        }
    },

    // ==========================================
    // MODALLAR VA AMALLAR
    // ==========================================
    openAddProductModal() {
        const form = document.getElementById('productForm');
        if (form) form.reset();

        document.getElementById('productFormModalTitle').innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; color: var(--primary);"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
            Yangi Mahsulot Qo'shish
        `;
        document.getElementById('prodFormSubmitBtn').innerHTML = `➕ Mahsulotni Qo‘shish`;
        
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

        // Rasm maydonini tozalash
        this.removeImage();
        
        // Narxlar va foydani dastlabki hisoblash
        document.getElementById('prodFormBuyPrice').value = '';
        document.getElementById('prodFormSellPrice').value = '';
        this.calculateFormProfit();

        // Qoldiqlar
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

        document.getElementById('productFormModalTitle').innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; color: var(--primary);"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            Mahsulotni Tahrirlash
        `;
        document.getElementById('prodFormSubmitBtn').innerHTML = `💾 O‘zgarishlarni Saqlash`;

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

        // Rasm holati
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

    // Rasm yuklash (File input onchange)
    async handleImageUpload(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        // Fayl turi tekshiruvi (JPG, JPEG, PNG, WEBP)
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
        if (!validTypes.includes(file.type.toLowerCase())) {
            Utils.showToast("Faqat JPG, PNG yoki WEBP formatdagi rasmlar qabul qilinadi!", "warning");
            event.target.value = '';
            return;
        }

        // Validate size (e.g. max 5MB)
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
            // Mahalliy siqish (Base64) - Firebase o'rniga
            const result = await Utils.compressImageFile(file);
            
            // Base64 URL ni inputga saqlaymiz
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

    // Rasmni o'chirish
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

    // Real-vaqtda bir dona uchun sof foyda hisoblash (UZS + USD)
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
                Utils.showToast("Mahsulot holati o'zgartirildi", "success");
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

            // 1. Nomi tekshiruvi
            if (!name) {
                Utils.showToast("Mahsulot nomini kiriting!", "warning");
                document.getElementById('prodFormName')?.focus();
                return;
            }

            // 2. Kategoriya tekshiruvi
            if (!category) {
                Utils.showToast("Kategoriyani tanlang!", "warning");
                document.getElementById('prodFormCategory')?.focus();
                return;
            }

            // 3. Tan narx tekshiruvi
            if (isNaN(buyPrice) || buyPrice < 0) {
                Utils.showToast("Keltirilgan narxni (tan narx) to'g'ri kiriting!", "warning");
                document.getElementById('prodFormBuyPrice')?.focus();
                return;
            }

            // 4. Sotish narxi tekshiruvi
            if (isNaN(sellPrice) || sellPrice <= 0) {
                Utils.showToast("Sotish narxini to'g'ri kiriting (0 dan katta bo'lishi kerak)!", "warning");
                document.getElementById('prodFormSellPrice')?.focus();
                return;
            }

            // 5. Ombor qoldig'i tekshiruvi
            if (isNaN(stock) || stock < 0) {
                Utils.showToast("Ombordagi qoldiq sonini to'g'ri kiriting!", "warning");
                document.getElementById('prodFormStock')?.focus();
                return;
            }

            // 6. Minimal chegara tekshiruvi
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

            // Yangi qo'shilgan mahsulot ro'yxatda darhol ko'rinishi uchun filtrlarni moslash
            if (!id) {
                this.searchQuery = '';
                const searchEl = document.getElementById('productSearchInput');
                if (searchEl) searchEl.value = '';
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
            message: `Haqiqatan ham <strong>"${product.name}"</strong> mahsulotini ombordan va veb-saytdan o'chirmoqchimisiz?`,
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

    // Qoldiqni tezkor o'zgartirish modali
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
