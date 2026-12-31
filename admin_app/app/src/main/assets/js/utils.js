/**
 * BOZOR - Dekorativ va PVX Panellar Boshqaruv Tizimi
 * Utils / Yordamchi Funksiyalar
 */

const Utils = {
    getSettingsSafe() {
        try {
            if (window.Store && typeof window.Store.getSettings === 'function') {
                return window.Store.getSettings() || {};
            }
        } catch (e) {}
        return { currency: "so'm", currencyMode: 'both', usdRate: 12850 };
    },

    getUsdRate(settings = null) {
        const s = settings || this.getSettingsSafe();
        const rate = Number(s.usdRate);
        return Number.isFinite(rate) && rate > 0 ? rate : 12850;
    },

    getCurrencyMode(settings = null) {
        const s = settings || this.getSettingsSafe();
        const mode = s.currencyMode;
        return ['uzs', 'usd', 'both'].includes(mode) ? mode : 'both';
    },

    toUsd(uzsAmount, rate = null) {
        const r = Number(rate) > 0 ? Number(rate) : this.getUsdRate();
        return Math.round(((Number(uzsAmount) || 0) / r) * 100) / 100;
    },

    toUzs(usdAmount, rate = null) {
        const r = Number(rate) > 0 ? Number(rate) : this.getUsdRate();
        return Math.round((Number(usdAmount) || 0) * r);
    },

    // Pul miqdorini formatlash (masalan: 1 250 000 so'm)
    formatMoney(amount, currency = "so'm") {
        if (amount === undefined || amount === null || isNaN(amount)) {
            return `0 ${currency}`;
        }
        const num = Math.round(Number(amount));
        const formatted = num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
        return currency ? `${formatted} ${currency}` : formatted;
    },

    // AQSh dollarini chiroyli formatlash (masalan: $1 250 yoki $95.50)
    formatUsd(amount) {
        if (amount === undefined || amount === null || isNaN(amount)) {
            return "$0";
        }
        const num = Number(amount);
        const sign = num < 0 ? '-' : '';
        const abs = Math.abs(num);
        const hasFraction = Math.abs(abs - Math.round(abs)) >= 0.005;
        const fixed = hasFraction ? abs.toFixed(2) : String(Math.round(abs));
        const parts = fixed.split('.');
        parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
        return `${sign}$${parts.join('.')}`;
    },

    // Ikki valyuta ko'rinishi (So'm + $ / faqat So'm / faqat $)
    formatDual(uzsAmount, explicitUsd = null, opts = {}) {
        const settings = opts.settings || this.getSettingsSafe();
        const rate = opts.rate || this.getUsdRate(settings);
        const mode = opts.forceMode || this.getCurrencyMode(settings);
        const uzs = Math.round(Number(uzsAmount) || 0);
        const usd = (explicitUsd !== null && explicitUsd !== undefined && !isNaN(explicitUsd))
            ? Number(explicitUsd)
            : this.toUsd(uzs, rate);

        const uzsStr = this.formatMoney(uzs, settings.currency || "so'm");
        const usdStr = this.formatUsd(usd);

        if (mode === 'uzs') {
            return opts.html ? `<span class="money-uzs">${uzsStr}</span>` : uzsStr;
        }
        if (mode === 'usd') {
            return opts.html ? `<span class="money-uzs">${usdStr}</span>` : usdStr;
        }
        if (opts.html) {
            if (opts.inline) {
                return `<span class="money-uzs">${uzsStr}</span> <span class="money-usd-inline">${usdStr}</span>`;
            }
            return `<span class="money-dual-stack"><span class="money-uzs">${uzsStr}</span><span class="money-usd">${usdStr}</span></span>`;
        }
        return `${uzsStr} (${usdStr})`;
    },

    // So'm va Dollardagi yozuvlarni alohida va umumiy jamlash
    aggregateDual(items, extractorFn, rate = null) {
        const r = Number(rate) > 0 ? Number(rate) : this.getUsdRate();
        let nativeUzs = 0;
        let nativeUsd = 0;
        let totalUzs = 0;
        let totalUsd = 0;

        (items || []).forEach(item => {
            const val = extractorFn(item, r);
            if (!val) return;
            const cur = (val.currency || 'UZS').toUpperCase();
            const uzs = Number(val.uzs) || 0;
            const usd = (val.usd !== undefined && val.usd !== null && !isNaN(val.usd)) ? Number(val.usd) : this.toUsd(uzs, r);
            if (cur === 'USD') {
                nativeUsd += usd;
            } else if (cur === 'MIXED') {
                nativeUzs += Number(val.partUzs) || 0;
                nativeUsd += Number(val.partUsd) || 0;
            } else {
                nativeUzs += uzs;
            }
            totalUzs += uzs;
            totalUsd += usd;
        });

        nativeUzs = Math.round(nativeUzs);
        nativeUsd = Math.round(nativeUsd * 100) / 100;
        totalUzs = Math.round(totalUzs);
        totalUsd = Math.round(totalUsd * 100) / 100;

        return {
            nativeUzs,
            nativeUsd,
            totalUzs,
            totalUsd,
            hasSplit: nativeUzs > 0 && nativeUsd > 0
        };
    },

    renderSplitSubtext(agg, prefix = '') {
        if (!agg) return '';
        if (agg.hasSplit) {
            return `${prefix}So'mda: ${this.formatMoney(agg.nativeUzs)} · $: ${this.formatUsd(agg.nativeUsd)}`;
        }
        return '';
    },

    // Qayta ishlatiladigan Sana / Oy / Yil / Oraliq filtri tekshiruvchisi
    matchesDateFilter(dateInput, state) {
        if (!state || state.dateMode === 'all') return true;
        const key = this.formatLocalDateKey(dateInput);
        if (!key) return false;

        if (state.dateMode === 'day') {
            return state.selectedDay ? key === state.selectedDay : true;
        }
        if (state.dateMode === 'month') {
            return state.selectedMonth ? key.startsWith(state.selectedMonth) : true;
        }
        if (state.dateMode === 'year') {
            return state.selectedYear ? key.startsWith(String(state.selectedYear)) : true;
        }
        if (state.dateMode === 'range') {
            if (state.rangeStart && key < state.rangeStart) return false;
            if (state.rangeEnd && key > state.rangeEnd) return false;
            return true;
        }
        return true;
    },

    getMonthNamesUz() {
        return [
            'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
            'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'
        ];
    },

    formatReadableDateGroup(dateKey) {
        if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey || '-';
        const today = this.getTodayDate();
        const yDate = new Date();
        yDate.setDate(yDate.getDate() - 1);
        const yesterday = this.formatLocalDateKey(yDate);

        const [y, m, d] = dateKey.split('-');
        const monthName = this.getMonthNamesUz()[Math.max(0, parseInt(m, 10) - 1)] || m;
        const pretty = `${parseInt(d, 10)} ${monthName} ${y}`;

        if (dateKey === today) return `Bugun · ${pretty}`;
        if (dateKey === yesterday) return `Kecha · ${pretty}`;
        return pretty;
    },

    // Umumiy Kalendar Filtrlash UI komponenti (Kun / Oy / Yil / Oraliq)
    renderPeriodToolbar(state, handlers, opts = {}) {
        const allowAll = opts.allowAll !== false;
        const allowRange = opts.allowRange !== false;
        const years = [];
        const curYear = new Date().getFullYear();
        for (let y = curYear + 2; y >= 2022; y--) years.push(y);

        const [selYear, selMonth] = (state.selectedMonth || this.getTodayDate().slice(0, 7)).split('-');
        const months = this.getMonthNamesUz();

        let pickerControl = '';
        if (state.dateMode === 'day') {
            pickerControl = `
                <div class="period-input-group">
                    <button type="button" class="btn btn-sm btn-outline period-step-btn" onclick="${handlers.step}(-1)" title="Oldingi kun">&#8249;</button>
                    <input type="date" class="form-control period-date-input" value="${state.selectedDay || this.getTodayDate()}" onchange="${handlers.onDay}(this.value)">
                    <button type="button" class="btn btn-sm btn-outline period-step-btn" onclick="${handlers.step}(1)" title="Keyingi kun">&#8250;</button>
                </div>
            `;
        } else if (state.dateMode === 'month') {
            pickerControl = `
                <div class="period-input-group">
                    <button type="button" class="btn btn-sm btn-outline period-step-btn" onclick="${handlers.step}(-1)" title="Oldingi oy">&#8249;</button>
                    <select class="form-select period-select" onchange="${handlers.onMonthPart}('month', this.value)">
                        ${months.map((name, idx) => {
                            const val = String(idx + 1).padStart(2, '0');
                            return `<option value="${val}" ${val === selMonth ? 'selected' : ''}>${name}</option>`;
                        }).join('')}
                    </select>
                    <select class="form-select period-select period-year-select" onchange="${handlers.onMonthPart}('year', this.value)">
                        ${years.map(y => `<option value="${y}" ${String(y) === selYear ? 'selected' : ''}>${y}</option>`).join('')}
                    </select>
                    <button type="button" class="btn btn-sm btn-outline period-step-btn" onclick="${handlers.step}(1)" title="Keyingi oy">&#8250;</button>
                </div>
            `;
        } else if (state.dateMode === 'year') {
            pickerControl = `
                <div class="period-input-group">
                    <button type="button" class="btn btn-sm btn-outline period-step-btn" onclick="${handlers.step}(-1)" title="Oldingi yil">&#8249;</button>
                    <select class="form-select period-select period-year-select" onchange="${handlers.onYear}(this.value)">
                        ${years.map(y => `<option value="${y}" ${String(y) === String(state.selectedYear) ? 'selected' : ''}>${y}-yil</option>`).join('')}
                    </select>
                    <button type="button" class="btn btn-sm btn-outline period-step-btn" onclick="${handlers.step}(1)" title="Keyingi yil">&#8250;</button>
                </div>
            `;
        } else if (state.dateMode === 'range') {
            pickerControl = `
                <div class="period-range-group">
                    <label class="period-range-item">
                        <span>Dan:</span>
                        <input type="date" class="form-control period-date-input" value="${state.rangeStart || ''}" onchange="${handlers.onRange}('start', this.value)">
                    </label>
                    <label class="period-range-item">
                        <span>Gacha:</span>
                        <input type="date" class="form-control period-date-input" value="${state.rangeEnd || ''}" onchange="${handlers.onRange}('end', this.value)">
                    </label>
                </div>
            `;
        }

        return `
            <div class="period-picker-bar">
                <div class="period-mode-pills">
                    ${allowAll ? `<button type="button" class="period-pill ${state.dateMode === 'all' ? 'active' : ''}" onclick="${handlers.onMode}('all')">Hammasi</button>` : ''}
                    <button type="button" class="period-pill ${state.dateMode === 'day' ? 'active' : ''}" onclick="${handlers.onMode}('day')">Kun</button>
                    <button type="button" class="period-pill ${state.dateMode === 'month' ? 'active' : ''}" onclick="${handlers.onMode}('month')">Oy</button>
                    <button type="button" class="period-pill ${state.dateMode === 'year' ? 'active' : ''}" onclick="${handlers.onMode}('year')">Yil</button>
                    ${allowRange ? `<button type="button" class="period-pill ${state.dateMode === 'range' ? 'active' : ''}" onclick="${handlers.onMode}('range')">Oraliq</button>` : ''}
                </div>
                ${pickerControl ? `<div class="period-controls-slot">${pickerControl}</div>` : ''}
            </div>
        `;
    },

    // Faqat raqamni probellar bilan formatlash (masalan: 1 250 000)
    formatNumber(num) {
        if (num === undefined || num === null || isNaN(num)) return "0";
        return Math.round(Number(num)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    },

    // Rasmni HTML5 Canvas yordamida siqish (Base64 data URL)
    compressImageFile(file, maxWidth = 1000, maxHeight = 1000, quality = 0.82) {
        return new Promise((resolve, reject) => {
            if (!file || !file.type.startsWith('image/')) {
                return reject(new Error("Tanlangan fayl rasm emas"));
            }

            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = (event) => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    let width = img.width;
                    let height = img.height;

                    if (width > maxWidth || height > maxHeight) {
                        if (width / height > maxWidth / maxHeight) {
                            height = Math.round((height * maxWidth) / width);
                            width = maxWidth;
                        } else {
                            width = Math.round((width * maxHeight) / height);
                            height = maxHeight;
                        }
                    }

                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;

                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);

                    // JPEG yoki WEBP formatida sifatli siqish
                    const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
                    const dataUrl = canvas.toDataURL(mimeType, quality);
                    resolve({
                        dataUrl,
                        name: file.name,
                        size: file.size,
                        width,
                        height
                    });
                };
                img.onerror = (err) => reject(err);
            };
            reader.onerror = (err) => reject(err);
        });
    },

    // Sanani formatlash (masalan: 22.08.2026)
    formatDate(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}.${month}.${year}`;
    },

    // Sana va vaqtni formatlash (masalan: 22.08.2026, 14:30)
    formatDateTime(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${day}.${month}.${year}, ${hours}:${minutes}`;
    },

    // Faqat soat va minutni formatlash (masalan: 14:30)
    formatTime(dateString) {
        if (!dateString) return "-";
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    },

    // Sana yoki ISO vaqtdan mahalliy YYYY-MM-DD kalitini olish (timezone siljishini oldini oladi)
    formatLocalDateKey(dateInput) {
        if (!dateInput) return '';
        if (typeof dateInput === 'string') {
            const trimmed = dateInput.trim();
            if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
            const parsed = new Date(trimmed);
            if (isNaN(parsed.getTime())) {
                return /^\d{4}-\d{2}-\d{2}/.test(trimmed) ? trimmed.slice(0, 10) : '';
            }
            const year = parsed.getFullYear();
            const month = String(parsed.getMonth() + 1).padStart(2, '0');
            const day = String(parsed.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        }
        const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
        if (isNaN(date.getTime())) return '';
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },

    // Bugungi sana (YYYY-MM-DD formatida input type="date" uchun)
    getTodayDate() {
        return this.formatLocalDateKey(new Date());
    },

    // HTML belgilarini xavfsiz ekranlash
    escapeHtml(str) {
        if (str === null || str === undefined) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    // Unikal identifikator generatsiyasi
    generateId(prefix = 'ID') {
        const random = Math.floor(1000 + Math.random() * 9000);
        const timestamp = Date.now().toString().slice(-4);
        return `${prefix}-${timestamp}${random}`;
    },

    // Matnni qidiruv uchun tozalash va bir xillashtirish
    normalizeSearch(str) {
        if (!str && str !== 0) return '';
        return String(str).toLowerCase().trim();
    },

    // Chek raqamini yagona ketma-ket formatda chiqarish (masalan: CH-001, CH-999, CH-1000, CH-10477)
    formatReceiptNumber(sequence) {
        if (!sequence && sequence !== 0) return 'CH-001';
        const num = Math.max(1, parseInt(sequence, 10) || 1);
        return num < 1000 ? `CH-${String(num).padStart(3, '0')}` : `CH-${num}`;
    },

    // Toast bildirishnoma ko'rsatish
    showToast(message, type = 'success', duration = 3500) {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type} animate-slide-in`;
        
        let iconSvg = '';
        if (type === 'success') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`;
        } else if (type === 'error') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
        } else if (type === 'warning') {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
        } else {
            iconSvg = `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
        }

        toast.innerHTML = `
            ${iconSvg}
            <div class="toast-message">${message}</div>
            <button class="toast-close" onclick="this.parentElement.remove()">&times;</button>
        `;

        container.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('toast-fade-out');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    },

    // Modal oynani ochish
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
            if (window.history && window.history.pushState) {
                window.history.pushState({ modalId: modalId, isModal: true }, '');
            }
            // Avtomatik birinchi inputga fokus berish
            const firstInput = modal.querySelector('input:not([type="hidden"]), select, textarea');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }
        }
    },

    // Modal oynani yopish
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    },

    // Barcha ochiq modallarni yopish
    closeAllModals() {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = '';
    },

    // Tasdiqlash dialogi (Custom Confirm Modal)
    confirmDialog({ title, message, confirmText = "Ha, bajarilsin", cancelText = "Bekor qilish", type = "danger", onConfirm }) {
        const modal = document.getElementById('confirmModal');
        if (!modal) return;

        document.getElementById('confirmModalTitle').textContent = title || "Tasdiqlash";
        document.getElementById('confirmModalMessage').innerHTML = message || "Bu amalni bajarishga ishonchingiz komilmi?";
        
        const confirmBtn = document.getElementById('confirmModalActionBtn');
        confirmBtn.textContent = confirmText;
        confirmBtn.className = `btn btn-${type}`;

        // Avvalgi event listenerlarni tozalash
        const newConfirmBtn = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirmBtn, confirmBtn);

        newConfirmBtn.addEventListener('click', () => {
            Utils.closeModal('confirmModal');
            if (typeof onConfirm === 'function') {
                onConfirm();
            }
        });

        Utils.openModal('confirmModal');
    },

    // JSON fayl sifatida yuklab olish (Eksport)
    exportToJsonFile(data, filename) {
        const jsonStr = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || `bozor_backup_${Utils.getTodayDate()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    },

    // Debounce yordamchisi (qidiruvda ortiqcha render qilmaslik uchun)
    debounce(func, wait = 250) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // Telefon raqamini chiroyli ko'rinishga keltirish (+998 90 123 45 67)
    formatPhone(phone) {
        if (!phone) return "-";
        const cleaned = ('' + phone).replace(/\D/g, '');
        if (cleaned.length === 9) {
            return `+998 (${cleaned.slice(0, 2)}) ${cleaned.slice(2, 5)}-${cleaned.slice(5, 7)}-${cleaned.slice(7, 9)}`;
        } else if (cleaned.length === 12 && cleaned.startsWith('998')) {
            return `+998 (${cleaned.slice(3, 5)}) ${cleaned.slice(5, 8)}-${cleaned.slice(8, 10)}-${cleaned.slice(10, 12)}`;
        }
        return phone;
    },

    // Ism bosh harflari (avatar uchun)
    getInitials(name) {
        const clean = String(name || 'M').trim();
        if (!clean) return 'M';
        const parts = clean.split(/\s+/).filter(Boolean);
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase();
        }
        return clean.slice(0, 2).toUpperCase();
    },

    // To'lov turi nomi va belgisi
    getPaymentMethodLabel(method) {
        switch (method) {
            case 'cash': return 'Naqd pul';
            case 'card': return 'Plastik karta';
            case 'transfer': return "Bank o'tkazmasi";
            case 'mixed': return 'Aralash';
            case 'debt': return 'Nasiya (Qarz)';
            default: return 'Boshqa';
        }
    },

    // To'lov turi nomini o'zbekcha chiroyli chiqarish (va nasiya holatini almashtirish imkoniyati)
    getPaymentMethodBadge(method, sale = null) {
        if (sale && sale.status === 'refunded') {
            return '<span class="badge badge-danger">Qaytarilgan</span>';
        }
        switch (method) {
            case 'cash':
                return '<span class="badge badge-success">Naqd pul</span>';
            case 'card':
                return '<span class="badge badge-info">Plastik karta</span>';
            case 'transfer':
                return '<span class="badge badge-primary">Bank o\'tkazmasi</span>';
            case 'mixed':
                return '<span class="badge badge-purple">Aralash</span>';
            case 'debt':
                if (sale && sale.isDebtPaid) {
                    return `<button type="button" class="badge badge-success debt-status-badge is-paid" onclick="event.stopPropagation(); SalesModule.toggleDebtPaid('${sale.id}')" title="Nasiya to'langan / berilgan. Holatni qaytarish uchun bosing">✓ To'landi (Berildi)</button>`;
                } else if (sale) {
                    return `<button type="button" class="badge badge-warning debt-status-badge is-unpaid" onclick="event.stopPropagation(); SalesModule.toggleDebtPaid('${sale.id}')" title="Nasiya savdo. Puli to'langan bo'lsa, 'To'landi' deb belgilash uchun bosing">Nasiya (Qarz) ✎</button>`;
                }
                return '<span class="badge badge-warning">Nasiya (Qarz)</span>';
            default:
                return '<span class="badge badge-secondary">Boshqa</span>';
        }
    },

    // Kategoriya uchun dinamik badge (foydalanuvchi kategoriyasi asosida)
    getCategoryBadge(category) {
        const clean = String(category || '').trim();
        if (!clean) {
            return '<span class="badge badge-gray">Kategoriyasiz</span>';
        }
        const color = (typeof window !== 'undefined' && window.Store && typeof Store.getCategoryColor === 'function')
            ? Store.getCategoryColor(clean)
            : '#64748b';
        return `<span class="badge badge-gray" style="display:inline-flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background-color:${this.escapeHtml(color)};display:inline-block;"></span>${this.escapeHtml(clean)}</span>`;
    },

    // ==========================================
    // YAGONA O'LCHAM (m²) VA SUMMA HISOB-KITOB TIZIMI
    // ==========================================
    parseDecimal(val) {
        if (val === null || val === undefined) return 0;
        const cleaned = String(val).trim().replace(/,/g, '.').replace(/\s+/g, '');
        if (!cleaned) return 0;
        const n = parseFloat(cleaned);
        return Number.isFinite(n) ? n : 0;
    },

    formatAreaNumber(num) {
        const n = Number(num);
        if (!Number.isFinite(n) || n <= 0) return '0';
        return String(Number(n.toFixed(4)));
    },

    // Formula: donaM2 = uzunlik (m) * kenglik (sm) / 100 (qalinlik hisobga kirmaydi)
    calcPieceM2(lengthM, widthCm) {
        const l = this.parseDecimal(lengthM);
        const w = this.parseDecimal(widthCm);
        if (l <= 0 || w <= 0) return 0;
        return Math.round(((l * w) / 100) * 1e6) / 1e6;
    },

    getProductPieceM2(product) {
        if (!product) return 0;
        const l = this.parseDecimal(product.lengthM);
        const w = this.parseDecimal(product.widthCm);
        if (l > 0 && w > 0) return this.calcPieceM2(l, w);
        const pm2 = Number(product.pieceM2);
        return Number.isFinite(pm2) && pm2 > 0 ? pm2 : 0;
    },

    calcTotalM2(dona, pieceM2) {
        const d = Math.max(0, Number(dona) || 0);
        const pm2 = Number(pieceM2) || 0;
        if (d <= 0 || pm2 <= 0) return 0;
        return Math.round((d * pm2) * 1e4) / 1e4;
    },

    isM2Priced(product) {
        if (!product) return false;
        const pu = String(product.priceUnit || product.unit || 'dona').trim().toLowerCase();
        return pu === 'm²' || pu === 'm2';
    },

    /**
     * BARCHA BO'LIMLAR UCHUN YAGONA SUMMA HISOBLASH FUNKSIYASI
     * - Narx dona uchun: dona * narx
     * - Narx m² uchun: dona * donaM2 * narx
     */
    calcLineAmount(product, qtyDona, unitPrice) {
        const dona = Math.max(0, Number(qtyDona) || 0);
        const price = Number(unitPrice) || 0;
        if (dona <= 0 || price <= 0) return 0;
        if (this.isM2Priced(product)) {
            const pieceM2 = this.getProductPieceM2(product);
            if (pieceM2 > 0) {
                return dona * pieceM2 * price;
            }
        }
        return dona * price;
    },

    calcDonaFromM2(targetM2, pieceM2) {
        const m2 = this.parseDecimal(targetM2);
        const pm2 = Number(pieceM2) || 0;
        if (m2 <= 0 || pm2 <= 0) {
            return { exactDona: 0, suggestedDona: 0, isExact: true, actualM2: 0 };
        }
        const exactDona = m2 / pm2;
        const nearest = Math.round(exactDona);
        const isExact = Math.abs(exactDona - nearest) < 1e-6;
        const suggestedDona = isExact ? Math.max(1, nearest) : Math.ceil(exactDona - 1e-9);
        const actualM2 = this.calcTotalM2(suggestedDona, pm2);
        return {
            exactDona: Math.round(exactDona * 100) / 100,
            suggestedDona,
            isExact,
            actualM2
        };
    },

    formatStockDual(product, customDona = null) {
        const dona = Math.max(0, Math.round(Number(customDona !== null ? customDona : (product && product.stock)) || 0));
        const pieceM2 = this.getProductPieceM2(product);
        if (pieceM2 > 0) {
            const totalM2 = this.calcTotalM2(dona, pieceM2);
            return `${this.formatNumber(dona)} dona · ${this.formatAreaNumber(totalM2)} m²`;
        }
        return `${this.formatNumber(dona)} dona`;
    },

    formatDimensionsLabel(lengthM, widthCm, thicknessCm) {
        const l = this.parseDecimal(lengthM);
        const w = this.parseDecimal(widthCm);
        const t = this.parseDecimal(thicknessCm);
        if (l <= 0 || w <= 0) return '';
        const base = `${this.formatAreaNumber(l)}×${this.formatAreaNumber(w)}`;
        return t > 0 ? `${base}, ${this.formatAreaNumber(t)}` : base;
    },

    extractCategoryWidthCm() {
        return null;
    },

    /**
     * Eski matndan uzunlik (m), kenglik (sm), qalinlik (sm) ni ajratish.
     * Aniq bo'lmasa null qaytaradi (taxmin qilmaydi!).
     */
    parseLegacySizeText(rawText) {
        const str = String(rawText || '').trim();
        if (!str || str === '-') return null;
        if (/\b(ml|l|litr|kg|g|gr|kartrij|paket|quti)\b/i.test(str)) return null;

        const normalized = str.replace(/,/g, '.');
        const nums = (normalized.match(/\d+(?:\.\d+)?/g) || []).map(Number).filter(n => Number.isFinite(n) && n > 0);
        if (nums.length < 2 || nums.length > 3) return null;

        // 1. Millimetr formati: "1220 x 2440 x 3 mm", "3000 x 250 x 8 mm"
        if (/\bmm\b/i.test(normalized)) {
            const a = nums[0];
            const b = nums[1];
            const c = nums[2] || 0;
            const lenMm = Math.max(a, b);
            const widMm = Math.min(a, b);
            return {
                lengthM: Math.round((lenMm / 1000) * 1e4) / 1e4,
                widthCm: Math.round((widMm / 10) * 1e4) / 1e4,
                thicknessCm: c > 0 ? Math.round((c / 10) * 1e4) / 1e4 : 0
            };
        }

        // 2. Santimetr formati: "280 x 60 x 2.1 sm" (lekin "3 m x 25 sm" emas)
        if (/\bsm\b/i.test(normalized) && !/\d\s*m\b/i.test(normalized)) {
            const a = nums[0];
            const b = nums[1];
            const c = nums[2] || 0;
            const lenCm = Math.max(a, b);
            const widCm = Math.min(a, b);
            if (lenCm >= 30) {
                return {
                    lengthM: Math.round((lenCm / 100) * 1e4) / 1e4,
                    widthCm: Math.round(widCm * 1e4) / 1e4,
                    thicknessCm: c > 0 ? Math.round(c * 1e4) / 1e4 : 0
                };
            }
        }

        // 3. Qisqa panel formati: "3×25 , 0.9", "4x25, 0.9", "3×40, 1", "3 m × 25 sm × 0.9 sm"
        const n1 = nums[0];
        const n2 = nums[1];
        const n3 = nums[2] || 0;
        if (n1 <= 15 && n2 >= 5 && n2 <= 300) {
            return {
                lengthM: Math.round(n1 * 1e4) / 1e4,
                widthCm: Math.round(n2 * 1e4) / 1e4,
                thicknessCm: n3 > 0 ? Math.round(n3 * 1e4) / 1e4 : 0
            };
        }

        return null;
    },

    // Ombordagi tovar qiymati kartasi (Ikki valyutali)
    renderInventoryValueCard(totalInventoryValue, totalProductTypes, totalStockUnits, currency = "so'm", totalInventoryUsd = null) {
        const dualHtml = this.formatDual(totalInventoryValue, totalInventoryUsd, { html: true });
        return `
            <div class="stat-card stat-purple">
                <div class="stat-content">
                    <span class="stat-label">Ombordagi Tovar Qiymati</span>
                    <div class="stat-value">${dualHtml}</div>
                    <span class="stat-subtext">
                        ${totalProductTypes} xil mahsulot (${Number(totalStockUnits).toLocaleString()} dona)
                    </span>
                </div>
                <div class="stat-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                </div>
            </div>
        `;
    }
};

