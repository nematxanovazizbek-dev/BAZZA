/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Qarzlar Moduli (Qarz Daftari)
 */

const DebtsModule = {
    activeTab: 'by_customer', // 'by_customer' | 'all_debts' | 'payments'
    statusFilter: 'open',     // 'open' | 'overdue30' | 'all'
    sortBy: 'largest',        // 'largest' | 'oldest' | 'newest'
    searchQuery: '',
    dateMode: 'all',          // 'all' | 'day' | 'month' | 'year' | 'range'
    selectedDay: Utils.getTodayDate(),
    selectedMonth: Utils.getTodayDate().slice(0, 7),
    selectedYear: String(new Date().getFullYear()),
    rangeStart: '',
    rangeEnd: '',
    showCalendar: false,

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

    setTab(tab) {
        this.activeTab = tab;
        this.render();
    },

    setStatusFilter(status) {
        this.statusFilter = status;
        this.render();
    },

    setSortBy(sort) {
        this.sortBy = sort;
        this.render();
    },

    toggleCalendar() {
        this.showCalendar = !this.showCalendar;
        if (!this.showCalendar) {
            this.dateMode = 'all';
        } else if (this.dateMode === 'all') {
            this.dateMode = 'month';
        }
        this.render();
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

    matchesSearch(item, q) {
        if (!q) return true;
        return Utils.normalizeSearch(item.customerName).includes(q) ||
            Utils.normalizeSearch(item.customerPhone).includes(q) ||
            Utils.normalizeSearch(item.receiptNumber).includes(q) ||
            Utils.normalizeSearch(item.note).includes(q);
    },

    groupByDebtor(entries) {
        const map = new Map();
        const rate = Utils.getUsdRate();

        entries.forEach(e => {
            const key = e.customerId || `anon:${(e.customerPhone || e.customerName || 'Mijoz').toLowerCase()}`;
            if (!map.has(key)) {
                map.set(key, {
                    key,
                    customerId: e.customerId,
                    name: e.customerName || 'Mijoz',
                    phone: e.customerPhone || '',
                    originalUzs: 0,
                    originalUsd: 0,
                    paidUzs: 0,
                    paidUsd: 0,
                    remainingUzs: 0,
                    remainingUsd: 0,
                    openCount: 0,
                    totalCount: 0,
                    maxAgeDays: 0,
                    oldestDate: e.date,
                    entries: []
                });
            }
            const g = map.get(key);
            g.entries.push(e);
            g.totalCount += 1;
            g.originalUzs += e.originalUzs;
            g.originalUsd = Math.round((g.originalUsd + e.originalUsd) * 100) / 100;
            g.paidUzs += e.paidUzs;
            g.paidUsd = Math.round((g.paidUsd + e.paidUsd) * 100) / 100;
            if (!e.isPaid && e.remainingUzs > 0) {
                g.openCount += 1;
                g.remainingUzs += e.remainingUzs;
                g.remainingUsd = Math.round((g.remainingUsd + e.remainingUsd) * 100) / 100;
                if (e.ageDays > g.maxAgeDays) g.maxAgeDays = e.ageDays;
                if (!g.oldestDate || new Date(e.date || 0) < new Date(g.oldestDate || 0)) {
                    g.oldestDate = e.date;
                }
            }
        });

        let list = Array.from(map.values());
        list.forEach(g => {
            g.paidPercent = g.originalUzs > 0 ? Math.min(100, Math.round((g.paidUzs / g.originalUzs) * 100)) : (g.remainingUzs <= 0 ? 100 : 0);
            if (!g.remainingUsd && g.remainingUzs > 0) g.remainingUsd = Utils.toUsd(g.remainingUzs, rate);
        });
        return list;
    },

    render() {
        const container = document.getElementById('debtsView');
        if (!container) return;

        try {
            const settings = Store.getSettings();
            const rate = Utils.getUsdRate(settings);
            const allEntries = Store.getUnifiedDebtEntries();
            const periodState = this.getPeriodState();
            const q = Utils.normalizeSearch(this.searchQuery);

            // Global KPI (butun qarz daftari bo'yicha, kalendar filtrlangan bo'lsa shu davr bilan)
            const dateEntries = this.showCalendar && this.dateMode !== 'all'
                ? allEntries.filter(e => Utils.matchesDateFilter(e.date, periodState))
                : allEntries;

            const openAll = dateEntries.filter(e => !e.isPaid && e.remainingUzs > 0);
            const overdue30All = openAll.filter(e => e.ageDays >= 30);

            const totalRemainingAgg = Utils.aggregateDual(openAll, e => ({ currency: e.currency, uzs: e.remainingUzs, usd: e.remainingUsd }), rate);
            const totalOriginalAgg = Utils.aggregateDual(dateEntries, e => ({ currency: e.currency, uzs: e.originalUzs, usd: e.originalUsd }), rate);
            const totalPaidAgg = Utils.aggregateDual(dateEntries, e => ({ currency: e.currency, uzs: e.paidUzs, usd: e.paidUsd }), rate);
            const overdueAgg = Utils.aggregateDual(overdue30All, e => ({ currency: e.currency, uzs: e.remainingUzs, usd: e.remainingUsd }), rate);

            const globalPaidPct = totalOriginalAgg.totalUzs > 0
                ? Math.min(100, Math.round((totalPaidAgg.totalUzs / totalOriginalAgg.totalUzs) * 100))
                : 0;

            const openDebtors = this.groupByDebtor(openAll).sort((a, b) => b.remainingUzs - a.remainingUzs);
            const topDebtor = openDebtors[0] || null;

            // Filtrlangan ro'yxat
            const filteredEntries = dateEntries.filter(e => {
                if (!this.matchesSearch(e, q)) return false;
                if (this.statusFilter === 'open') return !e.isPaid && e.remainingUzs > 0;
                if (this.statusFilter === 'overdue30') return !e.isPaid && e.remainingUzs > 0 && e.ageDays >= 30;
                return true;
            });

            // Saralash
            const sortEntries = (arr) => arr.sort((a, b) => {
                if (this.sortBy === 'largest') return (b.remainingUzs || b.originalUzs) - (a.remainingUzs || a.originalUzs);
                if (this.sortBy === 'oldest') return new Date(a.date || 0) - new Date(b.date || 0);
                return new Date(b.date || 0) - new Date(a.date || 0);
            });

            let filteredDebtors = this.groupByDebtor(filteredEntries);
            if (this.statusFilter === 'open') {
                filteredDebtors = filteredDebtors.filter(d => d.remainingUzs > 0);
            } else if (this.statusFilter === 'overdue30') {
                filteredDebtors = filteredDebtors.filter(d => d.remainingUzs > 0 && d.maxAgeDays >= 30);
            }
            filteredDebtors.sort((a, b) => {
                if (this.sortBy === 'largest') return b.remainingUzs - a.remainingUzs;
                if (this.sortBy === 'oldest') return b.maxAgeDays - a.maxAgeDays;
                return new Date(b.oldestDate || 0) - new Date(a.oldestDate || 0);
            });

            const paymentsLog = (Store.getDebtPayments() || []).filter(p => {
                if (this.showCalendar && this.dateMode !== 'all' && !Utils.matchesDateFilter(p.date, periodState)) return false;
                return this.matchesSearch(p, q);
            });

            container.innerHTML = `
                <!-- TEPA HARAKAT TUGMALARI -->
                <div class="debts-header-actions">
                    <div class="debts-action-btns">
                        <button type="button" class="btn btn-primary" onclick="DebtsModule.openAddDebtModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            + Qarz qo'shish
                        </button>
                        <button type="button" class="btn btn-success" onclick="DebtsModule.openBatchCloseModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                            Bir nechtasini yopish
                        </button>
                        <button type="button" class="btn btn-outline" onclick="DebtsModule.openStatsModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
                            Qarzlar statistikasi
                        </button>
                    </div>
                </div>

                <!-- FILTR VA QIDIRUV -->
                <div class="journal-top-bar">
                    <div class="journal-search-row">
                        <div class="filter-pills-bar" style="margin: 0; flex-wrap: wrap;">
                            <button type="button" class="filter-pill ${this.statusFilter === 'open' ? 'active' : ''}" onclick="DebtsModule.setStatusFilter('open')">
                                Ochiq <span class="pill-count">${openAll.length}</span>
                            </button>
                            <button type="button" class="filter-pill ${this.statusFilter === 'overdue30' ? 'active' : ''}" onclick="DebtsModule.setStatusFilter('overdue30')">
                                30 kundan eski <span class="pill-count">${overdue30All.length}</span>
                            </button>
                            <button type="button" class="filter-pill ${this.statusFilter === 'all' ? 'active' : ''}" onclick="DebtsModule.setStatusFilter('all')">
                                Barcha yozuvlar
                            </button>
                            <button type="button" class="filter-pill ${this.showCalendar ? 'active' : ''}" onclick="DebtsModule.toggleCalendar()">
                                📅 Kalendar
                            </button>
                        </div>

                        <div style="display: flex; gap: 10px; flex-wrap: wrap; align-items: center;">
                            <div class="search-box" style="min-width: 220px; flex: 1;">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                <input type="text" id="debtsSearchInput" placeholder="Mijoz, telefon, chek raqami yoki izoh..." value="${Utils.escapeHtml(this.searchQuery)}">
                            </div>

                            <select class="form-select" id="debtsSortSelect" onchange="DebtsModule.setSortBy(this.value)" style="width: auto; min-width: 170px;">
                                <option value="largest" ${this.sortBy === 'largest' ? 'selected' : ''}>Avval kattalari</option>
                                <option value="oldest" ${this.sortBy === 'oldest' ? 'selected' : ''}>Eng eskisi</option>
                                <option value="newest" ${this.sortBy === 'newest' ? 'selected' : ''}>Eng yangisi</option>
                            </select>
                        </div>
                    </div>

                    ${this.showCalendar ? Utils.renderPeriodToolbar(periodState, {
                        onMode: 'DebtsModule.setDateMode',
                        onDay: 'DebtsModule.onDayChange',
                        onMonthPart: 'DebtsModule.onMonthPartChange',
                        onYear: 'DebtsModule.onYearChange',
                        onRange: 'DebtsModule.onRangeChange',
                        step: 'DebtsModule.stepPeriod'
                    }) : ''}
                </div>

                <!-- KPI XULOSA PANELI -->
                <div class="kpi-summary-strip">
                    <div class="kpi-strip-item kpi-highlight-danger">
                        <div class="kpi-strip-label">UMUMIY QARZ</div>
                        <div class="kpi-strip-value" style="color: var(--danger);">${Utils.formatDual(totalRemainingAgg.totalUzs, totalRemainingAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">Jami yozilgan: ${Utils.formatDual(totalOriginalAgg.totalUzs, totalOriginalAgg.totalUsd, { inline: true, html: true, settings })}</div>
                        <div class="debt-progress-wrap" style="margin-top: 6px;">
                            <div class="debt-progress-track"><div class="debt-progress-fill" style="width: ${globalPaidPct}%;"></div></div>
                            <span class="debt-progress-text">to'langan ${globalPaidPct}%</span>
                        </div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Qarzdorlar soni</div>
                        <div class="kpi-strip-value">${openDebtors.length} nafar</div>
                        <div class="kpi-strip-sub">Faol qarzdorlar</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Qarzga cheklar</div>
                        <div class="kpi-strip-value">${openAll.length} ta</div>
                        <div class="kpi-strip-sub">Ochiq yozuvlar</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">Allaqachon to'langan</div>
                        <div class="kpi-strip-value" style="color: var(--success);">${Utils.formatDual(totalPaidAgg.totalUzs, totalPaidAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">${globalPaidPct}% yopilgan</div>
                    </div>
                    <div class="kpi-strip-item">
                        <div class="kpi-strip-label">30 kundan eski qarzlar</div>
                        <div class="kpi-strip-value" style="color: var(--warning);">${Utils.formatDual(overdueAgg.totalUzs, overdueAgg.totalUsd, { html: true, settings })}</div>
                        <div class="kpi-strip-sub">${overdue30All.length} ta muddati o'tgan</div>
                    </div>
                    <div class="kpi-strip-item" ${topDebtor ? `style="cursor: pointer;" onclick="DebtsModule.openDebtorHistoryModal('${Utils.escapeHtml(topDebtor.key)}')"` : ''}>
                        <div class="kpi-strip-label">Eng katta qarzdor</div>
                        <div class="kpi-strip-value" style="font-size: 1rem;">${topDebtor ? Utils.escapeHtml(topDebtor.name) : "Yo'q"}</div>
                        <div class="kpi-strip-sub" style="color: var(--danger); font-weight: 700;">
                            ${topDebtor ? Utils.formatDual(topDebtor.remainingUzs, topDebtor.remainingUsd, { inline: true, html: true, settings }) : "0 so'm"}
                        </div>
                    </div>
                </div>

                <!-- TABLAR -->
                <div class="tabs-nav" style="margin-bottom: 14px;">
                    <button type="button" class="tab-btn ${this.activeTab === 'by_customer' ? 'active' : ''}" onclick="DebtsModule.setTab('by_customer')">
                        Mijozlar bo'yicha (${filteredDebtors.length})
                    </button>
                    <button type="button" class="tab-btn ${this.activeTab === 'all_debts' ? 'active' : ''}" onclick="DebtsModule.setTab('all_debts')">
                        Barcha qarzlar (${filteredEntries.length})
                    </button>
                    <button type="button" class="tab-btn ${this.activeTab === 'payments' ? 'active' : ''}" onclick="DebtsModule.setTab('payments')">
                        To'lovlar (${paymentsLog.length})
                    </button>
                </div>

                <!-- TAB KONTENTI -->
                <div id="debtsTabBody">
                    ${this.activeTab === 'by_customer'
                        ? this.renderDebtorsList(filteredDebtors, settings)
                        : (this.activeTab === 'all_debts'
                            ? this.renderAllDebtsList(sortEntries([...filteredEntries]), settings)
                            : this.renderPaymentsList(paymentsLog, settings))
                    }
                </div>
            `;

            this.attachEventListeners();
        } catch (error) {
            console.error("Debts render error:", error);
            container.innerHTML = `<div class="empty-state"><h3>Xatolik yuz berdi</h3></div>`;
        }
    },

    renderDebtorsList(debtors, settings) {
        if (!debtors.length) {
            return `
                <div class="card">
                    <div class="empty-state">
                        <div class="empty-state-title">Qarzdorlar topilmadi</div>
                        <div class="empty-state-desc">Ushbu filtr bo'yicha ochiq qarzlar mavjud emas.</div>
                    </div>
                </div>
            `;
        }

        return `
            <div class="debtors-list">
                ${debtors.map(d => {
                    const paidLabel = Utils.formatDual(d.paidUzs, d.paidUsd, { settings });
                    return `
                        <div class="debtor-card">
                            <div class="debtor-left" onclick="DebtsModule.openDebtorHistoryModal('${Utils.escapeHtml(d.key)}')">
                                <div class="debtor-avatar">${Utils.escapeHtml(Utils.getInitials(d.name))}</div>
                                <div class="debtor-info">
                                    <div class="debtor-name">${Utils.escapeHtml(d.name)}</div>
                                    <div class="debtor-meta">
                                        <span>${Utils.escapeHtml(d.phone ? Utils.formatPhone(d.phone) : 'Telefon kiritilmagan')}</span>
                                        <span>· ${d.openCount} ta qarz cheki</span>
                                        ${d.maxAgeDays > 0 ? `<span class="${d.maxAgeDays >= 30 ? 'text-danger' : ''}">· eng eskisi: ${d.maxAgeDays} kun</span>` : `<span>· bugun</span>`}
                                    </div>
                                </div>
                            </div>

                            <div class="debtor-right">
                                <div class="debtor-amounts">
                                    <div class="debtor-remaining">${Utils.formatDual(d.remainingUzs, d.remainingUsd, { html: true, settings })}</div>
                                    <div class="debt-progress-wrap">
                                        <div class="debt-progress-track">
                                            <div class="debt-progress-fill" style="width: ${d.paidPercent}%;"></div>
                                        </div>
                                        <span class="debt-progress-text">to'langan ${paidLabel} · ${d.paidPercent}%</span>
                                    </div>
                                </div>

                                <div class="debtor-actions">
                                    ${d.remainingUzs > 0 ? `
                                        <button type="button" class="btn btn-primary btn-sm" onclick="DebtsModule.openPayDebtorModal('${Utils.escapeHtml(d.key)}')">
                                            Yopish
                                        </button>
                                    ` : `<span class="badge badge-success">Yopilgan</span>`}
                                    <button type="button" class="btn btn-outline btn-sm" onclick="DebtsModule.openDebtorHistoryModal('${Utils.escapeHtml(d.key)}')" title="Batafsil tarix">
                                        Tarix
                                    </button>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderAllDebtsList(entries, settings) {
        if (!entries.length) {
            return `<div class="card"><div class="empty-state"><div class="empty-state-title">Qarz yozuvlari topilmadi</div></div></div>`;
        }
        return `
            <div class="debtors-list">
                ${entries.map(e => {
                    const pct = e.originalUzs > 0 ? Math.min(100, Math.round((e.paidUzs / e.originalUzs) * 100)) : 100;
                    return `
                        <div class="debtor-card">
                            <div class="debtor-left">
                                <div class="debtor-avatar" style="background: ${e.isPaid ? 'var(--success-light)' : 'var(--warning-light)'}; color: ${e.isPaid ? 'var(--success)' : 'var(--warning)'};">
                                    ${e.sourceType === 'sale' ? '№' : '✎'}
                                </div>
                                <div class="debtor-info">
                                    <div class="debtor-name">
                                        ${Utils.escapeHtml(e.customerName)}
                                        <span class="badge ${e.sourceType === 'sale' ? 'badge-info' : 'badge-purple'}" style="margin-left: 6px;">${Utils.escapeHtml(e.receiptNumber)}</span>
                                    </div>
                                    <div class="debtor-meta">
                                        <span>${Utils.formatDateTime(e.date)}</span>
                                        <span>· ${e.ageDays} kun</span>
                                        ${e.note ? `<span>· ${Utils.escapeHtml(e.note)}</span>` : ''}
                                    </div>
                                </div>
                            </div>
                            <div class="debtor-right">
                                <div class="debtor-amounts">
                                    <div class="debtor-remaining" style="color: ${e.isPaid ? 'var(--success)' : 'var(--danger)'};">
                                        ${e.isPaid ? 'To\'langan' : Utils.formatDual(e.remainingUzs, e.remainingUsd, { html: true, settings })}
                                    </div>
                                    <div class="debt-progress-wrap">
                                        <div class="debt-progress-track"><div class="debt-progress-fill" style="width: ${pct}%;"></div></div>
                                        <span class="debt-progress-text">Jami: ${Utils.formatDual(e.originalUzs, e.originalUsd, { settings })} · ${pct}%</span>
                                    </div>
                                </div>
                                <div class="debtor-actions">
                                    ${!e.isPaid ? `
                                        <button type="button" class="btn btn-primary btn-sm" onclick="DebtsModule.openPaySingleEntryModal('${e.uid}')">Yopish</button>
                                    ` : ''}
                                    ${e.sourceType === 'sale' ? `
                                        <button type="button" class="btn btn-outline btn-sm" onclick="SalesModule.viewReceipt('${e.sourceId}')">Chek</button>
                                    ` : ''}
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    renderPaymentsList(payments, settings) {
        if (!payments.length) {
            return `<div class="card"><div class="empty-state"><div class="empty-state-title">Hali qarz to'lovlari kiritilmagan</div></div></div>`;
        }
        return `
            <div class="debtors-list">
                ${payments.map(p => {
                    const rate = Number(p.exchangeRate) > 0 ? Number(p.exchangeRate) : Utils.getUsdRate(settings);
                    const pUzs = Number(p.amount) || 0;
                    const pUsd = p.amountUsd !== undefined ? Number(p.amountUsd) : Utils.toUsd(pUzs, rate);
                    return `
                        <div class="debtor-card">
                            <div class="debtor-left">
                                <div class="debtor-avatar" style="background: var(--success-light); color: var(--success);">✓</div>
                                <div class="debtor-info">
                                    <div class="debtor-name">${Utils.escapeHtml(p.customerName || 'Mijoz')}</div>
                                    <div class="debtor-meta">
                                        <span>${Utils.formatDateTime(p.date)}</span>
                                        ${p.receiptNumber ? `<span>· Chek: ${Utils.escapeHtml(p.receiptNumber)}</span>` : ''}
                                        ${p.note ? `<span>· ${Utils.escapeHtml(p.note)}</span>` : ''}
                                    </div>
                                </div>
                            </div>
                            <div class="debtor-right">
                                <div class="debtor-amounts">
                                    <div class="debtor-remaining" style="color: var(--success);">+${Utils.formatDual(pUzs, pUsd, { html: true, settings })}</div>
                                    <div class="debtor-meta" style="justify-content: flex-end;">
                                        <span class="badge badge-info">${(p.currency || 'UZS').toUpperCase() === 'USD' ? 'Dollar ($)' : "So'm"}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('debtsSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const el = document.getElementById('debtsSearchInput');
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                }
            }, 250));
        }
    },

    // ==========================================
    // MODALLAR (+ Qarz qo'shish, Yopish, Batch, Tarix, Statistika)
    // ==========================================
    _ensureModal(id, title, bodyHtml, footerHtml, sizeClass = '') {
        let modal = document.getElementById(id);
        if (!modal) {
            modal = document.createElement('div');
            modal.className = 'modal';
            modal.id = id;
            document.body.appendChild(modal);
        }
        modal.innerHTML = `
            <div class="modal-backdrop" onclick="Utils.closeModal('${id}')"></div>
            <div class="modal-dialog ${sizeClass}">
                <div class="modal-header">
                    <h3 class="modal-title">${title}</h3>
                    <button type="button" class="modal-close" onclick="Utils.closeModal('${id}')">&times;</button>
                </div>
                <div class="modal-body">${bodyHtml}</div>
                ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
            </div>
        `;
        Utils.openModal(id);
        return modal;
    },

    openAddDebtModal() {
        const customers = Store.getCustomers();
        const body = `
            <form id="manualDebtForm" onsubmit="DebtsModule.submitManualDebt(event)">
                <div class="form-group">
                    <label class="form-label">Mijozni Tanlang (yoki yangi ism kiriting)</label>
                    <select class="form-select" id="mdCustSelect" onchange="DebtsModule.onManualCustomerPick(this.value)">
                        <option value="">-- Yangi mijoz kiritish --</option>
                        ${customers.map(c => `<option value="${c.id}">${Utils.escapeHtml(c.name)} (${Utils.escapeHtml(c.phone || '-')})</option>`).join('')}
                    </select>
                </div>
                <div id="mdNewCustFields" class="form-row">
                    <div class="form-group">
                        <label class="form-label">Mijoz Ismi <span class="required">*</span></label>
                        <input type="text" class="form-control" id="mdCustName" placeholder="Masalan: Akmaljon" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Telefon</label>
                        <input type="text" class="form-control" id="mdCustPhone" placeholder="+998 90 123 45 67">
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Qarz Valyutasi</label>
                        <select class="form-select" id="mdCurrency" onchange="DebtsModule.updateManualDebtPreview()">
                            <option value="UZS">So'm (UZS)</option>
                            <option value="USD">Dollar ($)</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Qarz Summasi <span class="required">*</span></label>
                        <input type="number" class="form-control" id="mdAmount" min="0.01" step="any" placeholder="Summani kiriting" required oninput="DebtsModule.updateManualDebtPreview()">
                        <div class="price-helper-formatted" id="mdAmountPreview"></div>
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">Sana</label>
                        <input type="date" class="form-control" id="mdDate" value="${Utils.getTodayDate()}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Izoh</label>
                        <input type="text" class="form-control" id="mdNote" placeholder="Qarz sababi yoki izoh">
                    </div>
                </div>
                <div style="display:flex; gap:10px; justify-content:flex-end; margin-top: 8px;">
                    <button type="button" class="btn btn-secondary" onclick="Utils.closeModal('debtActionModal')">Bekor qilish</button>
                    <button type="submit" class="btn btn-primary">Qarzni Saqlash</button>
                </div>
            </form>
        `;
        this._ensureModal('debtActionModal', "Yangi Qarz Qo'shish", body, '');
    },

    onManualCustomerPick(custId) {
        const nameEl = document.getElementById('mdCustName');
        const phoneEl = document.getElementById('mdCustPhone');
        const wrap = document.getElementById('mdNewCustFields');
        if (custId) {
            const c = Store.getCustomerById(custId);
            if (nameEl) { nameEl.value = c ? c.name : ''; nameEl.required = false; }
            if (phoneEl) phoneEl.value = c ? (c.phone || '') : '';
            if (wrap) wrap.style.display = 'none';
        } else {
            if (nameEl) { nameEl.value = ''; nameEl.required = true; }
            if (phoneEl) phoneEl.value = '';
            if (wrap) wrap.style.display = 'grid';
        }
    },

    updateManualDebtPreview() {
        const cur = document.getElementById('mdCurrency')?.value || 'UZS';
        const amt = Number(document.getElementById('mdAmount')?.value) || 0;
        const el = document.getElementById('mdAmountPreview');
        if (!el) return;
        const rate = Utils.getUsdRate();
        el.textContent = cur === 'USD'
            ? `≈ ${Utils.formatMoney(Utils.toUzs(amt, rate))}`
            : `≈ ${Utils.formatUsd(Utils.toUsd(amt, rate))}`;
    },

    submitManualDebt(e) {
        if (e) e.preventDefault();
        const customerId = document.getElementById('mdCustSelect')?.value || '';
        const customerName = (document.getElementById('mdCustName')?.value || '').trim();
        const customerPhone = (document.getElementById('mdCustPhone')?.value || '').trim();
        const currency = document.getElementById('mdCurrency')?.value || 'UZS';
        const rawAmount = Number(document.getElementById('mdAmount')?.value) || 0;
        const dateVal = document.getElementById('mdDate')?.value || Utils.getTodayDate();
        const note = (document.getElementById('mdNote')?.value || '').trim();

        if (!customerId && !customerName) {
            Utils.showToast("Mijoz ismini kiriting!", "warning");
            return;
        }
        if (rawAmount <= 0) {
            Utils.showToast("To'g'ri qarz summasini kiriting!", "warning");
            return;
        }

        Store.addManualDebt({
            customerId: customerId || null,
            customerName,
            customerPhone,
            currency,
            rawAmount,
            date: new Date(`${dateVal}T12:00:00`).toISOString(),
            note
        });

        Utils.closeModal('debtActionModal');
        Utils.showToast("Qarz muvaffaqiyatli qo'shildi!", "success");
        this.render();
        if (window.CustomersModule) CustomersModule.render();
        if (window.App) App.updateCounters();
    },

    openPayDebtorModal(debtorKey) {
        const allOpen = Store.getUnifiedDebtEntries().filter(e => !e.isPaid && e.remainingUzs > 0);
        const debtor = this.groupByDebtor(allOpen).find(d => d.key === debtorKey);
        if (!debtor) return;

        const targetUids = debtor.entries.map(e => e.uid);
        this._openPayModal({
            title: `Qarz Yopish — ${debtor.name}`,
            subtitle: `${debtor.phone || ''} · ${debtor.openCount} ta ochiq qarz`,
            remainingUzs: debtor.remainingUzs,
            remainingUsd: debtor.remainingUsd,
            customerId: debtor.customerId,
            targetUids
        });
    },

    openPaySingleEntryModal(uid) {
        const entry = Store.getUnifiedDebtEntries().find(e => e.uid === uid && !e.isPaid);
        if (!entry) return;
        this._openPayModal({
            title: `Qarz Yopish — ${entry.customerName}`,
            subtitle: `Manba: ${entry.receiptNumber} · ${Utils.formatDate(entry.date)}`,
            remainingUzs: entry.remainingUzs,
            remainingUsd: entry.remainingUsd,
            customerId: entry.customerId,
            targetUids: [entry.uid]
        });
    },

    _openPayModal({ title, subtitle, remainingUzs, remainingUsd, customerId, targetUids }) {
        const rate = Utils.getUsdRate();
        this._payContext = { remainingUzs, remainingUsd, customerId, targetUids, rate };

        const body = `
            <form id="debtPaySubmitForm" onsubmit="DebtsModule.submitPayDebt(event)">
                <div class="profile-summary-banner" style="margin-bottom: 16px;">
                    <div style="font-size: 0.8125rem; color: var(--text-muted);">${Utils.escapeHtml(subtitle)}</div>
                    <div style="font-size: 1.25rem; font-weight: 800; color: var(--danger); margin-top: 4px;">
                        Joriy Qarz: ${Utils.formatDual(remainingUzs, remainingUsd)}
                    </div>
                </div>
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">To'lov Valyutasi</label>
                        <select class="form-select" id="dpPayCurrency" onchange="DebtsModule.onPayCurrencyChange()">
                            <option value="UZS">So'm (UZS)</option>
                            <option value="USD">Dollar ($)</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">To'lov Summasi <span class="required">*</span></label>
                        <input type="number" class="form-control" id="dpPayAmount" value="${remainingUzs}" min="0.01" step="any" required>
                        <button type="button" class="btn btn-sm btn-outline" style="margin-top: 6px;" onclick="DebtsModule.fillFullPay()">To'liq qarzni kiritish</button>
                    </div>
                </div>
                <div class="form-group">
                    <label class="form-label">Izoh (ixtiyoriy)</label>
                    <input type="text" class="form-control" id="dpPayNote" placeholder="Masalan: Naqd to'lov">
                </div>
                <div style="display: flex; gap: 10px; justify-content: flex-end; margin-top: 8px;">
                    <button type="button" class="btn btn-secondary" onclick="Utils.closeModal('debtActionModal')">Bekor qilish</button>
                    <button type="submit" class="btn btn-success">To'lovni Tasdiqlash</button>
                </div>
            </form>
        `;
        this._ensureModal('debtActionModal', Utils.escapeHtml(title), body, '');
    },

    onPayCurrencyChange() {
        const ctx = this._payContext;
        if (!ctx) return;
        const cur = document.getElementById('dpPayCurrency')?.value || 'UZS';
        const inp = document.getElementById('dpPayAmount');
        if (inp) inp.value = cur === 'USD' ? ctx.remainingUsd : ctx.remainingUzs;
    },

    fillFullPay() {
        this.onPayCurrencyChange();
    },

    submitPayDebt(e) {
        if (e) e.preventDefault();
        const ctx = this._payContext;
        if (!ctx) return;
        const cur = document.getElementById('dpPayCurrency')?.value || 'UZS';
        const amount = Number(document.getElementById('dpPayAmount')?.value) || 0;
        const note = (document.getElementById('dpPayNote')?.value || '').trim();

        if (amount <= 0) {
            Utils.showToast("To'lov summasini to'g'ri kiriting!", "warning");
            return;
        }

        const res = Store.payDebtTarget({
            customerId: ctx.customerId,
            targetUids: ctx.targetUids,
            payAmount: amount,
            payCurrency: cur,
            note
        });

        if (res) {
            Utils.closeModal('debtActionModal');
            Utils.showToast(`To'lov qabul qilindi: ${Utils.formatDual(res.paidUzs, res.paidUsd)}`, "success");
            this.render();
            if (window.SalesModule) SalesModule.render();
            if (window.CustomersModule) CustomersModule.render();
            if (window.App) App.updateCounters();
        }
    },

    openBatchCloseModal() {
        const openDebtors = this.groupByDebtor(
            Store.getUnifiedDebtEntries().filter(e => !e.isPaid && e.remainingUzs > 0)
        ).sort((a, b) => b.remainingUzs - a.remainingUzs);

        if (!openDebtors.length) {
            Utils.showToast("Yopish uchun ochiq qarzlar mavjud emas!", "info");
            return;
        }

        const body = `
            <div style="margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: 700;">
                    <input type="checkbox" id="batchSelectAll" onchange="DebtsModule.toggleBatchSelectAll(this.checked)" style="width: 18px; height: 18px;">
                    Barchasini tanlash (${openDebtors.length} nafar)
                </label>
                <div id="batchSelectedSummary" style="font-weight: 700; color: var(--success);">Tanlangan: 0 so'm</div>
            </div>
            <div class="batch-debt-list" style="display: flex; flex-direction: column; gap: 8px; max-height: 360px; overflow-y: auto;">
                ${openDebtors.map(d => `
                    <label class="batch-debt-row">
                        <input type="checkbox" class="batch-debt-cb" data-uzs="${d.remainingUzs}" data-usd="${d.remainingUsd}" value="${Utils.escapeHtml(d.entries.map(e => e.uid).join(','))}" onchange="DebtsModule.updateBatchSummary()" style="width: 18px; height: 18px; flex-shrink: 0;">
                        <div style="flex: 1; min-width: 0;">
                            <div style="font-weight: 700; color: var(--text-main);">${Utils.escapeHtml(d.name)}</div>
                            <div style="font-size: 0.8125rem; color: var(--text-muted);">${d.openCount} ta qarz · ${Utils.escapeHtml(d.phone || '-')}</div>
                        </div>
                        <div style="text-align: right; font-weight: 800; color: var(--danger);">
                            ${Utils.formatDual(d.remainingUzs, d.remainingUsd, { html: true })}
                        </div>
                    </label>
                `).join('')}
            </div>
        `;
        const footer = `
            <button type="button" class="btn btn-secondary" onclick="Utils.closeModal('debtActionModal')">Bekor qilish</button>
            <button type="button" class="btn btn-success" onclick="DebtsModule.submitBatchClose()">Tanlanganlarni To'liq Yopish</button>
        `;
        this._ensureModal('debtActionModal', "Bir Nechta Qarzni Yopish", body, footer, 'modal-lg');
    },

    toggleBatchSelectAll(checked) {
        document.querySelectorAll('.batch-debt-cb').forEach(cb => { cb.checked = checked; });
        this.updateBatchSummary();
    },

    updateBatchSummary() {
        let sumUzs = 0;
        let sumUsd = 0;
        document.querySelectorAll('.batch-debt-cb:checked').forEach(cb => {
            sumUzs += Number(cb.dataset.uzs) || 0;
            sumUsd += Number(cb.dataset.usd) || 0;
        });
        const el = document.getElementById('batchSelectedSummary');
        if (el) el.textContent = `Tanlangan: ${Utils.formatDual(sumUzs, Math.round(sumUsd * 100) / 100)}`;
    },

    submitBatchClose() {
        const uids = [];
        document.querySelectorAll('.batch-debt-cb:checked').forEach(cb => {
            (cb.value || '').split(',').filter(Boolean).forEach(u => uids.push(u));
        });
        if (!uids.length) {
            Utils.showToast("Kamida bitta qarzdorni tanlang!", "warning");
            return;
        }
        const res = Store.payDebtTarget({
            targetUids: uids,
            payFullSelected: true,
            note: "Guruhlab qarz yopish"
        });
        if (res) {
            Utils.closeModal('debtActionModal');
            Utils.showToast(`${res.closedCount} ta qarz yopildi (${Utils.formatDual(res.paidUzs, res.paidUsd)})`, "success");
            this.render();
            if (window.SalesModule) SalesModule.render();
            if (window.CustomersModule) CustomersModule.render();
            if (window.App) App.updateCounters();
        }
    },

    openDebtorHistoryModal(debtorKey) {
        const settings = Store.getSettings();
        const allEntries = Store.getUnifiedDebtEntries();
        const debtor = this.groupByDebtor(allEntries).find(d => d.key === debtorKey);
        if (!debtor) return;

        const payments = (Store.getDebtPayments() || []).filter(p =>
            (debtor.customerId && p.customerId === debtor.customerId) ||
            (debtor.phone && p.customerPhone === debtor.phone)
        );

        const body = `
            <div class="profile-summary-banner" style="margin-bottom: 16px;">
                <div style="display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <div>
                        <div style="font-size: 1.1875rem; font-weight: 800; color: var(--text-main);">${Utils.escapeHtml(debtor.name)}</div>
                        <div style="font-size: 0.875rem; color: var(--text-muted);">${Utils.escapeHtml(debtor.phone || 'Telefon kiritilmagan')}</div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">Qoldiq Qarz</div>
                        <div style="font-size: 1.25rem; font-weight: 800; color: var(--danger);">${Utils.formatDual(debtor.remainingUzs, debtor.remainingUsd, { settings })}</div>
                    </div>
                </div>
            </div>

            <h4 style="margin-bottom: 10px; font-size: 0.9375rem;">Qarz Yozuvlari (${debtor.entries.length} ta):</h4>
            <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 18px;">
                ${debtor.entries.map(e => `
                    <div style="padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius); display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;">
                        <div>
                            <div style="font-weight: 700;">${Utils.escapeHtml(e.receiptNumber)} · ${Utils.formatDate(e.date)}</div>
                            <div style="font-size: 0.8125rem; color: var(--text-muted);">${Utils.escapeHtml(e.note || '')}</div>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-weight: 800; color: ${e.isPaid ? 'var(--success)' : 'var(--danger)'};">
                                ${e.isPaid ? "To'langan" : `Qoldiq: ${Utils.formatDual(e.remainingUzs, e.remainingUsd, { settings })}`}
                            </div>
                            <div style="font-size: 0.75rem; color: var(--text-muted);">Jami: ${Utils.formatDual(e.originalUzs, e.originalUsd, { settings })}</div>
                        </div>
                    </div>
                `).join('')}
            </div>

            <h4 style="margin-bottom: 10px; font-size: 0.9375rem;">To'lovlar Tarixi (${payments.length} ta):</h4>
            ${payments.length === 0 ? `<div style="color: var(--text-muted); font-size: 0.875rem;">Hali to'lov qilinmagan</div>` : `
                <div style="display: flex; flex-direction: column; gap: 8px;">
                    ${payments.map(p => `
                        <div style="padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius); display: flex; justify-content: space-between; align-items: center; gap: 10px;">
                            <div>
                                <div style="font-weight: 600;">${Utils.formatDateTime(p.date)}</div>
                                <div style="font-size: 0.8125rem; color: var(--text-muted);">${Utils.escapeHtml(p.note || "Qarz to'lovi")}</div>
                            </div>
                            <div style="font-weight: 800; color: var(--success);">+${Utils.formatDual(p.amount, p.amountUsd, { settings })}</div>
                        </div>
                    `).join('')}
                </div>
            `}
        `;
        const footer = `
            ${debtor.remainingUzs > 0 ? `<button type="button" class="btn btn-primary" onclick="DebtsModule.openPayDebtorModal('${Utils.escapeHtml(debtor.key)}')">Qarzni Yopish</button>` : ''}
            <button type="button" class="btn btn-secondary" onclick="Utils.closeModal('debtActionModal')">Yopish</button>
        `;
        this._ensureModal('debtActionModal', "Qarzdor Tarixi", body, footer, 'modal-lg');
    },

    openStatsModal() {
        const settings = Store.getSettings();
        const rate = Utils.getUsdRate(settings);
        const all = Store.getUnifiedDebtEntries();
        const open = all.filter(e => !e.isPaid && e.remainingUzs > 0);
        const bucket0_7 = open.filter(e => e.ageDays <= 7);
        const bucket8_30 = open.filter(e => e.ageDays > 7 && e.ageDays < 30);
        const bucket30Plus = open.filter(e => e.ageDays >= 30);

        const sumOf = (arr) => Utils.aggregateDual(arr, e => ({ currency: e.currency, uzs: e.remainingUzs, usd: e.remainingUsd }), rate);
        const b1 = sumOf(bucket0_7);
        const b2 = sumOf(bucket8_30);
        const b3 = sumOf(bucket30Plus);
        const tot = sumOf(open);

        const body = `
            <div class="stats-grid" style="margin-bottom: 16px;">
                <div class="stat-card stat-success">
                    <div class="stat-content">
                        <span class="stat-label">0 - 7 kunlik qarzlar (${bucket0_7.length} ta)</span>
                        <div class="stat-value">${Utils.formatDual(b1.totalUzs, b1.totalUsd, { html: true, settings })}</div>
                    </div>
                </div>
                <div class="stat-card stat-warning">
                    <div class="stat-content">
                        <span class="stat-label">8 - 29 kunlik qarzlar (${bucket8_30.length} ta)</span>
                        <div class="stat-value">${Utils.formatDual(b2.totalUzs, b2.totalUsd, { html: true, settings })}</div>
                    </div>
                </div>
                <div class="stat-card stat-danger">
                    <div class="stat-content">
                        <span class="stat-label">30+ kunlik eski qarzlar (${bucket30Plus.length} ta)</span>
                        <div class="stat-value">${Utils.formatDual(b3.totalUzs, b3.totalUsd, { html: true, settings })}</div>
                    </div>
                </div>
            </div>
            <div style="padding: 14px; border: 1px solid var(--border-color); border-radius: var(--radius); background: var(--surface-2);">
                <div style="font-weight: 700; margin-bottom: 6px;">Valyuta bo'yicha qoldiq qarz:</div>
                <div style="font-size: 0.9375rem;">So'mda yozilgan: <strong>${Utils.formatMoney(tot.nativeUzs)}</strong></div>
                <div style="font-size: 0.9375rem; margin-top: 4px;">Dollarda yozilgan: <strong>${Utils.formatUsd(tot.nativeUsd)}</strong></div>
                <div style="font-size: 1rem; margin-top: 8px; color: var(--primary); font-weight: 800;">Umumiy ekvivalent: ${Utils.formatDual(tot.totalUzs, tot.totalUsd, { settings })}</div>
            </div>
        `;
        const footer = `<button type="button" class="btn btn-secondary" onclick="Utils.closeModal('debtActionModal')">Yopish</button>`;
        this._ensureModal('debtActionModal', "Qarzlar Statistikasi", body, footer, 'modal-lg');
    }
};

window.DebtsModule = DebtsModule;
