/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * POS Moduli (Kassa va Tezkor Savdo Tizimi + Ikki Valyuta + Aralash To'lov)
 */

const POSModule = {
    cart: [],
    selectedCustomerId: '',
    customerName: 'Chakana xaridor',
    customerPhone: '',
    paymentMethod: 'cash', // 'cash', 'card', 'mixed', 'transfer', 'debt'
    saleCurrency: 'UZS',   // 'UZS' | 'USD'
    discount: 0,
    discountType: 'fixed',
    mixedCashUzs: 0,
    mixedCashUsd: 0,
    mixedCardUzs: 0,
    activeCategory: 'all',
    searchQuery: '',
    notes: '',

    init() {
        this.render();
    },

    setSaleCurrency(cur) {
        this.saleCurrency = cur === 'USD' ? 'USD' : 'UZS';
        this.render();
    },

    setMixedField(field, val) {
        const num = Math.max(0, Number(val) || 0);
        if (field === 'cashUzs') this.mixedCashUzs = num;
        else if (field === 'cashUsd') this.mixedCashUsd = num;
        else if (field === 'cardUzs') this.mixedCardUzs = num;
        this.updateMixedRemainder();
    },

    updateMixedRemainder() {
        const rate = Utils.getUsdRate();
        const { totalAmount } = this.calculateTotals();
        const paidUzs = Math.round(
            (Number(this.mixedCashUzs) || 0) +
            ((Number(this.mixedCashUsd) || 0) * rate) +
            (Number(this.mixedCardUzs) || 0)
        );
        const remDebt = Math.max(0, totalAmount - paidUzs);
        const paidEl = document.getElementById('posMixedPaidTotal');
        const remEl = document.getElementById('posMixedDebtRem');
        if (paidEl) paidEl.textContent = Utils.formatDual(paidUzs, Utils.toUsd(paidUzs, rate));
        if (remEl) {
            remEl.textContent = remDebt > 0 ? Utils.formatDual(remDebt, Utils.toUsd(remDebt, rate)) : "0 so'm";
            remEl.style.color = remDebt > 0 ? 'var(--danger)' : 'var(--success)';
        }
    },

    async render() {
        const container = document.getElementById('posView');
        if (!container) return;

        try {
            const allActiveProducts = (await Store.getProducts()).filter(p => !p.isArchived);
            const categories = Store.getCategories();
            const uncatCount = allActiveProducts.filter(p => !String(p.category || '').trim()).length;
            if (this.activeCategory !== 'all') {
                const stillValid = this.activeCategory === '__uncategorized__'
                    ? uncatCount > 0
                    : categories.some(c => Store.isSameCategory(c.name, this.activeCategory));
                if (!stillValid) {
                    this.activeCategory = 'all';
                }
            }
            const products = await this.getFilteredProducts();
            const customers = await Store.getCustomers();
            const settings = await Store.getSettings();
            const rate = Utils.getUsdRate(settings);

            const { subtotal, totalAmount, totalAmountUsd, subtotalUsd } = this.calculateTotals();
            const mixedPaidUzs = Math.round(
                (Number(this.mixedCashUzs) || 0) +
                ((Number(this.mixedCashUsd) || 0) * rate) +
                (Number(this.mixedCardUzs) || 0)
            );
            const mixedDebtRem = Math.max(0, totalAmount - mixedPaidUzs);

            container.innerHTML = `
                <div class="pos-layout">
                    <!-- CHAP TOMON: MAHSULOTLAR KATALOGI -->
                    <div class="pos-catalog-panel">
                        <div class="pos-catalog-header">
                            <div class="pos-search-row">
                                <div class="pos-search-input">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                    <input type="text" id="posSearchInput" placeholder="Panel nomi, shtrix-kod, model, rang..." value="${Utils.escapeHtml(this.searchQuery)}">
                                </div>
                            </div>

                            <div class="pos-category-pills">
                                <button type="button" class="pos-cat-pill ${this.activeCategory === 'all' ? 'active' : ''}" onclick="POSModule.setCategory('all')">Barchasi</button>
                                ${categories.map(cat => `
                                    <button type="button" class="pos-cat-pill ${Store.isSameCategory(this.activeCategory, cat.name) ? 'active' : ''}" data-cat="${Utils.escapeHtml(cat.name)}" onclick="POSModule.setCategory(this.dataset.cat)">
                                        <span style="width:7px;height:7px;border-radius:50%;background-color:${Utils.escapeHtml(cat.color)};display:inline-block;margin-right:5px;vertical-align:middle;"></span>${Utils.escapeHtml(cat.name)}
                                    </button>
                                `).join('')}
                                ${uncatCount > 0 ? `
                                    <button type="button" class="pos-cat-pill ${this.activeCategory === '__uncategorized__' ? 'active' : ''}" onclick="POSModule.setCategory('__uncategorized__')">Kategoriyasiz</button>
                                ` : ''}
                            </div>
                        </div>

                        <div class="pos-products-scroll">
                            <div class="pos-products-grid">
                                ${products.length === 0 ? `
                                    <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 40px;">
                                        Bunday mahsulot topilmadi
                                    </div>
                                ` : products.map(p => {
                                    const isOut = p.stock === 0;
                                    const isLow = p.stock <= p.minStock;
                                    const prices = Store.getProductPrices(p, rate);
                                    const hasUrlImg = p.image && (p.image.startsWith('http') || p.image.startsWith('./') || p.image.startsWith('data:'));
                                    return `
                                        <div class="pos-product-card ${isOut ? 'out-of-stock' : ''}" onclick="${isOut ? '' : `POSModule.addToCart('${p.id}')`}">
                                            <div class="pos-card-texture ${hasUrlImg ? '' : (p.image || 'marble-gold')}" style="${hasUrlImg ? `background-image: url('${p.image}'); background-size: cover; background-position: center;` : ''}">
                                                <span class="pos-stock-tag ${isOut ? 'badge-danger' : (isLow ? 'badge-warning' : '')}">
                                                    ${isOut ? 'Tugagan' : Utils.formatStockDual(p)}
                                                </span>
                                            </div>
                                            <div class="pos-product-name" title="${Utils.escapeHtml(p.name)}">${Utils.escapeHtml(p.name)}</div>
                                            <div class="pos-product-details">
                                                <span>${Utils.escapeHtml(p.color || '')} ${p.size ? `(${Utils.escapeHtml(p.size)})` : ''}</span>
                                            </div>
                                            <div class="pos-card-footer">
                                                <div class="pos-product-price">${Utils.formatDual(prices.sellUzs, prices.sellUsd, { html: true, settings })}</div>
                                                <button type="button" class="pos-add-btn" title="Savatga qo'shish">
                                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                                                </button>
                                            </div>
                                        </div>
                                    `;
                                }).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- O'NG TOMON: SAVAT VA TO'LOV TERMINALI -->
                    <div class="pos-cart-panel">
                        <div class="pos-cart-header">
                            <div class="pos-cart-title">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px; color: var(--primary);"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                                Savat
                                <span class="pos-cart-count-badge">${this.cart.reduce((s, i) => s + i.quantity, 0)} ta</span>
                            </div>

                            <div style="display: flex; align-items: center; gap: 6px;">
                                <div class="pos-cur-toggle">
                                    <button type="button" class="pos-cur-btn ${this.saleCurrency === 'UZS' ? 'active' : ''}" onclick="POSModule.setSaleCurrency('UZS')">so'm</button>
                                    <button type="button" class="pos-cur-btn ${this.saleCurrency === 'USD' ? 'active' : ''}" onclick="POSModule.setSaleCurrency('USD')">$</button>
                                </div>
                                ${this.cart.length > 0 ? `
                                    <button type="button" class="clear-cart-btn" onclick="POSModule.clearCart()">Tozalash</button>
                                ` : ''}
                            </div>
                        </div>

                        <!-- Savatdagi Tovarlar -->
                        <div class="pos-cart-items">
                            ${this.cart.length === 0 ? `
                                <div class="cart-empty">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                                    <div style="font-weight: 600; font-size: 0.875rem; margin-bottom: 4px; color: var(--text-main);">Savat bo'sh</div>
                                    <div style="font-size: 0.8125rem; color: var(--text-muted);" class="pos-cart-empty-text">
                                        <span class="pos-empty-desktop">Chap tomondagi katalogdan mahsulotlarni tanlang</span>
                                        <span class="pos-empty-mobile">Yuqoridagi katalogdan mahsulotlarni tanlang</span>
                                    </div>
                                </div>
                            ` : this.cart.map((item, index) => {
                                const pieceM2 = Utils.getProductPieceM2(item);
                                const hasArea = pieceM2 > 0;
                                const isM2Mode = hasArea && item.inputMode === 'm2';
                                const lineUsd = Utils.toUsd(item.total, rate);
                                const totalM2 = hasArea ? Utils.calcTotalM2(item.quantity, pieceM2) : 0;
                                const priceUnitLabel = Utils.isM2Priced(item) ? 'm²' : 'dona';
                                const sug = item.m2Suggestion;
                                return `
                                <div class="cart-item">
                                    <div class="cart-item-header">
                                        <div class="cart-item-name">${Utils.escapeHtml(item.productName)}</div>
                                        <button type="button" class="cart-item-remove" onclick="POSModule.removeFromCart(${index})" title="O'chirish">&times;</button>
                                    </div>
                                    <div class="cart-item-sub">
                                        ${item.color ? `${Utils.escapeHtml(item.color)} | ` : ''}${Utils.formatDual(item.sellPrice, Utils.toUsd(item.sellPrice, rate), { settings })} / ${priceUnitLabel}
                                        ${hasArea ? ` · <strong id="cartItemArea_${index}">${item.quantity} dona · ${Utils.formatAreaNumber(totalM2)} m²</strong>` : ''}
                                    </div>
                                    <div class="cart-item-footer">
                                        <div class="pos-qty-container" style="gap: 4px;">
                                            <input type="text"
                                                   inputmode="${isM2Mode ? 'decimal' : 'numeric'}"
                                                   class="pos-qty-input"
                                                   id="cartQtyInput_${index}"
                                                   data-index="${index}"
                                                   value="${isM2Mode ? (item.m2Input !== '' ? item.m2Input : Utils.formatAreaNumber(totalM2)) : item.quantity}"
                                                   onfocus="this.select()"
                                                   oninput="POSModule.handleQtyInput(${index}, this)"
                                                   onblur="POSModule.handleQtyBlur(${index}, this)"
                                                   placeholder="${isM2Mode ? 'm²' : '1'}">
                                            ${hasArea ? `
                                                <div class="pos-cur-toggle" style="flex-shrink:0;">
                                                    <button type="button" class="pos-cur-btn ${!isM2Mode ? 'active' : ''}" onclick="POSModule.setItemInputMode(${index}, 'dona')">dona</button>
                                                    <button type="button" class="pos-cur-btn ${isM2Mode ? 'active' : ''}" onclick="POSModule.setItemInputMode(${index}, 'm2')">m²</button>
                                                </div>
                                            ` : `<span class="pos-qty-unit">dona</span>`}
                                        </div>
                                        <div class="cart-item-total" id="cartItemTotal_${index}">${Utils.formatDual(item.total, lineUsd, { html: true, settings })}</div>
                                    </div>
                                    ${sug ? `
                                        <div id="cartItemSug_${index}" style="margin-top:6px;padding:6px 8px;border-radius:8px;background:rgba(245,158,11,0.14);border:1px solid rgba(245,158,11,0.35);font-size: 0.75rem;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                                            <span>${Utils.formatAreaNumber(sug.targetM2)} m² = ${sug.exactDona} dona → <strong>${sug.suggestedDona} dona (${Utils.formatAreaNumber(sug.actualM2)} m²)</strong></span>
                                            <button type="button" class="btn btn-sm btn-primary" style="padding:3px 9px;font-size: 0.71875rem;" onclick="POSModule.acceptM2Suggestion(${index})">Qabul qilish</button>
                                        </div>
                                    ` : ''}
                                </div>
                                `;
                            }).join('')}
                        </div>

                        <!-- To'lov va Hisob-kitob -->
                        <div class="pos-checkout-box">
                            <div class="pos-customer-select-row">
                                <select class="form-select" id="posCustomerSelect" onchange="POSModule.onCustomerSelect(this.value)">
                                    <option value="">Chakana xaridor (Noma'lum)</option>
                                    ${customers.map(c => `
                                        <option value="${c.id}" ${c.id === this.selectedCustomerId ? 'selected' : ''}>
                                            ${Utils.escapeHtml(c.name)} (${Utils.escapeHtml(c.phone || '-')})
                                        </option>
                                    `).join('')}
                                </select>
                                <button type="button" class="btn btn-outline" style="padding: 6px 12px;" onclick="CustomersModule.openAddCustomerModal(true)" title="Yangi mijoz qo'shish">+</button>
                            </div>

                            <div class="checkout-summary-row">
                                <span>Oraliq summa:</span>
                                <span id="posSubtotalDisplay" style="font-weight: 600; color: var(--text-main);">${Utils.formatDual(subtotal, subtotalUsd, { inline: true, html: true, settings })}</span>
                            </div>

                            <div class="checkout-summary-row">
                                <span>Chegirma (${this.saleCurrency === 'USD' ? '$' : "so'm"}):</span>
                                <input type="number" class="form-control checkout-discount-input" value="${this.discount || ''}" placeholder="0" min="0" step="any" oninput="POSModule.setDiscount(this.value)">
                            </div>

                            <div class="checkout-total-row">
                                <span class="checkout-total-label">Jami To'lov:</span>
                                <span id="posTotalAmountDisplay" class="checkout-total-val">${Utils.formatDual(totalAmount, totalAmountUsd, { html: true, settings })}</span>
                            </div>

                            <!-- To'lov turi (Naqd, Karta, Aralash, O'tkazma, Nasiya) -->
                            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-muted); margin-top: 2px;">To'lov Usuli:</div>
                            <div class="payment-methods-grid payment-methods-5">
                                <button type="button" class="pm-btn ${this.paymentMethod === 'cash' ? 'active' : ''}" onclick="POSModule.setPaymentMethod('cash')">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>
                                    Naqd
                                </button>
                                <button type="button" class="pm-btn ${this.paymentMethod === 'card' ? 'active' : ''}" onclick="POSModule.setPaymentMethod('card')">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                                    Karta
                                </button>
                                <button type="button" class="pm-btn ${this.paymentMethod === 'mixed' ? 'active' : ''}" onclick="POSModule.setPaymentMethod('mixed')">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/></svg>
                                    Aralash
                                </button>
                                <button type="button" class="pm-btn ${this.paymentMethod === 'transfer' ? 'active' : ''}" onclick="POSModule.setPaymentMethod('transfer')">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/></svg>
                                    O'tkazma
                                </button>
                                <button type="button" class="pm-btn ${this.paymentMethod === 'debt' ? 'active' : ''}" onclick="POSModule.setPaymentMethod('debt')">
                                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="16" y1="13" x2="8" y2="13"/></svg>
                                    Qarz
                                </button>
                            </div>

                            ${this.paymentMethod === 'mixed' ? `
                                <div class="pos-mixed-box">
                                    <div class="pos-mixed-title">Aralash To'lov Taqsimoti (1$ = ${Utils.formatNumber(rate)} so'm)</div>
                                    <div class="pos-mixed-inputs">
                                        <label>
                                            <span>Naqd (so'm)</span>
                                            <input type="number" class="form-control" min="0" value="${this.mixedCashUzs || ''}" placeholder="0" oninput="POSModule.setMixedField('cashUzs', this.value)">
                                        </label>
                                        <label>
                                            <span>Naqd ($)</span>
                                            <input type="number" class="form-control" min="0" step="any" value="${this.mixedCashUsd || ''}" placeholder="0" oninput="POSModule.setMixedField('cashUsd', this.value)">
                                        </label>
                                        <label>
                                            <span>Karta (so'm)</span>
                                            <input type="number" class="form-control" min="0" value="${this.mixedCardUzs || ''}" placeholder="0" oninput="POSModule.setMixedField('cardUzs', this.value)">
                                        </label>
                                    </div>
                                    <div class="pos-mixed-summary">
                                        <span>To'langan: <strong id="posMixedPaidTotal">${Utils.formatDual(mixedPaidUzs, Utils.toUsd(mixedPaidUzs, rate))}</strong></span>
                                        <span>Qarz qoldig'i: <strong id="posMixedDebtRem" style="color: ${mixedDebtRem > 0 ? 'var(--danger)' : 'var(--success)'};">${mixedDebtRem > 0 ? Utils.formatDual(mixedDebtRem, Utils.toUsd(mixedDebtRem, rate)) : "0 so'm"}</strong></span>
                                    </div>
                                </div>
                            ` : ''}

                            <button type="button" class="btn-complete-sale" ${this.cart.length === 0 ? 'disabled' : ''} onclick="POSModule.completeSale()">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 20px; height: 20px;"><polyline points="20 6 9 17 4 12"/></svg>
                                SAVDONI YAKUNLASH
                            </button>
                        </div>
                    </div>
                </div>
            `;

            this.attachEventListeners();
        } catch (error) {
            console.error("Error loading POS:", error);
            container.innerHTML = `<div class="empty-state"><h3>Xatolik yuz berdi</h3></div>`;
        }
    },

    async getFilteredProducts() {
        let products = (await Store.getProducts()).filter(p => !p.isArchived);
        if (this.activeCategory === '__uncategorized__') {
            products = products.filter(p => !String(p.category || '').trim());
        } else if (this.activeCategory !== 'all') {
            products = products.filter(p => Store.isSameCategory(p.category, this.activeCategory));
        }
        if (this.searchQuery) {
            const q = Utils.normalizeSearch(this.searchQuery);
            products = products.filter(p =>
                Utils.normalizeSearch(p.name).includes(q) ||
                Utils.normalizeSearch(p.id).includes(q) ||
                Utils.normalizeSearch(p.barcode).includes(q) ||
                Utils.normalizeSearch(p.model).includes(q) ||
                Utils.normalizeSearch(p.color).includes(q) ||
                Utils.normalizeSearch(p.size).includes(q)
            );
        }
        return products;
    },

    calculateTotals() {
        const rate = Utils.getUsdRate();
        const subtotal = this.cart.reduce((sum, item) => sum + item.total, 0);
        let discountRaw = Number(this.discount) || 0;
        let discountAmount = this.saleCurrency === 'USD' ? Utils.toUzs(discountRaw, rate) : discountRaw;
        if (this.discountType === 'percent') {
            discountAmount = (subtotal * discountRaw) / 100;
        }
        discountAmount = Math.min(subtotal, Math.max(0, Math.round(discountAmount)));
        const totalAmount = Math.max(0, subtotal - discountAmount);
        const totalCost = Math.round(this.cart.reduce((sum, item) => sum + Utils.calcLineAmount(item, item.quantity, item.buyPrice), 0));
        const profit = totalAmount - totalCost;

        return {
            subtotal,
            subtotalUsd: Utils.toUsd(subtotal, rate),
            discountAmount,
            discountUsd: Utils.toUsd(discountAmount, rate),
            totalAmount,
            totalAmountUsd: Utils.toUsd(totalAmount, rate),
            totalCost,
            totalCostUsd: Utils.toUsd(totalCost, rate),
            profit,
            profitUsd: Utils.toUsd(profit, rate)
        };
    },

    addToCart(productId) {
        const product = Store.getProductById(productId);
        if (!product) return;
        if (product.stock <= 0) {
            Utils.showToast("Bu mahsulot omborda qolmagan!", "warning");
            return;
        }

        const prices = Store.getProductPrices(product);
        const pieceM2 = Utils.getProductPieceM2(product);
        const existingIndex = this.cart.findIndex(item => item.productId === productId);

        if (existingIndex > -1) {
            const currentQty = this.cart[existingIndex].quantity;
            if (currentQty + 1 > product.stock) {
                Utils.showToast(`Omborda faqat ${Utils.formatStockDual(product)} mavjud!`, "warning");
                return;
            }
            this.cart[existingIndex].quantity += 1;
            this.cart[existingIndex].m2Suggestion = null;
            this.cart[existingIndex].m2Input = '';
            this.cart[existingIndex].total = Math.round(Utils.calcLineAmount(this.cart[existingIndex], this.cart[existingIndex].quantity, this.cart[existingIndex].sellPrice));
        } else {
            const newItem = {
                productId: product.id,
                barcode: product.barcode || '',
                productName: product.name,
                category: product.category,
                model: product.model,
                color: product.color,
                size: product.size,
                lengthM: product.lengthM || null,
                widthCm: product.widthCm || null,
                thicknessCm: product.thicknessCm || null,
                pieceM2,
                unit: product.priceUnit || product.unit || 'dona',
                priceUnit: product.priceUnit || product.unit || 'dona',
                buyPrice: prices.buyUzs,
                sellPrice: prices.sellUzs,
                sellPriceUsd: prices.sellUsd,
                quantity: 1,
                inputMode: 'dona',
                m2Input: '',
                m2Suggestion: null,
                total: 0
            };
            newItem.total = Math.round(Utils.calcLineAmount(newItem, 1, newItem.sellPrice));
            this.cart.push(newItem);
        }
        this.render();
    },

    setItemInputMode(index, mode) {
        const item = this.cart[index];
        if (!item) return;
        item.inputMode = mode === 'm2' ? 'm2' : 'dona';
        item.m2Suggestion = null;
        item.m2Input = '';
        this.render();
    },

    acceptM2Suggestion(index) {
        const item = this.cart[index];
        if (!item || !item.m2Suggestion) return;
        const product = Store.getProductById(item.productId);
        const maxStock = product ? Math.max(0, Math.round(Number(product.stock) || 0)) : 999999;
        let nextDona = item.m2Suggestion.suggestedDona;
        if (nextDona > maxStock) {
            Utils.showToast(`Omborda faqat ${maxStock} dona mavjud!`, "warning");
            nextDona = maxStock;
        }
        item.quantity = Math.max(1, nextDona);
        item.m2Suggestion = null;
        item.m2Input = Utils.formatAreaNumber(Utils.calcTotalM2(item.quantity, Utils.getProductPieceM2(item)));
        item.total = Math.round(Utils.calcLineAmount(item, item.quantity, item.sellPrice));
        this.render();
    },

    handleQtyInput(index, inputEl) {
        const item = this.cart[index];
        if (!item) return;

        const pieceM2 = Utils.getProductPieceM2(item);
        const isM2Mode = pieceM2 > 0 && item.inputMode === 'm2';
        let rawVal = inputEl.value.replace(/,/g, '.');
        if (isM2Mode) {
            rawVal = rawVal.replace(/[^0-9.]/g, '');
            const parts = rawVal.split('.');
            if (parts.length > 2) rawVal = parts[0] + '.' + parts.slice(1).join('');
        } else {
            rawVal = rawVal.replace(/[^0-9]/g, '');
        }
        if (inputEl.value !== rawVal) inputEl.value = rawVal;
        if (rawVal === '' || rawVal === '.') return;

        const val = parseFloat(rawVal);
        if (isNaN(val) || val <= 0) return;

        const product = Store.getProductById(item.productId);
        const maxStock = product ? Math.max(0, Math.round(Number(product.stock) || 0)) : 999999;

        if (isM2Mode) {
            item.m2Input = rawVal;
            const calc = Utils.calcDonaFromM2(val, pieceM2);
            if (calc.suggestedDona > maxStock) {
                Utils.showToast(`Omborda faqat ${maxStock} dona (${Utils.formatAreaNumber(Utils.calcTotalM2(maxStock, pieceM2))} m²) mavjud!`, "warning");
                item.quantity = maxStock;
                item.m2Suggestion = null;
                item.m2Input = Utils.formatAreaNumber(Utils.calcTotalM2(maxStock, pieceM2));
                inputEl.value = item.m2Input;
            } else if (calc.isExact) {
                item.quantity = calc.suggestedDona;
                item.m2Suggestion = null;
            } else {
                item.quantity = calc.suggestedDona;
                item.m2Suggestion = {
                    targetM2: val,
                    exactDona: calc.exactDona,
                    suggestedDona: calc.suggestedDona,
                    actualM2: calc.actualM2
                };
            }
            item.total = Math.round(Utils.calcLineAmount(item, item.quantity, item.sellPrice));
            this.updateLiveTotals(index);
            if (item.m2Suggestion) this.render();
            return;
        }

        let dona = Math.floor(val);
        if (dona > maxStock) {
            Utils.showToast(`Omborda faqat ${maxStock} dona mavjud!`, "warning");
            dona = maxStock;
            inputEl.value = dona;
        }

        item.quantity = dona;
        item.m2Suggestion = null;
        item.total = Math.round(Utils.calcLineAmount(item, item.quantity, item.sellPrice));
        this.updateLiveTotals(index);
    },

    handleQtyBlur(index, inputEl) {
        const item = this.cart[index];
        if (!item) return;

        const pieceM2 = Utils.getProductPieceM2(item);
        const isM2Mode = pieceM2 > 0 && item.inputMode === 'm2';
        if (isM2Mode) {
            const val = Utils.parseDecimal(inputEl.value);
            if (val <= 0) {
                item.quantity = 1;
                item.m2Input = Utils.formatAreaNumber(pieceM2);
                item.m2Suggestion = null;
                item.total = Math.round(Utils.calcLineAmount(item, 1, item.sellPrice));
                this.render();
            }
            return;
        }

        let val = Math.floor(Utils.parseDecimal(inputEl.value));
        if (val <= 0) val = 1;
        const product = Store.getProductById(item.productId);
        const maxStock = product ? Math.max(0, Math.round(Number(product.stock) || 0)) : 999999;
        if (val > maxStock) val = maxStock;
        inputEl.value = val;
        item.quantity = val;
        item.total = Math.round(Utils.calcLineAmount(item, item.quantity, item.sellPrice));
        this.updateLiveTotals(index);
    },

    updateLiveTotals(itemIndex) {
        const item = this.cart[itemIndex];
        const settings = Store.getSettings();
        const rate = Utils.getUsdRate(settings);

        if (item) {
            const itemTotalEl = document.getElementById(`cartItemTotal_${itemIndex}`);
            if (itemTotalEl) {
                itemTotalEl.innerHTML = Utils.formatDual(item.total, Utils.toUsd(item.total, rate), { html: true, settings });
            }
            const areaEl = document.getElementById(`cartItemArea_${itemIndex}`);
            const pieceM2 = Utils.getProductPieceM2(item);
            if (areaEl && pieceM2 > 0) {
                areaEl.textContent = `${item.quantity} dona · ${Utils.formatAreaNumber(Utils.calcTotalM2(item.quantity, pieceM2))} m²`;
            }
        }

        const { subtotal, subtotalUsd, totalAmount, totalAmountUsd } = this.calculateTotals();
        const subtotalEl = document.getElementById('posSubtotalDisplay');
        if (subtotalEl) subtotalEl.innerHTML = Utils.formatDual(subtotal, subtotalUsd, { inline: true, html: true, settings });

        const totalEl = document.getElementById('posTotalAmountDisplay');
        if (totalEl) totalEl.innerHTML = Utils.formatDual(totalAmount, totalAmountUsd, { html: true, settings });

        const cartCountBadge = document.querySelector('.pos-cart-count-badge');
        if (cartCountBadge) {
            const totalUnits = this.cart.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
            cartCountBadge.textContent = `${totalUnits} ta`;
        }

        if (this.paymentMethod === 'mixed') this.updateMixedRemainder();

        const completeBtn = document.querySelector('.btn-complete-sale');
        if (completeBtn && !this._isSubmitting) {
            completeBtn.disabled = this.cart.length === 0;
        }
    },

    removeFromCart(index) { this.cart.splice(index, 1); this.render(); },
    clearCart() {
        this.cart = [];
        this.discount = 0;
        this.mixedCashUzs = 0;
        this.mixedCashUsd = 0;
        this.mixedCardUzs = 0;
        this.render();
    },
    setCategory(cat) { this.activeCategory = cat; this.render(); },
    setPaymentMethod(method) { this.paymentMethod = method; this.render(); },
    setDiscount(val) { this.discount = Math.max(0, Number(val) || 0); this.updateLiveTotals(-1); },

    onCustomerSelect(customerId) {
        this.selectedCustomerId = customerId;
        if (customerId) {
            const customer = Store.getCustomerById(customerId);
            if (customer) {
                this.customerName = customer.name;
                this.customerPhone = customer.phone;
            }
        } else {
            this.customerName = 'Chakana xaridor';
            this.customerPhone = '';
        }
    },

    async completeSale() {
        if (this._isSubmitting) return;
        if (this.cart.length === 0) {
            Utils.showToast("Savat bo'sh! Avval mahsulot tanlang.", "warning");
            return;
        }

        const rate = Utils.getUsdRate();
        const { subtotal, subtotalUsd, discountAmount, discountUsd, totalAmount, totalAmountUsd, totalCost, totalCostUsd, profit, profitUsd } = this.calculateTotals();

        let debtAmount = 0;
        let debtAmountUsd = 0;
        let paymentBreakdown = null;

        if (this.paymentMethod === 'debt') {
            if (!this.selectedCustomerId) {
                Utils.showToast("Nasiya (Qarz) savdo uchun avval mijozni tanlang!", "warning");
                return;
            }
            debtAmount = totalAmount;
            debtAmountUsd = totalAmountUsd;
        } else if (this.paymentMethod === 'mixed') {
            const cUzs = Number(this.mixedCashUzs) || 0;
            const cUsd = Number(this.mixedCashUsd) || 0;
            const kUzs = Number(this.mixedCardUzs) || 0;
            const paidUzs = Math.round(cUzs + (cUsd * rate) + kUzs);
            debtAmount = Math.max(0, totalAmount - paidUzs);
            debtAmountUsd = Utils.toUsd(debtAmount, rate);
            if (debtAmount > 0 && !this.selectedCustomerId) {
                Utils.showToast("Aralash to'lovda qolgan summani qarzga yozish uchun mijozni tanlang!", "warning");
                return;
            }
            paymentBreakdown = { cashUzs: cUzs, cashUsd: cUsd, cardUzs: kUzs, debtUzs: debtAmount, debtUsd: debtAmountUsd };
        }

        for (const item of this.cart) {
            const product = await Store.getProductById(item.productId);
            if (!product || product.stock < item.quantity) {
                Utils.showToast(`"${item.productName}" mahsulotidan yetarli qoldiq yo'q!`, "error");
                return;
            }
        }

        this._isSubmitting = true;
        const btn = document.querySelector('.btn-complete-sale');
        if (btn) {
            btn.disabled = true;
            btn.style.opacity = '0.6';
            btn.innerHTML = `<span>⏳ Rasmiylashtirilmoqda...</span>`;
        }

        const saleData = {
            date: new Date().toISOString(),
            customerId: this.selectedCustomerId || null,
            customerName: this.customerName || 'Chakana xaridor',
            customerPhone: this.customerPhone || '',
            items: JSON.parse(JSON.stringify(this.cart)),
            saleCurrency: this.paymentMethod === 'mixed' && (Number(this.mixedCashUsd) > 0 && (Number(this.mixedCashUzs) > 0 || Number(this.mixedCardUzs) > 0)) ? 'MIXED' : this.saleCurrency,
            exchangeRate: rate,
            subtotal,
            subtotalUsd,
            discount: discountAmount,
            discountUsd,
            totalAmount,
            totalAmountUsd,
            totalCost,
            totalCostUsd,
            profit,
            profitUsd,
            paymentMethod: this.paymentMethod,
            paymentBreakdown,
            debtAmount,
            debtAmountUsd
        };

        try {
            const createdSale = await Store.addSale(saleData);
            Utils.showToast(`Savdo yakunlandi! Chek: ${createdSale.receiptNumber}`, "success");

            this.clearCart();
            this.selectedCustomerId = '';
            this.customerName = 'Chakana xaridor';
            this.customerPhone = '';
            this.render();
            App.updateCounters();

            if (window.SalesModule) {
                SalesModule.viewReceipt(createdSale.id);
            }
        } catch (error) {
            console.error("Savdoni yakunlash xatosi:", error);
            const errMsg = (error && error.message) ? error.message : "Savdoni saqlashda xatolik yuz berdi.";
            Utils.showToast(errMsg, "error", 5500);
            if (btn) {
                btn.disabled = false;
                btn.style.opacity = '1';
                btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 20px; height: 20px;"><polyline points="20 6 9 17 4 12"/></svg> SAVDONI YAKUNLASH`;
            }
        } finally {
            this._isSubmitting = false;
        }
    },

    attachEventListeners() {
        const searchInput = document.getElementById('posSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const el = document.getElementById('posSearchInput');
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                }
            }, 220));
        }
    }
};

window.POSModule = POSModule;
