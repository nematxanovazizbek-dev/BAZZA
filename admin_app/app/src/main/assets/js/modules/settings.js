/**
 * BOZOR - Dekorativ va PVX Devor Panellari Boshqaruv Tizimi
 * Sozlamalar va Zaxira Moduli (Settings & Backup)
 */

const SettingsModule = {
    init() {
        this.render();
    },

    async render() {
        const container = document.getElementById('settingsView');
        if (!container) return;

        try {
            const settings = (await Store.getSettings()) || {};

            container.innerHTML = `
            <div class="settings-layout-grid">
                <!-- KORXONA VA DO'KON SOZLAMALARI -->
                <div class="card">
                    <div class="card-header">
                        <div class="card-title">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
                            Korxona va Savdo Cheki Rekvizitlari
                        </div>
                    </div>
                    <div class="card-body">
                        <form id="storeSettingsForm" onsubmit="SettingsModule.saveSettings(event)">
                            <!-- Kompaniya Logotipi -->
                            <div class="form-group" style="margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px dashed var(--border-color); width: 100%; max-width: 100%; box-sizing: border-box;">
                                <label class="form-label">Kompaniya Logotipi (Chekda chop etiladi)</label>
                                <div style="display: flex; gap: 12px; align-items: center; flex-wrap: wrap; width: 100%; max-width: 100%; box-sizing: border-box;">
                                    <div id="settingsLogoPreview" style="width: 100px; height: 60px; border-radius: var(--radius); border: 2px dashed var(--border-color); background-color: var(--surface-2); background-size: contain; background-position: center; background-repeat: no-repeat; display: flex; align-items: center; justify-content: center; overflow: hidden; cursor: pointer; flex-shrink: 0;" onclick="document.getElementById('settingsLogoFileInput').click()" title="Logotip yuklash uchun bosing">
                                        ${settings.logo ? `<img src="${settings.logo}" style="max-width: 100%; max-height: 100%; object-fit: contain;">` : '<span style="font-size: 11px; color: var(--text-muted);">Logotip</span>'}
                                    </div>
                                    <div style="flex: 1 1 180px; min-width: 0; max-width: 100%; box-sizing: border-box;">
                                        <input type="file" id="settingsLogoFileInput" accept="image/png,image/jpeg,image/webp,image/svg+xml" style="display: none;" onchange="SettingsModule.handleLogoUpload(event)">
                                        <input type="hidden" id="setCompanyLogo" value="${settings.logo || ''}">
                                        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 4px;">
                                            <button type="button" class="btn btn-outline-primary btn-sm" onclick="document.getElementById('settingsLogoFileInput').click()">
                                                Logotip Yuklash
                                            </button>
                                            <button type="button" class="btn btn-sm btn-outline" id="settingsLogoRemoveBtn" style="${settings.logo ? '' : 'display: none;'} color: var(--danger); border-color: var(--danger);" onclick="SettingsModule.removeLogo()">
                                                ✕ O'chirish
                                            </button>
                                        </div>
                                        <div style="font-size: 11px; color: var(--text-muted);">Tavsiya: shaffof PNG yoki oq fonli toza rasm (ixtiyoriy).</div>
                                    </div>
                                </div>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Kompaniya / Do'kon Nomi <span class="required">*</span></label>
                                <input type="text" class="form-control" id="setCompanyName" value="${settings.companyName || ''}" required>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Kompaniya Tavsifi / Faoliyat Turi</label>
                                <input type="text" class="form-control" id="setCompanyTagline" value="${settings.companyTagline || ''}" placeholder="Masalan: Dekorativ devor va PVX panellari ulgurji va chakana savdosi">
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">Asosiy Telefon Raqami <span class="required">*</span></label>
                                    <input type="text" class="form-control" id="setPhone" value="${settings.phone || ''}" required>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Qo'shimcha Telefon</label>
                                    <input type="text" class="form-control" id="setPhoneSecondary" value="${settings.phoneSecondary || ''}">
                                </div>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Do'kon va Ombor Manzili <span class="required">*</span></label>
                                <input type="text" class="form-control" id="setAddress" value="${settings.address || ''}" required>
                            </div>

                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">Valyuta Belgisi</label>
                                    <input type="text" class="form-control" id="setCurrency" value="${settings.currency || 'so\'m'}">
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Kassir / Mas'ul Shaxs Nomi</label>
                                    <input type="text" class="form-control" id="setSellerName" value="${settings.sellerName || 'Kassir'}">
                                </div>
                            </div>

                            <!-- IKKI VALYUTA REJIMI VA DOLLAR KURSI -->
                            <div class="form-section-card" style="margin: 8px 0 18px 0;">
                                <div class="form-section-header">
                                    <div class="form-section-title" style="color: var(--success);">
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 15px; height: 15px;"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                                        Ikki Valyuta Tizimi (So'm / USD $)
                                    </div>
                                    <button type="button" class="btn btn-sm btn-outline-primary" onclick="SettingsModule.syncRateNow()" id="syncUsdNowBtn">
                                        🔄 Hozir Yangilash
                                    </button>
                                </div>

                                <div style="margin-bottom: 14px; padding: 10px 12px; border-radius: var(--radius); background: var(--surface-2); border: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 8px;">
                                    <label style="display: flex; align-items: center; gap: 10px; cursor: pointer; font-weight: 700; font-size: 14.5px;">
                                        <input type="checkbox" id="setAutoUsdSync" ${settings.autoUsdSync !== false ? 'checked' : ''} onchange="SettingsModule.toggleAutoUsdSync(this.checked)" style="width: 18px; height: 18px;">
                                        Telegram (@Namangan_Dollar_rasmiy) dan avtomatik yangilash
                                    </label>
                                    <div style="font-size: 13px; color: var(--text-muted); display: flex; flex-wrap: wrap; gap: 10px;">
                                        <span>Olinishi ⤵️: <strong id="usdBuyRateVal">${settings.usdBuyRate ? Utils.formatMoney(settings.usdBuyRate) : '-'}</strong></span>
                                        <span>· Sotilishi ⤴️: <strong id="usdSellRateVal">${settings.usdSellRate ? Utils.formatMoney(settings.usdSellRate) : '-'}</strong></span>
                                        <span id="usdPostTimeWrap" style="${settings.usdPostTime ? '' : 'display: none;'}">· Post: <strong id="usdPostTimeVal">${Utils.escapeHtml(settings.usdPostTime || '')}</strong></span>
                                    </div>
                                    <div id="usdSyncStatusNote" style="font-size: 12px; color: var(--text-muted); display: none;"></div>
                                </div>

                                <div class="form-row">
                                    <div class="form-group">
                                        <label class="form-label">Valyuta Ko'rsatish Rejimi</label>
                                        <select class="form-select" id="setCurrencyMode" onchange="SettingsModule.onCurrencyModeChange(this.value)">
                                            <option value="both" ${(settings.currencyMode || 'both') === 'both' ? 'selected' : ''}>Ikkalasi (So'm + $)</option>
                                            <option value="uzs" ${settings.currencyMode === 'uzs' ? 'selected' : ''}>So'm (UZS)</option>
                                            <option value="usd" ${settings.currencyMode === 'usd' ? 'selected' : ''}>Dollar ($)</option>
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label class="form-label">Avto-kurs Turi</label>
                                        <select class="form-select" id="setUsdRateType" onchange="SettingsModule.onRateTypeChange(this.value)">
                                            <option value="sell" ${(settings.usdRateType || 'sell') === 'sell' ? 'selected' : ''}>Sotilish kursi (⤴️)</option>
                                            <option value="buy" ${settings.usdRateType === 'buy' ? 'selected' : ''}>Olinish kursi (⤵️)</option>
                                        </select>
                                    </div>
                                </div>

                                <div class="form-group" style="margin-bottom: 0;">
                                    <label class="form-label">Joriy Dollar Kursi (1 $ = so'm) <span class="required">*</span></label>
                                    <div class="price-input-wrapper">
                                        <input type="number" class="form-control-price" id="setUsdRate" value="${settings.usdRate || 12850}" min="100" step="any" required oninput="SettingsModule.onManualRateInput(this.value)" onchange="SettingsModule.onManualRateCommit(this.value)">
                                        <span class="price-currency-badge">so'm</span>
                                    </div>
                                    <div class="price-helper-formatted" id="setUsdRatePreview">1 $ = ${Utils.formatMoney(settings.usdRate || 12850)} | Avtomatik saqlanadi</div>
                                </div>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Chek Tagidagi Minnatdorchilik Matni</label>
                                <textarea class="form-control form-textarea" id="setReceiptFooter" rows="2" placeholder="Xaridingiz uchun tashakkur! O'rnatish va usta xizmatlari mavjud.">${settings.receiptFooter || ''}</textarea>
                            </div>

                            <div class="form-group">
                                <label class="form-label">Chekdagi Qaytarish va Almashtirish Shartlari</label>
                                <textarea class="form-control form-textarea" id="setReturnPolicy" rows="2" placeholder="Qaytarib berish muddati: 3 kun (chek va buzilmagan qadoq bilan).">${settings.returnPolicy || 'Qaytarib berish muddati: 3 kun (chek va buzilmagan tovar bilan)'}</textarea>
                                <div class="input-hint">Ushbu shartlar mijozga beriladigan kassa chekining eng pastki qismida chiqadi.</div>
                            </div>

                            <button type="submit" class="btn btn-primary" style="width: 100%; max-width: 100%; white-space: normal; word-break: break-word; overflow-wrap: anywhere; padding: 11px 20px; font-weight: 700; box-sizing: border-box;">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                                Sozlamalarni Saqlash
                            </button>
                        </form>
                    </div>
                </div>

                <!-- MA'LUMOTLAR BAZASI VA ZAXIRA (BACKUP) -->
                <div style="display: flex; flex-direction: column; gap: 20px; width: 100%; max-width: 100%; min-width: 0; box-sizing: border-box;">
                    <div class="card">
                        <div class="card-header">
                            <div class="card-title">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                                Zaxira Nusxa (Backup)
                            </div>
                        </div>
                        <div class="card-body">
                            <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">
                                Barcha mahsulotlar, savdolar tarixi, mijozlar, ta'minotchilar va xarajatlarni o'z ichiga olgan to'liq ma'lumotlar bazasini kompyuteringizga JSON fayl sifatida yuklab oling.
                            </p>
                            <button class="btn btn-success" style="width: 100%; max-width: 100%; white-space: normal; word-break: break-word; overflow-wrap: anywhere; box-sizing: border-box; text-align: center;" onclick="SettingsModule.exportData()">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                                Zaxira Nusxani Yuklab Olish (Export JSON)
                            </button>
                        </div>
                    </div>

                    <div class="card">
                        <div class="card-header">
                            <div class="card-title">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                                Zaxiradan Qayta Tiklash (Restore)
                            </div>
                        </div>
                        <div class="card-body">
                            <p style="font-size: 13px; color: var(--text-muted); margin-bottom: 16px;">
                                Zaxira JSON faylini yuklash yoki dastlabki namunaviy ma'lumotlarni qayta tiklash:
                            </p>
                            <div style="display: flex; flex-direction: column; gap: 10px; width: 100%; max-width: 100%; box-sizing: border-box;">
                                <input type="file" id="backupJsonFileInput" accept=".json" style="display: none;" onchange="SettingsModule.handleFileImport(event)">
                                <button class="btn btn-outline-primary" style="width: 100%; max-width: 100%; white-space: normal; word-break: break-word; overflow-wrap: anywhere; box-sizing: border-box; text-align: center;" onclick="document.getElementById('backupJsonFileInput').click()">
                                    Zaxira JSON Faylini Yuklash (Import)
                                </button>
                                <button class="btn btn-outline" style="width: 100%; max-width: 100%; white-space: normal; word-break: break-word; overflow-wrap: anywhere; box-sizing: border-box; text-align: center;" onclick="SettingsModule.resetToDemoData()">
                                    Standart Namunaviy Ma'lumotlarni Qayta Yuklash
                                </button>
                                <button class="btn btn-danger" style="width: 100%; max-width: 100%; white-space: normal; word-break: break-word; overflow-wrap: anywhere; box-sizing: border-box; text-align: center;" onclick="SettingsModule.clearAllDatabase()">
                                    Barcha Ma'lumotlarni Butunlay Tozalash
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

            // Agar avto-yangilash yoqilgan va kurs hali yuklanmagan yoki 2 daqiqadan eski bo'lsa, darhol tekshirish
            if (settings.autoUsdSync !== false) {
                const updatedTs = settings.usdRateUpdatedAt ? new Date(settings.usdRateUpdatedAt).getTime() : 0;
                const isStale = !settings.usdSellRate || !settings.usdBuyRate || !updatedTs || (Date.now() - updatedTs > 2 * 60 * 1000);
                if (isStale) {
                    const buyEl = document.getElementById('usdBuyRateVal');
                    const sellEl = document.getElementById('usdSellRateVal');
                    if (!settings.usdBuyRate && buyEl) buyEl.textContent = '⏳...';
                    if (!settings.usdSellRate && sellEl) sellEl.textContent = '⏳...';

                    Store.syncUsdRateFromChannel({ force: false, silent: true }).then((res) => {
                        this.refreshUsdDomFromStore();
                        if (!res && typeof window !== 'undefined' && window.location.protocol === 'file:') {
                            const noteEl = document.getElementById('usdSyncStatusNote');
                            if (noteEl) {
                                noteEl.style.display = 'block';
                                noteEl.textContent = "Eslatma: fayldan (file://) ochilganda brauzer tashqi so'rovni cheklashi mumkin — veb-sayt orqali ochilganda avtomatik ishlaydi.";
                            }
                        }
                    }).catch(() => {
                        this.refreshUsdDomFromStore();
                    });
                }
            }
        } catch (err) {
            console.error("Settings render error:", err);
            container.innerHTML = `
                <div class="card" style="margin-top: 16px;">
                    <div class="card-body">
                        <h3 style="color: var(--danger); margin-bottom: 8px;">Sozlamalarni yuklashda xatolik yuz berdi</h3>
                        <p style="color: var(--text-muted);">${err.message || err}</p>
                    </div>
                </div>
            `;
        }
    },

    // Logotip yuklash
    async handleLogoUpload(event) {
        const file = event.target.files && event.target.files[0];
        if (!file) return;

        try {
            const result = await Utils.compressImageFile(file, 600, 300, 0.9);
            document.getElementById('setCompanyLogo').value = result.dataUrl;

            const preview = document.getElementById('settingsLogoPreview');
            if (preview) {
                preview.innerHTML = `<img src="${result.dataUrl}" style="max-width: 100%; max-height: 100%; object-fit: contain;">`;
            }

            const removeBtn = document.getElementById('settingsLogoRemoveBtn');
            if (removeBtn) removeBtn.style.display = 'inline-flex';

            Utils.showToast("Logotip tanlandi! Saqlash tugmasini bosing.", "info");
        } catch (err) {
            console.error("Logotip yuklash xatosi:", err);
            Utils.showToast("Logotipni yuklashda xatolik yuz berdi.", "error");
        }
    },

    removeLogo() {
        const logoInput = document.getElementById('setCompanyLogo');
        if (logoInput) logoInput.value = '';

        const fileInput = document.getElementById('settingsLogoFileInput');
        if (fileInput) fileInput.value = '';

        const preview = document.getElementById('settingsLogoPreview');
        if (preview) {
            preview.innerHTML = '<span style="font-size: 11px; color: var(--text-muted);">Logotip</span>';
        }

        const removeBtn = document.getElementById('settingsLogoRemoveBtn');
        if (removeBtn) removeBtn.style.display = 'none';

        Utils.showToast("Logotip o'chirildi", "info");
    },

    _manualRateTimer: null,

    refreshUsdDomFromStore() {
        const s = Store.getSettings();
        const buyEl = document.getElementById('usdBuyRateVal');
        const sellEl = document.getElementById('usdSellRateVal');
        const postWrap = document.getElementById('usdPostTimeWrap');
        const postVal = document.getElementById('usdPostTimeVal');
        const rateInput = document.getElementById('setUsdRate');
        const previewEl = document.getElementById('setUsdRatePreview');
        const noteEl = document.getElementById('usdSyncStatusNote');

        if (buyEl) buyEl.textContent = s.usdBuyRate ? Utils.formatMoney(s.usdBuyRate) : '-';
        if (sellEl) sellEl.textContent = s.usdSellRate ? Utils.formatMoney(s.usdSellRate) : '-';
        if (postWrap && postVal) {
            if (s.usdPostTime) {
                postVal.textContent = s.usdPostTime;
                postWrap.style.display = '';
            } else {
                postWrap.style.display = 'none';
            }
        }
        const activeId = document.activeElement ? document.activeElement.id : '';
        if (rateInput && activeId !== 'setUsdRate') {
            rateInput.value = s.usdRate || 12850;
        }
        if (previewEl) {
            const val = Number(s.usdRate) || 12850;
            previewEl.textContent = `1 $ = ${Utils.formatMoney(val)} | $100 = ${Utils.formatMoney(val * 100)} | ✅ Saqlangan`;
        }
        if (noteEl && (s.usdBuyRate || s.usdSellRate)) {
            noteEl.style.display = 'none';
        }
    },

    async syncRateNow() {
        const btn = document.getElementById('syncUsdNowBtn');
        if (btn) {
            btn.disabled = true;
            btn.textContent = '⏳ Yangilanmoqda...';
        }
        const res = await Store.syncUsdRateFromChannel({ force: true, silent: false });
        this.refreshUsdDomFromStore();
        const noteEl = document.getElementById('usdSyncStatusNote');
        if (noteEl) {
            if (res) {
                noteEl.style.display = 'block';
                noteEl.style.color = 'var(--success)';
                noteEl.textContent = `✅ Yangilandi: 1 $ = ${Utils.formatMoney(res.rate)}${res.postTime ? ` (Post: ${res.postTime})` : ''}`;
            } else {
                noteEl.style.display = 'block';
                noteEl.style.color = 'var(--warning)';
                noteEl.textContent = "Telegram kanalga ulanib bo'lmadi. Internet aloqasini tekshiring yoki qayta urinib ko'ring.";
            }
        }
        if (btn) {
            btn.disabled = false;
            btn.textContent = '🔄 Hozir Yangilash';
        }
    },

    toggleAutoUsdSync(enabled) {
        Store.updateSettings({ autoUsdSync: Boolean(enabled) });
        if (enabled) {
            this.syncRateNow();
        } else {
            Utils.showToast("Avtomatik kurs yangilash o'chirildi", "info");
        }
    },

    onCurrencyModeChange(mode) {
        const val = ['uzs', 'usd', 'both'].includes(mode) ? mode : 'both';
        Store.updateSettings({ currencyMode: val });
        this.updateRatePreview();
        Utils.showToast("Valyuta ko'rsatish rejimi saqlandi", "success");
    },

    onRateTypeChange(type) {
        const val = type === 'buy' ? 'buy' : 'sell';
        const s = Store.getSettings();
        const updates = { usdRateType: val };
        if (val === 'buy' && s.usdBuyRate) updates.usdRate = s.usdBuyRate;
        if (val === 'sell' && s.usdSellRate) updates.usdRate = s.usdSellRate;
        Store.updateSettings(updates);
        this.refreshUsdDomFromStore();
        if (!s.usdBuyRate || !s.usdSellRate) {
            this.syncRateNow();
        } else {
            Utils.showToast(`Kurs turi o'zgartirildi: 1 $ = ${Utils.formatMoney(Store.getUsdRate())}`, "success");
        }
    },

    onManualRateInput(rawVal) {
        const val = Number(rawVal);
        const previewEl = document.getElementById('setUsdRatePreview');
        if (previewEl) {
            const safeVal = Number.isFinite(val) && val > 0 ? val : 12850;
            previewEl.textContent = `1 $ = ${Utils.formatMoney(safeVal)} | $100 = ${Utils.formatMoney(safeVal * 100)}`;
        }
        if (this._manualRateTimer) clearTimeout(this._manualRateTimer);
        if (Number.isFinite(val) && val >= 1000) {
            this._manualRateTimer = setTimeout(() => {
                this.onManualRateCommit(val);
            }, 600);
        }
    },

    onManualRateCommit(rawVal) {
        if (this._manualRateTimer) {
            clearTimeout(this._manualRateTimer);
            this._manualRateTimer = null;
        }
        const val = Number(rawVal);
        if (!Number.isFinite(val) || val < 1000) return;
        const rounded = Math.round(val);
        Store.updateSettings({ usdRate: rounded });
        const previewEl = document.getElementById('setUsdRatePreview');
        if (previewEl) {
            previewEl.textContent = `1 $ = ${Utils.formatMoney(rounded)} | $100 = ${Utils.formatMoney(rounded * 100)} | ✅ Avtomatik saqlandi`;
        }
    },

    updateRatePreview() {
        const rateInput = document.getElementById('setUsdRate');
        const previewEl = document.getElementById('setUsdRatePreview');
        if (rateInput && previewEl) {
            const val = Math.max(1, Number(rateInput.value) || 12850);
            previewEl.textContent = `1 $ = ${Utils.formatMoney(val)} | $100 = ${Utils.formatMoney(val * 100)}`;
        }
    },

    async saveSettings(event) {
        if (event) event.preventDefault();

        const logo = document.getElementById('setCompanyLogo').value.trim();
        const companyName = document.getElementById('setCompanyName').value.trim();
        const companyTagline = document.getElementById('setCompanyTagline').value.trim();
        const phone = document.getElementById('setPhone').value.trim();
        const phoneSecondary = document.getElementById('setPhoneSecondary').value.trim();
        const address = document.getElementById('setAddress').value.trim();
        const currency = document.getElementById('setCurrency').value.trim() || 'so\'m';
        const currencyMode = document.getElementById('setCurrencyMode')?.value || 'both';
        const autoUsdSync = document.getElementById('setAutoUsdSync') ? document.getElementById('setAutoUsdSync').checked : true;
        const usdRateType = document.getElementById('setUsdRateType')?.value || 'sell';
        const usdRate = Math.max(1, Number(document.getElementById('setUsdRate')?.value) || 12850);
        const sellerName = document.getElementById('setSellerName').value.trim() || 'Kassir';
        const receiptFooter = document.getElementById('setReceiptFooter').value.trim();
        const returnPolicy = document.getElementById('setReturnPolicy').value.trim();

        if (!companyName || !phone || !address) {
            Utils.showToast("Kompaniya nomi, telefon va manzilni to'ldirish shart!", "warning");
            return;
        }

        try {
            await Store.updateSettings({
                logo,
                companyName,
                companyTagline,
                phone,
                phoneSecondary,
                address,
                currency,
                currencyMode,
                autoUsdSync,
                usdRateType,
                usdRate,
                sellerName,
                receiptFooter,
                returnPolicy
            });

            // App sarlavhalarini ham yangilash
            document.querySelectorAll('.app-company-name').forEach(el => el.textContent = companyName);
            document.querySelectorAll('.app-user-name').forEach(el => el.textContent = sellerName);

            Utils.showToast("Sozlamalar va chek rekvizitlari muvaffaqiyatli saqlandi!", "success");
        } catch (error) {
            console.error("Settings save error:", error);
            Utils.showToast("Saqlashda xatolik", "error");
        }
    },

    exportData() {
        const data = Store.exportAllData();
        const filename = `bozor_dekor_panel_backup_${Utils.getTodayDate()}.json`;
        Utils.exportToJsonFile(data, filename);
        Utils.showToast("Zaxira nusxa fayli yuklab olindi!", "success");
    },

    handleFileImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                Utils.confirmDialog({
                    title: "Zaxirani tiklash",
                    message: "Ushbu JSON fayldan ma'lumotlar qayta tiklansinmi? Joriy ma'lumotlar o'rniga fayldagilar yoziladi.",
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
            }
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
