/**
 * BAZZAR - Savdo va Ombor Boshqaruvi Tizimi
 * Mijozlar Bazasi Moduli (Oddiy Ro'yxat + Batafsil Profil)
 */

const CustomersModule = {
    searchQuery: '',

    init() {
        this.render();
    },

    async render() {
        const container = document.getElementById('customersView');
        if (!container) return;

        try {
            const customers = await this.getFilteredCustomers();

            container.innerHTML = `
                <!-- Qidiruv va Yangi Mijoz -->
                <div class="section-toolbar customers-toolbar">
                    <div class="toolbar-left" style="flex: 1; min-width: 240px;">
                        <div class="search-box" style="width: 100%; max-width: 520px;">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                            <input type="text" id="customerSearchInput" placeholder="Mijoz ismi yoki telefon raqami bo'yicha qidirish..." value="${Utils.escapeHtml(this.searchQuery)}">
                        </div>
                    </div>
                    <div class="toolbar-right">
                        <button type="button" class="btn btn-primary" onclick="CustomersModule.openAddCustomerModal()">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                            + Yangi Mijoz
                        </button>
                    </div>
                </div>

                <!-- Soddalashtirilgan toza mijoz kartochkalari (Faqat Ism va Telefon) -->
                ${customers.length === 0 ? this.renderEmptyState() : `
                    <div class="customers-simple-grid">
                        ${customers.map(c => `
                            <button type="button" class="customer-simple-card" onclick="CustomersModule.viewCustomerProfile('${c.id}')">
                                <span class="customer-simple-name">${Utils.escapeHtml(c.name || "Noma'lum mijoz")}</span>
                                <span class="customer-simple-phone">${Utils.escapeHtml(c.phone ? Utils.formatPhone(c.phone) : 'Telefon kiritilmagan')}</span>
                            </button>
                        `).join('')}
                    </div>
                `}
            `;

            this.attachEventListeners();
        } catch (error) {
            console.error("Customers render error:", error);
            container.innerHTML = `<div class="empty-state">
                <div class="empty-icon" style="color:var(--danger);">⚠️</div>
                <h3>Xatolik yuz berdi</h3>
            </div>`;
        }
    },

    async getFilteredCustomers() {
        let customers = (await Store.getCustomers()) || [];

        if (this.searchQuery) {
            const q = Utils.normalizeSearch(this.searchQuery);
            customers = customers.filter(c =>
                Utils.normalizeSearch(c.name).includes(q) ||
                Utils.normalizeSearch(c.phone || '').includes(q) ||
                Utils.normalizeSearch(c.shopName || '').includes(q) ||
                Utils.normalizeSearch(c.address || '').includes(q)
            );
        }

        return customers;
    },

    renderEmptyState() {
        return `
            <div class="card">
                <div class="empty-state">
                    <div class="empty-state-icon">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    </div>
                    <div class="empty-state-title">Mijoz topilmadi</div>
                    <div class="empty-state-desc">Bunday nom yoki telefon raqami bo'yicha mijoz mavjud emas.</div>
                    <button type="button" class="btn btn-primary" onclick="CustomersModule.openAddCustomerModal()">
                        + Yangi Mijoz Qo'shish
                    </button>
                </div>
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('customerSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
                const el = document.getElementById('customerSearchInput');
                if (el) {
                    el.focus();
                    const len = el.value.length;
                    el.setSelectionRange(len, len);
                }
            }, 220));
        }
    },

    // ==========================================
    // MODALLAR
    // ==========================================
    openAddCustomerModal(isFromPOS = false) {
        const form = document.getElementById('customerForm');
        if (form) form.reset();

        document.getElementById('customerFormModalTitle').textContent = "Yangi Mijoz Qo'shish";
        document.getElementById('custFormId').value = '';
        document.getElementById('custFormIsFromPOS').value = isFromPOS ? 'true' : 'false';
        if (document.getElementById('custFormShopName')) document.getElementById('custFormShopName').value = '';
        if (document.getElementById('custFormAddress')) document.getElementById('custFormAddress').value = '';

        Utils.openModal('customerFormModal');
    },

    openEditCustomerModal(id) {
        const customer = Store.getCustomerById(id);
        if (!customer) return;

        Utils.closeModal('customerHistoryModal');

        document.getElementById('customerFormModalTitle').textContent = "Mijoz Ma'lumotlarini Tahrirlash";
        document.getElementById('custFormId').value = customer.id;
        document.getElementById('custFormIsFromPOS').value = 'false';
        document.getElementById('custFormName').value = customer.name || '';
        document.getElementById('custFormPhone').value = customer.phone || '';
        if (document.getElementById('custFormShopName')) document.getElementById('custFormShopName').value = customer.shopName || '';
        if (document.getElementById('custFormAddress')) document.getElementById('custFormAddress').value = customer.address || '';
        document.getElementById('custFormNotes').value = customer.notes || '';

        Utils.openModal('customerFormModal');
    },

    async saveCustomerFromForm(event) {
        if (event) event.preventDefault();

        const id = document.getElementById('custFormId').value;
        const isFromPOS = document.getElementById('custFormIsFromPOS').value === 'true';
        const name = document.getElementById('custFormName').value.trim();
        const phone = document.getElementById('custFormPhone').value.trim();
        const shopName = (document.getElementById('custFormShopName')?.value || '').trim();
        const address = (document.getElementById('custFormAddress')?.value || '').trim();
        const notes = document.getElementById('custFormNotes').value.trim();

        if (!name) {
            Utils.showToast("Mijoz ismini kiritish shart!", "warning");
            return;
        }

        const customerData = { name, phone, shopName, address, notes };

        try {
            if (id) {
                await Store.updateCustomer(id, customerData);
                Utils.showToast("Mijoz ma'lumotlari yangilandi", "success");
            } else {
                const newCustomer = await Store.addCustomer(customerData);
                Utils.showToast("Yangi mijoz qo'shildi", "success");

                if (isFromPOS && window.POSModule) {
                    POSModule.selectedCustomerId = newCustomer.id;
                    POSModule.customerName = newCustomer.name;
                    POSModule.customerPhone = newCustomer.phone || '';
                    POSModule.render();
                }
            }

            Utils.closeModal('customerFormModal');
            this.render();
        } catch (error) {
            console.error("Save customer error:", error);
            Utils.showToast("Saqlashda xatolik yuz berdi", "error");
        }
    },

    async deleteCustomer(id) {
        const customer = await Store.getCustomerById(id);
        if (!customer) return;

        Utils.closeModal('customerHistoryModal');
        Utils.confirmDialog({
            title: "Mijozni o'chirish",
            message: `Haqiqatan ham <strong>"${Utils.escapeHtml(customer.name)}"</strong> mijozini o'chirmoqchimisiz?`,
            confirmText: "Ha, o'chirilsin",
            type: "danger",
            onConfirm: async () => {
                try {
                    await Store.deleteCustomer(id);
                    Utils.showToast("Mijoz o'chirildi", "success");
                    this.render();
                } catch (error) {
                    Utils.showToast("O'chirishda xatolik yuz berdi", "error");
                }
            }
        });
    },

    // Eskirgan chaqiruvlar uchun alias
    viewCustomerHistory(customerId) {
        this.viewCustomerProfile(customerId);
    },

    // TO'LIQ MIJOZ PROFILI (6 ta barcha ma'lumot katta shriftda)
    viewCustomerProfile(customerId) {
        const customer = Store.getCustomerById(customerId);
        if (!customer) return;

        const settings = Store.getSettings();
        const rate = Utils.getUsdRate(settings);

        // 1-2. Mijozga tegishli savdolar (id yoki telefon bo'yicha)
        const allSales = Store.getSales() || [];
        const customerSales = allSales.filter(s =>
            s && (s.customerId === customer.id || (!s.customerId && customer.phone && s.customerPhone === customer.phone))
        ).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        const activeSales = customerSales.filter(s => s.status !== 'refunded');

        // 3. Qarzdorligi (yagona qarz daftaridan so'm va dollarda)
        const openDebtEntries = Store.getUnifiedDebtEntries().filter(e =>
            !e.isPaid && e.remainingUzs > 0 &&
            (e.customerId === customer.id || (!e.customerId && customer.phone && e.customerPhone === customer.phone))
        );
        const debtAgg = Utils.aggregateDual(openDebtEntries, e => ({ currency: e.currency, uzs: e.remainingUzs, usd: e.remainingUsd }), rate);
        const fallbackDebtUzs = debtAgg.totalUzs > 0 ? debtAgg.totalUzs : Math.max(0, Number(customer.debt) || 0);
        const fallbackDebtUsd = debtAgg.totalUzs > 0 ? debtAgg.totalUsd : Utils.toUsd(fallbackDebtUzs, rate);

        // 4. Qancha tovar olgani va sotib olingan tovarlar ro'yxati
        const salesAgg = Utils.aggregateDual(activeSales, s => {
            const netUzs = Math.max(0, (Number(s.totalAmount) || 0) - (Number(s.returnedTotal) || 0));
            const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
            return { currency: s.saleCurrency || 'UZS', uzs: netUzs, usd: Math.round((netUzs / sRate) * 100) / 100 };
        }, rate);

        const totalPurchasedUzs = activeSales.length > 0 ? salesAgg.totalUzs : (Number(customer.totalSpent) || 0);
        const totalPurchasedUsd = activeSales.length > 0 ? salesAgg.totalUsd : Utils.toUsd(totalPurchasedUzs, rate);
        const ordersCount = activeSales.length > 0 ? activeSales.length : (Number(customer.ordersCount) || 0);

        const purchasedItems = [];
        activeSales.forEach(s => {
            const receiptNo = s.receiptNumber || Utils.formatReceiptNumber(s.receiptSequence) || s.id;
            const sRate = Number(s.exchangeRate) > 0 ? Number(s.exchangeRate) : rate;
            (s.items || []).forEach(item => {
                const netQty = Math.max(0, (Number(item.quantity) || 0) - (Number(item.returnedQuantity) || 0));
                if (netQty <= 0) return;
                const lineUzs = Math.round((Number(item.sellPrice) || 0) * netQty);
                purchasedItems.push({
                    productName: item.productName,
                    quantity: netQty,
                    unit: item.unit || 'dona',
                    totalUzs: lineUzs,
                    totalUsd: Math.round((lineUzs / sRate) * 100) / 100,
                    date: s.date,
                    receiptNo,
                    saleId: s.id
                });
            });
        });

        // 5-6. Qaytib kelgan tovarlar (Vozvrat) va aynan qaysi turdagi tovarlar qaytgani
        const customerReturns = (Store.getReturns() || []).filter(r =>
            r && (r.customerId === customer.id || (!r.customerId && customer.phone && r.customerPhone === customer.phone))
        ).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));

        const returnsAgg = Utils.aggregateDual(customerReturns, r => ({
            currency: r.currency || 'UZS',
            uzs: Number(r.totalAmount) || 0,
            usd: r.totalAmountUsd
        }), rate);
        const totalReturnedQty = customerReturns.reduce((s, r) => s + (Number(r.totalQuantity) || (r.items || []).reduce((x, i) => x + (Number(i.quantity) || 0), 0)), 0);

        const returnedItemRows = [];
        customerReturns.forEach(r => {
            (r.items || []).forEach(i => {
                returnedItemRows.push({
                    productName: i.productName,
                    quantity: i.quantity,
                    unit: i.unit || 'dona',
                    totalUzs: i.total || 0,
                    totalUsd: i.totalUsd,
                    date: r.date,
                    receiptNo: r.receiptNumber || r.saleId,
                    reason: r.reason || ''
                });
            });
        });

        const container = document.getElementById('customerHistoryContent');
        if (!container) return;

        const titleEl = document.querySelector('#customerHistoryModal .modal-title');
        if (titleEl) titleEl.textContent = "Mijozning To'liq Profili";

        container.innerHTML = `
            <!-- 1 & 2. Mijoz ismi, Telefoni, Do'kon nomi va Manzili -->
            <div class="customer-profile-hero">
                <div class="customer-profile-avatar">${Utils.escapeHtml(Utils.getInitials(customer.name))}</div>
                <div style="flex: 1; min-width: 200px;">
                    <h3 class="customer-profile-name">${Utils.escapeHtml(customer.name)}</h3>
                    <div class="customer-profile-phone">${Utils.escapeHtml(customer.phone ? Utils.formatPhone(customer.phone) : 'Telefon kiritilmagan')}</div>
                    <div class="customer-profile-meta-grid">
                        <div>
                            <span class="cp-meta-lbl">Do'koni nomi:</span>
                            <strong class="cp-meta-val">${Utils.escapeHtml(customer.shopName || "Kiritilmagan")}</strong>
                        </div>
                        <div>
                            <span class="cp-meta-lbl">Manzili:</span>
                            <strong class="cp-meta-val">${Utils.escapeHtml(customer.address || "Kiritilmagan")}</strong>
                        </div>
                    </div>
                    ${customer.notes ? `<div class="cp-note">Izoh: ${Utils.escapeHtml(customer.notes)}</div>` : ''}
                </div>
            </div>

            <!-- 3, 4, 5. Asosiy moliyaviy raqamlar (Katta shriftda) -->
            <div class="cp-metrics-grid">
                <div class="cp-metric-box ${fallbackDebtUzs > 0 ? 'is-danger' : 'is-success'}">
                    <div class="cp-metric-label">Qarzdorligi</div>
                    <div class="cp-metric-value">${fallbackDebtUzs > 0 ? Utils.formatDual(fallbackDebtUzs, fallbackDebtUsd, { html: true, settings }) : 'Qarzi yo\'q'}</div>
                    ${fallbackDebtUzs > 0 ? `
                        <button type="button" class="btn btn-sm btn-success" style="margin-top: 8px;" onclick="CustomersModule.openDebtPaymentDialog('${customer.id}')">
                            Qarzni Yopish / To'lash
                        </button>
                    ` : ''}
                </div>

                <div class="cp-metric-box is-primary">
                    <div class="cp-metric-label">Jami Olgan Tovarlari</div>
                    <div class="cp-metric-value">${Utils.formatDual(totalPurchasedUzs, totalPurchasedUsd, { html: true, settings })}</div>
                    <div class="cp-metric-sub">${ordersCount} ta savdo cheki</div>
                </div>

                <div class="cp-metric-box ${totalReturnedQty > 0 ? 'is-warning' : ''}">
                    <div class="cp-metric-label">Qaytib Kelgan (Vozvrat)</div>
                    <div class="cp-metric-value">${Utils.formatDual(returnsAgg.totalUzs, returnsAgg.totalUsd, { html: true, settings })}</div>
                    <div class="cp-metric-sub">${totalReturnedQty} dona tovar qaytgan</div>
                </div>
            </div>

            <!-- 4-b. Sotib olingan tovarlar ro'yxati -->
            <div class="cp-section-block">
                <h4 class="cp-section-title">Sotib Olingan Tovarlar Ro'yxati (${purchasedItems.length} ta)</h4>
                ${purchasedItems.length === 0 ? `
                    <div class="cp-empty-note">Hozircha sotib olingan tovarlar mavjud emas.</div>
                ` : `
                    <div class="cp-items-list">
                        ${purchasedItems.map(item => `
                            <div class="cp-item-row" onclick="SalesModule.viewReceipt('${item.saleId}')" style="cursor: pointer;">
                                <div>
                                    <div class="cp-item-name">${Utils.escapeHtml(item.productName)}</div>
                                    <div class="cp-item-sub">Chek № ${Utils.escapeHtml(item.receiptNo)} · ${Utils.formatDate(item.date)}</div>
                                </div>
                                <div style="text-align: right;">
                                    <div class="cp-item-qty">${item.quantity} ${Utils.escapeHtml(item.unit)}</div>
                                    <div class="cp-item-price">${Utils.formatDual(item.totalUzs, item.totalUsd, { settings })}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>

            <!-- 6. Qaytarilgan mahsulotlarning nomi, miqdori va sanasi -->
            <div class="cp-section-block">
                <h4 class="cp-section-title" style="color: var(--danger);">Qaytib Kelgan (Vozvrat) Tovarlar Ro'yxati (${returnedItemRows.length} ta)</h4>
                ${returnedItemRows.length === 0 ? `
                    <div class="cp-empty-note">Ushbu mijozdan qaytarilgan (vozvrat) tovar yo'q.</div>
                ` : `
                    <div class="cp-items-list">
                        ${returnedItemRows.map(r => `
                            <div class="cp-item-row is-returned">
                                <div>
                                    <div class="cp-item-name">${Utils.escapeHtml(r.productName)}</div>
                                    <div class="cp-item-sub">
                                        Qaytarilgan sana: <strong>${Utils.formatDateTime(r.date)}</strong> · Chek № ${Utils.escapeHtml(r.receiptNo)}
                                    </div>
                                </div>
                                <div style="text-align: right;">
                                    <div class="cp-item-qty" style="color: var(--danger);">${r.quantity} ${Utils.escapeHtml(r.unit)}</div>
                                    <div class="cp-item-price">${Utils.formatDual(r.totalUzs, r.totalUsd, { settings })}</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>

            <!-- Profil boshqaruv tugmalari -->
            <div style="display: flex; gap: 10px; flex-wrap: wrap; padding-top: 14px; border-top: 1px solid var(--border-color); margin-top: 16px;">
                <button type="button" class="btn btn-outline-primary" onclick="CustomersModule.openEditCustomerModal('${customer.id}')">
                    Tahrirlash
                </button>
                <button type="button" class="btn btn-outline" style="color: var(--danger); border-color: var(--danger);" onclick="CustomersModule.deleteCustomer('${customer.id}')">
                    Mijozni O'chirish
                </button>
            </div>
        `;

        Utils.openModal('customerHistoryModal');
    },

    openDebtPaymentDialog(customerId) {
        Utils.closeModal('customerHistoryModal');
        const entries = Store.getUnifiedDebtEntries().filter(e => !e.isPaid && e.remainingUzs > 0 && e.customerId === customerId);
        const customer = Store.getCustomerById(customerId);
        if (!customer) return;

        if (window.DebtsModule && typeof DebtsModule._openPayModal === 'function') {
            const remUzs = entries.reduce((s, e) => s + e.remainingUzs, 0) || Math.max(0, Number(customer.debt) || 0);
            const remUsd = entries.reduce((s, e) => s + e.remainingUsd, 0) || Utils.toUsd(remUzs);
            if (remUzs <= 0) {
                Utils.showToast("Bu mijozda faol qarz yo'q", "info");
                return;
            }
            DebtsModule._openPayModal({
                title: `Qarz Yopish — ${customer.name}`,
                subtitle: `${customer.phone || ''}`,
                remainingUzs: remUzs,
                remainingUsd: Math.round(remUsd * 100) / 100,
                customerId: customer.id,
                targetUids: entries.map(e => e.uid)
            });
        }
    }
};

window.CustomersModule = CustomersModule;
