/**
 * BOZOR - Dekorativ va PVX Devor Panellari Boshqaruv Tizimi
 * Ta'minotchilar Moduli (Suppliers)
 */

const SuppliersModule = {
    searchQuery: '',

    init() {
        this.render();
    },

    render() {
        const container = document.getElementById('suppliersView');
        if (!container) return;

        const suppliers = this.getFilteredSuppliers();
        const products = Store.getProducts();

        container.innerHTML = `
            <!-- Toolbar -->
            <div class="section-toolbar">
                <div class="toolbar-left">
                    <div class="search-box">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                        <input type="text" id="supplierSearchInput" placeholder="Ta'minotchi, kompaniya yoki mahsulot turi bo'yicha qidirish..." value="${this.searchQuery}">
                    </div>
                </div>

                <div class="toolbar-right">
                    <div style="font-size: 0.8125rem; color: var(--text-muted); background: var(--surface); color: var(--text); padding: 7px 14px; border-radius: var(--radius); border: 1px solid var(--border-color);">
                        Hamkor zavodlar va ta'minotchilar: <strong style="color: var(--primary);">${suppliers.length} ta</strong>
                    </div>
                    <button class="btn btn-primary" onclick="SuppliersModule.openAddSupplierModal()">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        Yangi Ta'minotchi Qo'shish
                    </button>
                </div>
            </div>

            <!-- Ta'minotchilar Jadvali -->
            <div class="card">
                ${suppliers.length === 0 ? this.renderEmptyState() : this.renderTableView(suppliers, products)}
            </div>
        `;

        this.attachEventListeners();
    },

    getFilteredSuppliers() {
        let suppliers = Store.getSuppliers();

        if (this.searchQuery) {
            const q = Utils.normalizeSearch(this.searchQuery);
            suppliers = suppliers.filter(s =>
                Utils.normalizeSearch(s.name).includes(q) ||
                Utils.normalizeSearch(s.company).includes(q) ||
                Utils.normalizeSearch(s.contactPerson).includes(q) ||
                Utils.normalizeSearch(s.phone).includes(q) ||
                Utils.normalizeSearch(s.productTypes).includes(q)
            );
        }

        return suppliers;
    },

    renderTableView(suppliers, products) {
        return `
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Ta'minotchi / Zavod</th>
                            <th>Mas'ul Shaxs</th>
                            <th>Telefon</th>
                            <th>Yetkazib Beriladigan Panellar</th>
                            <th>Manzil</th>
                            <th>Ombordagi Mahsulotlari</th>
                            <th style="text-align: right;">Amallar</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${suppliers.map(s => {
                            const supplierProducts = products.filter(p => p.supplierId === s.id);
                            return `
                                <tr>
                                    <td data-label="Ta'minotchi / Zavod">
                                        <strong style="color: var(--text-main); font-size: 0.875rem;">${s.name}</strong><br>
                                        <small style="color: var(--text-muted);">${s.company || 'Kompaniya'}</small>
                                    </td>
                                    <td data-label="Mas'ul Shaxs">
                                        <div style="font-weight: 500;">${s.contactPerson || '-'}</div>
                                    </td>
                                    <td data-label="Telefon">
                                        <span style="font-weight: 600;">${s.phone ? Utils.formatPhone(s.phone) : '-'}</span>
                                    </td>
                                    <td data-label="Panellar">
                                        <div style="max-width: 240px; font-size: 0.8125rem; color: var(--text-main);" title="${s.productTypes || ''}">
                                            ${s.productTypes || '-'}
                                        </div>
                                    </td>
                                    <td data-label="Manzil">
                                        <small style="color: var(--text-muted);">${s.address || '-'}</small>
                                    </td>
                                    <td data-label="Omborda">
                                        <span class="badge badge-purple">${supplierProducts.length} xil panel</span>
                                    </td>
                                    <td data-label="Amallar" style="text-align: right;">
                                        <div class="table-actions" style="justify-content: flex-end;">
                                            <button class="btn btn-sm btn-outline" onclick="SuppliersModule.openEditSupplierModal('${s.id}')" title="Tahrirlash">
                                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 14px; height: 14px;"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                                            </button>
                                            <button class="btn btn-sm btn-outline" style="color: var(--danger);" onclick="SuppliersModule.deleteSupplier('${s.id}')" title="O'chirish">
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
            <div class="empty-state">
                <div class="empty-state-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
                </div>
                <div class="empty-state-title">Ta'minotchi topilmadi</div>
                <div class="empty-state-desc">Bunday ta'minotchi bazada mavjud emas. Yangi hamkor yoki zavodni qo'shishingiz mumkin.</div>
                <button class="btn btn-primary" onclick="SuppliersModule.openAddSupplierModal()">
                    + Yangi Ta'minotchi Qo'shish
                </button>
            </div>
        `;
    },

    attachEventListeners() {
        const searchInput = document.getElementById('supplierSearchInput');
        if (searchInput) {
            searchInput.addEventListener('input', Utils.debounce((e) => {
                this.searchQuery = e.target.value;
                this.render();
            }, 200));
        }
    },

    // ==========================================
    // MODALLAR
    // ==========================================
    openAddSupplierModal() {
        const form = document.getElementById('supplierForm');
        if (form) form.reset();

        document.getElementById('supplierFormModalTitle').textContent = "Yangi Ta'minotchi Qo'shish";
        document.getElementById('supFormId').value = '';

        Utils.openModal('supplierFormModal');
    },

    openEditSupplierModal(id) {
        const supplier = Store.getSupplierById(id);
        if (!supplier) return;

        document.getElementById('supplierFormModalTitle').textContent = "Ta'minotchi Ma'lumotlarini Tahrirlash";
        document.getElementById('supFormId').value = supplier.id;
        document.getElementById('supFormName').value = supplier.name;
        document.getElementById('supFormCompany').value = supplier.company || '';
        document.getElementById('supFormContactPerson').value = supplier.contactPerson || '';
        document.getElementById('supFormPhone').value = supplier.phone || '';
        document.getElementById('supFormProductTypes').value = supplier.productTypes || '';
        document.getElementById('supFormAddress').value = supplier.address || '';
        document.getElementById('supFormNotes').value = supplier.notes || '';

        Utils.openModal('supplierFormModal');
    },

    saveSupplierFromForm(event) {
        if (event) event.preventDefault();

        const id = document.getElementById('supFormId').value;
        const name = document.getElementById('supFormName').value.trim();
        const company = document.getElementById('supFormCompany').value.trim();
        const contactPerson = document.getElementById('supFormContactPerson').value.trim();
        const phone = document.getElementById('supFormPhone').value.trim();
        const productTypes = document.getElementById('supFormProductTypes').value.trim();
        const address = document.getElementById('supFormAddress').value.trim();
        const notes = document.getElementById('supFormNotes').value.trim();

        if (!name) {
            Utils.showToast("Ta'minotchi nomini kiritish shart!", "warning");
            return;
        }

        const supplierData = {
            name,
            company,
            contactPerson,
            phone,
            productTypes,
            address,
            notes
        };

        if (id) {
            Store.updateSupplier(id, supplierData);
            Utils.showToast("Ta'minotchi ma'lumotlari yangilandi", "success");
        } else {
            Store.addSupplier(supplierData);
            Utils.showToast("Yangi ta'minotchi muvaffaqiyatli qo'shildi", "success");
        }

        Utils.closeModal('supplierFormModal');
        this.render();
    },

    deleteSupplier(id) {
        const supplier = Store.getSupplierById(id);
        if (!supplier) return;

        Utils.confirmDialog({
            title: "Ta'minotchini o'chirish",
            message: `Haqiqatan ham <strong>"${supplier.name}"</strong> ta'minotchisini bazadan o'chirmoqchimisiz?`,
            confirmText: "Ha, o'chirilsin",
            type: "danger",
            onConfirm: () => {
                Store.deleteSupplier(id);
                Utils.showToast("Ta'minotchi o'chirildi", "success");
                this.render();
            }
        });
    }
};

window.SuppliersModule = SuppliersModule;
