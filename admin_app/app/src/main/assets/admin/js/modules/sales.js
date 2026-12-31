/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Savdolar Jurnali Moduli (Zamonaviy Ixcham Jurnal)
 */

const SalesModule = {
    searchQuery: '',
    paymentFilter: 'all', // 'all', 'cash', 'card', 'mixed', 'debt', 'refunded', 'transfer'
    viewTab: 'receipts',  // 'receipts' | 'items'
    dateMode: 'all',      // 'all', 'day', 'month', 'year', 'range'
    selectedDay: Utils.getTodayDate(),
    selectedMonth: Utils.getTodayDate().slice(0, 7),
    selectedYear: String(new Date().getFullYear()),
    rangeStart: '',
    rangeEnd: '',
    currentActiveSaleId: null,

    init() {
        this.render();
    },

    getPeriodState() {
        return {
            dateMode: this.dateMode,
            selectedDay: this.selectedDay,
            selectedMonth: this.selectedMonth,
            selectedYear: this.selectedYear,
            rangeStart: this.rangeStart,
            rangeEnd: this.rangeEnd
        };
    },

    setDateMode(mode) {
        this.dateMode = mode;
        this.render();
    },

    onDayChange(val) {
        this.selectedDay = val || Utils.getTodayDate();
        this.render();
    },

    onMonthPartChange(part, val) {
        const [y, m] = (this.selectedMonth || Utils.getTodayDate().slice(0, 7)).split('-');
        this.selectedMonth = part === 'year' ? `${val}-${m}` : `${y}-${val}`;
        this.render();
    },

    onYearChange(val) {
        this.selectedYear = String(val);
        this.render();
    },

    onRangeChange(bound, val) {
        if (bound === 'start') this.rangeStart = val;
        else this.rangeEnd = val;
        this.render();
    },

    stepPeriod(delta) {
        if (this.dateMode === 'day') {
            const d = new Date(this.selectedDay || Utils.getTodayDate());
            d.setDate(d.getDate() + delta);
            this.selectedDay = Utils.formatLocalDateKey(d);
        } else if (this.dateMode === 'month') {
            const [y, m] = (this.selectedMonth || Utils.getTodayDate().slice(0, 7)).split('-').map(Number);
            const d = new Date(y, m - 1 + delta, 1);
            this.selectedMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        } else if (this.dateMode === 'year') {
            this.selectedYear = String((parseInt(this.selectedYear, 10) || new Date().getFullYear()) + delta);
        }
        this.render();
    },

    setPaymentFilter(filter) {
        this.paymentFilter = filter;
        this.render();
    },

    setViewTab(tab) {
        this.viewTab = tab;
        this.render();
    },

    matchesSearch(sale, q) {
        if (!q) return true;
        return Utils.normalizeSearch(sale.receiptNumber).includes(q) ||
            Utils.normalizeSearch(sale.id).includes(q) ||
            Utils.normalizeSearch(sale.legacyReceiptNumber).includes(q) ||
            Utils.normalizeSearch(sale.customerName).includes(q) ||
            Utils.normalizeSearch(sale.customerPhone).includes(q) ||
            Utils.normalizeSearch(sale.notes).includes(q) ||
            (sale.items || []).some(item =>
                Utils.normalizeSearch(item.productName).includes(q) ||
                Utils.normalizeSearch(item.barcode).includes(q) ||
                Utils.normalizeSearch(item.model).includes(q) ||
                Utils.normalizeSearch(item.productId).includes(q)
            );
    },

    getBaseFilteredSales() {
        const all = Store.getSales() || [];
        const q = Utils.normalizeSearch(this.searchQuery);
        const state = this.getPeriodState();

        return all.filter(s => {
            if (!s) return false;
            if (!Utils.matchesDateFilter(s.date, state)) return false;
            if (!this.matchesSearch(s, q)) return false;
            return true;
        });
    },

    applyPaymentFilter(baseSales) {
        if (this.paymentFilter === 'all') return baseSales;
        if (this.paymentFilter === 'refunded') {
            return baseSales.filter(s => s.status === 'refunded' || s.hasPartialReturn);
        }
        return baseSales.filter(s => s.status !== 'refunded' && s.paymentMethod === this.paymentFilter);
    },

    computePaymentCounts(baseSales) {
        const counts = {
            all: baseSales.length,
            cash: 0,
            card: 0,
            mixed: 0,
            debt: 0,
            transfer: 0,
            refunded: 0
        };
        baseSales.forEach(s => {
            if (s.status === 'refunded' || s.hasPartialReturn) {
                counts.refunded++;
            }
            if (s.status !== 'refunded') {
                if (counts[s.paymentMethod] !== undefined) counts[s.paymentMethod]++;
            }
        });
        return counts;
    },

    render() {
        const container = document.getElementById('salesView');
        if (!container) return;

        try {
            const settings = Store.getSettings();
            const rate = Utils.getUsdRate(settings);
            const baseSales = this.getBaseFilteredSales();
            const counts = this.computePaymentCounts(baseSales);
            const filteredSales = this.applyPaymentFilter(baseSales);

            // KPI hisob-kitob (baseSales bo'yicha, davr va qidiruvga mos)
            const activeSales = filteredSales.filter(s => s.status !== 'refunded');
            const totalPositions = filteredSales.reduce((sum, s) => sum + ((s.items || []).length), 0);

            const revenueAgg = Utils.aggregateDual(activeSales, s => {
                const netUzs = Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.returnedTotal) || 0));
                const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
                return {
                    currency: s.saleCurrency || 'UZS',
                    uzs: netUzs,
                    usd: Math.round((netUzs / sRate) * 100) / 100
                };
            }, rate);

            const profitAgg = Utils.aggregateDual(activeSales, s => {
                const pUzs = Number(s.profit) || 0;
                const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
                return {
                    currency: s.saleCurrency || 'UZS',
                    uzs: pUzs,
                    usd: s.profitUsd !== undefined ? s.profitUsd : Math.round((pUzs / sRate) * 100) / 100
                };
            }, rate);

            // Qaytarishlar (filtrlangan davrdagi)
            const allReturns = (Store.getReturns() || []).filter(r =>
                Utils.matchesDateFilter(r.date, this.getPeriodState()) &&
                (!this.searchQuery ||
                    Utils.normalizeSearch(r.receiptNumber).includes(Utils.normalizeSearch(this.searchQuery)) ||
                    Utils.normalizeSearch(r.customerName).includes(Utils.normalizeSearch(this.searchQuery)) ||
                    (r.items || []).some(i => Utils.normalizeSearch(i.productName).includes(Utils.normalizeSearch(this.searchQuery))))
            );
            const returnsAgg = Utils.aggregateDual(allReturns, r => ({
                currency: r.currency || 'UZS',
                uzs: Number(r.totalAmount) || 0,
                usd: r.totalAmountUsd
            }), rate);

            // Cheklar bo'yicha ochiq qarz
            const openDebtSales = activeSales.filter(s => (s.paymentMethod === 'debt' || (Number(s.debtTotal) || 0) > 0) && !s.isDebtPaid);
            const debtAgg = Utils.aggregateDual(openDebtSales, s => {
                const dTotal = Number(s.debtTotal ?? s.totalAmount) || 0;
                const dPaid = Number(s.debtPaid) || 0;
                const rem = Math.max(0, dTotal - dPaid);
                const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
                return {
                    currency: s.saleCurrency || 'UZS',
                    uzs: rem,
                    usd: Math.round((rem / sRate) * 100) / 100
                };
            }, rate);

            const discountAgg = Utils.aggregateDual(activeSales, s => ({
                currency: s.saleCurrency || 'UZS',
                uzs: Number(s.discount) || 0,
                usd: s.discountUsd
            }), rate);

            const totalSoldItemsCount = filteredSales.reduce((sum, s) => sum + ((s.items || []).length), 0);

            container.innerHTML = `
                <!-- TEPA PANEL: QIDIRUV, KALENDAR VA KO'RINISH ALMASHTIRGICH -->
                <div class="journal-top-bar">
                    <div class="journal-search-row">
                        <div class="search-box journal-search-input">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <input type="text" id="salesSearchInput" placeholder="Chek raqami, mahsulot, shtrix-kod, mijoz yoki izoh..." value="${Utils.escapeHtml(this.searchQuery)}">
                        </div>

                        <div class="segmented-switch" role="tablist">
                            <button type="button" class="segmented-btn ${this.viewTab === 'receipts' ? 'active' : ''}" onclick="SalesModule.setViewTab('receipts')">
                                Cheklar <span class="seg-count">${filteredSales.length}</span>
                            </button>
                            <button type="button" class="segmented-btn ${this.viewTab === 'items' ? 'active' : ''}" onclick="SalesModule.setViewTab('items')">
                                Mahsulotlar <span class="seg-count">${totalSoldItemsCount}</span>
                            </button>
                        </div>
                    </div>

                    ${Utils.renderPeriodToolbar(this.getPeriodState(), {
                        onMode: 'SalesModule.setDateMode',
                        onDay: 'SalesModule.onDayChange',
                        onMonthPart: 'SalesModule.onMonthPartChange',
                        onYear: 'SalesModule.onYearChange',
                        onRange: 'SalesModule.onRangeChange',
                        step: 'SalesModule.stepPeriod'
                    })}
                </div>

                <!-- KPI XULOSA PANELI (GORIZONTAL BLOK) -->
                <div class="kpi-summary-strip">
                    <div class="kpi-strip-item kpi-highlight">
                        <div class="kpi-strip-label">DAVR UCHUN TUSHUM</div>
                        <div class="kpi-strip-value">${Utils.formatDual(revenueAgg.totalUzs, revenueAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">${activeSales.length} ta chek · ${totalPositions} ta poz.</div>
                        ${revenueAgg.hasSplit ? `<div class="kpi-strip-split">${Utils.renderSplitSubtext(revenueAgg)}</div>` : ''}
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Sotuvlar</div>
                        <div class="kpi-strip-value">${activeSales.length} ta</div>
                        <div class="kpi-strip-sub">${Utils.formatDual(revenueAgg.totalUzs, revenueAgg.totalUsd, { inline: true, html: true, settings })}</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Qaytarishlar</div>
                        <div class="kpi-strip-value" style="color: var(--danger);">${Utils.formatDual(returnsAgg.totalUzs, returnsAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">${allReturns.length} ta qaytarish</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Foyda</div>
                        <div class="kpi-strip-value" style="color: var(--success);">${Utils.formatDual(profitAgg.totalUzs, profitAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">Sof savdo foydasi</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Cheklar bo'yicha qarz</div>
                        <div class="kpi-strip-value" style="color: var(--warning);">${Utils.formatDual(debtAgg.totalUzs, debtAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">${openDebtSales.length} ta ochiq qarz</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Chegirmalar</div>
                        <div class="kpi-strip-value">${Utils.formatDual(discountAgg.totalUzs, discountAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">Jami berilgan</div>
                    </div>
                </div>

                <!-- TO'LOV TURI BO'YICHA TEZKOR FILTR TUGMALARI -->
                <div class="filter-pills-bar">
                    <button type="button" class="filter-pill ${this.paymentFilter === 'all' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('all')">
                        Hammasi <span class="pill-count">${counts.all}</span>
                    </button>
                    <button type="button" class="filter-pill ${this.paymentFilter === 'cash' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('cash')">
                        Naqd <span class="pill-count">${counts.cash}</span>
                    </button>
                    <button type="button" class="filter-pill ${this.paymentFilter === 'card' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('card')">
                        Karta <span class="pill-count">${counts.card}</span>
                    </button>
                    <button type="button" class="filter-pill ${this.paymentFilter === 'mixed' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('mixed')">
                        Aralash <span class="pill-count">${counts.mixed}</span>
                    </button>
                    <button type="button" class="filter-pill ${this.paymentFilter === 'debt' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('debt')">
                        Qarz <span class="pill-count">${counts.debt}</span>
                    </button>
                    <button type="button" class="filter-pill ${this.paymentFilter === 'refunded' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('refunded')">
                        Qaytarilgan <span class="pill-count">${counts.refunded}</span>
                    </button>
                    ${counts.transfer > 0 ? `
                        <button type="button" class="filter-pill ${this.paymentFilter === 'transfer' ? 'active' : ''}" onclick="SalesModule.setPaymentFilter('transfer')">
                            O'tkazma <span class="pill-count">${counts.transfer}</span>
                        </button>
                    ` : ''}
                </div>

                <!-- CHEKLAR YOKI MAHSULOTLAR RO'YXATI -->
                ${filteredSales.length === 0 ? this.renderEmptyState() : (
                    this.viewTab === 'receipts'
                        ? this.renderReceiptsGrouped(filteredSales, settings)
                        : this.renderItemsJournal(filteredSales, settings)
                )}
            `;

            this.attachEventListeners();
        } catch (error) {
            console.error("Sales render error:", error);
            container.innerHTML = `<div class="empty-state">
                <div class="empty-icon" style="color:var(--danger)">⚠️</div>
                <h3>Xatolik yuz berdi</h3>
            </div>`;
        }
    },

    getPaymentIconBox(sale) {
        if (sale.status === 'refunded') {
            return {
                cls: 'pm-icon-refunded',
                svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`
            };
        }
        switch (sale.paymentMethod) {
            case 'cash':
                return {
                    cls: 'pm-icon-cash',
                    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`
                };
            case 'card':
                return {
                    cls: 'pm-icon-card',
                    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`
                };
            case 'mixed':
                return {
                    cls: 'pm-icon-mixed',
                    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`
                };
            case 'debt':
                return {
                    cls: sale.isDebtPaid ? 'pm-icon-cash' : 'pm-icon-debt',
                    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/></svg>`
                };
            default:
                return {
                    cls: 'pm-icon-card',
                    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`
                };
        }
    },

    renderReceiptsGrouped(sales, settings) {
        const rate = Utils.getUsdRate(settings);
        const groups = new Map();
        const sorted = [...sales].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        sorted.forEach(s => {
            const key = Utils.formatLocalDateKey(s.date) || 'other';
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(s);
        });

        let html = '<div class="sales-groups-container">';
        groups.forEach((groupSales, dateKey) => {
            const validInGroup = groupSales.filter(s => s.status !== 'refunded');
            const groupSumUzs = validInGroup.reduce((sum, s) => sum + Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.returnedTotal) || 0)), 0);
            const groupSumUsd = Utils.toUsd(groupSumUzs, rate);

            html += `
                <div class="date-group-block">
                    <div class="date-group-header">
                        <span class="date-group-title">${Utils.formatReadableDateGroup(dateKey)}</span>
                        <span class="date-group-meta">${groupSales.length} ta chek · ${Utils.formatDual(groupSumUzs, groupSumUsd, { inline: true, html: true, settings })}</span>
                    </div>
                    <div class="receipts-grid-2col">
                        ${groupSales.map(sale => {
                            const isRefunded = sale.status === 'refunded';
                            const receiptNo = sale.receiptNumber || Utils.formatReceiptNumber(sale.receiptSequence) || sale.id;
                            const timeStr = Utils.formatTime(sale.date);
                            const customerName = Utils.escapeHtml(sale.customerName || 'Chakana xaridor');
                            const payLabel = isRefunded ? 'Qaytarilgan' : (
                                sale.paymentMethod === 'debt' && sale.isDebtPaid
                                    ? "Nasiya (To'landi)"
                                    : Utils.getPaymentMethodLabel(sale.paymentMethod)
                            );
                            const itemsLine = (sale.items || [])
                                .map(i => `${Utils.escapeHtml(i.productName)} × ${i.quantity}`)
                                .join(', ');
                            const posCount = (sale.items || []).length;
                            const iconInfo = this.getPaymentIconBox(sale);
                            const netUzs = isRefunded
                                ? (Number(sale.totalAmount) || 0)
                                : Math.max(0, (Number(sale.totalAmount) || 0) - (Number(sale.returnedTotal) || 0));
                            const sRate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : rate;
                            const netUsd = Math.round((netUzs / sRate) * 100) / 100;

                            return `
                                <div class="sale-compact-card ${isRefunded ? 'is-refunded' : ''}" onclick="SalesModule.viewReceipt('${sale.id}')">
                                    <div class="sale-compact-icon ${iconInfo.cls}">
                                        ${iconInfo.svg}
                                    </div>
                                    <div class="sale-compact-body">
                                        <div class="sale-compact-top">
                                            <span class="sale-compact-num">№ ${Utils.escapeHtml(receiptNo)}</span>
                                            ${sale.paymentMethod === 'debt' && !isRefunded ? Utils.getPaymentMethodBadge('debt', sale) : ''}
                                            ${isRefunded ? '<span class="badge badge-danger">Qaytarilgan</span>' : ''}
                                            ${!isRefunded && sale.hasPartialReturn ? '<span class="badge badge-warning">Qisman qaytarildi</span>' : ''}
                                        </div>
                                        <div class="sale-compact-meta">${timeStr} · ${customerName} · ${payLabel}</div>
                                        <div class="sale-compact-items" title="${itemsLine}">${itemsLine || '-'}</div>
                                    </div>
                                    <div class="sale-compact-right">
                                        <div class="sale-compact-amount">${Utils.formatDual(netUzs, netUsd, { html: true, settings })}</div>
                                        <div class="sale-compact-pos">${posCount} poz. <span class="chevron-right">&rsaquo;</span></div>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                </div>
            `;
        });
        html += '</div>';
        return html;
    },

    renderItemsJournal(sales, settings) {
        const rate = Utils.getUsdRate(settings);
        const rows = [];
        const sorted = [...sales].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        sorted.forEach(s => {
            const receiptNo = s.receiptNumber || Utils.formatReceiptNumber(s.receiptSequence) || s.id;
            const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
            (s.items || []).forEach(item => {
                const qty = Number(item.quantity) || 0;
                const retQty = Number(item.returnedQuantity) || 0;
                const lineUzs = Number(item.total) || (qty * (Number(item.sellPrice) || 0));
                const lineUsd = Math.round((lineUzs / sRate) * 100) / 100;
                rows.push({
                    saleId: s.id,
                    receiptNo,
                    date: s.date,
                    customerName: s.customerName || 'Chakana xaridor',
                    isRefunded: s.status === 'refunded',
                    productName: item.productName,
                    quantity: qty,
                    returnedQuantity: retQty,
                    unit: item.unit || 'dona',
                    lineUzs,
                    lineUsd
                });
            });
        });

        if (rows.length === 0) return this.renderEmptyState();

        return `
            <div class="receipts-grid-2col">
                ${rows.map(r => `
                    <div class="sale-compact-card ${r.isRefunded ? 'is-refunded' : ''}" onclick="SalesModule.viewReceipt('${r.saleId}')">
                        <div class="sale-compact-icon pm-icon-card">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>
                        </div>
                        <div class="sale-compact-body">
                            <div class="sale-compact-top">
                                <span class="sale-compact-num" style="font-size: 0.9375rem;">${Utils.escapeHtml(r.productName)}</span>
                            </div>
                            <div class="sale-compact-meta">№ ${Utils.escapeHtml(r.receiptNo)} · ${Utils.formatDateTime(r.date)} · ${Utils.escapeHtml(r.customerName)}</div>
                            <div class="sale-compact-items">
                                Miqdor: <strong>${r.quantity} ${Utils.escapeHtml(r.unit)}</strong>
                                ${r.returnedQuantity > 0 ? `<span style="color: var(--danger); margin-left: 6px;">(${r.returnedQuantity} qaytarilgan)</span>` : ''}
                            </div>
                        </div>
                        <div class="sale-compact-right">
                            <div class="sale-compact-amount">${Utils.formatDual(r.lineUzs, r.lineUsd, { html: true, settings })}</div>
                            <div class="sale-compact-pos">Chek <span class="chevron-right">&rsaquo;</span></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    renderEmptyState() {
        return `
            <div class="card">
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>
                    </div>
                    <div class="empty-state-title">Savdolar topilmadi</div>
                    <div class="empty-state-desc">Tanlangan davr yoki filtr bo'yicha cheklar topilmadi.</div>
                    <button class="btn btn-success" onclick="App.navigateTo('pos')">
                        + Yangi Savdo Qilish (POS)
                    </button>
                </div>
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('salesSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const el = document.getElementById('salesSearchInput');
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                }
            }, 250));
        }
    },

    // ==========================================
    // CHEK (RECEIPT) VA VOZVRAT
    // ==========================================
    generateReceiptHTML(sale, settings) {
        const rate = Number(sale.exchangeRate) > 0 ? Number(sale.exchangeRate) : Utils.getUsdRate(settings);
        let paymentLabel = 'Naqd pul';
        if (sale.paymentMethod === 'card') paymentLabel = 'Plastik karta';
        else if (sale.paymentMethod === 'transfer') paymentLabel = "Bank o'tkazmasi";
        else if (sale.paymentMethod === 'mixed') paymentLabel = 'Aralash to\'lov';
        else if (sale.paymentMethod === 'debt') {
            paymentLabel = sale.isDebtPaid ? "Nasiya (To'langan / Berilgan)" : 'Nasiya (Qarz savdo)';
        }

        const receiptId = sale.receiptNumber || (sale.receiptSequence ? Utils.formatReceiptNumber(sale.receiptSequence) : sale.id);
        const totalUsd = sale.totalAmountUsd ?? Utils.toUsd(sale.totalAmount, rate);

        return `
            <div class="receipt-container" id="printableReceipt">
                <div class="receipt-header">
                    <img src="${settings.logo || './icons/logo-shaffof.png?v=2.3.0'}" alt="BAZZAR" class="receipt-logo-img">
                    <div class="receipt-logo">BAZZAR</div>
                    ${(settings.companyName && !/^bazzar$|^unversal\s+xarid|^universal\s+xarid/i.test(settings.companyName.trim())) ? `<div class="receipt-sub" style="font-weight:700;">${Utils.escapeHtml(settings.companyName)}</div>` : ''}
                    ${settings.companyTagline ? `<div class="receipt-sub">${settings.companyTagline}</div>` : ''}
                    <div class="receipt-sub" style="margin-top: 3px;">
                        <strong>Tel:</strong> ${settings.phone || ''} ${settings.phoneSecondary ? ` | ${settings.phoneSecondary}` : ''}
                    </div>
                    <div class="receipt-sub"><strong>Manzil:</strong> ${settings.address || ''}</div>
                </div>

                <div class="receipt-meta">
                    <div class="receipt-meta-row">
                        <span>CHEK RAQAMI:</span>
                        <strong>${receiptId}</strong>
                    </div>
                    <div class="receipt-meta-row">
                        <span>SANA VA VAQT:</span>
                        <span>${Utils.formatDateTime(sale.date)}</span>
                    </div>
                    <div class="receipt-meta-row">
                        <span>KASSIR:</span>
                        <span>${sale.seller || settings.sellerName || 'Kassir'}</span>
                    </div>
                    <div class="receipt-meta-row">
                        <span>MIJOZ:</span>
                        <span><strong>${Utils.escapeHtml(sale.customerName || 'Chakana xaridor')}</strong> ${sale.customerPhone ? `(${sale.customerPhone})` : ''}</span>
                    </div>
                    <div class="receipt-meta-row">
                        <span>TO'LOV USULI:</span>
                        <span>${paymentLabel}</span>
                    </div>
                    ${sale.status === 'refunded' ? `
                        <div style="color: #b91c1c; font-weight: bold; text-align: center; margin-top: 6px; padding: 4px; border: 1px dashed #b91c1c;">
                            *** SAVDO QAYTARILGAN (VOZVRAT) ***
                        </div>
                    ` : ''}
                </div>

                <table class="receipt-table">
                    <thead>
                        <tr>
                            <th style="width: 48%;">Mahsulot</th>
                            <th class="text-center" style="width: 16%;">Soni</th>
                            <th class="text-right" style="width: 18%;">Narx</th>
                            <th class="text-right" style="width: 18%;">Jami</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${(sale.items || []).map(item => {
                            const specParts = [];
                            if (item.model) specParts.push(item.model);
                            if (item.color) specParts.push(item.color);
                            if (item.size) specParts.push(item.size);
                            const specText = specParts.join(' | ');
                            return `
                                <tr>
                                    <td>
                                        <div class="receipt-item-title">${Utils.escapeHtml(item.productName)}</div>
                                        ${specText ? `<div class="receipt-item-spec">${Utils.escapeHtml(specText)}</div>` : ''}
                                        ${item.returnedQuantity ? `<div style="font-size: 0.625rem;color:#b91c1c;">Qaytarilgan: ${item.returnedQuantity}</div>` : ''}
                                    </td>
                                    <td class="text-center" style="white-space: nowrap;">
                                        <strong>${item.quantity}</strong> ${item.unit || 'dona'}
                                    </td>
                                    <td class="text-right">${Utils.formatNumber(item.sellPrice)}</td>
                                    <td class="text-right"><strong>${Utils.formatNumber(item.total)}</strong></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>

                <div class="receipt-totals">
                    <div class="receipt-totals-row">
                        <span>Oraliq summa:</span>
                        <span>${Utils.formatMoney(sale.subtotal, settings.currency)}</span>
                    </div>
                    ${sale.discount > 0 ? `
                        <div class="receipt-totals-row" style="color: #b91c1c;">
                            <span>Chegirma:</span>
                            <span>-${Utils.formatMoney(sale.discount, settings.currency)}</span>
                        </div>
                    ` : ''}
                    ${sale.returnedTotal > 0 ? `
                        <div class="receipt-totals-row" style="color: #b91c1c;">
                            <span>Qaytarilgan (Vozvrat):</span>
                            <span>-${Utils.formatMoney(sale.returnedTotal, settings.currency)}</span>
                        </div>
                    ` : ''}
                    <div class="receipt-totals-row grand-total">
                        <span>JAMI TO'LOV:</span>
                        <span>${Utils.formatMoney(sale.totalAmount, settings.currency)}</span>
                    </div>
                    <div class="receipt-totals-row" style="font-size: 0.6875rem; color: #334155;">
                        <span>Dollar ($) ekvivalenti (1$=${Utils.formatNumber(rate)}):</span>
                        <strong>${Utils.formatUsd(totalUsd)}</strong>
                    </div>
                </div>

                <div class="receipt-footer">
                    <div style="font-weight: 700;">${settings.receiptFooter || 'Xaridingiz uchun tashakkur!'}</div>
                    <div class="receipt-policy">${settings.returnPolicy || 'Qaytarib berish muddati: 3 kun (chek va buzilmagan qadoq bilan).'}</div>
                </div>

                <div class="receipt-barcode-box">
                    <div class="receipt-barcode">||| ||||| || |||| ||||| ||</div>
                    <div class="receipt-barcode-number">* ${receiptId} *</div>
                </div>
            </div>
        `;
    },

    async viewReceipt(saleId) {
        const sale = await Store.getSaleById(saleId);
        if (!sale) {
            Utils.showToast("Savdo cheki topilmadi", "error");
            return;
        }

        this.currentActiveSaleId = sale.id;
        const settings = await Store.getSettings();
        const receiptHtml = this.generateReceiptHTML(sale, settings);

        const receiptContainer = document.getElementById('receiptModalContent');
        if (receiptContainer) receiptContainer.innerHTML = receiptHtml;

        const printRoot = document.getElementById('printReceiptRoot');
        if (printRoot) printRoot.innerHTML = receiptHtml;

        const returnBtn = document.getElementById('receiptReturnBtn');
        if (returnBtn) {
            returnBtn.style.display = sale.status === 'refunded' ? 'none' : 'inline-flex';
        }

        Utils.openModal('receiptModal');
    },

    openReceiptReturn() {
        if (!this.currentActiveSaleId) return;
        Utils.closeModal('receiptModal');
        if (window.ReturnsModule && typeof ReturnsModule.openReturnModalForSale === 'function') {
            ReturnsModule.openReturnModalForSale(this.currentActiveSaleId);
        } else {
            this.refundSale(this.currentActiveSaleId);
        }
    },

    printReceipt(saleId = null) {
        const targetId = saleId || this.currentActiveSaleId;
        if (targetId) {
            const sale = Store.getSaleById(targetId);
            const settings = Store.getSettings();
            if (sale) {
                const receiptHtml = this.generateReceiptHTML(sale, settings);
                const printRoot = document.getElementById('printReceiptRoot');
                if (printRoot) printRoot.innerHTML = receiptHtml;
                const modalContent = document.getElementById('receiptModalContent');
                if (modalContent) modalContent.innerHTML = receiptHtml;
            }
        }
        window.print();
    },

    async refundSale(saleId) {
        const sale = await Store.getSaleById(saleId);
        if (!sale) return;

        const receiptNum = sale.receiptNumber || Utils.formatReceiptNumber(sale.receiptSequence) || sale.id;
        Utils.confirmDialog({
            title: "Savdoni bekor qilish (Qaytarish)",
            message: `<strong>${receiptNum}</strong> raqamli chekni to'liq qaytarib, tovarlarni omborga kiritmoqchimisiz?<br><br>Summa: <strong>${Utils.formatDual(sale.totalAmount, sale.totalAmountUsd)}</strong>`,
            confirmText: "Ha, qaytarilsin",
            type: "danger",
            onConfirm: async () => {
                const success = await Store.refundSale(saleId, "Chek orqali to'liq qaytarish");
                if (success) {
                    Utils.showToast("Savdo qaytarildi va tovarlar omborga qo'shildi!", "success");
                    this.render();
                    if (window.ReturnsModule) ReturnsModule.render();
                    if (window.CustomersModule) CustomersModule.render();
                    if (window.DebtsModule) DebtsModule.render();
                    App.updateCounters();
                } else {
                    Utils.showToast("Savdoni qaytarishda xatolik yuz berdi", "error");
                }
            }
        });
    },

    async toggleDebtPaid(saleId) {
        const sale = await Store.getSaleById(saleId);
        if (!sale || sale.paymentMethod !== 'debt') return;

        if (sale.status === 'refunded') {
            Utils.showToast("Qaytarilgan chek holatini o'zgartirib bo'lmaydi!", "warning");
            return;
        }

        const isCurrentlyPaid = Boolean(sale.isDebtPaid);
        const receiptNum = sale.receiptNumber || Utils.formatReceiptNumber(sale.receiptSequence) || sale.id;
        const amountStr = Utils.formatDual(sale.totalAmount, sale.totalAmountUsd);
        const customerName = sale.customerName || 'Mijoz';

        if (!isCurrentlyPaid) {
            Utils.confirmDialog({
                title: "Nasiya To'lovini Qabul Qilish",
                message: `<strong>${receiptNum}</strong>-sonli chek (${customerName}) bo'yicha <strong>${amountStr}</strong> qarz to'landimi?<br><br>Holat <strong>"To'landi (Berildi)"</strong> deb belgilanadi va mijoz qarzidan ayriladi.`,
                confirmText: "Ha, To'landi (Berildi)",
                cancelText: "Bekor qilish",
                type: "success",
                onConfirm: async () => {
                    const updated = await Store.toggleSaleDebtStatus(sale.id);
                    if (updated) {
                        Utils.showToast(`${receiptNum} holati "To'landi" deb yangilandi!`, "success");
                        this.render();
                        if (window.DebtsModule) DebtsModule.render();
                        if (window.CustomersModule) CustomersModule.render();
                        if (window.App) App.updateCounters();
                    }
                }
            });
        } else {
            Utils.confirmDialog({
                title: "Nasiya Holatini Qaytarish",
                message: `<strong>${receiptNum}</strong>-sonli chek holatini yana <strong>"Nasiya (Qarz)"</strong> holatiga qaytarmoqchimisiz?<br><br>Mijoz qarziga <strong>${amountStr}</strong> qayta qo'shiladi.`,
                confirmText: "Ha, Qarzga qaytarilsin",
                cancelText: "Bekor qilish",
                type: "warning",
                onConfirm: async () => {
                    const updated = await Store.toggleSaleDebtStatus(sale.id);
                    if (updated) {
                        Utils.showToast(`Holat yana "Nasiya (Qarz)"ga qaytarildi`, "info");
                        this.render();
                        if (window.DebtsModule) DebtsModule.render();
                        if (window.CustomersModule) CustomersModule.render();
                        if (window.App) App.updateCounters();
                    }
                }
            });
        }
    }
};

window.SalesModule = SalesModule;
