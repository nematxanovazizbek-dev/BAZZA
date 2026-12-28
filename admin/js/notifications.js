/**
 * BAZZAR - Bildirishnomalar Moduli
 * Tugagan tovar, kam qolgan tovar, 30+ kunlik qarz va yangi vozvratlarni avtomatik hisoblaydi.
 * O'qilgan holat alohida localStorage kalitida saqlanadi; muammo hal bo'lsa bildirishnoma o'zi yo'qoladi.
 */

(function () {
    const READ_KEY = 'bazzar_notif_read_v1';

    const Notifications = {
        activeFilter: 'all', // 'all' | 'stock' | 'debt' | 'return'
        _isOpen: false,

        _getReadMap() {
            try {
                const raw = localStorage.getItem(READ_KEY);
                const parsed = raw ? JSON.parse(raw) : {};
                return parsed && typeof parsed === 'object' ? parsed : {};
            } catch (e) {
                return {};
            }
        },

        _saveReadMap(map) {
            try {
                localStorage.setItem(READ_KEY, JSON.stringify(map || {}));
            } catch (e) {}
        },

        getItems() {
            if (!window.Store) return [];
            const items = [];
            const rate = Store.getUsdRate();
            const readMap = this._getReadMap();

            // 1. Tugagan va kam qolgan mahsulotlar
            const products = Store.getProducts() || [];
            products.forEach(p => {
                if (!p || p.isArchived) return;
                const stock = Number(p.stock) || 0;
                const minStock = Number(p.minStock) || 5;
                const unit = p.unit || 'dona';

                if (stock <= 0) {
                    const id = `stock_out:${p.id}`;
                    items.push({
                        id,
                        category: 'stock',
                        tone: 'danger',
                        icon: '📦',
                        title: 'Tugagan mahsulot',
                        desc: `${p.name} — qoldiq 0 ${unit}`,
                        time: p.updatedAt || p.createdAt || '',
                        isRead: Boolean(readMap[id]),
                        targetView: 'products',
                        targetFilter: 'out',
                        targetId: p.id
                    });
                } else if (stock <= minStock) {
                    const id = `stock_low:${p.id}:${stock}`;
                    items.push({
                        id,
                        category: 'stock',
                        tone: 'warning',
                        icon: '⚠️',
                        title: 'Kam qolgan mahsulot',
                        desc: `${p.name} — ${stock} ${unit} (min: ${minStock})`,
                        time: p.updatedAt || p.createdAt || '',
                        isRead: Boolean(readMap[id]),
                        targetView: 'products',
                        targetFilter: 'low',
                        targetId: p.id
                    });
                }
            });

            // 2. 30 kundan eski qarzlar
            if (typeof Store.getUnifiedDebtEntries === 'function') {
                const debts = Store.getUnifiedDebtEntries() || [];
                debts.forEach(d => {
                    if (!d || d.isPaid || (Number(d.remainingUzs) || 0) <= 0) return;
                    if ((Number(d.ageDays) || 0) >= 30) {
                        const id = `debt_old:${d.uid}`;
                        const uzsStr = window.Utils ? Utils.formatMoney(d.remainingUzs) : `${d.remainingUzs} so'm`;
                        const usdVal = d.remainingUsd || (Math.round((d.remainingUzs / rate) * 100) / 100);
                        items.push({
                            id,
                            category: 'debt',
                            tone: 'danger',
                            icon: '📕',
                            title: `30+ kunlik qarz: ${d.customerName}`,
                            desc: `${uzsStr} ($${usdVal}) · ${d.ageDays} kun`,
                            time: d.date || '',
                            isRead: Boolean(readMap[id]),
                            targetView: 'debts',
                            targetId: d.uid
                        });
                    }
                });
            }

            // 3. Yangi qaytarilgan tovarlar (so'nggi 14 kun, eng yangi 15 ta)
            if (typeof Store.getReturns === 'function') {
                const returns = Store.getReturns() || [];
                const cutoffMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
                returns
                    .filter(r => r && new Date(r.date || 0).getTime() >= cutoffMs)
                    .slice(0, 15)
                    .forEach(r => {
                        const id = `return:${r.id}`;
                        const uzsStr = window.Utils ? Utils.formatMoney(r.totalAmount) : `${r.totalAmount} so'm`;
                        items.push({
                            id,
                            category: 'return',
                            tone: 'info',
                            icon: '↩️',
                            title: `Qaytarish: ${r.receiptNumber || r.id}`,
                            desc: `${r.customerName || 'Mijoz'} · ${r.totalQuantity || 0} ta · ${uzsStr}`,
                            time: r.date || '',
                            isRead: Boolean(readMap[id]),
                            targetView: 'returns',
                            targetId: r.id
                        });
                    });
            }

            return items;
        },

        updateBadge() {
            const badge = document.getElementById('topbarNotifBadge');
            if (!badge) return;
            const unreadCount = this.getItems().filter(i => !i.isRead).length;
            if (unreadCount > 0) {
                badge.style.display = 'inline-block';
                badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
            } else {
                badge.style.display = 'none';
            }
        },

        _ensureDrawer() {
            if (document.getElementById('notifDrawerOverlay')) return;
            const overlay = document.createElement('div');
            overlay.id = 'notifDrawerOverlay';
            overlay.className = 'notif-drawer-overlay';
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) this.close();
            });
            overlay.innerHTML = `<div class="notif-drawer" id="notifDrawer"></div>`;
            document.body.appendChild(overlay);
        },

        open() {
            this._ensureDrawer();
            this._isOpen = true;
            const overlay = document.getElementById('notifDrawerOverlay');
            if (overlay) overlay.classList.add('active');
            this.renderDrawer();
        },

        close() {
            this._isOpen = false;
            const overlay = document.getElementById('notifDrawerOverlay');
            if (overlay) overlay.classList.remove('active');
        },

        setFilter(filter) {
            this.activeFilter = filter;
            this.renderDrawer();
        },

        markAllRead() {
            const items = this.getItems();
            const map = this._getReadMap();
            items.forEach(i => { map[i.id] = true; });
            this._saveReadMap(map);
            this.updateBadge();
            this.renderDrawer();
        },

        openItem(id) {
            const items = this.getItems();
            const item = items.find(i => i.id === id);
            const map = this._getReadMap();
            map[id] = true;
            this._saveReadMap(map);
            this.updateBadge();
            this.close();

            if (!item || !window.App) return;
            App.navigateTo(item.targetView);

            setTimeout(() => {
                if (item.targetView === 'products' && window.ProductsModule) {
                    if (item.targetFilter && typeof ProductsModule.setStockFilter === 'function') {
                        ProductsModule.setStockFilter(item.targetFilter);
                    }
                    if (item.targetId && typeof ProductsModule.openEditProductModal === 'function') {
                        ProductsModule.openEditProductModal(item.targetId);
                    }
                } else if (item.targetView === 'debts' && window.DebtsModule && item.targetId) {
                    if (typeof DebtsModule.openPaySingleEntryModal === 'function') {
                        DebtsModule.openPaySingleEntryModal(item.targetId);
                    }
                }
            }, 120);
        },

        _formatTime(iso) {
            if (!iso) return '';
            try {
                if (window.Utils && typeof Utils.formatDateTime === 'function') {
                    return Utils.formatDateTime(iso);
                }
                return new Date(iso).toLocaleDateString('uz-UZ');
            } catch (e) {
                return '';
            }
        },

        renderDrawer() {
            const drawer = document.getElementById('notifDrawer');
            if (!drawer) return;

            const all = this.getItems();
            const filtered = this.activeFilter === 'all'
                ? all
                : all.filter(i => i.category === this.activeFilter);

            const esc = (s) => (window.Utils ? Utils.escapeHtml(s) : String(s || ''));
            const filters = [
                { key: 'all', label: `Hammasi (${all.length})` },
                { key: 'stock', label: `Ombor (${all.filter(i => i.category === 'stock').length})` },
                { key: 'debt', label: `Qarz (${all.filter(i => i.category === 'debt').length})` },
                { key: 'return', label: `Qaytarish (${all.filter(i => i.category === 'return').length})` }
            ];

            drawer.innerHTML = `
                <div class="notif-drawer-header">
                    <div class="notif-drawer-title">
                        <span>🔔 Bildirishnomalar</span>
                    </div>
                    <div class="notif-drawer-actions">
                        ${all.some(i => !i.isRead) ? `<button type="button" class="notif-read-all-btn" onclick="Notifications.markAllRead()">Hammasini o'qildi</button>` : ''}
                        <button type="button" class="notif-close-btn" onclick="Notifications.close()" aria-label="Yopish">&times;</button>
                    </div>
                </div>
                <div class="notif-filter-bar">
                    ${filters.map(f => `
                        <button type="button" class="notif-filter-pill ${this.activeFilter === f.key ? 'active' : ''}" onclick="Notifications.setFilter('${f.key}')">
                            ${f.label}
                        </button>
                    `).join('')}
                </div>
                <div class="notif-list">
                    ${filtered.length === 0 ? `<div class="notif-empty">Hozircha bildirishnomalar yo'q</div>` : filtered.map(item => `
                        <button type="button" class="notif-item ${item.isRead ? 'read' : 'unread'} tone-${item.tone}" onclick="Notifications.openItem('${esc(item.id)}')">
                            <div class="notif-item-icon tone-${item.tone}">${item.icon}</div>
                            <div class="notif-item-body">
                                <div class="notif-item-title">${esc(item.title)}</div>
                                <div class="notif-item-desc">${esc(item.desc)}</div>
                                ${item.time ? `<div class="notif-item-time">${esc(this._formatTime(item.time))}</div>` : ''}
                            </div>
                        </button>
                    `).join('')}
                </div>
            `;
        }
    };

    window.Notifications = Notifications;
})();
