/**
 * BAZZAR - Supabase Cloud Sync, Atomar Savdo Tranzaksiyasi va 1 Martalik Migratsiya
 */
(function () {
    if (typeof StoreManager === 'undefined') return;

    const proto = StoreManager.prototype;

    function getSbHelper() {
        return (typeof window !== 'undefined' && window.BazzarSupabase) ? window.BazzarSupabase : null;
    }

    function getAuthCtx(store) {
        const sbHelper = getSbHelper();
        const sb = sbHelper ? sbHelper.getClient() : null;
        const storeId = store._getActiveAuthStoreId();
        const userId = (typeof window !== 'undefined' && window.Auth && window.Auth.user) ? window.Auth.user.id : null;
        return { sbHelper, sb, storeId, userId };
    }

    function notifyCloudFailure(label, err) {
        const sbHelper = getSbHelper();
        if (sbHelper && typeof sbHelper.notifyError === 'function') {
            return sbHelper.notifyError(label, err);
        }
        const msg = (label ? label + ': ' : '') + ((err && err.message) || 'Bulutga saqlashda xatolik.');
        if (typeof window !== 'undefined' && window.Utils && typeof window.Utils.showToast === 'function') {
            window.Utils.showToast(msg, 'error', 5000);
        }
        return msg;
    }

    function checkOnlineOrNotify(label) {
        const sbHelper = getSbHelper();
        if (sbHelper && !sbHelper.isOnline()) {
            notifyCloudFailure(label, new Error("Internet aloqasi yo'q! Ma'lumot bulutga saqlanmadi."));
            return false;
        }
        return true;
    }

    function productToRow(storeId, p) {
        return {
            store_id: storeId,
            client_id: String(p.id),
            name: String(p.name || ''),
            category: String(p.category || ''),
            model: String(p.model || ''),
            barcode: String(p.barcode || ''),
            color: String(p.color || ''),
            size: String(p.size || p.dimensions || ''),
            length_m: p.lengthM !== null && p.lengthM !== undefined && p.lengthM !== '' ? Number(p.lengthM) : null,
            width_cm: p.widthCm !== null && p.widthCm !== undefined && p.widthCm !== '' ? Number(p.widthCm) : null,
            thickness_cm: p.thicknessCm !== null && p.thicknessCm !== undefined && p.thicknessCm !== '' ? Number(p.thicknessCm) : null,
            piece_m2: Number(p.pieceM2) || 0,
            unit: String(p.unit || p.priceUnit || 'dona'),
            price_unit: String(p.priceUnit || p.unit || 'dona'),
            price_currency: String(p.priceCurrency || 'UZS').toUpperCase(),
            buy_price_usd: Number(p.buyPriceUsd) || 0,
            sell_price_usd: Number(p.sellPriceUsd) || 0,
            buy_price: Number(p.buyPrice) || 0,
            sell_price: Number(p.sellPrice) || 0,
            stock: Number(p.stock) || 0,
            min_stock: Number(p.minStock ?? 5),
            is_published: p.isPublished !== false,
            is_archived: Boolean(p.isArchived),
            is_featured: Boolean(p.isFeatured),
            badge: String(p.badge || ''),
            supplier_id: String(p.supplierId || ''),
            supplier_name: String(p.supplierName || ''),
            image: String(p.image || 'default-panel'),
            description: String(p.description || ''),
            updated_at: new Date().toISOString()
        };
    }

    function rowToProduct(r) {
        const priceUnit = (r.price_unit || r.unit) === 'm²' ? 'm²' : 'dona';
        return {
            id: r.client_id,
            name: r.name || '',
            category: r.category || '',
            model: r.model || '',
            barcode: r.barcode || '',
            color: r.color || '',
            size: r.size || '',
            dimensions: r.size || '',
            lengthM: r.length_m !== null && r.length_m !== undefined ? Number(r.length_m) : null,
            widthCm: r.width_cm !== null && r.width_cm !== undefined ? Number(r.width_cm) : null,
            thicknessCm: r.thickness_cm !== null && r.thickness_cm !== undefined ? Number(r.thickness_cm) : null,
            pieceM2: Number(r.piece_m2) || 0,
            unit: priceUnit,
            priceUnit,
            priceCurrency: (r.price_currency || 'UZS').toUpperCase(),
            buyPriceUsd: Number(r.buy_price_usd) || 0,
            sellPriceUsd: Number(r.sell_price_usd) || 0,
            buyPrice: Number(r.buy_price) || 0,
            sellPrice: Number(r.sell_price) || 0,
            price: Number(r.sell_price) || 0,
            stock: Number(r.stock) || 0,
            minStock: Number(r.min_stock ?? 5),
            isPublished: r.is_published !== false,
            isArchived: Boolean(r.is_archived),
            isFeatured: Boolean(r.is_featured),
            badge: r.badge || '',
            supplierId: r.supplier_id || '',
            supplierName: r.supplier_name || '',
            image: r.image || 'default-panel',
            description: r.description || '',
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.updated_at || r.created_at || new Date().toISOString()
        };
    }

    function customerToRow(storeId, c) {
        return {
            store_id: storeId,
            client_id: String(c.id),
            name: String(c.name || ''),
            phone: String(c.phone || ''),
            shop_name: String(c.shopName || ''),
            address: String(c.address || ''),
            status: String(c.status || 'active'),
            debt: Number(c.debt) || 0,
            debt_usd: Number(c.debtUsd) || 0,
            total_spent: Number(c.totalSpent) || 0,
            orders_count: parseInt(c.ordersCount, 10) || 0,
            last_purchase: c.lastPurchase || null,
            notes: String(c.notes || ''),
            updated_at: new Date().toISOString()
        };
    }

    function rowToCustomer(r) {
        return {
            id: r.client_id,
            name: r.name || '',
            phone: r.phone || '',
            shopName: r.shop_name || '',
            address: r.address || '',
            status: r.status || 'active',
            debt: Number(r.debt) || 0,
            debtUsd: Number(r.debt_usd) || 0,
            totalSpent: Number(r.total_spent) || 0,
            ordersCount: parseInt(r.orders_count, 10) || 0,
            lastPurchase: r.last_purchase || null,
            notes: r.notes || '',
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.updated_at || r.created_at || new Date().toISOString()
        };
    }

    function supplierToRow(storeId, s) {
        return {
            store_id: storeId,
            client_id: String(s.id),
            name: String(s.name || ''),
            contact_person: String(s.contactPerson || ''),
            phone: String(s.phone || ''),
            company: String(s.company || ''),
            product_types: String(s.productTypes || ''),
            address: String(s.address || ''),
            notes: String(s.notes || ''),
            updated_at: new Date().toISOString()
        };
    }

    function rowToSupplier(r) {
        return {
            id: r.client_id,
            name: r.name || '',
            contactPerson: r.contact_person || '',
            phone: r.phone || '',
            company: r.company || '',
            productTypes: r.product_types || '',
            address: r.address || '',
            notes: r.notes || '',
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.updated_at || r.created_at || new Date().toISOString()
        };
    }

    function saleToRow(storeId, userId, s) {
        return {
            store_id: storeId,
            client_id: String(s.id),
            receipt_sequence: parseInt(s.receiptSequence, 10) || 0,
            receipt_number: String(s.receiptNumber || ''),
            legacy_receipt_number: s.legacyReceiptNumber || null,
            date: s.date || new Date().toISOString(),
            customer_id: s.customerId || null,
            customer_name: String(s.customerName || 'Chakana xaridor'),
            customer_phone: String(s.customerPhone || ''),
            items: Array.isArray(s.items) ? s.items : [],
            sale_currency: String(s.saleCurrency || 'UZS').toUpperCase(),
            exchange_rate: Number(s.exchangeRate) || 12850,
            subtotal: Number(s.subtotal) || 0,
            subtotal_usd: Number(s.subtotalUsd) || 0,
            discount: Number(s.discount) || 0,
            discount_usd: Number(s.discountUsd) || 0,
            total_amount: Number(s.totalAmount) || 0,
            total_amount_usd: Number(s.totalAmountUsd) || 0,
            total_cost: Number(s.totalCost) || 0,
            total_cost_usd: Number(s.totalCostUsd) || 0,
            profit: Number(s.profit) || 0,
            profit_usd: Number(s.profitUsd) || 0,
            paid_amount: Number(s.paidAmount) || 0,
            paid_amount_usd: Number(s.paidAmountUsd) || 0,
            debt_total: Number(s.debtTotal) || 0,
            debt_total_usd: Number(s.debtTotalUsd) || 0,
            debt_paid: Number(s.debtPaid) || 0,
            debt_paid_usd: Number(s.debtPaidUsd) || 0,
            is_debt_paid: Boolean(s.isDebtPaid),
            debt_paid_at: s.debtPaidAt || null,
            payment_method: String(s.paymentMethod || 'cash'),
            payment_breakdown: s.paymentBreakdown || null,
            seller: String(s.seller || 'Kassir'),
            created_by: s.createdBy || userId || null,
            notes: String(s.notes || ''),
            status: String(s.status || 'completed'),
            has_partial_return: Boolean(s.hasPartialReturn),
            returned_total: Number(s.returnedTotal) || 0,
            returned_total_usd: Number(s.returnedTotalUsd) || 0,
            refunded_at: s.refundedAt || null,
            updated_at: new Date().toISOString()
        };
    }

    function rowToSale(r) {
        return {
            id: r.client_id,
            receiptSequence: parseInt(r.receipt_sequence, 10) || 0,
            receiptNumber: r.receipt_number || '',
            legacyReceiptNumber: r.legacy_receipt_number || null,
            date: r.date || r.created_at || new Date().toISOString(),
            customerId: r.customer_id || null,
            customerName: r.customer_name || 'Chakana xaridor',
            customerPhone: r.customer_phone || '',
            items: Array.isArray(r.items) ? r.items : [],
            saleCurrency: (r.sale_currency || 'UZS').toUpperCase(),
            exchangeRate: Number(r.exchange_rate) || 12850,
            subtotal: Number(r.subtotal) || 0,
            subtotalUsd: Number(r.subtotal_usd) || 0,
            discount: Number(r.discount) || 0,
            discountUsd: Number(r.discount_usd) || 0,
            totalAmount: Number(r.total_amount) || 0,
            totalAmountUsd: Number(r.total_amount_usd) || 0,
            totalCost: Number(r.total_cost) || 0,
            totalCostUsd: Number(r.total_cost_usd) || 0,
            profit: Number(r.profit) || 0,
            profitUsd: Number(r.profit_usd) || 0,
            paidAmount: Number(r.paid_amount) || 0,
            paidAmountUsd: Number(r.paid_amount_usd) || 0,
            debtTotal: Number(r.debt_total) || 0,
            debtTotalUsd: Number(r.debt_total_usd) || 0,
            debtPaid: Number(r.debt_paid) || 0,
            debtPaidUsd: Number(r.debt_paid_usd) || 0,
            isDebtPaid: Boolean(r.is_debt_paid),
            debtPaidAt: r.debt_paid_at || null,
            paymentMethod: r.payment_method || 'cash',
            paymentBreakdown: r.payment_breakdown || null,
            seller: r.seller || 'Kassir',
            createdBy: r.created_by || null,
            notes: r.notes || '',
            status: r.status || 'completed',
            hasPartialReturn: Boolean(r.has_partial_return),
            returnedTotal: Number(r.returned_total) || 0,
            returnedTotalUsd: Number(r.returned_total_usd) || 0,
            refundedAt: r.refunded_at || null,
            createdAt: r.created_at || r.date || new Date().toISOString(),
            updatedAt: r.updated_at || r.created_at || new Date().toISOString()
        };
    }

    function debtToRow(storeId, userId, d) {
        return {
            store_id: storeId,
            client_id: String(d.id),
            customer_id: d.customerId || null,
            customer_name: String(d.customerName || 'Mijoz'),
            customer_phone: String(d.customerPhone || ''),
            currency: String(d.currency || 'UZS').toUpperCase(),
            exchange_rate: Number(d.exchangeRate) || 12850,
            amount: Number(d.amount) || 0,
            amount_usd: Number(d.amountUsd) || 0,
            paid_amount: Number(d.paidAmount) || 0,
            paid_amount_usd: Number(d.paidAmountUsd) || 0,
            status: String(d.status || 'open'),
            date: d.date || new Date().toISOString(),
            note: String(d.note || ''),
            legacy_balance: Boolean(d.legacyBalance),
            paid_at: d.paidAt || null,
            created_by: d.createdBy || userId || null,
            updated_at: new Date().toISOString()
        };
    }

    function rowToDebt(r) {
        return {
            id: r.client_id,
            customerId: r.customer_id || null,
            customerName: r.customer_name || 'Mijoz',
            customerPhone: r.customer_phone || '',
            currency: (r.currency || 'UZS').toUpperCase(),
            exchangeRate: Number(r.exchange_rate) || 12850,
            amount: Number(r.amount) || 0,
            amountUsd: Number(r.amount_usd) || 0,
            paidAmount: Number(r.paid_amount) || 0,
            paidAmountUsd: Number(r.paid_amount_usd) || 0,
            status: r.status || 'open',
            date: r.date || r.created_at || new Date().toISOString(),
            note: r.note || '',
            legacyBalance: Boolean(r.legacy_balance),
            paidAt: r.paid_at || null,
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.updated_at || r.created_at || new Date().toISOString()
        };
    }

    function debtPaymentToRow(storeId, userId, p) {
        return {
            store_id: storeId,
            client_id: String(p.id),
            target_uid: String(p.targetUid || ''),
            sale_id: p.saleId || null,
            debt_id: p.debtId || null,
            receipt_number: String(p.receiptNumber || ''),
            customer_id: p.customerId || null,
            customer_name: String(p.customerName || 'Mijoz'),
            customer_phone: String(p.customerPhone || ''),
            currency: String(p.currency || 'UZS').toUpperCase(),
            exchange_rate: Number(p.exchangeRate) || 12850,
            amount: Number(p.amount) || 0,
            amount_usd: Number(p.amountUsd) || 0,
            payment_method: String(p.paymentMethod || 'cash'),
            date: p.date || new Date().toISOString(),
            note: String(p.note || ''),
            created_by: p.createdBy || userId || null
        };
    }

    function rowToDebtPayment(r) {
        return {
            id: r.client_id,
            targetUid: r.target_uid || '',
            saleId: r.sale_id || null,
            debtId: r.debt_id || null,
            receiptNumber: r.receipt_number || '',
            customerId: r.customer_id || null,
            customerName: r.customer_name || 'Mijoz',
            customerPhone: r.customer_phone || '',
            currency: (r.currency || 'UZS').toUpperCase(),
            exchangeRate: Number(r.exchange_rate) || 12850,
            amount: Number(r.amount) || 0,
            amountUsd: Number(r.amount_usd) || 0,
            paymentMethod: r.payment_method || 'cash',
            date: r.date || r.created_at || new Date().toISOString(),
            note: r.note || '',
            createdAt: r.created_at || new Date().toISOString()
        };
    }

    function returnToRow(storeId, userId, ret) {
        return {
            store_id: storeId,
            client_id: String(ret.id),
            sale_id: String(ret.saleId || ''),
            receipt_number: String(ret.receiptNumber || ''),
            date: ret.date || new Date().toISOString(),
            customer_id: ret.customerId || null,
            customer_name: String(ret.customerName || 'Chakana xaridor'),
            customer_phone: String(ret.customerPhone || ''),
            currency: String(ret.currency || 'UZS').toUpperCase(),
            exchange_rate: Number(ret.exchangeRate) || 12850,
            items: Array.isArray(ret.items) ? ret.items : [],
            total_quantity: Number(ret.totalQuantity) || 0,
            total_amount: Number(ret.totalAmount) || 0,
            total_amount_usd: Number(ret.totalAmountUsd) || 0,
            reason: String(ret.reason || ''),
            created_by: ret.createdBy || userId || null
        };
    }

    function rowToReturn(r) {
        return {
            id: r.client_id,
            saleId: r.sale_id || '',
            receiptNumber: r.receipt_number || '',
            date: r.date || r.created_at || new Date().toISOString(),
            customerId: r.customer_id || null,
            customerName: r.customer_name || 'Chakana xaridor',
            customerPhone: r.customer_phone || '',
            currency: (r.currency || 'UZS').toUpperCase(),
            exchangeRate: Number(r.exchange_rate) || 12850,
            items: Array.isArray(r.items) ? r.items : [],
            totalQuantity: Number(r.total_quantity) || 0,
            totalAmount: Number(r.total_amount) || 0,
            totalAmountUsd: Number(r.total_amount_usd) || 0,
            reason: r.reason || '',
            createdAt: r.created_at || new Date().toISOString()
        };
    }

    function expenseToRow(storeId, userId, e) {
        return {
            store_id: storeId,
            client_id: String(e.id),
            title: String(e.title || ''),
            category: String(e.category || 'Boshqa'),
            currency: String(e.currency || 'UZS').toUpperCase(),
            exchange_rate: Number(e.exchangeRate) || 12850,
            amount: Number(e.amount) || 0,
            amount_usd: Number(e.amountUsd) || 0,
            date: String(e.date || new Date().toISOString().slice(0, 10)),
            note: String(e.note || ''),
            created_by: e.createdBy || userId || null,
            updated_at: new Date().toISOString()
        };
    }

    function rowToExpense(r) {
        return {
            id: r.client_id,
            title: r.title || '',
            category: r.category || 'Boshqa',
            currency: (r.currency || 'UZS').toUpperCase(),
            exchangeRate: Number(r.exchange_rate) || 12850,
            amount: Number(r.amount) || 0,
            amountUsd: Number(r.amount_usd) || 0,
            date: r.date || '',
            note: r.note || '',
            createdAt: r.created_at || new Date().toISOString(),
            updatedAt: r.updated_at || r.created_at || new Date().toISOString()
        };
    }

    function settingsToStorePatch(s) {
        const patch = { updated_at: new Date().toISOString() };
        if (s.companyName !== undefined) patch.name = String(s.companyName || 'BAZZAR');
        if (s.companyTagline !== undefined) patch.tagline = String(s.companyTagline || '');
        if (s.phone !== undefined) patch.phone = String(s.phone || '');
        if (s.phoneSecondary !== undefined) patch.phone_secondary = String(s.phoneSecondary || '');
        if (s.address !== undefined) patch.address = String(s.address || '');
        if (s.logo !== undefined) patch.logo = String(s.logo || '');
        if (s.currency !== undefined) patch.currency = String(s.currency || "so'm");
        if (s.currencyMode !== undefined) patch.currency_mode = String(s.currencyMode || 'both');
        if (s.usdRate !== undefined) patch.usd_rate = Number(s.usdRate) || 12850;
        if (s.autoUsdSync !== undefined) patch.auto_usd_sync = Boolean(s.autoUsdSync);
        if (s.usdRateType !== undefined) patch.usd_rate_type = String(s.usdRateType || 'sell');
        if (s.usdChannelUrl !== undefined) patch.usd_channel_url = String(s.usdChannelUrl || '');
        if (s.usdBuyRate !== undefined) patch.usd_buy_rate = s.usdBuyRate !== null ? Number(s.usdBuyRate) : null;
        if (s.usdSellRate !== undefined) patch.usd_sell_rate = s.usdSellRate !== null ? Number(s.usdSellRate) : null;
        if (s.usdPostTime !== undefined) patch.usd_post_time = String(s.usdPostTime || '');
        if (s.usdRateUpdatedAt !== undefined) patch.usd_rate_updated_at = s.usdRateUpdatedAt || null;
        if (s.receiptFooter !== undefined) patch.receipt_footer = String(s.receiptFooter || '');
        if (s.returnPolicy !== undefined) patch.return_policy = String(s.returnPolicy || '');
        if (s.taxRate !== undefined) patch.tax_rate = Number(s.taxRate) || 0;
        if (s.sellerName !== undefined) patch.seller_name = String(s.sellerName || 'Kassir');
        if (s.posBarcodeEnabled !== undefined) patch.pos_barcode_enabled = Boolean(s.posBarcodeEnabled);
        if (s.showCartProfit !== undefined) patch.show_cart_profit = Boolean(s.showCartProfit);
        if (s.allowNegativeStock !== undefined) patch.allow_negative_stock = Boolean(s.allowNegativeStock);
        if (s.showCostOnReceipt !== undefined) patch.show_cost_on_receipt = Boolean(s.showCostOnReceipt);
        if (s.receiptWidth !== undefined) patch.receipt_width = String(s.receiptWidth || '80');
        if (s.showReceiptQr !== undefined) patch.show_receipt_qr = Boolean(s.showReceiptQr);
        if (s.autoPrintReceipt !== undefined) patch.auto_print_receipt = Boolean(s.autoPrintReceipt);
        if (s.themeMode !== undefined) patch.theme_mode = String(s.themeMode || 'system');
        if (s.textScale !== undefined) patch.text_scale = parseInt(s.textScale, 10) || 100;
        return patch;
    }

    function storeRowToSettings(r, currentSettings) {
        return {
            ...(SEED_DATA.settings || {}),
            ...(currentSettings || {}),
            companyName: r.name || (currentSettings && currentSettings.companyName) || 'BAZZAR',
            companyTagline: r.tagline ?? (currentSettings && currentSettings.companyTagline) ?? '',
            phone: r.phone ?? '',
            phoneSecondary: r.phone_secondary ?? '',
            address: r.address ?? '',
            logo: r.logo ?? '',
            currency: r.currency || "so'm",
            currencyMode: r.currency_mode || 'both',
            usdRate: Number(r.usd_rate) || 12850,
            autoUsdSync: r.auto_usd_sync !== false,
            usdRateType: r.usd_rate_type || 'sell',
            usdChannelUrl: r.usd_channel_url || 'https://t.me/Namangan_Dollar_rasmiy',
            usdBuyRate: r.usd_buy_rate !== null && r.usd_buy_rate !== undefined ? Number(r.usd_buy_rate) : null,
            usdSellRate: r.usd_sell_rate !== null && r.usd_sell_rate !== undefined ? Number(r.usd_sell_rate) : null,
            usdPostTime: r.usd_post_time || '',
            usdRateUpdatedAt: r.usd_rate_updated_at || null,
            receiptFooter: r.receipt_footer || 'Xaridingiz uchun tashakkur!',
            returnPolicy: r.return_policy || 'Qaytarib berish muddati: 3 kun (chek va buzilmagan tovar bilan)',
            taxRate: Number(r.tax_rate) || 0,
            sellerName: r.seller_name || 'Kassir',
            posBarcodeEnabled: r.pos_barcode_enabled !== false,
            showCartProfit: Boolean(r.show_cart_profit),
            allowNegativeStock: Boolean(r.allow_negative_stock),
            showCostOnReceipt: Boolean(r.show_cost_on_receipt),
            receiptWidth: String(r.receipt_width || '80'),
            showReceiptQr: Boolean(r.show_receipt_qr),
            autoPrintReceipt: Boolean(r.auto_print_receipt),
            themeMode: r.theme_mode || 'system',
            textScale: parseInt(r.text_scale, 10) || 100
        };
    }

    window._BazzarCloudMappers = {
        getSbHelper, getAuthCtx, notifyCloudFailure, checkOnlineOrNotify,
        productToRow, rowToProduct, customerToRow, rowToCustomer,
        supplierToRow, rowToSupplier, saleToRow, rowToSale,
        debtToRow, rowToDebt, debtPaymentToRow, rowToDebtPayment,
        returnToRow, rowToReturn, expenseToRow, rowToExpense,
        settingsToStorePatch, storeRowToSettings
    };
})();

