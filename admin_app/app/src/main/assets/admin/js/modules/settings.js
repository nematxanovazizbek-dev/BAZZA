/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Profil, Sozlamalar, Jamoa va Zaxira Moduli (v2.2.0)
 * - Mobil: "← Profil" va guruhlangan "← Sozlamalar"
 * - Desktop (>= 1024px): 2 ustunli zamonaviy Sozlamalar maketi
 * - Dollar kursi orqa fonda avtomatik yangilanadi (ortiqcha texnik bloklarsiz)
 */

const SettingsModule = {
    APP_VERSION: 'v2.3.7',
    activeDesktopSection: 'store',

    init() {
        this.render();
    },

    _icons: {
        store: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
        currency: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
        barcode: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 5v14M7 5v14M11 5v14M15 5v14M18 5v14M21 5v14"/></svg>`,
        eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
        shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
        printer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
        qr: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M17 17v4M20 20h1"/></svg>`,
        text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
        globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
        theme: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`,
        type: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`,
        users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
        backup: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
        settings: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
        help: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
        phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`,
        info: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
        logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
        journal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`
    },

    _getProfileMeta(settings) {
        const authOn = Boolean(window.Auth && Auth.isAuthenticated());
        const prof = (authOn && Auth.profile) || {};
        const store = (authOn && Auth.store) || {};
        const isOwner = authOn ? Auth.isOwner() : true;
        const storeName = store.name || settings.companyName || 'BAZZAR';
        const userName = prof.full_name || settings.sellerName || 'Boshqaruvchi';
        const email = prof.email || (authOn && Auth.user && Auth.user.email) || '';
        const phone = prof.phone || settings.phone || '';
        const address = settings.address || '';
        const roleLabel = isOwner ? 'Egasi' : 'Xodim';
        const initials = window.Utils ? Utils.getInitials(userName || storeName) : 'BZ';
        return { authOn, isOwner, storeName, userName, email, phone, address, roleLabel, initials };
    },

    _renderProfileCard(meta) {
        return `
            <div class="set-profile-card">
                <div class="set-profile-top">
                    <div class="set-avatar">${Utils.escapeHtml(meta.initials)}</div>
                    <div class="set-profile-info">
                        <div class="set-store-name">${Utils.escapeHtml(meta.storeName)}</div>
                        <div class="set-user-name">${Utils.escapeHtml(meta.userName)}</div>
                        ${meta.email ? `<div class="set-user-email">${Utils.escapeHtml(meta.email)}</div>` : ''}
                        <span class="set-role-badge">${Utils.escapeHtml(meta.roleLabel)}</span>
                    </div>
                    <button type="button" class="set-edit-pencil" onclick="SettingsModule.openStoreDetailsModal()" title="O'zgartirish" aria-label="O'zgartirish">
                        ✎
                    </button>
                </div>
                <div class="set-profile-meta">
                    ${meta.phone ? `<div>Tel: <strong>${Utils.escapeHtml(meta.phone)}</strong></div>` : ''}
                    ${meta.address ? `<div>Manzil: <strong>${Utils.escapeHtml(meta.address)}</strong></div>` : ''}
                </div>
            </div>
        `;
    },

    _switchHtml(key, checked) {
        return `
            <label class="bazzar-switch">
                <input type="checkbox" ${checked ? 'checked' : ''} onchange="SettingsModule.toggleSetting('${key}', this.checked)">
                <span class="bazzar-switch-slider"></span>
            </label>
        `;
    },

    _renderThemeSeg(themeMode) {
        return `
            <div class="set-seg-group">
                <button type="button" class="set-seg-btn ${themeMode === 'system' ? 'active' : ''}" onclick="SettingsModule.setThemeMode('system')">Tizimdagi</button>
                <button type="button" class="set-seg-btn ${themeMode === 'light' ? 'active' : ''}" onclick="SettingsModule.setThemeMode('light')">Yorug'</button>
                <button type="button" class="set-seg-btn ${themeMode === 'dark' ? 'active' : ''}" onclick="SettingsModule.setThemeMode('dark')">Tungi</button>
            </div>
        `;
    },

    _renderScaleSeg(scale) {
        const s = Number(scale) || 100;
        return `
            <div class="set-seg-group">
                <button type="button" class="set-seg-btn ${s === 90 ? 'active' : ''}" onclick="SettingsModule.setTextScale(90)">90%</button>
                <button type="button" class="set-seg-btn ${s === 100 ? 'active' : ''}" onclick="SettingsModule.setTextScale(100)">100%</button>
                <button type="button" class="set-seg-btn ${s === 110 ? 'active' : ''}" onclick="SettingsModule.setTextScale(110)">110%</button>
            </div>
        `;
    },

    _renderCurrencySeg(mode) {
        return `
            <div class="set-seg-group">
                <button type="button" class="set-seg-btn ${mode === 'uzs' ? 'active' : ''}" onclick="SettingsModule.onCurrencyModeChange('uzs')">So'm</button>
                <button type="button" class="set-seg-btn ${mode === 'usd' ? 'active' : ''}" onclick="SettingsModule.onCurrencyModeChange('usd')">Dollar ($)</button>
                <button type="button" class="set-seg-btn ${mode === 'both' ? 'active' : ''}" onclick="SettingsModule.onCurrencyModeChange('both')">Ikkalasi</button>
            </div>
        `;
    },

    _renderReceiptWidthSeg(width) {
        const w = String(width || '80');
        return `
            <div class="set-seg-group">
                <button type="button" class="set-seg-btn ${w === '58' ? 'active' : ''}" onclick="SettingsModule.setReceiptWidth('58')">58 mm</button>
                <button type="button" class="set-seg-btn ${w === '72' ? 'active' : ''}" onclick="SettingsModule.setReceiptWidth('72')">72 mm</button>
                <button type="button" class="set-seg-btn ${w === '80' ? 'active' : ''}" onclick="SettingsModule.setReceiptWidth('80')">80 mm</button>
            </div>
        `;
    },

    // ==========================================
    // MOBIL PROFIL SAHIFASI (← Profil)
    // ==========================================
    renderProfileView() {
        const container = document.getElementById('profileView');
        if (!container) return;
        const settings = Store.getSettings() || {};
        const meta = this._getProfileMeta(settings);

        container.innerHTML = `
            <div class="set-mobile-shell" style="display:flex;">
                <div class="set-back-bar">
                    <button type="button" class="set-back-btn" onclick="App.navigateTo('dashboard')">←</button>
                    <div class="set-back-title">Profil</div>
                </div>

                ${this._renderProfileCard(meta)}

                <div>
                    <div class="set-group-label">DO'KON</div>
                    <div class="set-group-card">
                        <button type="button" class="set-row is-clickable" onclick="App.navigateTo('settings')">
                            <div class="set-row-left">
                                <span class="set-ico tone-blue">${this._icons.settings}</span>
                                <div class="set-row-text">
                                    <div class="set-row-title">Sozlamalar</div>
                                    <div class="set-row-sub">Valyuta, mavzu, kassa va chek</div>
                                </div>
                            </div>
                            <span class="set-chevron">›</span>
                        </button>
                        ${meta.isOwner ? `
                            <button type="button" class="set-row is-clickable" onclick="SettingsModule.openTeamModal()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-purple">${this._icons.users}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Jamoa va ruxsatlar</div>
                                        <div class="set-row-sub">Xodim taklif qilish va huquqlar</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                        ` : ''}
                        <button type="button" class="set-row is-clickable" onclick="SettingsModule.openBackupModal()">
                            <div class="set-row-left">
                                <span class="set-ico tone-green">${this._icons.backup}</span>
                                <div class="set-row-text">
                                    <div class="set-row-title">Zaxira nusxa (Backup / Restore)</div>
                                    <div class="set-row-sub">JSON eksport va tiklash</div>
                                </div>
                            </div>
                            <span class="set-chevron">›</span>
                        </button>
                        <button type="button" class="set-row is-clickable" onclick="App.navigateTo('sales')">
                            <div class="set-row-left">
                                <span class="set-ico tone-cyan">${this._icons.journal}</span>
                                <div class="set-row-text">
                                    <div class="set-row-title">Jurnal / Savdolar tarixi</div>
                                    <div class="set-row-sub">Cheklar va harakatlar tarixi</div>
                                </div>
                            </div>
                            <span class="set-chevron">›</span>
                        </button>
                    </div>
                </div>

                <div>
                    <div class="set-group-label">QO'LLAB-QUVVATLASH</div>
                    <div class="set-group-card">
                        <button type="button" class="set-row is-clickable" onclick="Utils.openModal('productsHelpModal')">
                            <div class="set-row-left">
                                <span class="set-ico tone-amber">${this._icons.help}</span>
                                <div class="set-row-text">
                                    <div class="set-row-title">Yordam</div>
                                    <div class="set-row-sub">Qisqa qo'llanma va savollar</div>
                                </div>
                            </div>
                            <span class="set-chevron">›</span>
                        </button>
                        <button type="button" class="set-row is-clickable" onclick="SettingsModule.openSupportModal()">
                            <div class="set-row-left">
                                <span class="set-ico tone-slate">${this._icons.phone}</span>
                                <div class="set-row-text">
                                    <div class="set-row-title">Biz bilan bog'lanish</div>
                                    <div class="set-row-sub">Texnik yordam va aloqa</div>
                                </div>
                            </div>
                            <span class="set-chevron">›</span>
                        </button>
                    </div>
                </div>

                <button type="button" class="set-logout-btn" onclick="SettingsModule.handleLogout()">
                    ${this._icons.logout}
                    <span>Chiqish</span>
                </button>

                <div class="set-version-foot">BAZZAR ${this.APP_VERSION}</div>
            </div>
        `;
    },

    // ==========================================
    // SOZLAMALAR (MOBIL + DESKTOP 2-USTUN)
    // ==========================================
    async render() {
        const container = document.getElementById('settingsView');
        if (!container) return;

        try {
            const settings = (await Store.getSettings()) || {};
            const meta = this._getProfileMeta(settings);
            const curMode = settings.currencyMode || 'both';
            const themeMode = (window.Theme && typeof Theme.getMode === 'function')
                ? Theme.getMode()
                : (settings.themeMode || 'system');
            const textScale = (window.Theme && typeof Theme.getTextScale === 'function')
                ? Theme.getTextScale()
                : (Number(settings.textScale) || 100);
            const usdRate = Number(settings.usdRate) || 12850;
            const receiptWidth = String(settings.receiptWidth || '80');

            container.innerHTML = `
                <!-- 1. MOBIL SOZLAMALAR (< 1024px) -->
                <div class="set-mobile-shell">
                    <div class="set-back-bar">
                        <button type="button" class="set-back-btn" onclick="App.navigateTo('profile')">←</button>
                        <div class="set-back-title">Sozlamalar</div>
                    </div>

                    <div>
                        <div class="set-group-label">UMUMIY</div>
                        <div class="set-group-card">
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-blue">${this._icons.globe}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Interfeys tili</div>
                                        <div class="set-row-sub">Ilova asosiy tili</div>
                                    </div>
                                </div>
                                <span class="set-val-badge">O'zbekcha</span>
                            </div>
                            <div class="set-row is-stack-mobile">
                                <div class="set-row-left">
                                    <span class="set-ico tone-slate">${this._icons.theme}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Dizayn mavzusi</div>
                                        <div class="set-row-sub">Yorug', tungi yoki tizimga mos</div>
                                    </div>
                                </div>
                                ${this._renderThemeSeg(themeMode)}
                            </div>
                            <div class="set-row is-stack-mobile">
                                <div class="set-row-left">
                                    <span class="set-ico tone-purple">${this._icons.type}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Matn o'lchami</div>
                                        <div class="set-row-sub">O'qishga qulay shrift masshtabi</div>
                                    </div>
                                </div>
                                ${this._renderScaleSeg(textScale)}
                            </div>
                        </div>
                    </div>

                    <div>
                        <div class="set-group-label">DO'KON VA KASSA</div>
                        <div class="set-group-card">
                            <div class="set-row is-stack-mobile">
                                <div class="set-row-left">
                                    <span class="set-ico tone-green">${this._icons.currency}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Valyuta rejimi</div>
                                        <div class="set-row-sub">Summa ko'rsatish formati</div>
                                    </div>
                                </div>
                                ${this._renderCurrencySeg(curMode)}
                            </div>
                            <button type="button" class="set-row is-clickable" onclick="SettingsModule.openManualRateModal()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-cyan">${this._icons.currency}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Joriy kurs (avto)</div>
                                        <div class="set-row-sub" id="setAutoRateTextMob">1 $ = ${Utils.formatMoney(usdRate)}</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-blue">${this._icons.barcode}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Sotuvda shtrix-kod</div>
                                        <div class="set-row-sub">Skaner bilan tezkor qidirish</div>
                                    </div>
                                </div>
                                ${this._switchHtml('posBarcodeEnabled', settings.posBarcodeEnabled !== false)}
                            </div>
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-amber">${this._icons.eye}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Savatda foydani ko'rsatish</div>
                                        <div class="set-row-sub">Xaridor ekranni ko'rganda yashiring</div>
                                    </div>
                                </div>
                                ${this._switchHtml('showCartProfit', Boolean(settings.showCartProfit))}
                            </div>
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-rose">${this._icons.shield}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Minusga sotish</div>
                                        <div class="set-row-sub">Qoldiq 0 bo'lsa ham sotuvga ruxsat</div>
                                    </div>
                                </div>
                                ${this._switchHtml('allowNegativeStock', Boolean(settings.allowNegativeStock))}
                            </div>
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-slate">${this._icons.text}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Chekda o'z narxi</div>
                                        <div class="set-row-sub">Ichki tannarxni chekda chiqarish</div>
                                    </div>
                                </div>
                                ${this._switchHtml('showCostOnReceipt', Boolean(settings.showCostOnReceipt))}
                            </div>
                        </div>
                    </div>

                    <div>
                        <div class="set-group-label">CHOP ETISH VA CHEK</div>
                        <div class="set-group-card">
                            <div class="set-row is-stack-mobile">
                                <div class="set-row-left">
                                    <span class="set-ico tone-blue">${this._icons.printer}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Chek o'lchami</div>
                                        <div class="set-row-sub">Termoprinter lenta kengligi</div>
                                    </div>
                                </div>
                                ${this._renderReceiptWidthSeg(receiptWidth)}
                            </div>
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-purple">${this._icons.qr}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">QR-kod chekda</div>
                                        <div class="set-row-sub">Chek pastida tezkor QR-kod</div>
                                    </div>
                                </div>
                                ${this._switchHtml('showReceiptQr', Boolean(settings.showReceiptQr))}
                            </div>
                            <button type="button" class="set-row is-clickable" onclick="SettingsModule.openReceiptTextModal()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-green">${this._icons.text}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Chek tagidagi matn</div>
                                        <div class="set-row-sub">${Utils.escapeHtml((settings.receiptFooter || "Xaridingiz uchun tashakkur!").slice(0, 44))}</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                            <div class="set-row">
                                <div class="set-row-left">
                                    <span class="set-ico tone-amber">${this._icons.printer}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Avtomatik chop etish</div>
                                        <div class="set-row-sub">Sotuvdan keyin chekni darhol chiqarish</div>
                                    </div>
                                </div>
                                ${this._switchHtml('autoPrintReceipt', Boolean(settings.autoPrintReceipt))}
                            </div>
                        </div>
                    </div>

                    <div>
                        <div class="set-group-label">ZAXIRA NUSXA</div>
                        <div class="set-group-card">
                            <button type="button" class="set-row is-clickable" onclick="SettingsModule.exportData()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-green">${this._icons.backup}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Zaxira yuklab olish (JSON)</div>
                                        <div class="set-row-sub">Barcha mahsulot, savdo, mijoz va qarzlarni saqlash</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                            <input type="file" id="backupJsonFileInputMobSettings" accept=".json,application/json" style="display:none;" onchange="SettingsModule.handleFileImport(event)">
                            <button type="button" class="set-row is-clickable" onclick="document.getElementById('backupJsonFileInputMobSettings').click()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-blue">${this._icons.backup}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Zaxiradan tiklash</div>
                                        <div class="set-row-sub">Avval yuklab olingan JSON fayldan tiklash</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                            <button type="button" class="set-row is-clickable" onclick="SettingsModule.migrateLocalToCloud()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-purple">${this._icons.backup}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Lokal ma'lumotlarni bulutga ko'chirish</div>
                                        <div class="set-row-sub">1 martalik ko'chirish (takror yozilmaydi, eskisi o'chmaydi)</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                            <button type="button" class="set-row is-clickable" onclick="SettingsModule.syncNowFromCloud()">
                                <div class="set-row-left">
                                    <span class="set-ico tone-cyan">${this._icons.globe}</span>
                                    <div class="set-row-text">
                                        <div class="set-row-title">Bulutdan yangilash (Sinxronlash)</div>
                                        <div class="set-row-sub">Telefon va noutbukdagi oxirgi ma'lumotlarni tortish</div>
                                    </div>
                                </div>
                                <span class="set-chevron">›</span>
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 2. DESKTOP 2-USTUNLI SOZLAMALAR (>= 1024px) -->
                <div class="set-desktop-shell">
                    <aside class="set-desktop-sidebar">
                        ${this._renderProfileCard(meta)}

                        <nav class="set-nav-card" aria-label="Sozlamalar bo'limlari">
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'store' ? 'active' : ''}" data-sec="store" onclick="SettingsModule.scrollToSection('store')">
                                <span style="width:18px;display:inline-flex;">${this._icons.store}</span>
                                <span>Do'kon va valyuta</span>
                            </button>
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'sales' ? 'active' : ''}" data-sec="sales" onclick="SettingsModule.scrollToSection('sales')">
                                <span style="width:18px;display:inline-flex;">${this._icons.shield}</span>
                                <span>Sotuv qoidalari</span>
                            </button>
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'print' ? 'active' : ''}" data-sec="print" onclick="SettingsModule.scrollToSection('print')">
                                <span style="width:18px;display:inline-flex;">${this._icons.printer}</span>
                                <span>Chop etish va chek</span>
                            </button>
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'appearance' ? 'active' : ''}" data-sec="appearance" onclick="SettingsModule.scrollToSection('appearance')">
                                <span style="width:18px;display:inline-flex;">${this._icons.theme}</span>
                                <span>Ko'rinish</span>
                            </button>
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'team' ? 'active' : ''}" data-sec="team" onclick="SettingsModule.scrollToSection('team')">
                                <span style="width:18px;display:inline-flex;">${this._icons.users}</span>
                                <span>Jamoa va ruxsatlar</span>
                            </button>
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'backup' ? 'active' : ''}" data-sec="backup" onclick="SettingsModule.scrollToSection('backup')">
                                <span style="width:18px;display:inline-flex;">${this._icons.backup}</span>
                                <span>Zaxira nusxa (Backup)</span>
                            </button>
                            <button type="button" class="set-nav-item ${this.activeDesktopSection === 'about' ? 'active' : ''}" data-sec="about" onclick="SettingsModule.scrollToSection('about')">
                                <span style="width:18px;display:inline-flex;">${this._icons.info}</span>
                                <span>Tizim haqida</span>
                            </button>
                        </nav>

                        <button type="button" class="set-logout-btn" onclick="SettingsModule.handleLogout()">
                            ${this._icons.logout}
                            <span>Chiqish</span>
                        </button>
                        <div class="set-version-foot">BAZZAR POS ${this.APP_VERSION}</div>
                    </aside>

                    <div class="set-desktop-main">
                        <div class="set-desktop-header">
                            <h2>Sozlamalar</h2>
                            <p>Do'kon, kassa, valyuta, chop etish va ko'rinish</p>
                        </div>

                        <!-- DO'KON VA KASSA -->
                        <div id="setSec-store">
                            <div class="set-group-label">DO'KON VA KASSA</div>
                            <div class="set-group-card">
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.openStoreDetailsModal()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-blue">${this._icons.store}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Do'kon rekvizitlari va logotip</div>
                                            <div class="set-row-sub">${Utils.escapeHtml(settings.companyName || 'BAZZAR')} · ${Utils.escapeHtml(settings.phone || '—')} · ${Utils.escapeHtml(settings.address || '—')}</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-green">${this._icons.currency}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Valyuta rejimi</div>
                                            <div class="set-row-sub">Narx, kassa va hisobotlarda ko'rsatish formati</div>
                                        </div>
                                    </div>
                                    <div class="set-row-right">
                                        ${this._renderCurrencySeg(curMode)}
                                    </div>
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-cyan">${this._icons.currency}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Joriy kurs (avto)</div>
                                            <div class="set-row-sub">Orqa fonda avtomatik yangilanadi</div>
                                        </div>
                                    </div>
                                    <div class="set-row-right set-rate-inline">
                                        <span class="set-rate-chip" id="setAutoRateTextDesk">1 $ = ${Utils.formatMoney(usdRate)}</span>
                                        <button type="button" class="btn btn-sm btn-outline" onclick="SettingsModule.openManualRateModal()">O'zgartirish</button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- SOTUV QOIDALARI -->
                        <div id="setSec-sales">
                            <div class="set-group-label">SOTUV QOIDALARI</div>
                            <div class="set-group-card">
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-blue">${this._icons.barcode}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Sotuvda shtrix-kod</div>
                                            <div class="set-row-sub">POS kassa oynasida shtrix-kod skanerini yoqish</div>
                                        </div>
                                    </div>
                                    ${this._switchHtml('posBarcodeEnabled', settings.posBarcodeEnabled !== false)}
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-amber">${this._icons.eye}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Savatda foydani ko'rsatish</div>
                                            <div class="set-row-sub">Mijoz ekranni ko'rganda foydani yashirish uchun o'chiring</div>
                                        </div>
                                    </div>
                                    ${this._switchHtml('showCartProfit', Boolean(settings.showCartProfit))}
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-rose">${this._icons.shield}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Minusga sotishga ruxsat</div>
                                            <div class="set-row-sub">Omborda qoldiq 0 bo'lsa ham sotuvni yakunlash</div>
                                        </div>
                                    </div>
                                    ${this._switchHtml('allowNegativeStock', Boolean(settings.allowNegativeStock))}
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-slate">${this._icons.text}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Chekda o'z narxi (tannarx)</div>
                                            <div class="set-row-sub">Ichki nazorat uchun chekda tannarxni ko'rsatish</div>
                                        </div>
                                    </div>
                                    ${this._switchHtml('showCostOnReceipt', Boolean(settings.showCostOnReceipt))}
                                </div>
                            </div>
                        </div>

                        <!-- CHOP ETISH -->
                        <div id="setSec-print">
                            <div class="set-group-label">CHOP ETISH</div>
                            <div class="set-group-card">
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-blue">${this._icons.printer}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Chek o'lchami</div>
                                            <div class="set-row-sub">Termoprinter lenta kengligini tanlang</div>
                                        </div>
                                    </div>
                                    ${this._renderReceiptWidthSeg(receiptWidth)}
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-purple">${this._icons.qr}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">QR-kod chekda</div>
                                            <div class="set-row-sub">Chekning pastki qismida QR-kod chiqarish</div>
                                        </div>
                                    </div>
                                    ${this._switchHtml('showReceiptQr', Boolean(settings.showReceiptQr))}
                                </div>
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.openReceiptTextModal()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-green">${this._icons.text}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Chek tagidagi matn va qaytarish shartlari</div>
                                            <div class="set-row-sub">${Utils.escapeHtml((settings.receiptFooter || "Xaridingiz uchun tashakkur!").slice(0, 60))}</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-amber">${this._icons.printer}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Sotuvdan keyin chekni darhol chop etish</div>
                                            <div class="set-row-sub">To'lov tugashi bilan printer oynasini ochish</div>
                                        </div>
                                    </div>
                                    ${this._switchHtml('autoPrintReceipt', Boolean(settings.autoPrintReceipt))}
                                </div>
                            </div>
                        </div>

                        <!-- KO'RINISH -->
                        <div id="setSec-appearance">
                            <div class="set-group-label">KO'RINISH</div>
                            <div class="set-group-card">
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-blue">${this._icons.globe}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Interfeys tili</div>
                                            <div class="set-row-sub">Tizim menyulari va xabarlar tili</div>
                                        </div>
                                    </div>
                                    <span class="set-val-badge">O'zbekcha</span>
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-slate">${this._icons.theme}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Dizayn mavzusi</div>
                                            <div class="set-row-sub">Tizimdagi, yorug' yoki tungi rejim</div>
                                        </div>
                                    </div>
                                    ${this._renderThemeSeg(themeMode)}
                                </div>
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-purple">${this._icons.type}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Matn o'lchami</div>
                                            <div class="set-row-sub">Interfeys shrift masshtabi</div>
                                        </div>
                                    </div>
                                    ${this._renderScaleSeg(textScale)}
                                </div>
                            </div>
                        </div>

                        <!-- JAMOA VA RUXSATLAR -->
                        <div id="setSec-team">
                            <div class="set-group-label">JAMOA VA RUXSATLAR</div>
                            <div class="set-group-card">
                                <div class="set-pad-body">
                                    ${this._renderTeamInnerHtml()}
                                </div>
                            </div>
                        </div>

                        <!-- ZAXIRA NUSXA -->
                        <div id="setSec-backup">
                            <div class="set-group-label">ZAXIRA NUSXA</div>
                            <div class="set-group-card">
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.exportData()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-green">${this._icons.backup}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Zaxira yuklab olish (JSON)</div>
                                            <div class="set-row-sub">Mahsulotlar, savdolar, mijozlar, qarzlar va sozlamalar</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <input type="file" id="backupJsonFileInput" accept=".json,application/json" style="display:none;" onchange="SettingsModule.handleFileImport(event)">
                                <button type="button" class="set-row is-clickable" onclick="document.getElementById('backupJsonFileInput').click()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-blue">${this._icons.backup}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Zaxiradan tiklash</div>
                                            <div class="set-row-sub">Avvalgi nusxadan ma'lumotlarni tiklash</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.migrateLocalToCloud()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-purple">${this._icons.backup}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Lokal ma'lumotlarni bulutga ko'chirish (1 marta)</div>
                                            <div class="set-row-sub">localStorage ma'lumotlarini Supabase'ga xavfsiz o'tkazish (takror yozilmaydi, eskisi o'chmaydi)</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.syncNowFromCloud()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-cyan">${this._icons.globe}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Bulutdan yangilash (Sinxronlash)</div>
                                            <div class="set-row-sub">Supabase bazasidagi eng so'nggi ma'lumotlarni yuklash</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.resetToDemoData()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-amber">${this._icons.settings}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title">Namunaviy ma'lumotlarni qayta tiklash</div>
                                            <div class="set-row-sub">Boshlang'ich demo bazani yuklash</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                                <button type="button" class="set-row is-clickable" onclick="SettingsModule.clearAllDatabase()">
                                    <div class="set-row-left">
                                        <span class="set-ico tone-rose">${this._icons.shield}</span>
                                        <div class="set-row-text">
                                            <div class="set-row-title" style="color:#ef4444;">Barcha ma'lumotlarni tozalash</div>
                                            <div class="set-row-sub">2-bosqichli tasdiqlash bilan</div>
                                        </div>
                                    </div>
                                    <span class="set-chevron">›</span>
                                </button>
                            </div>
                        </div>

                        <!-- TIZIM HAQIDA -->
                        <div id="setSec-about">
                            <div class="set-group-label">TIZIM HAQIDA</div>
                            <div class="set-group-card">
                                <div class="set-row">
                                    <div class="set-row-left">
                                        <img src="./icons/logo-shaffof.png?v=2.3.7" alt="BAZZAR" style="width:36px;height:36px;object-fit:contain;flex-shrink:0;">
                                        <div class="set-row-text">
                                            <div class="set-row-title">BAZZAR</div>
                                            <div class="set-row-sub">Savdo, ombor, kassa va qarz daftari tizimi</div>
                                        </div>
                                    </div>
                                    <span class="set-val-badge">${this.APP_VERSION}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            if (window.Auth && Auth.isAuthenticated() && Auth.isOwner()) {
                this.loadStaffList();
            }

            // Orqa fonda jim kurs yangilanishini tekshirish
            if (settings.autoUsdSync !== false && typeof Store.syncUsdRateFromChannel === 'function') {
                const updatedTs = settings.usdRateUpdatedAt ? new Date(settings.usdRateUpdatedAt).getTime() : 0;
                const isStale = !updatedTs || (Date.now() - updatedTs > 5 * 60 * 1000);
                if (isStale) {
                    Store.syncUsdRateFromChannel({ force: false, silent: true }).then(() => {
                        this.refreshUsdDomFromStore();
                    }).catch(() => {});
                }
            }
        } catch (err) {
            console.error("Settings render error:", err);
            container.innerHTML = `
                <div class="card" style="margin-top: 16px;">
                    <div class="card-body">
                        <h3 style="color: var(--danger); margin-bottom: 8px;">Sozlamalarni yuklashda xatolik yuz berdi</h3>
                        <p style="color: var(--text-muted);">${Utils.escapeHtml(err.message || err)}</p>
                    </div>
                </div>
            `;
        }
    },

    scrollToSection(sec) {
        this.activeDesktopSection = sec;
        document.querySelectorAll('.set-nav-item').forEach(el => {
            el.classList.toggle('active', el.getAttribute('data-sec') === sec);
        });
        const target = document.getElementById(`setSec-${sec}`);
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    },

    refreshUsdDomFromStore() {
        const s = Store.getSettings();
        const text = `1 $ = ${Utils.formatMoney(s.usdRate || 12850)}`;
        const mob = document.getElementById('setAutoRateTextMob');
        const desk = document.getElementById('setAutoRateTextDesk');
        if (mob) mob.textContent = text;
        if (desk) desk.textContent = text;
    },

    toggleSetting(key, val) {
        Store.updateSettings({ [key]: Boolean(val) });
        Utils.showToast("Sozlama saqlandi", "success", 1800);
    },

    setThemeMode(mode) {
        if (window.Theme && typeof Theme.setMode === 'function') {
            Theme.setMode(mode);
        }
        this.render();
    },

    setTextScale(scale) {
        const s = [90, 100, 110].includes(Number(scale)) ? Number(scale) : 100;
        if (window.Theme && typeof Theme.setTextScale === 'function') {
            Theme.setTextScale(s);
        } else {
            Store.updateSettings({ textScale: s });
            if (window.Theme && typeof Theme.applyTextScale === 'function') {
                Theme.applyTextScale(s);
            }
        }
        this.render();
    },

    onCurrencyModeChange(mode) {
        const val = ['uzs', 'usd', 'both'].includes(mode) ? mode : 'both';
        Store.updateSettings({ currencyMode: val });
        Utils.showToast("Valyuta rejimi saqlandi", "success", 1800);
        this.render();
    },

    setReceiptWidth(width) {
        const w = ['58', '72', '80'].includes(String(width)) ? String(width) : '80';
        Store.updateSettings({ receiptWidth: w });
        Utils.showToast(`Chek o'lchami: ${w} mm`, "success", 1800);
        this.render();
    },

    handleLogout() {
        if (window.Auth && Auth.isAuthenticated()) {
            Auth.logout();
        } else {
            Utils.showToast("Tizimga kirilmagan", "info");
        }
    },

    // ==========================================
    // DINAMIK MODALLAR (Kurs, Rekvizit, Chek matni, Jamoa, Zaxira, Aloqa)
    // ==========================================
    _openDynModal(title, bodyHtml, footHtml = '') {
        let overlay = document.getElementById('bzDynModalOverlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'bzDynModalOverlay';
            overlay.className = 'bz-dyn-modal-overlay';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) overlay.classList.remove('active');
            });
            document.body.appendChild(overlay);
        }
        overlay.innerHTML = `
            <div class="bz-dyn-modal">
                <div class="bz-dyn-modal-head">
                    <div class="bz-dyn-modal-title">${title}</div>
                    <button type="button" class="notif-close-btn" onclick="SettingsModule._closeDynModal()">&times;</button>
                </div>
                <div class="bz-dyn-modal-body">${bodyHtml}</div>
                ${footHtml ? `<div class="bz-dyn-modal-foot">${footHtml}</div>` : ''}
            </div>
        `;
        overlay.classList.add('active');
    },

    _closeDynModal() {
        document.getElementById('bzDynModalOverlay')?.classList.remove('active');
    },

    openManualRateModal() {
        const s = Store.getSettings();
        this._openDynModal(
            'Dollar kursi (1 $ = so\'m)',
            `
                <form id="manualRateModalForm" onsubmit="SettingsModule.saveManualRate(event)">
                    <p style="font-size:0.8125rem;color:var(--text-muted);margin:0 0 12px 0;">
                        Kurs orqa fonda avtomatik yangilanadi. Zarur bo'lsa, quyida qo'lda tuzatish kiritishingiz mumkin.
                    </p>
                    <div class="form-group">
                        <label class="form-label">1 $ qiymati (so'm)</label>
                        <input type="number" class="form-control" id="modalUsdRateInput" value="${s.usdRate || 12850}" min="1000" step="any" required>
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                        <button type="button" class="btn btn-outline" onclick="SettingsModule._closeDynModal()">Bekor qilish</button>
                        <button type="submit" class="btn btn-primary">Saqlash</button>
                    </div>
                </form>
            `
        );
    },

    saveManualRate(event) {
        if (event) event.preventDefault();
        const val = Math.round(Number(document.getElementById('modalUsdRateInput')?.value) || 0);
        if (val < 1000) {
            Utils.showToast("Kursni to'g'ri kiriting", "warning");
            return;
        }
        Store.updateSettings({ usdRate: val });
        this.refreshUsdDomFromStore();
        this._closeDynModal();
        Utils.showToast(`Kurs saqlandi: 1 $ = ${Utils.formatMoney(val)}`, "success");
    },

    openStoreDetailsModal() {
        const s = Store.getSettings();
        this._openDynModal(
            "Do'kon rekvizitlari",
            `
                <form id="storeDetailsModalForm" onsubmit="SettingsModule.saveStoreDetails(event)">
                    <div class="form-group" style="margin-bottom:14px;">
                        <label class="form-label">Logotip (ixtiyoriy)</label>
                        <div style="display:flex;align-items:center;gap:12px;">
                            <div id="settingsLogoPreview" style="width:84px;height:52px;border-radius:10px;border:1px dashed var(--border-color);background:var(--surface-2);display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;" onclick="document.getElementById('settingsLogoFileInput').click()">
                                <img src="${s.logo || './icons/logo-shaffof.png?v=2.3.7'}" alt="BAZZAR" style="max-width:100%;max-height:100%;object-fit:contain;">
                            </div>
                            <input type="file" id="settingsLogoFileInput" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="display:none;" onchange="SettingsModule.handleLogoUpload(event)">
                            <input type="hidden" id="setCompanyLogo" value="${s.logo || ''}">
                            <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                <button type="button" class="btn btn-sm btn-outline-primary" onclick="document.getElementById('settingsLogoFileInput').click()">Yuklash</button>
                                <button type="button" class="btn btn-sm btn-outline" id="settingsLogoRemoveBtn" style="${s.logo ? '' : 'display:none;'}color:var(--danger);" onclick="SettingsModule.removeLogo()">O'chirish</button>
                            </div>
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Do'kon nomi *</label>
                        <input type="text" class="form-control" id="setCompanyName" value="${Utils.escapeHtml(s.companyName || '')}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Faoliyat tavsifi</label>
                        <input type="text" class="form-control" id="setCompanyTagline" value="${Utils.escapeHtml(s.companyTagline || '')}">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label">Telefon *</label>
                            <input type="text" class="form-control" id="setPhone" value="${Utils.escapeHtml(s.phone || '')}" required>
                        </div>
                        <div class="form-group">
                            <label class="form-label">Qo'shimcha tel.</label>
                            <input type="text" class="form-control" id="setPhoneSecondary" value="${Utils.escapeHtml(s.phoneSecondary || '')}">
                        </div>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Manzil *</label>
                        <input type="text" class="form-control" id="setAddress" value="${Utils.escapeHtml(s.address || '')}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Kassir / Mas'ul shaxs</label>
                        <input type="text" class="form-control" id="setSellerName" value="${Utils.escapeHtml(s.sellerName || 'Kassir')}">
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                        <button type="button" class="btn btn-outline" onclick="SettingsModule._closeDynModal()">Bekor qilish</button>
                        <button type="submit" class="btn btn-primary">Saqlash</button>
                    </div>
                </form>
            `
        );
    },

    async saveStoreDetails(event) {
        if (event) event.preventDefault();
        const logo = (document.getElementById('setCompanyLogo')?.value || '').trim();
        const companyName = (document.getElementById('setCompanyName')?.value || '').trim();
        const companyTagline = (document.getElementById('setCompanyTagline')?.value || '').trim();
        const phone = (document.getElementById('setPhone')?.value || '').trim();
        const phoneSecondary = (document.getElementById('setPhoneSecondary')?.value || '').trim();
        const address = (document.getElementById('setAddress')?.value || '').trim();
        const sellerName = (document.getElementById('setSellerName')?.value || 'Kassir').trim();
        if (!companyName || !phone || !address) {
            Utils.showToast("Nomi, telefon va manzilni to'ldiring!", "warning");
            return;
        }
        await Store.updateSettings({ logo, companyName, companyTagline, phone, phoneSecondary, address, sellerName });
        if (window.App && typeof App.applyCompanyInfo === 'function') App.applyCompanyInfo();
        this._closeDynModal();
        Utils.showToast("Do'kon ma'lumotlari saqlandi!", "success");
        this.render();
        if (window.App && App.currentView === 'profile') this.renderProfileView();
    },

    openReceiptTextModal() {
        const s = Store.getSettings();
        this._openDynModal(
            'Chek matni va shartlari',
            `
                <form onsubmit="SettingsModule.saveReceiptText(event)">
                    <div class="form-group">
                        <label class="form-label">Chek tagidagi minnatdorchilik matni</label>
                        <textarea class="form-control form-textarea" id="modalReceiptFooter" rows="2">${Utils.escapeHtml(s.receiptFooter || '')}</textarea>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Qaytarish va almashtirish shartlari</label>
                        <textarea class="form-control form-textarea" id="modalReturnPolicy" rows="2">${Utils.escapeHtml(s.returnPolicy || 'Qaytarib berish muddati: 3 kun (chek va buzilmagan tovar bilan)')}</textarea>
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px;">
                        <button type="button" class="btn btn-outline" onclick="SettingsModule._closeDynModal()">Bekor qilish</button>
                        <button type="submit" class="btn btn-primary">Saqlash</button>
                    </div>
                </form>
            `
        );
    },

    saveReceiptText(event) {
        if (event) event.preventDefault();
        const receiptFooter = (document.getElementById('modalReceiptFooter')?.value || '').trim();
        const returnPolicy = (document.getElementById('modalReturnPolicy')?.value || '').trim();
        Store.updateSettings({ receiptFooter, returnPolicy });
        this._closeDynModal();
        Utils.showToast("Chek matni saqlandi", "success");
        this.render();
    },

    openTeamModal() {
        this._openDynModal('Jamoa va ruxsatlar', this._renderTeamInnerHtml());
        if (window.Auth && Auth.isAuthenticated() && Auth.isOwner()) {
            this.loadStaffList();
        }
    },

    openBackupModal() {
        this._openDynModal(
            'Zaxira nusxa (Backup / Restore)',
            `
                <div style="display:flex;flex-direction:column;gap:10px;">
                    <input type="file" id="backupJsonFileInputMob" accept=".json,application/json" style="display:none;" onchange="SettingsModule.handleFileImport(event)">
                    <button type="button" class="btn btn-success" style="width:100%;" onclick="SettingsModule.exportData()">Zaxira yuklab olish (JSON)</button>
                    <button type="button" class="btn btn-outline-primary" style="width:100%;" onclick="document.getElementById('backupJsonFileInputMob').click()">Zaxiradan tiklash</button>
                    <button type="button" class="btn btn-primary" style="width:100%;" onclick="SettingsModule.migrateLocalToCloud()">Lokal ma'lumotlarni bulutga ko'chirish</button>
                    <button type="button" class="btn btn-outline" style="width:100%;" onclick="SettingsModule.syncNowFromCloud()">Bulutdan yangilash (Sinxronlash)</button>
                    <button type="button" class="btn btn-outline" style="width:100%;" onclick="SettingsModule.resetToDemoData()">Namunaviy ma'lumotlarni tiklash</button>
                    <button type="button" class="btn btn-danger" style="width:100%;" onclick="SettingsModule.clearAllDatabase()">Barcha ma'lumotlarni tozalash</button>
                </div>
            `
        );
    },

    openSupportModal() {
        const s = Store.getSettings();
        this._openDynModal(
            "Biz bilan bog'lanish",
            `
                <div style="font-size:0.84375rem;line-height:1.6;color:var(--text-main);">
                    <p style="margin:0 0 10px 0;">Savol, taklif yoki texnik yordam uchun do'kon ma'muriyati bilan bog'laning:</p>
                    <div><strong>Telefon:</strong> ${Utils.escapeHtml(s.phone || '+998 (91) 346-35-32')}</div>
                    <div><strong>Manzil:</strong> ${Utils.escapeHtml(s.address || 'Toshkent')}</div>
                    <div style="margin-top:8px;color:var(--text-muted);font-size:0.75rem;">BAZZAR POS ${this.APP_VERSION}</div>
                </div>
            `,
            `<button type="button" class="btn btn-primary" onclick="SettingsModule._closeDynModal()">Yopish</button>`
        );
    },

    // ==========================================
    // JAMOA VA XODIMLAR (SUPABASE RLS)
    // ==========================================
    _renderTeamInnerHtml() {
        if (!window.Auth || !Auth.isAuthenticated()) {
            return `<div style="font-size:0.8125rem;color:var(--text-muted);">Jamoa va xodimlarni boshqarish uchun akkaunt bilan tizimga kiring.</div>`;
        }
        if (!Auth.isOwner()) {
            return `<div style="font-size:0.8125rem;color:var(--text-muted);">Faqat do'kon egasi xodimlarni taklif qilishi va ruxsatlarni boshqarishi mumkin.</div>`;
        }
        const t = (k, p) => (window.I18n ? I18n.t(k, p) : k);
        const permKeys = Auth.PERM_KEYS || ['sales', 'inventory', 'debts', 'returns', 'customers', 'suppliers', 'expenses', 'reports', 'settings'];

        return `
            <form id="staffInviteForm" onsubmit="SettingsModule.handleStaffInvite(event)" style="margin-bottom:16px;padding-bottom:14px;border-bottom:1px dashed var(--border-color);">
                <div class="form-row">
                    <div class="form-group">
                        <label class="form-label">${t('staff.inviteNameLabel')}</label>
                        <input type="text" class="form-control" id="staffInviteName" placeholder="${t('staff.inviteNamePlaceholder')}" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">${t('staff.inviteEmailLabel')}</label>
                        <input type="email" class="form-control" id="staffInviteEmail" placeholder="${t('staff.inviteEmailPlaceholder')}" required>
                    </div>
                </div>
                <div class="bazzar-perm-grid">
                    ${permKeys.map(pk => `
                        <label class="bazzar-perm-item">
                            <input type="checkbox" name="staffInvitePerm" value="${pk}" ${['sales', 'customers'].includes(pk) ? 'checked' : ''}>
                            <span>${Utils.escapeHtml(t('staff.perms.' + pk))}</span>
                        </label>
                    `).join('')}
                </div>
                <button type="submit" class="btn btn-primary" style="width:100%;">${t('staff.inviteBtn')}</button>
            </form>
            <div class="js-staff-members-container" style="font-size:0.8125rem;color:var(--text-muted);">Yuklanmoqda...</div>`;
    },

    async loadStaffList() {
        const boxes = document.querySelectorAll('.js-staff-members-container');
        if (!boxes.length || !window.Auth || !Auth.isOwner()) return;
        const t = (k, p) => (window.I18n ? I18n.t(k, p) : k);
        try {
            const { members, invites } = await Auth.listStoreStaff();
            const permKeys = Auth.PERM_KEYS || [];

            const membersHtml = members.map(m => {
                const name = (m.profile && m.profile.full_name) || (m.profile && m.profile.email) || "A'zo";
                const email = (m.profile && m.profile.email) || '';
                const isOwn = m.role === 'owner';
                return `
                    <div style="padding:10px 12px;border:1px solid var(--border-color);border-radius:10px;margin-bottom:10px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                            <div>
                                <strong style="color:var(--text-main);">${Utils.escapeHtml(name)}</strong>
                                <span style="margin-left:6px;font-size:0.6875rem;padding:2px 7px;border-radius:999px;background:var(--surface-2);">${isOwn ? t('app.ownerBadge') : t('app.staffBadge')}</span>
                                <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.escapeHtml(email)}</div>
                            </div>
                            ${!isOwn ? `<button type="button" class="btn btn-sm btn-danger" onclick="SettingsModule.handleRemoveStaff('${m.id}')">O'chirish</button>` : ''}
                        </div>
                        ${!isOwn ? `
                            <div class="bazzar-perm-grid" style="margin-top:10px;margin-bottom:6px;">
                                ${permKeys.map(pk => `
                                    <label class="bazzar-perm-item" style="padding:5px 8px;font-size:0.75rem;">
                                        <input type="checkbox" data-member="${m.id}" data-perm="${pk}" ${m.permissions && m.permissions[pk] ? 'checked' : ''} onchange="SettingsModule.handleToggleMemberPerm('${m.id}')">
                                        <span>${Utils.escapeHtml(t('staff.perms.' + pk))}</span>
                                    </label>
                                `).join('')}
                            </div>
                        ` : ''}
                    </div>
                `;
            }).join('');

            const invitesHtml = invites.length > 0 ? `
                <div style="margin-top:14px;">
                    <div style="font-weight:700;color:var(--text-main);margin-bottom:8px;">${t('staff.pendingInvitesTitle')}</div>
                    ${invites.map(inv => `
                        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px dashed var(--border-color);border-radius:9px;margin-bottom:6px;">
                            <div>
                                <strong style="color:var(--text-main);">${Utils.escapeHtml(inv.full_name || inv.email)}</strong>
                                <div style="font-size:0.75rem;color:var(--text-muted);">${Utils.escapeHtml(inv.email)}</div>
                            </div>
                            <button type="button" class="btn btn-sm btn-outline" onclick="SettingsModule.handleRevokeInvite('${inv.id}')">Bekor qilish</button>
                        </div>
                    `).join('')}
                </div>
            ` : `<div style="margin-top:8px;font-size:0.75rem;">${t('staff.noPendingInvites')}</div>`;

            const outHtml = `<div style="font-weight:700;color:var(--text-main);margin-bottom:8px;">${t('staff.membersListTitle')}</div>${membersHtml}${invitesHtml}`;
            boxes.forEach(b => { b.innerHTML = outHtml; });
        } catch (err) {
            const errHtml = `<div style="color:var(--danger);">${window.I18n ? I18n.mapAuthError(err) : 'Xatolik'}</div>`;
            boxes.forEach(b => { b.innerHTML = errHtml; });
        }
    },

    async handleStaffInvite(event) {
        if (event) event.preventDefault();
        const form = event && event.target ? event.target : document;
        const name = (form.querySelector('#staffInviteName')?.value || '').trim();
        const email = (form.querySelector('#staffInviteEmail')?.value || '').trim().toLowerCase();
        const perms = {};
        form.querySelectorAll('input[name="staffInvitePerm"]').forEach(cb => {
            perms[cb.value] = cb.checked;
        });
        try {
            await Auth.inviteStaff({ email, fullName: name, permissions: perms });
            Utils.showToast(I18n.t('staff.inviteCreated', { email }), 'success');
            if (form && typeof form.reset === 'function') form.reset();
            this.loadStaffList();
        } catch (err) {
            Utils.showToast(I18n.mapAuthError(err), 'error');
        }
    },

    async handleToggleMemberPerm(memberId) {
        const perms = {};
        document.querySelectorAll(`input[data-member="${memberId}"]`).forEach(cb => {
            perms[cb.getAttribute('data-perm')] = cb.checked;
        });
        try {
            await Auth.updateMemberPermissions(memberId, perms);
            Utils.showToast(I18n.t('staff.memberUpdated'), 'success');
        } catch (err) {
            Utils.showToast(I18n.mapAuthError(err), 'error');
        }
    },

    async handleRemoveStaff(memberId) {
        try {
            await Auth.removeMember(memberId);
            Utils.showToast(I18n.t('staff.memberRemoved'), 'info');
            this.loadStaffList();
        } catch (err) {
            Utils.showToast(I18n.mapAuthError(err), 'error');
        }
    },

    async handleRevokeInvite(inviteId) {
        try {
            await Auth.revokeInvite(inviteId);
            Utils.showToast(I18n.t('staff.inviteRevoked'), 'info');
            this.loadStaffList();
        } catch (err) {
            Utils.showToast(I18n.mapAuthError(err), 'error');
        }
    },

    // ==========================================
    // LOGOTIP YUKLASH VA O'CHIRISH
    // ==========================================
    async handleLogoUpload(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;
        try {
            const result = await Utils.compressImageFile(file, 600, 300, 0.9);
            let finalLogoUrl = result.dataUrl;
            if (window.BazzarSupabase && typeof window.BazzarSupabase.uploadImage === 'function' && window.Auth && Auth.isAuthenticated()) {
                Utils.showToast("Logotip bulutga yuklanmoqda...", "info", 2000);
                finalLogoUrl = await window.BazzarSupabase.uploadImage(result.dataUrl, 'logos', file.name);
            }
            const inp = document.getElementById('setCompanyLogo');
            if (inp) inp.value = finalLogoUrl;
            const preview = document.getElementById('settingsLogoPreview');
            if (preview) preview.innerHTML = `<img src="${finalLogoUrl}" style="max-width:100%;max-height:100%;object-fit:contain;">`;
            const removeBtn = document.getElementById('settingsLogoRemoveBtn');
            if (removeBtn) removeBtn.style.display = 'inline-flex';
            Utils.showToast("Logotip Supabase Storage'ga yuklandi! Saqlash tugmasini bosing.", "success");
        } catch (err) {
            const msg = (window.BazzarSupabase && window.BazzarSupabase.formatError)
                ? window.BazzarSupabase.formatError(err, "Logotipni yuklashda xatolik yuz berdi.")
                : "Logotipni yuklashda xatolik yuz berdi.";
            Utils.showToast(msg, "error", 5000);
        }
    },

    removeLogo() {
        const logoInput = document.getElementById('setCompanyLogo');
        if (logoInput) logoInput.value = '';
        const fileInput = document.getElementById('settingsLogoFileInput');
        if (fileInput) fileInput.value = '';
        const preview = document.getElementById('settingsLogoPreview');
        if (preview) preview.innerHTML = '<img src="./icons/logo-shaffof.png?v=2.3.7" alt="BAZZAR" style="max-width:100%;max-height:100%;object-fit:contain;">';
        const removeBtn = document.getElementById('settingsLogoRemoveBtn');
        if (removeBtn) removeBtn.style.display = 'none';
        Utils.showToast("Logotip o'chirildi", "info");
    },

    // ==========================================
    // ZAXIRA (BACKUP / RESTORE / CLEAR)
    // ==========================================
    async syncNowFromCloud() {
        if (!window.Store || typeof Store.syncAllFromCloud !== 'function') {
            Utils.showToast("Bulut sinxronizatsiya moduli topilmadi.", "error");
            return;
        }
        await Store.syncAllFromCloud(null, { silent: false });
    },

    migrateLocalToCloud() {
        if (!window.Auth || !Auth.isAuthenticated()) {
            Utils.showToast("Avval email va parol bilan tizimga kiring.", "warning", 4000);
            return;
        }
        if (!window.Store || typeof Store.migrateLocalDataToCloud !== 'function') {
            Utils.showToast("Ko'chirish funksiyasi topilmadi.", "error");
            return;
        }
        const status = Store.getCloudMigrationStatus ? Store.getCloudMigrationStatus() : { migrated: false };
        const extraNote = status.migrated
            ? " (Bu do'kon uchun ko'chirish avval ham bajarilgan — qayta bossangiz ham takror yozilmaydi.)"
            : "";

        Utils.confirmDialog({
            title: "Lokal ma'lumotlarni bulutga ko'chirish",
            message: "Qurilmadagi mavjud localStorage ma'lumotlari Supabase bazasiga ko'chiriladi. Takroriy yozuvlar yaratilmaydi va eski lokal ma'lumotlar o'chirilmaydi." + extraNote,
            confirmText: "Ha, ko'chirish",
            type: "info",
            onConfirm: async () => {
                try {
                    Utils.showToast("Ma'lumotlar bulutga ko'chirilmoqda...", "info", 3000);
                    const res = await Store.migrateLocalDataToCloud();
                    const c = (res && res.counts) || {};
                    const summary = [
                        `Kategoriya: ${c.categories || 0}`,
                        `Mahsulot: ${c.products || 0}`,
                        `Mijoz: ${c.customers || 0}`,
                        `Savdo: ${c.sales || 0}`,
                        `Qarz: ${c.debts || 0}`,
                        `To'lov: ${c.debtPayments || 0}`,
                        `Qaytarish: ${c.returns || 0}`,
                        `Xarajat: ${c.expenses || 0}`
                    ].join(', ');
                    Utils.showToast(`Bulutga muvaffaqiyatli ko'chirildi! (${summary})`, "success", 6000);
                    await Store.syncAllFromCloud(null, { silent: true });
                } catch (err) {
                    const msg = (window.BazzarSupabase && window.BazzarSupabase.formatError)
                        ? window.BazzarSupabase.formatError(err, "Ko'chirishda xatolik yuz berdi.")
                        : (err && err.message ? err.message : "Ko'chirishda xatolik yuz berdi.");
                    Utils.showToast(msg, "error", 6000);
                }
            }
        });
    },

    exportData() {
        try {
            const data = Store.exportAllData();
            const filename = `bazzar_backup_${Utils.getTodayDate()}.json`;
            Utils.exportToJsonFile(data, filename);
            const summary = [
                `Mahsulot: ${Array.isArray(data.products) ? data.products.length : 0}`,
                `Savdo: ${Array.isArray(data.sales) ? data.sales.length : 0}`,
                `Mijoz: ${Array.isArray(data.customers) ? data.customers.length : 0}`,
                `Qarz: ${Array.isArray(data.debts) ? data.debts.length : 0}`
            ].join(', ');
            Utils.showToast(`Zaxira yuklab olindi! (${summary})`, "success", 4500);
        } catch (err) {
            Utils.showToast("Zaxira yaratishda xatolik: " + (err && err.message ? err.message : err), "error");
        }
    },

    handleFileImport(event) {
        const input = event && event.target;
        const file = input && input.files && input.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                const knownKeys = ['products', 'sales', 'customers', 'suppliers', 'expenses', 'debts', 'debtPayments', 'returns', 'categories', 'settings'];
                const isValidBackup = data && typeof data === 'object' && !Array.isArray(data) && knownKeys.some(k => Object.prototype.hasOwnProperty.call(data, k));
                if (!isValidBackup) {
                    Utils.showToast("Noto'g'ri zaxira fayli! Faqat BAZZAR JSON faylini tanlang.", "error", 4000);
                    return;
                }
                const summary = [
                    `Mahsulot: ${Array.isArray(data.products) ? data.products.length : 0}`,
                    `Savdo: ${Array.isArray(data.sales) ? data.sales.length : 0}`,
                    `Mijoz: ${Array.isArray(data.customers) ? data.customers.length : 0}`,
                    `Qarz: ${Array.isArray(data.debts) ? data.debts.length : 0}`,
                    `Xarajat: ${Array.isArray(data.expenses) ? data.expenses.length : 0}`
                ].join(', ');
                Utils.confirmDialog({
                    title: "Zaxiradan tiklash",
                    message: `Ushbu JSON fayldan ma'lumotlar tiklansinmi? (${summary}). Joriy ma'lumotlar o'rniga fayldagilar yoziladi.`,
                    confirmText: "Ha, tiklansin",
                    type: "warning",
                    onConfirm: () => {
                        Store.importAllData(data);
                        Utils.showToast("Ma'lumotlar muvaffaqiyatli tiklandi!", "success");
                        setTimeout(() => window.location.reload(), 800);
                    }
                });
            } catch (err) {
                Utils.showToast("Faylni o'qishda xatolik: Noto'g'ri JSON formati!", "error");
            } finally {
                if (input) input.value = '';
            }
        };
        reader.onerror = () => {
            if (input) input.value = '';
            Utils.showToast("Faylni o'qib bo'lmadi!", "error");
        };
        reader.readAsText(file);
    },

    resetToDemoData() {
        Utils.confirmDialog({
            title: "Namunaviy ma'lumotlarni yuklash",
            message: "Tizim dastlabki barcha mahsulotlar, savdolar va mijozlar ma'lumotlari bilan to'ldirilsinmi?",
            confirmText: "Ha, qayta tiklansin",
            type: "warning",
            onConfirm: () => {
                Store.resetToSeedData();
                Utils.showToast("Namunaviy ma'lumotlar tiklandi!", "success");
                setTimeout(() => window.location.reload(), 500);
            }
        });
    },

    clearAllDatabase() {
        Utils.confirmDialog({
            title: "Bazani tozalash (1-bosqich)",
            message: "DIQQAT: Barcha tovarlar, cheklar, mijozlar va xarajatlar tarixi o'chib ketadi. Avval Zaxira nusxa yuklab olish tavsiya etiladi. Davom etasizmi?",
            confirmText: "Davom etish",
            type: "warning",
            onConfirm: () => {
                Utils.confirmDialog({
                    title: "Oxirgi tasdiqlash (2-bosqich)",
                    message: "Haqiqatan ham barcha ma'lumotlarni butunlay tozalab, bazani boshlang'ich holatga qaytarilsinmi? Bu amalni ortga qaytarib bo'lmaydi!",
                    confirmText: "Ha, butunlay tozalash",
                    type: "danger",
                    onConfirm: () => {
                        Store.clearAllData();
                        Utils.showToast("Baza tozalandi!", "success");
                        setTimeout(() => window.location.reload(), 500);
                    }
                });
            }
        });
    }
};

window.SettingsModule = SettingsModule;
