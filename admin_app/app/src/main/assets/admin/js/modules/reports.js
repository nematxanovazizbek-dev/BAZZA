/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Tahlil va Hisobotlar Moduli (Aniq Kun, Oy, Yil, Oraliq sana tanlagich + Ikki Valyuta)
 */

const ReportsModule = {
    dateMode: 'month', // 'day' | 'month' | 'year' | 'range'
    selectedDay: Utils.getTodayDate(),
    selectedMonth: Utils.getTodayDate().slice(0, 7),
    selectedYear: String(new Date().getFullYear()),
    rangeStart: Utils.getTodayDate().slice(0, 7) + '-01',
    rangeEnd: Utils.getTodayDate(),
    trendChart: null,
    paymentChart: null,

    init() {
        this.render();
    },

    printReport() {
        document.body.classList.add('printing-report');
        const cleanup = () => {
            document.body.classList.remove('printing-report');
            window.removeEventListener('afterprint', cleanup);
        };
        window.addEventListener('afterprint', cleanup);
        window.print();
        setTimeout(cleanup, 1500);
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

    jumpToDate(dateStr) {
        const key = Utils.formatLocalDateKey(dateStr);
        if (!key) return;
        this.dateMode = 'month';
        this.selectedMonth = key.slice(0, 7);
        this.selectedDay = key;
        this.selectedYear = key.slice(0, 4);
        this.render();
    },

    getActivePeriodTitle() {
        const months = Utils.getMonthNamesUz();
        if (this.dateMode === 'day') return `Tanlangan kun: ${Utils.formatDate(this.selectedDay)}`;
        if (this.dateMode === 'month') {
            const [y, m] = (this.selectedMonth || '').split('-');
            const mName = months[Math.max(0, parseInt(m, 10) - 1)] || m;
            return `Tanlangan oy: ${mName} ${y}`;
        }
        if (this.dateMode === 'year') return `Tanlangan yil: ${this.selectedYear}-yil`;
        if (this.dateMode === 'range') {
            return `Tanlangan oraliq: ${this.rangeStart ? Utils.formatDate(this.rangeStart) : '...'} — ${this.rangeEnd ? Utils.formatDate(this.rangeEnd) : '...'}`;
        }
        return '';
    },

    render() {
        const container = document.getElementById('reportsView');
        if (!container) return;

        const data = this.calculateAnalytics();
        const settings = Store.getSettings();
        const rate = Utils.getUsdRate(settings);

        // Ombor qoldig'i qiymati (So'm va Dollarda)
        const products = Store.getProducts();
        const totalProductTypes = products.length;
        const totalStockUnits = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
        const inventoryAgg = Utils.aggregateDual(products, p => {
            const prices = Store.getProductPrices(p, rate);
            const st = Math.max(0, Math.round(Number(p.stock) || 0));
            return {
                currency: prices.currency,
                uzs: Math.round(Utils.calcLineAmount(p, st, prices.sellUzs)),
                usd: Math.round(Utils.calcLineAmount(p, st, prices.sellUsd) * 100) / 100
            };
        }, rate);

        // Agar joriy tanlangan davrda savdo bo'lmasa, eng oxirgi savdo sanasini ko'rsatish
        const allSales = Store.getSales().filter(s => s && s.status !== 'refunded');
        const latestSaleDate = allSales.length > 0 ? allSales[0].date : null;
        const showHint = data.filteredSales.length === 0 && data.filteredExpenses.length === 0 && latestSaleDate;

        container.innerHTML = `
            <!-- MAXSUS KUN / OY / YIL / ORALIQ SANA TANLAGICH -->
            <div class="journal-top-bar">
                <div class="journal-search-row">
                    <div class="report-brand-head">
                        <img src="${settings.logo || './icons/logo-shaffof.png?v=2.3.0'}" alt="BAZZAR" class="report-brand-logo">
                        <div>
                            <div class="report-brand-title">BAZZAR — Moliyaviy Hisobot</div>
                            <div style="font-size: 0.875rem; font-weight: 700; color: var(--text-main);">${this.getActivePeriodTitle()}</div>
                            <div style="font-size: 0.78125rem; color: var(--text-muted);">Barcha ko'rsatkichlar tanlangan sana bo'yicha avtomatik yangilanadi</div>
                        </div>
                    </div>
                    <button type="button" class="btn btn-outline btn-sm" onclick="ReportsModule.printReport()" title="Hisobotni chop etish">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                        Chop Etish
                    </button>
                </div>

                ${Utils.renderPeriodToolbar(this.getPeriodState(), {
                    onMode: 'ReportsModule.setDateMode',
                    onDay: 'ReportsModule.onDayChange',
                    onMonthPart: 'ReportsModule.onMonthPartChange',
                    onYear: 'ReportsModule.onYearChange',
                    onRange: 'ReportsModule.onRangeChange',
                    step: 'ReportsModule.stepPeriod'
                }, { allowAll: false, allowRange: true })}

                ${showHint ? `
                    <div class="period-empty-hint">
                        <span>Ushbu davrda savdo va xarajat topilmadi. Oxirgi savdo: <strong>${Utils.formatDate(latestSaleDate)}</strong></span>
                        <button type="button" class="btn btn-sm btn-outline-primary" onclick="ReportsModule.jumpToDate('${latestSaleDate}')">O'sha oyga o'tish</button>
                    </div>
                ` : ''}
            </div>

            <!-- MOLIYAVIY KPI KARTALAR (SO'M VA DOLLARDA + ALOHIDA/UMUMIY) -->
            <div class="stats-grid">
                ${Utils.renderInventoryValueCard(inventoryAgg.totalUzs, totalProductTypes, totalStockUnits, settings.currency, inventoryAgg.totalUsd)}

                <div class="stat-card stat-primary">
                    <div class="stat-content">
                        <span class="stat-label">Jami Savdo Tushumi</span>
                        <div class="stat-value">${Utils.formatDual(data.revenueAgg.totalUzs, data.revenueAgg.totalUsd, { html: true, settings })}</div>
                        <span class="stat-subtext">
                            ${data.filteredSales.length} ta savdo cheki
                            ${data.revenueAgg.hasSplit ? `<br>${Utils.renderSplitSubtext(data.revenueAgg)}` : ''}
                        </span>
                    </div>
                    <div class="stat-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                    </div>
                </div>

                <div class="stat-card stat-purple">
                    <div class="stat-content">
                        <span class="stat-label">Mahsulotlar Tannarxi</span>
                        <div class="stat-value">${Utils.formatDual(data.cogsAgg.totalUzs, data.cogsAgg.totalUsd, { html: true, settings })}</div>
                        <span class="stat-subtext">Sotilgan tovarlar tannarxi</span>
                    </div>
                    <div class="stat-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                    </div>
                </div>

                <div class="stat-card stat-danger">
                    <div class="stat-content">
                        <span class="stat-label">Umumiy Biznes Xarajatlari</span>
                        <div class="stat-value">${Utils.formatDual(data.expenseAgg.totalUzs, data.expenseAgg.totalUsd, { html: true, settings })}</div>
                        <span class="stat-subtext">
                            ${data.filteredExpenses.length} ta chiqim yozuvi
                            ${data.expenseAgg.hasSplit ? `<br>${Utils.renderSplitSubtext(data.expenseAgg)}` : ''}
                        </span>
                    </div>
                    <div class="stat-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                    </div>
                </div>

                <div class="stat-card ${data.netProfitUzs >= 0 ? 'stat-success' : 'stat-danger'}">
                    <div class="stat-content">
                        <span class="stat-label">SOF FOYDA (Net Profit)</span>
                        <div class="stat-value" style="color: ${data.netProfitUzs >= 0 ? 'var(--success)' : 'var(--danger)'};">
                            ${Utils.formatDual(data.netProfitUzs, data.netProfitUsd, { html: true, settings })}
                        </div>
                        <span class="stat-subtext ${data.netProfitUzs >= 0 ? 'text-success' : 'text-danger'}">
                            Yalpi foyda (${Utils.formatMoney(data.grossProfitAgg.totalUzs)}) - Xarajatlar
                        </span>
                    </div>
                    <div class="stat-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                    </div>
                </div>
            </div>

            <!-- GRAFIKLAR -->
            <div class="reports-charts-grid">
                <div class="card" style="margin-bottom: 0;">
                    <div class="card-header">
                        <div class="card-title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
                            Tushum, Foyda va Xarajat Solishtirmasi
                        </div>
                    </div>
                    <div class="card-body">
                        <div style="position: relative; height: 260px; width: 100%;">
                            <canvas id="reportsTrendChart"></canvas>
                        </div>
                    </div>
                </div>

                <div class="card" style="margin-bottom: 0;">
                    <div class="card-header">
                        <div class="card-title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/></svg>
                            To'lov Usullari Taqsimoti
                        </div>
                    </div>
                    <div class="card-body" style="display: flex; align-items: center; justify-content: center;">
                        <div style="position: relative; height: 220px; width: 100%;">
                            <canvas id="reportsPaymentChart"></canvas>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TOP MAHSULOTLAR VA TOP MIJOZLAR -->
            <div class="reports-split-grid">
                <div class="card">
                    <div class="card-header">
                        <div class="card-title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                            Eng Ko'p Sotilgan Mahsulotlar (TOP)
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Mahsulot</th>
                                    <th>Sotilgan Soni</th>
                                    <th>Jami Tushum</th>
                                    <th>Foyda</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${data.productStats.topSold.length === 0 ? `
                                    <tr><td colspan="4" style="text-align: center; color: var(--text-muted); padding: 24px;">Savdolar topilmadi</td></tr>
                                ` : data.productStats.topSold.map(p => `
                                    <tr>
                                        <td data-label="Mahsulot">
                                            <strong style="color: var(--text-main);">${Utils.escapeHtml(p.name)}</strong><br>
                                            <small style="color: var(--text-muted);">${Utils.escapeHtml(p.category || 'Kategoriyasiz')}</small>
                                        </td>
                                        <td data-label="Sotilgan Soni">
                                            <span class="badge badge-info">${p.quantity} ${Utils.escapeHtml(p.unit)}</span>
                                        </td>
                                        <td data-label="Jami Tushum">${Utils.formatDual(p.revenue, Utils.toUsd(p.revenue, rate), { html: true, settings })}</td>
                                        <td data-label="Foyda" style="color: var(--success); font-weight: 700;">${Utils.formatDual(p.profit, Utils.toUsd(p.profit, rate), { html: true, settings })}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div class="card-title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                            Eng Ko'p Xarid Qilgan Mijozlar
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table class="table">
                            <thead>
                                <tr>
                                    <th>Mijoz</th>
                                    <th>Cheklar</th>
                                    <th>Xarid Summasi</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${data.customerStats.length === 0 ? `
                                    <tr><td colspan="3" style="text-align: center; color: var(--text-muted); padding: 24px;">Ma'lumot yo'q</td></tr>
                                ` : data.customerStats.slice(0, 7).map(c => `
                                    <tr>
                                        <td data-label="Mijoz">
                                            <strong style="color: var(--text-main);">${Utils.escapeHtml(c.name)}</strong><br>
                                            <small style="color: var(--text-muted);">${c.phone ? Utils.formatPhone(c.phone) : '-'}</small>
                                        </td>
                                        <td data-label="Cheklar"><span class="badge badge-gray">${c.ordersCount} ta</span></td>
                                        <td data-label="Xarid Summasi"><strong style="color: var(--primary);">${Utils.formatDual(c.totalSpent, Utils.toUsd(c.totalSpent, rate), { html: true, settings })}</strong></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;

        this.renderCharts(data.revenueAgg.totalUzs, data.grossProfitAgg.totalUzs, data.expenseAgg.totalUzs, data.filteredSales, rate, settings);
    },

    calculateAnalytics() {
        const settings = Store.getSettings();
        const rate = Utils.getUsdRate(settings);
        const state = this.getPeriodState();

        const sales = Store.getSales().filter(s => s && s.status !== 'refunded');
        const expenses = Store.getExpenses() || [];

        const filteredSales = sales.filter(s => Utils.matchesDateFilter(s.date, state));
        const filteredExpenses = expenses.filter(e => Utils.matchesDateFilter(e.date, state));

        const revenueAgg = Utils.aggregateDual(filteredSales, s => {
            const netUzs = Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.returnedTotal) || 0));
            const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
            return { currency: s.saleCurrency || 'UZS', uzs: netUzs, usd: Math.round((netUzs / sRate) * 100) / 100 };
        }, rate);

        const cogsAgg = Utils.aggregateDual(filteredSales, s => {
            const costUzs = Number(s.totalCost) || 0;
            const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
            return { currency: s.saleCurrency || 'UZS', uzs: costUzs, usd: s.totalCostUsd ?? Math.round((costUzs / sRate) * 100) / 100 };
        }, rate);

        const grossProfitAgg = Utils.aggregateDual(filteredSales, s => {
            const profUzs = Number(s.profit) || 0;
            const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
            return { currency: s.saleCurrency || 'UZS', uzs: profUzs, usd: s.profitUsd ?? Math.round((profUzs / sRate) * 100) / 100 };
        }, rate);

        const expenseAgg = Utils.aggregateDual(filteredExpenses, e => ({
            currency: e.currency || 'UZS',
            uzs: Number(e.amount) || 0,
            usd: e.amountUsd
        }), rate);

        const netProfitUzs = grossProfitAgg.totalUzs - expenseAgg.totalUzs;
        const netProfitUsd = Math.round((grossProfitAgg.totalUsd - expenseAgg.totalUsd) * 100) / 100;

        // Mahsulotlar TOP
        const prodMap = {};
        filteredSales.forEach(sale => {
            (sale.items || []).forEach(item => {
                if (!prodMap[item.productId]) {
                    const liveProd = Store.getProductById(item.productId);
                    const resolvedCat = liveProd ? (liveProd.category || '') : (item.category || '');
                    prodMap[item.productId] = {
                        id: item.productId,
                        name: liveProd ? (liveProd.name || item.productName) : item.productName,
                        category: resolvedCat,
                        unit: item.unit || 'dona',
                        quantity: 0,
                        revenue: 0,
                        profit: 0
                    };
                }
                const qty = Math.max(0, (Number(item.quantity) || 0) - (Number(item.returnedQuantity) || 0));
                const rev = Math.round((Number(item.sellPrice) || 0) * qty);
                const cost = Math.round((Number(item.buyPrice) || 0) * qty);
                prodMap[item.productId].quantity += qty;
                prodMap[item.productId].revenue += rev;
                prodMap[item.productId].profit += (rev - cost);
            });
        });
        const topSold = Object.values(prodMap).filter(p => p.quantity > 0).sort((a, b) => b.quantity - a.quantity).slice(0, 7);

        // Davr bo'yicha mijozlar reytingi (filteredSales dan hisoblash)
        const custAgg = new Map();
        filteredSales.forEach(s => {
            const key = s.customerId || s.customerPhone || s.customerName || 'Chakana';
            if (!custAgg.has(key)) {
                custAgg.set(key, {
                    name: s.customerName || 'Chakana xaridor',
                    phone: s.customerPhone || '',
                    ordersCount: 0,
                    totalSpent: 0
                });
            }
            const c = custAgg.get(key);
            c.ordersCount += 1;
            c.totalSpent += Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.returnedTotal) || 0));
        });
        const customerStats = Array.from(custAgg.values()).sort((a, b) => b.totalSpent - a.totalSpent);

        return {
            filteredSales,
            filteredExpenses,
            revenueAgg,
            cogsAgg,
            grossProfitAgg,
            expenseAgg,
            netProfitUzs,
            netProfitUsd,
            productStats: { topSold },
            customerStats
        };
    },

    renderCharts(grossRevenue, grossProfit, totalExpenses, sales, rate, settings) {
        if (typeof Chart === 'undefined') return;

        const isDark = window.Theme && window.Theme.isDark();
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0';
        const textColor = isDark ? '#cbd5e1' : '#64748b';
        const isUsdOnly = Utils.getCurrencyMode(settings) === 'usd';
        const conv = (uzs) => isUsdOnly ? Utils.toUsd(uzs, rate) : uzs;
        const fmtTick = (v) => isUsdOnly
            ? `$${v >= 1000 ? (v / 1000).toFixed(1) + 'k' : v}`
            : (v >= 1000000 ? (v / 1000000) + ' mln' : (v >= 1000 ? (v / 1000) + ' ming' : v));

        const trendCanvas = document.getElementById('reportsTrendChart');
        if (trendCanvas) {
            if (this.trendChart) this.trendChart.destroy();
            const ctx = trendCanvas.getContext('2d');
            this.trendChart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: [
                        ['Jami Savdo', 'Tushumi'],
                        ['Yalpi Foyda', '(Tovar)'],
                        ['Biznes', 'Xarajatlari'],
                        ['Sof', 'Foyda']
                    ],
                    datasets: [{
                        label: isUsdOnly ? 'Summa ($)' : "Summa (so'm)",
                        data: [conv(grossRevenue), conv(grossProfit), conv(totalExpenses), conv(Math.max(0, grossProfit - totalExpenses))],
                        backgroundColor: [
                            'rgba(37, 99, 235, 0.85)',
                            'rgba(124, 58, 237, 0.85)',
                            'rgba(220, 38, 38, 0.85)',
                            'rgba(5, 150, 105, 0.85)'
                        ],
                        borderRadius: 8,
                        barPercentage: 0.55
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: (c) => isUsdOnly
                                    ? Utils.formatUsd(c.parsed.y)
                                    : Utils.formatDual(c.parsed.y, Utils.toUsd(c.parsed.y, rate), { settings })
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            grid: { color: gridColor },
                            ticks: { color: textColor, callback: fmtTick, font: { size: Math.round(12 * ((window.Theme && Theme.getTextScale ? Theme.getTextScale() : 100) / 100)) } }
                        },
                        x: {
                            grid: { display: false },
                            ticks: { color: textColor, font: { size: Math.round(12 * ((window.Theme && Theme.getTextScale ? Theme.getTextScale() : 100) / 100)) } }
                        }
                    }
                }
            });
        }

        const paymentCounts = {
            'Naqd pul': 0,
            'Plastik karta': 0,
            'Aralash': 0,
            'Nasiya': 0,
            "Bank o'tkazmasi": 0
        };
        sales.forEach(s => {
            const val = conv(Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.returnedTotal) || 0)));
            if (s.paymentMethod === 'cash') paymentCounts['Naqd pul'] += val;
            else if (s.paymentMethod === 'card') paymentCounts['Plastik karta'] += val;
            else if (s.paymentMethod === 'mixed') paymentCounts['Aralash'] += val;
            else if (s.paymentMethod === 'debt') paymentCounts['Nasiya'] += val;
            else if (s.paymentMethod === 'transfer') paymentCounts["Bank o'tkazmasi"] += val;
        });

        const paymentCanvas = document.getElementById('reportsPaymentChart');
        if (paymentCanvas) {
            if (this.paymentChart) this.paymentChart.destroy();
            const ctxPay = paymentCanvas.getContext('2d');
            this.paymentChart = new Chart(ctxPay, {
                type: 'pie',
                data: {
                    labels: Object.keys(paymentCounts),
                    datasets: [{
                        data: Object.values(paymentCounts),
                        backgroundColor: ['#059669', '#0284c7', '#7c3aed', '#d97706', '#64748b'],
                        borderColor: isDark ? '#1e293b' : '#ffffff',
                        borderWidth: 2
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: Math.round(12 * ((window.Theme && Theme.getTextScale ? Theme.getTextScale() : 100) / 100)) }, color: textColor } },
                        tooltip: {
                            callbacks: {
                                label: (c) => `${c.label}: ${isUsdOnly ? Utils.formatUsd(c.parsed) : Utils.formatMoney(c.parsed)}`
                            }
                        }
                    }
                }
            });
        }
    }
};

window.ReportsModule = ReportsModule;