(function () {
    if (typeof StoreManager === 'undefined' || !window._BazzarCloudMappers) return;
    const proto = StoreManager.prototype;
    const {
        getSbHelper, getAuthCtx, notifyCloudFailure, checkOnlineOrNotify,
        productToRow, rowToProduct, customerToRow, rowToCustomer,
        supplierToRow, rowToSupplier, saleToRow, rowToSale,
        debtToRow, rowToDebt, debtPaymentToRow, rowToDebtPayment,
        returnToRow, rowToReturn, expenseToRow, rowToExpense,
        settingsToStorePatch, storeRowToSettings
    } = window._BazzarCloudMappers;

    proto._cloudUpsert = async function (table, rows, label, conflictCols = 'store_id,client_id') {
        if (this._cloudSuppressPush) return true;
        const { sb, storeId } = getAuthCtx(this);
        if (!sb || !storeId) return false;
        const arr = Array.isArray(rows) ? rows : [rows];
        if (arr.length === 0) return true;
        if (!checkOnlineOrNotify(label)) return false;
        try {
            const { error } = await sb.from(table).upsert(arr, { onConflict: conflictCols });
            if (error) throw error;
            return true;
        } catch (err) {
            notifyCloudFailure(label, err);
            return false;
        }
    };

    proto._cloudDeleteByClientId = async function (table, clientId, label) {
        if (this._cloudSuppressPush) return true;
        const { sb, storeId } = getAuthCtx(this);
        if (!sb || !storeId || !clientId) return false;
        if (!checkOnlineOrNotify(label)) return false;
        try {
            const { error } = await sb.from(table).delete().eq('store_id', storeId).eq('client_id', String(clientId));
            if (error) throw error;
            return true;
        } catch (err) {
            notifyCloudFailure(label, err);
            return false;
        }
    };

    proto._refreshActiveUI = function () {
        if (typeof window === 'undefined') return;
        try {
            if (window.App && typeof window.App.applyCompanyInfo === 'function') {
                window.App.applyCompanyInfo();
            }
            const view = window.App && window.App.currentView;
            const map = {
                dashboard: window.DashboardModule,
                products: window.ProductsModule,
                pos: window.POSModule,
                sales: window.SalesModule,
                customers: window.CustomersModule,
                debts: window.DebtsModule,
                returns: window.ReturnsModule,
                suppliers: window.SuppliersModule,
                expenses: window.ExpensesModule,
                reports: window.ReportsModule,
                settings: window.SettingsModule
            };
            if (view === 'profile' && window.SettingsModule && typeof window.SettingsModule.renderProfileView === 'function') {
                window.SettingsModule.renderProfileView();
            } else if (view && map[view] && typeof map[view].render === 'function') {
                map[view].render();
            }
        } catch (e) {}
    };

    // 1. Bulutdan barcha ma'lumotlarni tortish (telefon va noutbukda bir xil ma'lumot)
    proto.syncAllFromCloud = async function (explicitStoreId = null, { silent = true } = {}) {
        const { sbHelper, sb, storeId: authStoreId } = getAuthCtx(this);
        const storeId = explicitStoreId || authStoreId;
        if (!sb || !storeId) return false;

        if (sbHelper && !sbHelper.isOnline()) {
            if (!silent) notifyCloudFailure("Bulutdan yuklash", new Error("Internet aloqasi yo'q!"));
            return false;
        }

        if (this._cloudSyncPromise) return this._cloudSyncPromise;

        this._cloudSyncPromise = (async () => {
            try {
                const prevStoreId = this._getRaw(STORAGE_KEYS.ACTIVE_STORE_ID);
                const isStoreSwitch = Boolean(prevStoreId && prevStoreId !== storeId);
                this._setRaw(STORAGE_KEYS.ACTIVE_STORE_ID, storeId);

                const [
                    storeRes, catsRes, prodsRes, custsRes, suppsRes,
                    salesRes, debtsRes, paysRes, retsRes, expsRes
                ] = await Promise.all([
                    sb.from('stores').select('*').eq('id', storeId).maybeSingle(),
                    sb.from('categories').select('name, color, sort_order').eq('store_id', storeId).order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
                    sb.from('products').select('*').eq('store_id', storeId).order('created_at', { ascending: false }),
                    sb.from('customers').select('*').eq('store_id', storeId).order('created_at', { ascending: false }),
                    sb.from('suppliers').select('*').eq('store_id', storeId).order('created_at', { ascending: false }),
                    sb.from('sales').select('*').eq('store_id', storeId).order('date', { ascending: false }),
                    sb.from('debts').select('*').eq('store_id', storeId).order('date', { ascending: false }),
                    sb.from('debt_payments').select('*').eq('store_id', storeId).order('date', { ascending: false }),
                    sb.from('returns').select('*').eq('store_id', storeId).order('date', { ascending: false }),
                    sb.from('expenses').select('*').eq('store_id', storeId).order('created_at', { ascending: false })
                ]);

                const firstErr = [storeRes, catsRes, prodsRes, custsRes, suppsRes, salesRes, debtsRes, paysRes, retsRes, expsRes].find(r => r && r.error);
                if (firstErr && firstErr.error) throw firstErr.error;

                this._cloudSuppressPush = true;
                try {
                    if (storeRes.data) {
                        const mergedSettings = storeRowToSettings(storeRes.data, isStoreSwitch ? SEED_DATA.settings : this.getSettings());
                        let localScale = null;
                        try {
                            const rawLocal = localStorage.getItem('bazzar_text_scale') || (window.AndroidBridge && window.AndroidBridge.getData ? window.AndroidBridge.getData('bazzar_text_scale') : '');
                            const numLocal = Number(rawLocal);
                            if (numLocal === 90 || numLocal === 100 || numLocal === 110) {
                                localScale = numLocal;
                            }
                        } catch (e) {}
                        if (localScale !== null) {
                            mergedSettings.textScale = localScale;
                        } else if (typeof window !== 'undefined' && window.Theme && typeof window.Theme.applyTextScale === 'function') {
                            window.Theme.applyTextScale(mergedSettings.textScale);
                        }
                        this._set(STORAGE_KEYS.SETTINGS, mergedSettings);
                        const cloudCounter = parseInt(storeRes.data.receipt_counter, 10) || 0;
                        this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(cloudCounter));
                        if (window.Auth && window.Auth.store) {
                            window.Auth.store = { ...window.Auth.store, ...storeRes.data };
                        }
                    }

                    const cloudCats = (catsRes.data || []).map((r, idx) => ({
                        name: this.normalizeCategoryName(r.name),
                        color: r.color || CATEGORY_COLOR_PALETTE[idx % CATEGORY_COLOR_PALETTE.length]
                    })).filter(c => c.name);
                    this.saveCategories(cloudCats, { skipCloudPush: true });
                    this._setRaw(`bozor_categories_synced_${storeId}`, '1');

                    this._set(STORAGE_KEYS.PRODUCTS, (prodsRes.data || []).map(rowToProduct));
                    this._set(STORAGE_KEYS.CUSTOMERS, (custsRes.data || []).map(rowToCustomer));
                    this._set(STORAGE_KEYS.SUPPLIERS, (suppsRes.data || []).map(rowToSupplier));
                    this._set(STORAGE_KEYS.SALES, (salesRes.data || []).map(rowToSale));
                    this._set(STORAGE_KEYS.DEBTS, (debtsRes.data || []).map(rowToDebt));
                    this._set(STORAGE_KEYS.DEBT_PAYMENTS, (paysRes.data || []).map(rowToDebtPayment));
                    this._set(STORAGE_KEYS.RETURNS, (retsRes.data || []).map(rowToReturn));
                    this._set(STORAGE_KEYS.EXPENSES, (expsRes.data || []).map(rowToExpense));
                } finally {
                    this._cloudSuppressPush = false;
                }

                this._lastCloudSyncAt = Date.now();
                this.notify();
                this._refreshActiveUI();

                if (!silent && window.Utils && typeof window.Utils.showToast === 'function') {
                    window.Utils.showToast("Bulutdan ma'lumotlar yangilandi!", "success", 2200);
                }
                return true;
            } catch (err) {
                notifyCloudFailure("Bulutdan ma'lumotlarni yuklashda xatolik", err);
                return false;
            } finally {
                this._cloudSyncPromise = null;
            }
        })();

        return this._cloudSyncPromise;
    };

    // 2. 4-qadam: Mavjud localStorage ma'lumotlarini 1 marta bazaga ko'chirish (takror yozilmasin, eski ma'lumot o'chirilmasin)
    proto.getCloudMigrationStatus = function () {
        const storeId = this._getActiveAuthStoreId();
        if (!storeId) return { migrated: false, migratedAt: null };
        const ts = this._getRaw(`bazzar_cloud_migrated_${storeId}`);
        return { migrated: Boolean(ts), migratedAt: ts || null };
    };

    proto.migrateLocalDataToCloud = async function () {
        const { sbHelper, sb, storeId, userId } = getAuthCtx(this);
        if (!sb || !storeId) {
            throw new Error("Ko'chirish uchun avval email va parol bilan tizimga kiring.");
        }
        if (sbHelper && !sbHelper.isOnline()) {
            throw new Error("Internet aloqasi yo'q! Ma'lumotlarni ko'chirish uchun internet kerak.");
        }

        const local = this.exportAllData();
        const counts = {
            categories: 0, suppliers: 0, customers: 0, products: 0,
            sales: 0, debts: 0, debtPayments: 0, returns: 0, expenses: 0, uploadedImages: 0
        };

        if (local.settings && typeof local.settings === 'object') {
            const settingsCopy = { ...local.settings };
            if (settingsCopy.logo && String(settingsCopy.logo).startsWith('data:image/') && sbHelper && typeof sbHelper.uploadImage === 'function') {
                try {
                    settingsCopy.logo = await sbHelper.uploadImage(settingsCopy.logo, 'logos', 'store_logo.png');
                    counts.uploadedImages++;
                } catch (e) {}
            }
            const patch = settingsToStorePatch(settingsCopy);
            const localCounter = parseInt(local.receiptCounter, 10) || 0;
            const { data: stRow } = await sb.from('stores').select('receipt_counter').eq('id', storeId).maybeSingle();
            const currentCloudCounter = (stRow && parseInt(stRow.receipt_counter, 10)) || 0;
            if (localCounter > currentCloudCounter) patch.receipt_counter = localCounter;
            const { error: stErr } = await sb.from('stores').update(patch).eq('id', storeId);
            if (stErr) throw stErr;
        }

        const cats = Array.isArray(local.categories) ? local.categories : [];
        if (cats.length > 0) {
            const catRows = cats.map((c, idx) => ({
                store_id: storeId,
                name: this.normalizeCategoryName(typeof c === 'string' ? c : (c && c.name)),
                color: (typeof c === 'object' && c && c.color) || CATEGORY_COLOR_PALETTE[idx % CATEGORY_COLOR_PALETTE.length],
                sort_order: idx + 1
            })).filter(c => c.name);
            if (catRows.length > 0) {
                const { error } = await sb.from('categories').upsert(catRows, { onConflict: 'store_id,name', ignoreDuplicates: true });
                if (error) throw error;
                counts.categories = catRows.length;
            }
        }

        const upsertNoDup = async (table, list, mapper, key) => {
            if (!Array.isArray(list) || list.length === 0) return;
            const rows = list.map(mapper);
            const { error } = await sb.from(table).upsert(rows, { onConflict: 'store_id,client_id', ignoreDuplicates: true });
            if (error) throw error;
            counts[key] = rows.length;
        };

        await upsertNoDup('suppliers', local.suppliers, s => supplierToRow(storeId, s), 'suppliers');
        await upsertNoDup('customers', local.customers, c => customerToRow(storeId, c), 'customers');

        const products = Array.isArray(local.products) ? local.products : [];
        if (products.length > 0) {
            const prodRows = [];
            for (const p of products) {
                const copy = { ...p };
                if (copy.image && String(copy.image).startsWith('data:image/') && sbHelper && typeof sbHelper.uploadImage === 'function') {
                    try {
                        copy.image = await sbHelper.uploadImage(copy.image, 'products', `${copy.id || 'product'}.jpg`);
                        counts.uploadedImages++;
                    } catch (e) {}
                }
                prodRows.push(productToRow(storeId, copy));
            }
            const { error } = await sb.from('products').upsert(prodRows, { onConflict: 'store_id,client_id', ignoreDuplicates: true });
            if (error) throw error;
            counts.products = prodRows.length;
        }

        await upsertNoDup('sales', local.sales, s => saleToRow(storeId, userId, s), 'sales');
        await upsertNoDup('debts', local.debts, d => debtToRow(storeId, userId, d), 'debts');
        await upsertNoDup('debt_payments', local.debtPayments, p => debtPaymentToRow(storeId, userId, p), 'debtPayments');
        await upsertNoDup('returns', local.returns, r => returnToRow(storeId, userId, r), 'returns');
        await upsertNoDup('expenses', local.expenses, e => expenseToRow(storeId, userId, e), 'expenses');

        // Eski localStorage ma'lumotlari O'CHIRILMAYDI
        const nowIso = new Date().toISOString();
        this._setRaw(`bazzar_cloud_migrated_${storeId}`, nowIso);
        return { migratedAt: nowIso, counts };
    };

    // 3. 5-qadam: Savdo + Qoldiq kamayishi + Qarz bitta Postgres tranzaksiyasida
    const origAddSale = proto.addSale;
    proto.addSale = async function (saleData) {
        const { sbHelper, sb, storeId } = getAuthCtx(this);
        if (!sb || !storeId) return origAddSale.call(this, saleData);

        if (sbHelper && !sbHelper.isOnline()) {
            throw new Error("Internet aloqasi yo'q! Savdo saqlanmadi. Internetni yoqib qayta urinib ko'ring.");
        }

        while (this._saleLock) {
            await new Promise(r => setTimeout(r, 20));
        }
        this._saleLock = true;

        try {
            const settings = this.getSettings();
            const rate = Number(saleData.exchangeRate) > 0 ? Number(saleData.exchangeRate) : this.getUsdRate();
            const internalId = saleData.id || `SALE-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

            const subtotal = Number(saleData.subtotal) || 0;
            const discount = Number(saleData.discount) || 0;
            const totalAmount = Number(saleData.totalAmount) || 0;
            const totalCost = Number(saleData.totalCost) || 0;
            const profit = saleData.profit !== undefined ? Number(saleData.profit) : (totalAmount - totalCost);

            const subtotalUsd = saleData.subtotalUsd !== undefined ? Number(saleData.subtotalUsd) : Math.round((subtotal / rate) * 100) / 100;
            const discountUsd = saleData.discountUsd !== undefined ? Number(saleData.discountUsd) : Math.round((discount / rate) * 100) / 100;
            const totalAmountUsd = saleData.totalAmountUsd !== undefined ? Number(saleData.totalAmountUsd) : Math.round((totalAmount / rate) * 100) / 100;
            const totalCostUsd = saleData.totalCostUsd !== undefined ? Number(saleData.totalCostUsd) : Math.round((totalCost / rate) * 100) / 100;
            const profitUsd = saleData.profitUsd !== undefined ? Number(saleData.profitUsd) : Math.round((profit / rate) * 100) / 100;

            const paymentMethod = saleData.paymentMethod || 'cash';
            const saleCurrency = (saleData.saleCurrency || 'UZS').toUpperCase();

            let debtTotal = 0;
            let debtTotalUsd = 0;
            if (paymentMethod === 'debt') {
                debtTotal = totalAmount;
                debtTotalUsd = totalAmountUsd;
            } else if (paymentMethod === 'mixed' && Number(saleData.debtAmount) > 0) {
                debtTotal = Math.min(totalAmount, Number(saleData.debtAmount) || 0);
                debtTotalUsd = saleData.debtAmountUsd !== undefined ? Number(saleData.debtAmountUsd) : Math.round((debtTotal / rate) * 100) / 100;
            }

            const paidAmount = Math.max(0, totalAmount - debtTotal);
            const paidAmountUsd = Math.max(0, Math.round((totalAmountUsd - debtTotalUsd) * 100) / 100);
            const saleDate = saleData.date || new Date().toISOString();

            let customerId = saleData.customerId || null;
            let newCustomer = null;
            if (!customerId && saleData.customerName && saleData.customerPhone && saleData.customerName !== 'Chakana xaridor') {
                const existingCust = this.getCustomers().find(c => c.phone === saleData.customerPhone);
                if (existingCust) {
                    customerId = existingCust.id;
                } else {
                    customerId = this._generateId('CUST');
                    newCustomer = {
                        id: customerId,
                        name: saleData.customerName,
                        phone: saleData.customerPhone,
                        shopName: '', address: '', status: 'active',
                        notes: "Kassa orqali avtomatik kiritilgan mijoz."
                    };
                }
            }

            const rpcPayload = {
                id: internalId,
                legacyReceiptNumber: saleData.legacyReceiptNumber || null,
                date: saleDate,
                customerId,
                customerName: saleData.customerName || 'Chakana xaridor',
                customerPhone: saleData.customerPhone || '',
                newCustomer,
                items: saleData.items || [],
                saleCurrency, exchangeRate: rate,
                subtotal, subtotalUsd, discount, discountUsd,
                totalAmount, totalAmountUsd, totalCost, totalCostUsd,
                profit, profitUsd, paidAmount, paidAmountUsd,
                debtTotal, debtTotalUsd, paymentMethod,
                paymentBreakdown: saleData.paymentBreakdown || null,
                seller: saleData.seller || settings.sellerName || 'Kassir',
                notes: saleData.notes || ''
            };

            const { data: rpcRes, error: rpcErr } = await sb.rpc('create_sale_transaction', {
                p_store_id: storeId,
                p_sale: rpcPayload
            });

            if (rpcErr) {
                throw new Error(sbHelper ? sbHelper.formatError(rpcErr, "Savdoni saqlashda xatolik yuz berdi.") : (rpcErr.message || "Savdo saqlanmadi."));
            }

            const insertedSale = (rpcRes && rpcRes.sale) ? rowToSale(rpcRes.sale) : null;
            if (!insertedSale) {
                throw new Error("Serverdan savdo javobi kelmadi. Sahifani yangilab tekshiring.");
            }

            this._cloudSuppressPush = true;
            try {
                if (rpcRes.receipt_counter !== undefined) {
                    this._setRaw(STORAGE_KEYS.RECEIPT_COUNTER, String(rpcRes.receipt_counter));
                }
                const products = this.getProducts();
                let prodsChanged = false;
                const allowNeg = Boolean(settings.allowNegativeStock);
                (insertedSale.items || []).forEach(item => {
                    const idx = products.findIndex(p => p.id === item.productId);
                    if (idx !== -1) {
                        const qty = Number(item.quantity) || 0;
                        products[idx].stock = allowNeg ? (products[idx].stock - qty) : Math.max(0, products[idx].stock - qty);
                        prodsChanged = true;
                    }
                });
                if (prodsChanged) this._set(STORAGE_KEYS.PRODUCTS, products);

                const customers = this.getCustomers();
                if (newCustomer && !customers.some(c => c.id === customerId)) {
                    customers.unshift({
                        ...newCustomer,
                        debt: 0, debtUsd: 0, totalSpent: 0, ordersCount: 0,
                        lastPurchase: saleDate, createdAt: saleDate
                    });
                }
                if (customerId) {
                    const cIdx = customers.findIndex(c => c.id === customerId);
                    if (cIdx !== -1) {
                        customers[cIdx].totalSpent = (Number(customers[cIdx].totalSpent) || 0) + insertedSale.totalAmount;
                        customers[cIdx].ordersCount = (parseInt(customers[cIdx].ordersCount, 10) || 0) + 1;
                        customers[cIdx].debt = Math.max(0, (Number(customers[cIdx].debt) || 0) + insertedSale.debtTotal);
                        customers[cIdx].debtUsd = Math.max(0, Math.round(((Number(customers[cIdx].debtUsd) || 0) + insertedSale.debtTotalUsd) * 100) / 100);
                        customers[cIdx].lastPurchase = insertedSale.date;
                    }
                    this._set(STORAGE_KEYS.CUSTOMERS, customers);
                }

                const sales = this.getSales().filter(s => s.id !== insertedSale.id);
                sales.unshift(insertedSale);
                this._set(STORAGE_KEYS.SALES, sales);
            } finally {
                this._cloudSuppressPush = false;
            }

            return insertedSale;
        } finally {
            this._saleLock = false;
        }
    };

    // 4. Barcha CRUD o'zgarishlarini Supabase'ga sinxronlash
    const origUpdateSettings = proto.updateSettings;
    proto.updateSettings = function (newSettings) {
        const res = origUpdateSettings.call(this, newSettings);
        if (!this._cloudSuppressPush) {
            const { sb, storeId } = getAuthCtx(this);
            if (sb && storeId && newSettings && typeof newSettings === 'object') {
                const patch = settingsToStorePatch(newSettings);
                const sKeys = Object.keys(newSettings);
                const isAppearanceOnly = sKeys.length > 0 && sKeys.every(k => k === 'textScale' || k === 'themeMode');
                const canWriteStore = !(typeof window !== 'undefined' && window.Auth && typeof window.Auth.isAuthenticated === 'function' && window.Auth.isAuthenticated() && typeof window.Auth.can === 'function' && !window.Auth.can('settings'));
                if (Object.keys(patch).length > 1 && canWriteStore) {
                    if (isAppearanceOnly) {
                        const sbHelper = getSbHelper();
                        if (!sbHelper || sbHelper.isOnline()) {
                            sb.from('stores').update(patch).eq('id', storeId).then(() => {}).catch(() => {});
                        }
                    } else if (checkOnlineOrNotify("Sozlamalarni saqlash")) {
                        sb.from('stores').update(patch).eq('id', storeId).then(({ error }) => {
                            if (error) notifyCloudFailure("Sozlamalarni bulutga saqlashda xatolik", error);
                        });
                    }
                }
            }
        }
        return res;
    };

    const wrapUpsert = (methodName, table, mapper, label, needsUser = false) => {
        const orig = proto[methodName];
        if (typeof orig !== 'function') return;
        proto[methodName] = function (...args) {
            const res = orig.apply(this, args);
            if (res && !this._cloudSuppressPush) {
                const { storeId, userId } = getAuthCtx(this);
                if (storeId) {
                    const row = needsUser ? mapper(storeId, userId, res) : mapper(storeId, res);
                    this._cloudUpsert(table, row, label);
                }
            }
            return res;
        };
    };

    const wrapDelete = (methodName, table, label) => {
        const orig = proto[methodName];
        if (typeof orig !== 'function') return;
        proto[methodName] = function (id, ...rest) {
            const res = orig.apply(this, [id, ...rest]);
            if (res && !this._cloudSuppressPush) {
                this._cloudDeleteByClientId(table, id, label);
            }
            return res;
        };
    };

    wrapUpsert('addProduct', 'products', productToRow, "Mahsulotni saqlashda xatolik");
    wrapUpsert('updateProduct', 'products', productToRow, "Mahsulotni yangilashda xatolik");
    wrapDelete('deleteProduct', 'products', "Mahsulotni o'chirishda xatolik");

    wrapUpsert('addCustomer', 'customers', customerToRow, "Mijozni saqlashda xatolik");
    wrapUpsert('updateCustomer', 'customers', customerToRow, "Mijozni yangilashda xatolik");
    wrapDelete('deleteCustomer', 'customers', "Mijozni o'chirishda xatolik");

    wrapUpsert('addSupplier', 'suppliers', supplierToRow, "Ta'minotchini saqlashda xatolik");
    wrapUpsert('updateSupplier', 'suppliers', supplierToRow, "Ta'minotchini yangilashda xatolik");
    wrapDelete('deleteSupplier', 'suppliers', "Ta'minotchini o'chirishda xatolik");

    wrapUpsert('addExpense', 'expenses', expenseToRow, "Xarajatni saqlashda xatolik", true);
    wrapUpsert('updateExpense', 'expenses', expenseToRow, "Xarajatni yangilashda xatolik", true);
    wrapDelete('deleteExpense', 'expenses', "Xarajatni o'chirishda xatolik");

    wrapUpsert('addManualDebt', 'debts', debtToRow, "Qarzni saqlashda xatolik", true);
    wrapUpsert('updateSale', 'sales', saleToRow, "Chekni yangilashda xatolik", true);

    const origPayDebtTarget = proto.payDebtTarget;
    proto.payDebtTarget = function (opts) {
        const prevPayIds = new Set(this.getDebtPayments().map(p => p.id));
        const res = origPayDebtTarget.call(this, opts);
        if (res && !this._cloudSuppressPush) {
            const { storeId, userId } = getAuthCtx(this);
            if (storeId) {
                const newPayments = this.getDebtPayments().filter(p => !prevPayIds.has(p.id));
                if (newPayments.length > 0) {
                    this._cloudUpsert('debt_payments', newPayments.map(p => debtPaymentToRow(storeId, userId, p)), "Qarz to'lovini saqlashda xatolik");
                }
                const touchedSaleIds = new Set(newPayments.map(p => p.saleId).filter(Boolean));
                if (touchedSaleIds.size > 0) {
                    const salesToPush = this.getSales().filter(s => touchedSaleIds.has(s.id)).map(s => saleToRow(storeId, userId, s));
                    this._cloudUpsert('sales', salesToPush, "Savdo qarzini yangilashda xatolik");
                }
                const touchedDebtIds = new Set(newPayments.map(p => p.debtId).filter(Boolean));
                if (touchedDebtIds.size > 0) {
                    const debtsToPush = this.getDebts().filter(d => touchedDebtIds.has(d.id)).map(d => debtToRow(storeId, userId, d));
                    this._cloudUpsert('debts', debtsToPush, "Qarz holatini yangilashda xatolik");
                }
            }
        }
        return res;
    };

    const origReturnSaleItems = proto.returnSaleItems;
    proto.returnSaleItems = function (saleId, itemsToReturn, reason) {
        const ret = origReturnSaleItems.call(this, saleId, itemsToReturn, reason);
        if (ret && !this._cloudSuppressPush) {
            const { storeId, userId } = getAuthCtx(this);
            if (storeId) {
                this._cloudUpsert('returns', returnToRow(storeId, userId, ret), "Qaytarishni saqlashda xatolik");
                const sale = this.getSaleById(ret.saleId || saleId);
                if (sale) {
                    this._cloudUpsert('sales', saleToRow(storeId, userId, sale), "Qaytarilgan chekni yangilashda xatolik");
                }
            }
        }
        return ret;
    };

    const origPushCategories = proto._pushCategoriesToCloud;
    proto._pushCategoriesToCloud = async function (storeId, categoriesList = null) {
        if (!checkOnlineOrNotify("Kategoriyalarni saqlash")) return false;
        const ok = await origPushCategories.call(this, storeId, categoriesList);
        if (!ok) {
            notifyCloudFailure("Kategoriyalarni bulutga saqlashda xatolik", new Error("Qayta urinib ko'ring."));
        }
        return ok;
    };

    // Avto-sinxronizatsiya (kirishda, internet tiklanganda va ilovaga qaytganda)
    if (typeof window !== 'undefined') {
        window.addEventListener('bazzar:auth-ready', () => {
            if (window.Store) {
                const sid = window.Store._getActiveAuthStoreId();
                if (sid) window.Store.syncAllFromCloud(sid, { silent: true });
            }
        });
        window.addEventListener('online', () => {
            if (window.Store && window.Store._getActiveAuthStoreId()) {
                if (window.Utils && typeof window.Utils.showToast === 'function') {
                    window.Utils.showToast("Internet tiklandi! Bulut bilan sinxronlanmoqda...", "info", 2500);
                }
                window.Store.syncAllFromCloud(null, { silent: true });
            }
        });
        window.addEventListener('offline', () => {
            if (window.Utils && typeof window.Utils.showToast === 'function') {
                window.Utils.showToast("Internet aloqasi uzildi! Onlayn bo'lguncha bulutga saqlab bo'lmaydi.", "error", 5000);
            }
        });
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && window.Store && window.Store._getActiveAuthStoreId()) {
                const last = window.Store._lastCloudSyncAt || 0;
                if (Date.now() - last > 20000) {
                    window.Store.syncAllFromCloud(null, { silent: true });
                }
            }
        });
    }
})();