window.Utils = Utils;

// ==========================================
// KUN / TUN REJIMI BOSHQARUVI (THEME MANAGER)
// ==========================================
const Theme = {
    init() {
        let mode = 'system';
        try {
            const savedSetting = (window.Store && typeof Store.getSettings === 'function')
                ? (Store.getSettings() || {})
                : {};
            if (['system', 'light', 'dark'].includes(savedSetting.themeMode)) {
                mode = savedSetting.themeMode;
            }
        } catch (e) {}
        this.applyTextScale(this.getTextScale());

        let theme = localStorage.getItem('bazzar_theme');
        if (theme !== 'dark' && theme !== 'light') {
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            theme = prefersDark ? 'dark' : 'light';
        }
        this.apply(theme);
    },

    getMode() {
        try {
            const saved = localStorage.getItem('bazzar_theme');
            if (saved === 'dark' || saved === 'light') return saved;
        } catch (e) {}
        return 'system';
    },

    setMode(mode) {
        const nextMode = ['system', 'light', 'dark'].includes(mode) ? mode : 'system';
        try {
            if (window.Store && typeof Store.updateSettings === 'function') {
                Store.updateSettings({ themeMode: nextMode });
            }
        } catch (e) {}

        if (nextMode === 'system') {
            try { localStorage.removeItem('bazzar_theme'); } catch (e) {}
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            this.apply(prefersDark ? 'dark' : 'light');
        } else {
            try { localStorage.setItem('bazzar_theme', nextMode); } catch (e) {}
            this.apply(nextMode);
        }

        if (window.ReportsModule && (window.ReportsModule.trendChart || window.ReportsModule.paymentChart)) {
            try { window.ReportsModule.render(); } catch(e) {}
        }
    },

    normalizeTextScale(scale) {
        const num = Number(scale);
        return (num === 90 || num === 100 || num === 110) ? num : 100;
    },

    getTextScale() {
        try {
            let raw = localStorage.getItem('bazzar_text_scale');
            if (!raw && window.AndroidBridge && window.AndroidBridge.getData) {
                raw = window.AndroidBridge.getData('bazzar_text_scale');
            }
            const num = Number(raw);
            if (num === 90 || num === 100 || num === 110) return num;
        } catch (e) {}
        try {
            const s = (window.Store && typeof Store.getSettings === 'function')
                ? (Store.getSettings() || {})
                : {};
            const sNum = Number(s.textScale);
            if (sNum === 90 || sNum === 100 || sNum === 110) return sNum;
        } catch (e) {}
        return 100;
    },

    setTextScale(scale) {
        const num = this.normalizeTextScale(scale);
        try {
            localStorage.setItem('bazzar_text_scale', String(num));
            if (window.AndroidBridge && window.AndroidBridge.saveData) {
                window.AndroidBridge.saveData('bazzar_text_scale', String(num));
            }
        } catch (e) {}
        try {
            if (window.Store && typeof Store.updateSettings === 'function') {
                Store.updateSettings({ textScale: num });
            }
        } catch (e) {}
        this.applyTextScale(num);
        return num;
    },

    applyTextScale(scale) {
        const num = this.normalizeTextScale(scale);
        try {
            document.documentElement.setAttribute('data-text-scale', String(num));
            document.documentElement.style.setProperty('--app-text-scale', String(num / 100));
            document.documentElement.style.fontSize = `${num}%`;
        } catch (e) {}
        if (window.ReportsModule && (window.ReportsModule.trendChart || window.ReportsModule.paymentChart)) {
            if (!window.App || window.App.currentView === 'reports') {
                try { window.ReportsModule.render(); } catch (e) {}
            }
        }
        return num;
    },

    apply(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const csValue = theme === 'dark' ? 'dark' : 'only light';
        try {
            document.documentElement.style.colorScheme = csValue;
            if (document.body) document.body.style.colorScheme = csValue;
        } catch(e) {}
        try {
            const csMeta = document.getElementById('colorSchemeMeta') || document.querySelector('meta[name="color-scheme"]');
            if (csMeta) csMeta.setAttribute('content', csValue);
            const scsMeta = document.getElementById('supportedColorSchemesMeta') || document.querySelector('meta[name="supported-color-schemes"]');
            if (scsMeta) scsMeta.setAttribute('content', csValue);
            const meta = document.querySelector('meta[name="theme-color"]');
            if (meta) {
                meta.setAttribute('content', theme === 'dark' ? '#1e293b' : '#ffffff');
            }
        } catch(e) {}
        this.updateIcon(theme);
    },

    toggle() {
        const current = document.documentElement.getAttribute('data-theme') || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        this.setMode(next);
    },

    isDark() {
        return document.documentElement.getAttribute('data-theme') === 'dark';
    },

    updateIcon(theme) {
        const icons = document.querySelectorAll('#themeToggleIcon, .theme-toggle-icon');
        if (!icons || icons.length === 0) return;
        const svgContent = theme === 'dark'
            ? `
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            `
            : `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>`;
        icons.forEach(ic => { ic.innerHTML = svgContent; });
    }
};

window.Theme = Theme;
