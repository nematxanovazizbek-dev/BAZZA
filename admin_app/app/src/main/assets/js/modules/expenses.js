/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Kassa va Biznes Xarajatlari Moduli (Ikki Valyuta: So'm + Dollar $)
 */

const ExpensesModule = {
    searchQuery: '',
    categoryFilter: 'all',
    dateMode: 'all', // 'all' | 'day' | 'month' | 'year' | 'range'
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

    getCategoryBadge(category) {
        const badges = {
            'Ijara': 'badge-purple',
            'Elektr va kommunal': 'badge-amber',
            'Yetkazib berish va transport': 'badge-info',
            'Reklama va marketing': 'badge-warning',
            'Ish haqi': 'badge-blue',
            "Xo'jalik va ta'mirlash": 'badge-gray',
            'Boshqa': 'badge-gray'
        };
        const badgeClass = badges[category] || 'badge-gray';
        return `<span class="badge ${badgeClass}">${Utils.escapeHtml(category)}</span>`;
    },

    async render() {
        const container = document.getElementById('expensesView');
        if (!container) return;

        try {
            const settings = (await Store.getSettings()) || {};
            const rate = Utils.getUsdRate(settings);
            const state = this.getPeriodState();

            // 1. Kassaga kirim: haqiqatda to'langan savdolar + qarz to'lovlari
            const sales = (Store.getSales() || []).filter(s => s && s.status !== 'refunded' && Utils.matchesDateFilter(s.date, state));
            const payments = (Store.getDebtPayments() || []).filter(p => Utils.matchesDateFilter(p.date, state));

            const inflowItems = [];
            sales.forEach(s => {
                const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
                if (s.paymentMethod === 'mixed' && s.paymentBreakdown) {
                    const b = s.paymentBreakdown;
                    const pUzs = Math.round((Number(b.cashUzs) || 0) + (Number(b.cardUzs) || 0));
                    const pUsd = Number(b.cashUsd) || 0;
                    const totUzs = pUzs + Utils.toUzs(pUsd, sRate);
                    if (totUzs > 0) {
                        inflowItems.push({ currency: pUsd > 0 && pUzs > 0 ? 'MIXED' : (pUsd > 0 ? 'USD' : 'UZS'), uzs: totUzs, usd: Utils.toUsd(totUzs, sRate), partUzs: pUzs, partUsd: pUsd });
                    }
                } else {
                    const immediateUzs = s.paymentMethod === 'debt' ? 0 : Math.max(0, (Number(s.paidAmount ?? s.totalAmount) || 0) - (Number(s.returnedTotal) || 0));
                    if (immediateUzs > 0) {
                        inflowItems.push({ currency: (s.saleCurrency || 'UZS').toUpperCase(), uzs: immediateUzs, usd: Utils.toUsd(immediateUzs, sRate) });
                    }
                }
            });
            payments.forEach(p => {
                const pUzs = Number(p.amount) || 0;
                if (pUzs > 0) {
                    inflowItems.push({ currency: (p.currency || 'UZS').toUpperCase(), uzs: pUzs, usd: p.amountUsd ?? Utils.toUsd(pUzs, rate) });
                }
            });

            const inflowAgg = Utils.aggregateDual(inflowItems, x => x, rate);

            // 2. Xarajatlar (Chiqimlar)
            const allDateExpenses = (Store.getExpenses() || []).filter(e => Utils.matchesDateFilter(e.date, state));
            const expenses = this.getFilteredExpenses();
            const expenseAgg = Utils.aggregateDual(allDateExpenses, e => ({ currency: e.currency || 'UZS', uzs: Number(e.amount) || 0, usd: e.amountUsd }), rate);

            // 3. Kassa qoldig'i (Kirim - Chiqim)
            const netUzs = inflowAgg.totalUzs - expenseAgg.totalUzs;
            const netUsd = Math.round((inflowAgg.totalUsd - expenseAgg.totalUsd) * 100) / 100;
            const netNativeUzs = inflowAgg.nativeUzs - expenseAgg.nativeUzs;
            const netNativeUsd = Math.round((inflowAgg.nativeUsd - expenseAgg.nativeUsd) * 100) / 100;

            container.innerHTML = `
                <!-- KASSA STATISTIKA KARTALARI (KIRIM / CHIQIM / QOLDIQ SO'M VA DOLLARDA) -->
                <div class="stats-grid">
                    <div class="stat-card stat-success">
                        <div class="stat-content">
                            <span class="stat-label">Kassaga Kirim (Savdo + To'lovlar)</span>
                            <div class="stat-value" style="color: var(--success);">${Utils.formatDual(inflowAgg.totalUzs, inflowAgg.totalUsd, { html: true, settings })}</div>
                            <span class="stat-subtext">
                                ${sales.length} ta chek · ${payments.length} ta qarz to'lovi
                                ${inflowAgg.hasSplit ? `<br>${Utils.renderSplitSubtext(inflowAgg)}` : ''}
                            </span>
                        </div>
                        <div class="stat-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                        </div>
                    </div>

                    <div class="stat-card stat-danger">
                        <div class="stat-content">
                            <span class="stat-label">Kassadan Chiqim (Xarajatlar)</span>
                            <div class="stat-value" style="color: var(--danger);">${Utils.formatDual(expenseAgg.totalUzs, expenseAgg.totalUsd, { html: true, settings })}</div>
                            <span class="stat-subtext">
                                ${allDateExpenses.length} ta chiqim yozuvi
                                ${expenseAgg.hasSplit ? `<br>${Utils.renderSplitSubtext(expenseAgg)}` : ''}
                            </span>
                        </div>
                        <div class="stat-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                        </div>
                    </div>

                    <div class="stat-card ${netUzs >= 0 ? 'stat-primary' : 'stat-warning'}">
                        <div class="stat-content">
                            <span class="stat-label">Kassadagi Qoldiq (Sof Balans)</span>
                            <div class="stat-value">${Utils.formatDual(netUzs, netUsd, { html: true, settings })}</div>
                            <span class="stat-subtext">
                                So'm: ${Utils.formatMoney(netNativeUzs)} · $: ${Utils.formatUsd(netNativeUsd)}
                            </span>
                        </div>
                        <div class="stat-icon">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                        </div>
                    </div>
                </div>

                <!-- FILTRLAR VA KALENDAR -->
                <div class="journal-top-bar">
                    <div class="journal-search-row">
                        <div style="display: flex; gap: 10px; flex-wrap: wrap; flex: 1;">
                            <div class="search-box" style="flex: 1; min-width: 220px;">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                <input type="text" id="expenseSearchInput" placeholder="Xarajat nomi yoki izoh bo'yicha qidirish..." value="${Utils.escapeHtml(this.searchQuery)}">
                            </div>
                            <select class="form-select" id="expenseCategoryFilter" style="width: auto; min-width: 180px;">
                                <option value="all" ${this.categoryFilter === 'all' ? 'selected' : ''}>Barcha xarajat turlari</option>
                                <option value="Ijara" ${this.categoryFilter === 'Ijara' ? 'selected' : ''}>Ijara</option>
                                <option value="Elektr va kommunal" ${this.categoryFilter === 'Elektr va kommunal' ? 'selected' : ''}>Elektr va kommunal</option>
                                <option value="Yetkazib berish va transport" ${this.categoryFilter === 'Yetkazib berish va transport' ? 'selected' : ''}>Yetkazib berish / Transport</option>
                                <option value="Reklama va marketing" ${this.categoryFilter === 'Reklama va marketing' ? 'selected' : ''}>Reklama va marketing</option>
                                <option value="Ish haqi" ${this.categoryFilter === 'Ish haqi' ? 'selected' : ''}>Ish haqi</option>
                                <option value="Xo'jalik va ta'mirlash" ${this.categoryFilter === "Xo'jalik va ta'mirlash" ? 'selected' : ''}>Xo'jalik va ta'mirlash</option>
                                <option value="Boshqa" ${this.categoryFilter === 'Boshqa' ? 'selected' : ''}>Boshqa chiqimlar</option>
                            </select>
                        </div>

                        <button type="button" class="btn btn-primary" onclick="ExpensesModule.openAddExpenseModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="width: 16px; height: 16px;"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            + Xarajat Kiritish
                        </button>
                    </div>

                    ${Utils.renderPeriodToolbar(state, {
                        onMode: 'ExpensesModule.setDateMode',
                        onDay: 'ExpensesModule.onDayChange',
                        onMonthPart: 'ExpensesModule.onMonthPartChange',
                        onYear: 'ExpensesModule.onYearChange',
                        onRange: 'ExpensesModule.onRangeChange',
                        step: 'ExpensesModule.stepPeriod'
                    })}
                </div>

                <!-- XARAJATLAR JADVALI -->
                <div class="card">
                    ${expenses.length === 0 ? this.renderEmptyState() : this.renderTableView(expenses, settings, rate)}
                </div>
            `;

            this.attachEventListeners();
        } catch (error) {
            console.error("Expenses render error:", error);
            container.innerHTML = `<div class="empty-state"><h3>Xatolik yuz berdi</h3></div>`;
        }
    },

    getFilteredExpenses() {
        let expenses = Store.getExpenses() || [];
        const state = this.getPeriodState();

        expenses = expenses.filter(e => Utils.matchesDateFilter(e.date, state));

        if (this.searchQuery) {
            const q = Utils.normalizeSearch(this.searchQuery);
            expenses = expenses.filter(e =>
                Utils.normalizeSearch(e.title).includes(q) ||
                Utils.normalizeSearch(e.note).includes(q)
            );
        }

        if (this.categoryFilter !== 'all') {
            expenses = expenses.filter(e => e.category === this.categoryFilter);
        }

        expenses.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
        return expenses;
    },

    renderTableView(expenses, settings, rate) {
        return `
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Xarajat Nomi</th>
                            <th>Kategoriya</th>
                            <th>Summa</th>
                            <th>Sana</th>
                            <th>Izoh</th>
                            <th style="text-align: right;">Amallar</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${expenses.map(e => {
                            const expUsd = e.amountUsd ?? Utils.toUsd(e.amount, e.exchangeRate || rate);
                            return `
                            <tr>
                                <td data-label="Xarajat Nomi">
                                    <strong style="color: var(--text-main);">${Utils.escapeHtml(e.title)}</strong>
                                    ${(e.currency || 'UZS') === 'USD' ? `<span class="badge badge-info" style="margin-left: 4px; font-size: 0.625rem;">$ USD</span>` : ''}
                                </td>
                                <td data-label="Kategoriya">${this.getCategoryBadge(e.category)}</td>
                                <td data-label="Summa">
                                    <strong style="color: var(--danger); font-weight: 700;">
                                        ${Utils.formatDual(e.amount, expUsd, { html: true, settings })}
                                    </strong>
                                </td>
                                <td data-label="Sana"><span>${Utils.formatDate(e.date)}</span></td>
                                <td data-label="Izoh"><small style="color: var(--text-muted);">${Utils.escapeHtml(e.note || '-')}</small></td>
                                <td data-label="Amallar" style="text-align: right;">
                                    <div class="table-actions" style="justify-content: flex-end;">
                                        <button type="button" class="btn btn-sm btn-outline" onclick="ExpensesModule.openEditExpenseModal('${e.id}')" title="Tahrirlash">
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                        </button>
                                        <button type="button" class="btn btn-sm btn-outline" style="color: var(--danger);" onclick="ExpensesModule.deleteExpense('${e.id}')" title="O'chirish">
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

    renderEmptyState() {
        return `
            <div class="empty-state" style="padding: 40px 20px;">
                <div class="empty-state-title">Xarajatlar topilmadi</div>
                <div class="empty-state-desc">Tanlangan davr bo'yicha chiqim yozuvlari mavjud emas.</div>
                <button type="button" class="btn btn-primary" onclick="ExpensesModule.openAddExpenseModal()">+ Yangi Xarajat Kiritish</button>
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('expenseSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const el = document.getElementById('expenseSearchInput');
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                }
            }, 220));
        }

        const catFilter = document.getElementById('expenseCategoryFilter');
        if (catFilter) {
            catFilter.addEventListener('change', (e) => {
                this.categoryFilter = e.target.value;
                this.render();
            });
        }
    },

    openAddExpenseModal() {
        const form = document.getElementById('expenseForm');
        if (form) form.reset();

        document.getElementById('expenseFormModalTitle').textContent = "Yangi Xarajat Kiritish";
        document.getElementById('expFormId').value = '';
        if (document.getElementById('expFormCurrency')) document.getElementById('expFormCurrency').value = 'UZS';
        document.getElementById('expFormDate').value = Utils.getTodayDate();
        Utils.openModal('expenseFormModal');
    },

    openEditExpenseModal(id) {
        const expense = Store.getExpenseById(id);
        if (!expense) return;

        document.getElementById('expenseFormModalTitle').textContent = "Xarajatni Tahrirlash";
        document.getElementById('expFormId').value = expense.id;
        document.getElementById('expFormTitle').value = expense.title;
        document.getElementById('expFormCategory').value = expense.category;
        const cur = (expense.currency || 'UZS').toUpperCase() === 'USD' ? 'USD' : 'UZS';
        if (document.getElementById('expFormCurrency')) document.getElementById('expFormCurrency').value = cur;
        document.getElementById('expFormAmount').value = cur === 'USD' ? (expense.amountUsd || Utils.toUsd(expense.amount)) : expense.amount;
        document.getElementById('expFormDate').value = expense.date;
        document.getElementById('expFormNote').value = expense.note || '';

        Utils.openModal('expenseFormModal');
    },

    async saveExpenseFromForm(event) {
        if (event) event.preventDefault();

        const id = document.getElementById('expFormId').value;
        const title = document.getElementById('expFormTitle').value.trim();
        const category = document.getElementById('expFormCategory').value;
        const currency = document.getElementById('expFormCurrency')?.value || 'UZS';
        const rawAmount = Number(document.getElementById('expFormAmount').value) || 0;
        const date = document.getElementById('expFormDate').value;
        const note = document.getElementById('expFormNote').value.trim();

        if (!title) {
            Utils.showToast("Xarajat nomini kiritish shart!", "warning");
            return;
        }
        if (rawAmount <= 0) {
            Utils.showToast("Xarajat summasini to'g'ri kiriting!", "warning");
            return;
        }

        const expenseData = { title, category, currency, rawAmount, date, note };

        try {
            if (id) {
                await Store.updateExpense(id, expenseData);
                Utils.showToast("Xarajat yangilandi", "success");
            } else {
                await Store.addExpense(expenseData);
                Utils.showToast("Yangi xarajat qo'shildi", "success");
            }

            Utils.closeModal('expenseFormModal');
            this.render();
        } catch (error) {
            console.error("Save expense error:", error);
            Utils.showToast("Saqlashda xatolik yuz berdi", "error");
        }
    },

    async deleteExpense(id) {
        const expense = await Store.getExpenseById(id);
        if (!expense) return;

        Utils.confirmDialog({
            title: "Xarajatni o'chirish",
            message: `Haqiqatan ham <strong>"${Utils.escapeHtml(expense.title)}"</strong> xarajatini o'chirmoqchimisiz?`,
            confirmText: "Ha, o'chirilsin",
            type: "danger",
            onConfirm: async () => {
                try {
                    await Store.deleteExpense(id);
                    Utils.showToast("Xarajat o'chirildi", "success");
                    this.render();
                } catch (error) {
                    Utils.showToast("O'chirishda xatolik", "error");
                }
            }
        });
    }
};

window.ExpensesModule = ExpensesModule;
