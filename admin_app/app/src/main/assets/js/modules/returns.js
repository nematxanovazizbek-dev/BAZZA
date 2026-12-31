/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Qaytish (Vozvrat) Moduli (Returns & Refunds)
 */

const ReturnsModule = {
    searchQuery: '',
    dateMode: 'all',
    selectedDay: Utils.getTodayDate(),
    selectedMonth: Utils.getTodayDate().slice(0, 7),
    selectedYear: String(new Date().getFullYear()),
    rangeStart: '',
    rangeEnd: '',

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

    setDateMode(mode) { this.dateMode = mode; this.render(); },
    onDayChange(val) { this.selectedDay = val || Utils.getTodayDate(); this.render(); },
    onMonthPartChange(part, val) {
        const [y, m] = (this.selectedMonth || Utils.getTodayDate().slice(0, 7)).split('-');
        this.selectedMonth = part === 'year' ? `${val}-${m}` : `${y}-${val}`;
        this.render();
    },
    onYearChange(val) { this.selectedYear = String(val); this.render(); },
    onRangeChange(bound, val) { if (bound === 'start') this.rangeStart = val; else this.rangeEnd = val; this.render(); },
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

    getFilteredReturns() {
        const all = Store.getReturns() || [];
        const q = Utils.normalizeSearch(this.searchQuery);
        const state = this.getPeriodState();

        return all
            .filter(r => {
                if (!r) return false;
                if (!Utils.matchesDateFilter(r.date, state)) return false;
                if (q) {
                    const hit = Utils.normalizeSearch(r.receiptNumber).includes(q) ||
                        Utils.normalizeSearch(r.customerName).includes(q) ||
                        Utils.normalizeSearch(r.customerPhone).includes(q) ||
                        Utils.normalizeSearch(r.reason).includes(q) ||
                        (r.items || []).some(i => Utils.normalizeSearch(i.productName).includes(q));
                    if (!hit) return false;
                }
                return true;
            })
            .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
    },

    render() {
        const container = document.getElementById('returnsView');
        if (!container) return;

        try {
            const settings = Store.getSettings();
            const rate = Utils.getUsdRate(settings);
            const returns = this.getFilteredReturns();

            const totalAgg = Utils.aggregateDual(returns, r => ({ currency: r.currency || 'UZS', uzs: Number(r.totalAmount) || 0, usd: r.totalAmountUsd }), rate);
            const totalQty = returns.reduce((s, r) => s + (Number(r.totalQuantity) || (r.items || []).reduce((x, i) => x + (Number(i.quantity) || 0), 0)), 0);

            container.innerHTML = `
                <!-- TEPA HARAKAT VA FILTR -->
                <div class="journal-top-bar">
                    <div class="journal-search-row">
                        <div class="search-box journal-search-input">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <input type="text" id="returnsSearchInput" placeholder="Chek raqami, mijoz yoki qaytarilgan tovar nomi..." value="${Utils.escapeHtml(this.searchQuery)}">
                        </div>

                        <button type="button" class="btn btn-primary" onclick="ReturnsModule.openReturnModalForSale()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>
                            + Tovar Qaytarish (Vozvrat)
                        </button>
                    </div>

                    ${Utils.renderPeriodToolbar(this.getPeriodState(), {
                        onMode: 'ReturnsModule.setDateMode',
                        onDay: 'ReturnsModule.onDayChange',
                        onMonthPart: 'ReturnsModule.onMonthPartChange',
                        onYear: 'ReturnsModule.onYearChange',
                        onRange: 'ReturnsModule.onRangeChange',
                        step: 'ReturnsModule.stepPeriod'
                    })}
                </div>

                <!-- KPI XULOSA -->
                <div class="kpi-summary-strip" style="grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));">
                    <div class="kpi-strip-item kpi-highlight-danger">
                        <div class="kpi-strip-label">JAMI QAYTARILGAN SUMMA</div>
                        <div class="kpi-strip-value" style="color: var(--danger);">${Utils.formatDual(totalAgg.totalUzs, totalAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">${returns.length} ta vozvrat akti</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Qaytarilgan Tovar Soni</div>
                        <div class="kpi-strip-value">${totalQty} dona</div>
                        <div class="kpi-strip-sub">Omborga qayta kirim qilingan</div>
                    </div>
                </div>

                <!-- RO'YXAT -->
                ${returns.length === 0 ? `
                    <div class="card">
                        <div class="empty-state">
                            <div class="empty-state-title">Qaytarilgan tovarlar yo'q</div>
                            <div class="empty-state-desc">Hali birorta chek yoki mahsulot qaytarilmagan. Zarur bo'lsa "+ Tovar Qaytarish" tugmasini bosing.</div>
                        </div>
                    </div>
                ` : `
                    <div class="debtors-list">
                        ${returns.map(r => {
                            const itemsText = (r.items || []).map(i => `${Utils.escapeHtml(i.productName)} × ${i.quantity} ${Utils.escapeHtml(i.unit || 'dona')}`).join(', ');
                            return `
                                <div class="debtor-card">
                                    <div class="debtor-left">
                                        <div class="debtor-avatar" style="background: var(--warning-light); color: var(--warning);">↩</div>
                                        <div class="debtor-info">
                                            <div class="debtor-name">
                                                ${Utils.escapeHtml(r.customerName || 'Chakana xaridor')}
                                                <span class="badge badge-danger" style="margin-left: 6px;">Chek № ${Utils.escapeHtml(r.receiptNumber || r.saleId)}</span>
                                            </div>
                                            <div class="debtor-meta">
                                                <span>${Utils.formatDateTime(r.date)}</span>
                                                ${r.reason ? `<span>· ${Utils.escapeHtml(r.reason)}</span>` : ''}
                                            </div>
                                            <div style="margin-top: 6px; font-size: 0.90625rem; color: var(--text-main); font-weight: 500;">${itemsText}</div>
                                        </div>
                                    </div>
                                    <div class="debtor-right">
                                        <div class="debtor-amounts">
                                            <div class="debtor-remaining" style="color: var(--danger);">-${Utils.formatDual(r.totalAmount, r.totalAmountUsd, { html: true, settings })}</div>
                                            <div style="font-size: 0.8125rem; color: var(--text-muted);">${r.totalQuantity || 0} dona qaytdi</div>
                                        </div>
                                        <button type="button" class="btn btn-outline btn-sm" onclick="SalesModule.viewReceipt('${r.saleId}')">Chek</button>
                                    </div>
                                </div>
                            `;
                        }).join('')}
                    </div>
                `}
            `;

            this.attachEventListeners();
        } catch (err) {
            console.error("Returns render error:", err);
        }
    },

    attachEventListeners() {
        const searchInput = document.getElementById('returnsSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const el = document.getElementById('returnsSearchInput');
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                }
            }, 250));
        }
    },

    openReturnModalForSale(saleId = null) {
        const activeSales = (Store.getSales() || []).filter(s => s && s.status !== 'refunded');
        if (!activeSales.length) {
            Utils.showToast("Qaytarish uchun faol cheklar topilmadi!", "info");
            return;
        }
        const targetSaleId = saleId || activeSales[0].id;

        let modal = document.getElementById('returnActionModal');
        if (!modal) {
            modal = document.createElement('div');
            modal.className = 'modal';
            modal.id = 'returnActionModal';
            document.body.appendChild(modal);
        }

        modal.innerHTML = `
            <div class="modal-backdrop" onclick="Utils.closeModal('returnActionModal')"></div>
            <div class="modal-dialog modal-lg">
                <div class="modal-header">
                    <h3 class="modal-title">Tovar Qaytarish (Vozvrat)</h3>
                    <button type="button" class="modal-close" onclick="Utils.closeModal('returnActionModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="form-label">Chekni Tanlang</label>
                        <select class="form-select" id="retSaleSelect" onchange="ReturnsModule.renderReturnItemsSelector(this.value)">
                            ${activeSales.map(s => {
                                const rNo = s.receiptNumber || Utils.formatReceiptNumber(s.receiptSequence) || s.id;
                                return `<option value="${s.id}" ${s.id === targetSaleId ? 'selected' : ''}>${rNo} — ${Utils.escapeHtml(s.customerName || 'Chakana xaridor')} (${Utils.formatMoney(s.totalAmount)})</option>`;
                            }).join('')}
                        </select>
                    </div>
                    <div id="retItemsBox"></div>
                    <div class="form-group" style="margin-top: 14px; margin-bottom: 0;">
                        <label class="form-label">Qaytarish Sababi (ixtiyoriy)</label>
                        <input type="text" class="form-control" id="retReasonInput" placeholder="Masalan: Mijozga o'lcham to'g'ri kelmadi">
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" onclick="ReturnsModule.selectAllReturnItems()" style="margin-right: auto;">To'liq chekni tanlash</button>
                    <button type="button" class="btn btn-secondary" onclick="Utils.closeModal('returnActionModal')">Bekor qilish</button>
                    <button type="button" class="btn btn-danger" onclick="ReturnsModule.submitReturnForm()">Qaytarishni Tasdiqlash</button>
                </div>
            </div>
        `;

        Utils.openModal('returnActionModal');
        this.renderReturnItemsSelector(targetSaleId);
    },

    renderReturnItemsSelector(saleId) {
        const sale = Store.getSaleById(saleId);
        const box = document.getElementById('retItemsBox');
        if (!sale || !box) return;

        box.innerHTML = `
            <div style="display: flex; flex-direction: column; gap: 10px;">
                ${(sale.items || []).map((item, idx) => {
                    const avail = Math.max(0, (Number(item.quantity) || 0) - (Number(item.returnedQuantity) || 0));
                    return `
                        <div style="padding: 12px; border: 1px solid var(--border-color); border-radius: var(--radius); display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                            <div style="flex: 1; min-width: 180px;">
                                <div style="font-weight: 700; color: var(--text-main);">${Utils.escapeHtml(item.productName)}</div>
                                <div style="font-size: 0.8125rem; color: var(--text-muted);">
                                    Sotilgan: ${item.quantity} ${Utils.escapeHtml(item.unit || 'dona')}
                                    ${item.returnedQuantity ? ` · Oldin qaytgan: ${item.returnedQuantity}` : ''}
                                    · Narxi: ${Utils.formatDual(item.sellPrice, item.sellPriceUsd)}
                                </div>
                            </div>
                            <div style="display: flex; align-items: center; gap: 8px;">
                                <label style="font-size: 0.8125rem; font-weight: 600; color: var(--text-muted);">Qaytarish:</label>
                                <input type="number" class="form-control ret-qty-input" data-index="${idx}" data-max="${avail}" value="${avail}" min="0" max="${avail}" step="any" style="width: 96px; min-height: 40px; text-align: center; font-weight: 700;">
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    selectAllReturnItems() {
        document.querySelectorAll('.ret-qty-input').forEach(inp => {
            inp.value = inp.dataset.max || 0;
        });
    },

    submitReturnForm() {
        const saleId = document.getElementById('retSaleSelect')?.value;
        const reason = (document.getElementById('retReasonInput')?.value || '').trim();
        const itemsToReturn = [];

        document.querySelectorAll('.ret-qty-input').forEach(inp => {
            const idx = parseInt(inp.dataset.index, 10);
            const max = Number(inp.dataset.max) || 0;
            const qty = Math.min(max, Math.max(0, Number(inp.value) || 0));
            if (qty > 0) {
                itemsToReturn.push({ index: idx, quantity: qty });
            }
        });

        if (!itemsToReturn.length) {
            Utils.showToast("Qaytariladigan tovar miqdorini kiriting!", "warning");
            return;
        }

        const res = Store.returnSaleItems(saleId, itemsToReturn, reason);
        if (res) {
            Utils.closeModal('returnActionModal');
            Utils.showToast(`Vozvrat saqlandi: ${res.totalQuantity} dona (${Utils.formatDual(res.totalAmount, res.totalAmountUsd)})`, "success");
            this.render();
            if (window.SalesModule) SalesModule.render();
            if (window.CustomersModule) CustomersModule.render();
            if (window.DebtsModule) DebtsModule.render();
            if (window.App) App.updateCounters();
        } else {
            Utils.showToast("Qaytarishni saqlab bo'lmadi", "error");
        }
    }
};

window.ReturnsModule = ReturnsModule;
