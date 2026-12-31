-- ============================================================================
-- BAZZAR — Supabase PostgreSQL Schema, RLS, Atomic Sale RPC & Storage Policies
-- Project: bazzar-uz (yghbbfndgdgunsmwdgvh)
-- Tables: stores, profiles, store_members, store_invites, categories, products,
--         customers, suppliers, sales, debts, debt_payments, returns, expenses
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. PROFILES (foydalanuvchilar)
CREATE TABLE IF NOT EXISTS public.profiles (
    id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '',
    email text NOT NULL DEFAULT '',
    email_lower text GENERATED ALWAYS AS (lower(btrim(email))) STORED,
    phone_normalized text GENERATED ALWAYS AS (regexp_replace(phone, '[^0-9]', '', 'g')) STORED,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. STORES (do'kon va sozlamalar)
CREATE TABLE IF NOT EXISTS public.stores (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
    name text NOT NULL,
    tagline text NOT NULL DEFAULT 'Dekorativ plast va PVC panellari',
    phone text NOT NULL DEFAULT '',
    phone_secondary text NOT NULL DEFAULT '',
    address text NOT NULL DEFAULT '',
    logo text NOT NULL DEFAULT '',
    currency text NOT NULL DEFAULT 'so''m',
    currency_mode text NOT NULL DEFAULT 'both',
    usd_rate numeric NOT NULL DEFAULT 12850,
    auto_usd_sync boolean NOT NULL DEFAULT true,
    usd_rate_type text NOT NULL DEFAULT 'sell',
    usd_channel_url text NOT NULL DEFAULT 'https://t.me/Namangan_Dollar_rasmiy',
    usd_buy_rate numeric,
    usd_sell_rate numeric,
    usd_post_time text NOT NULL DEFAULT '',
    usd_rate_updated_at timestamptz,
    receipt_footer text NOT NULL DEFAULT 'Xaridingiz uchun tashakkur!',
    return_policy text NOT NULL DEFAULT 'Qaytarib berish muddati: 3 kun (chek va buzilmagan tovar bilan)',
    tax_rate numeric NOT NULL DEFAULT 0,
    seller_name text NOT NULL DEFAULT 'Kassir',
    receipt_counter integer NOT NULL DEFAULT 0,
    pos_barcode_enabled boolean NOT NULL DEFAULT true,
    show_cart_profit boolean NOT NULL DEFAULT false,
    allow_negative_stock boolean NOT NULL DEFAULT false,
    show_cost_on_receipt boolean NOT NULL DEFAULT false,
    receipt_width text NOT NULL DEFAULT '80',
    show_receipt_qr boolean NOT NULL DEFAULT false,
    auto_print_receipt boolean NOT NULL DEFAULT false,
    theme_mode text NOT NULL DEFAULT 'system',
    text_scale integer NOT NULL DEFAULT 100,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. STORE MEMBERS & INVITES (do'kon a'zolari va xodimlar)
CREATE TABLE IF NOT EXISTS public.store_members (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role text NOT NULL DEFAULT 'staff' CHECK (role IN ('owner', 'staff')),
    permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.store_invites (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    email text NOT NULL,
    email_lower text GENERATED ALWAYS AS (lower(btrim(email))) STORED,
    full_name text NOT NULL DEFAULT '',
    permissions jsonb NOT NULL DEFAULT '{}'::jsonb,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
    invited_by uuid REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. CATEGORIES (kategoriyalar)
CREATE TABLE IF NOT EXISTS public.categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    name text NOT NULL,
    color text NOT NULL DEFAULT '#2563eb',
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, name)
);

-- 5. PRODUCTS (mahsulotlar)
CREATE TABLE IF NOT EXISTS public.products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    name text NOT NULL,
    category text NOT NULL DEFAULT '',
    model text NOT NULL DEFAULT '',
    barcode text NOT NULL DEFAULT '',
    color text NOT NULL DEFAULT '',
    size text NOT NULL DEFAULT '',
    length_m numeric,
    width_cm numeric,
    thickness_cm numeric,
    piece_m2 numeric NOT NULL DEFAULT 0,
    unit text NOT NULL DEFAULT 'dona',
    price_unit text NOT NULL DEFAULT 'dona',
    price_currency text NOT NULL DEFAULT 'UZS',
    buy_price_usd numeric NOT NULL DEFAULT 0,
    sell_price_usd numeric NOT NULL DEFAULT 0,
    buy_price numeric NOT NULL DEFAULT 0,
    sell_price numeric NOT NULL DEFAULT 0,
    stock numeric NOT NULL DEFAULT 0,
    min_stock numeric NOT NULL DEFAULT 5,
    is_published boolean NOT NULL DEFAULT true,
    is_archived boolean NOT NULL DEFAULT false,
    is_featured boolean NOT NULL DEFAULT false,
    badge text NOT NULL DEFAULT '',
    supplier_id text NOT NULL DEFAULT '',
    supplier_name text NOT NULL DEFAULT '',
    image text NOT NULL DEFAULT '',
    description text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 6. CUSTOMERS (mijozlar)
CREATE TABLE IF NOT EXISTS public.customers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    name text NOT NULL,
    phone text NOT NULL DEFAULT '',
    shop_name text NOT NULL DEFAULT '',
    address text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'active',
    debt numeric NOT NULL DEFAULT 0,
    debt_usd numeric NOT NULL DEFAULT 0,
    total_spent numeric NOT NULL DEFAULT 0,
    orders_count integer NOT NULL DEFAULT 0,
    last_purchase timestamptz,
    notes text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 7. SUPPLIERS (ta'minotchilar)
CREATE TABLE IF NOT EXISTS public.suppliers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    name text NOT NULL,
    contact_person text NOT NULL DEFAULT '',
    phone text NOT NULL DEFAULT '',
    company text NOT NULL DEFAULT '',
    product_types text NOT NULL DEFAULT '',
    address text NOT NULL DEFAULT '',
    notes text NOT NULL DEFAULT '',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 8. SALES (savdolar)
CREATE TABLE IF NOT EXISTS public.sales (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    receipt_sequence integer NOT NULL DEFAULT 0,
    receipt_number text NOT NULL DEFAULT '',
    legacy_receipt_number text,
    date timestamptz NOT NULL DEFAULT now(),
    customer_id text,
    customer_name text NOT NULL DEFAULT 'Chakana xaridor',
    customer_phone text NOT NULL DEFAULT '',
    items jsonb NOT NULL DEFAULT '[]'::jsonb,
    sale_currency text NOT NULL DEFAULT 'UZS',
    exchange_rate numeric NOT NULL DEFAULT 12850,
    subtotal numeric NOT NULL DEFAULT 0,
    subtotal_usd numeric NOT NULL DEFAULT 0,
    discount numeric NOT NULL DEFAULT 0,
    discount_usd numeric NOT NULL DEFAULT 0,
    total_amount numeric NOT NULL DEFAULT 0,
    total_amount_usd numeric NOT NULL DEFAULT 0,
    total_cost numeric NOT NULL DEFAULT 0,
    total_cost_usd numeric NOT NULL DEFAULT 0,
    profit numeric NOT NULL DEFAULT 0,
    profit_usd numeric NOT NULL DEFAULT 0,
    paid_amount numeric NOT NULL DEFAULT 0,
    paid_amount_usd numeric NOT NULL DEFAULT 0,
    debt_total numeric NOT NULL DEFAULT 0,
    debt_total_usd numeric NOT NULL DEFAULT 0,
    debt_paid numeric NOT NULL DEFAULT 0,
    debt_paid_usd numeric NOT NULL DEFAULT 0,
    is_debt_paid boolean NOT NULL DEFAULT true,
    debt_paid_at timestamptz,
    payment_method text NOT NULL DEFAULT 'cash',
    payment_breakdown jsonb,
    seller text NOT NULL DEFAULT 'Kassir',
    created_by uuid REFERENCES auth.users(id),
    notes text NOT NULL DEFAULT '',
    status text NOT NULL DEFAULT 'completed',
    has_partial_return boolean NOT NULL DEFAULT false,
    returned_total numeric NOT NULL DEFAULT 0,
    returned_total_usd numeric NOT NULL DEFAULT 0,
    refunded_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 9. DEBTS (qo'lda kiritilgan qarzlar)
CREATE TABLE IF NOT EXISTS public.debts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    customer_id text,
    customer_name text NOT NULL DEFAULT 'Mijoz',
    customer_phone text NOT NULL DEFAULT '',
    currency text NOT NULL DEFAULT 'UZS',
    exchange_rate numeric NOT NULL DEFAULT 12850,
    amount numeric NOT NULL DEFAULT 0,
    amount_usd numeric NOT NULL DEFAULT 0,
    paid_amount numeric NOT NULL DEFAULT 0,
    paid_amount_usd numeric NOT NULL DEFAULT 0,
    status text NOT NULL DEFAULT 'open',
    date timestamptz NOT NULL DEFAULT now(),
    note text NOT NULL DEFAULT '',
    legacy_balance boolean NOT NULL DEFAULT false,
    paid_at timestamptz,
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 10. DEBT PAYMENTS (qarz to'lovlari)
CREATE TABLE IF NOT EXISTS public.debt_payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    target_uid text NOT NULL DEFAULT '',
    sale_id text,
    debt_id text,
    receipt_number text NOT NULL DEFAULT '',
    customer_id text,
    customer_name text NOT NULL DEFAULT 'Mijoz',
    customer_phone text NOT NULL DEFAULT '',
    currency text NOT NULL DEFAULT 'UZS',
    exchange_rate numeric NOT NULL DEFAULT 12850,
    amount numeric NOT NULL DEFAULT 0,
    amount_usd numeric NOT NULL DEFAULT 0,
    payment_method text NOT NULL DEFAULT 'cash',
    date timestamptz NOT NULL DEFAULT now(),
    note text NOT NULL DEFAULT '',
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 11. RETURNS (qaytarishlar / vozvrat)
CREATE TABLE IF NOT EXISTS public.returns (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    sale_id text NOT NULL DEFAULT '',
    receipt_number text NOT NULL DEFAULT '',
    date timestamptz NOT NULL DEFAULT now(),
    customer_id text,
    customer_name text NOT NULL DEFAULT 'Chakana xaridor',
    customer_phone text NOT NULL DEFAULT '',
    currency text NOT NULL DEFAULT 'UZS',
    exchange_rate numeric NOT NULL DEFAULT 12850,
    items jsonb NOT NULL DEFAULT '[]'::jsonb,
    total_quantity numeric NOT NULL DEFAULT 0,
    total_amount numeric NOT NULL DEFAULT 0,
    total_amount_usd numeric NOT NULL DEFAULT 0,
    reason text NOT NULL DEFAULT '',
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- 12. EXPENSES (xarajatlar)
CREATE TABLE IF NOT EXISTS public.expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id uuid NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    client_id text NOT NULL,
    title text NOT NULL,
    category text NOT NULL DEFAULT 'Boshqa',
    currency text NOT NULL DEFAULT 'UZS',
    exchange_rate numeric NOT NULL DEFAULT 12850,
    amount numeric NOT NULL DEFAULT 0,
    amount_usd numeric NOT NULL DEFAULT 0,
    date text NOT NULL,
    note text NOT NULL DEFAULT '',
    created_by uuid REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (store_id, client_id)
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Har bir do'kon faqat o'z ma'lumotlarini ko'radi
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debt_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- ATOMIC SALE TRANSACTION RPC (Savdo + Qoldiq kamayishi + Qarz 1 tranzaksiyada)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_sale_transaction(
    p_store_id uuid,
    p_sale jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_receipt_counter integer;
    v_allow_negative boolean := false;
    v_seq integer;
    v_receipt_number text;
    v_client_id text;
    v_sale_date timestamptz;
    v_customer_id text;
    v_customer_name text;
    v_customer_phone text;
    v_items jsonb;
    v_item jsonb;
    v_prod_id text;
    v_qty numeric;
    v_prod_pk uuid;
    v_prod_stock numeric;
    v_prod_name text;
    v_total_amount numeric;
    v_debt_total numeric;
    v_debt_total_usd numeric;
    v_new_cust jsonb;
    v_inserted_sale public.sales%ROWTYPE;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Tizimga kirilmagan';
    END IF;

    IF NOT has_store_permission(p_store_id, 'sales') THEN
        RAISE EXCEPTION 'Sizda savdo qilish huquqi yo''q';
    END IF;

    SELECT receipt_counter, allow_negative_stock
    INTO v_receipt_counter, v_allow_negative
    FROM public.stores
    WHERE id = p_store_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Do''kon topilmadi';
    END IF;

    v_seq := COALESCE(v_receipt_counter, 0) + 1;
    v_receipt_number := CASE
        WHEN v_seq < 1000 THEN 'CH-' || LPAD(v_seq::text, 3, '0')
        ELSE 'CH-' || v_seq::text
    END;

    UPDATE public.stores
    SET receipt_counter = v_seq,
        updated_at = now()
    WHERE id = p_store_id;

    v_client_id := COALESCE(NULLIF(p_sale->>'id', ''), 'SALE-' || (EXTRACT(EPOCH FROM now()) * 1000)::bigint::text);
    v_sale_date := COALESCE((p_sale->>'date')::timestamptz, now());
    v_customer_id := NULLIF(p_sale->>'customerId', '');
    v_customer_name := COALESCE(NULLIF(p_sale->>'customerName', ''), 'Chakana xaridor');
    v_customer_phone := COALESCE(p_sale->>'customerPhone', '');
    v_items := COALESCE(p_sale->'items', '[]'::jsonb);
    v_total_amount := COALESCE((p_sale->>'totalAmount')::numeric, 0);
    v_debt_total := COALESCE((p_sale->>'debtTotal')::numeric, 0);
    v_debt_total_usd := COALESCE((p_sale->>'debtTotalUsd')::numeric, 0);

    FOR v_item IN SELECT * FROM jsonb_array_elements(v_items)
    LOOP
        v_prod_id := NULLIF(v_item->>'productId', '');
        v_qty := COALESCE((v_item->>'quantity')::numeric, 0);

        IF v_prod_id IS NOT NULL AND v_qty > 0 THEN
            SELECT id, stock, name
            INTO v_prod_pk, v_prod_stock, v_prod_name
            FROM public.products
            WHERE store_id = p_store_id AND client_id = v_prod_id
            FOR UPDATE;

            IF FOUND THEN
                IF NOT v_allow_negative AND v_prod_stock < v_qty THEN
                    RAISE EXCEPTION 'Omborda yetarli qoldiq yo''q: % (qoldiq: %)', v_prod_name, v_prod_stock;
                END IF;

                UPDATE public.products
                SET stock = CASE WHEN v_allow_negative THEN stock - v_qty ELSE GREATEST(0, stock - v_qty) END,
                    updated_at = now()
                WHERE id = v_prod_pk;
            END IF;
        END IF;
    END LOOP;

    v_new_cust := p_sale->'newCustomer';
    IF v_customer_id IS NOT NULL AND v_new_cust IS NOT NULL AND jsonb_typeof(v_new_cust) = 'object' THEN
        INSERT INTO public.customers (
            store_id, client_id, name, phone, shop_name, address, status,
            debt, debt_usd, total_spent, orders_count, last_purchase, notes
        )
        VALUES (
            p_store_id,
            v_customer_id,
            COALESCE(NULLIF(v_new_cust->>'name', ''), v_customer_name),
            COALESCE(v_new_cust->>'phone', v_customer_phone),
            COALESCE(v_new_cust->>'shopName', ''),
            COALESCE(v_new_cust->>'address', ''),
            COALESCE(NULLIF(v_new_cust->>'status', ''), 'active'),
            0, 0, 0, 0, v_sale_date,
            COALESCE(v_new_cust->>'notes', 'Kassa orqali avtomatik kiritilgan mijoz.')
        )
        ON CONFLICT (store_id, client_id) DO NOTHING;
    END IF;

    INSERT INTO public.sales (
        store_id, client_id, receipt_sequence, receipt_number, legacy_receipt_number,
        date, customer_id, customer_name, customer_phone, items,
        sale_currency, exchange_rate,
        subtotal, subtotal_usd, discount, discount_usd,
        total_amount, total_amount_usd, total_cost, total_cost_usd,
        profit, profit_usd, paid_amount, paid_amount_usd,
        debt_total, debt_total_usd, debt_paid, debt_paid_usd, is_debt_paid,
        payment_method, payment_breakdown, seller, created_by, notes, status
    )
    VALUES (
        p_store_id, v_client_id, v_seq, v_receipt_number,
        NULLIF(p_sale->>'legacyReceiptNumber', ''),
        v_sale_date, v_customer_id, v_customer_name, v_customer_phone, v_items,
        UPPER(COALESCE(NULLIF(p_sale->>'saleCurrency', ''), 'UZS')),
        COALESCE((p_sale->>'exchangeRate')::numeric, 12850),
        COALESCE((p_sale->>'subtotal')::numeric, 0),
        COALESCE((p_sale->>'subtotalUsd')::numeric, 0),
        COALESCE((p_sale->>'discount')::numeric, 0),
        COALESCE((p_sale->>'discountUsd')::numeric, 0),
        v_total_amount,
        COALESCE((p_sale->>'totalAmountUsd')::numeric, 0),
        COALESCE((p_sale->>'totalCost')::numeric, 0),
        COALESCE((p_sale->>'totalCostUsd')::numeric, 0),
        COALESCE((p_sale->>'profit')::numeric, 0),
        COALESCE((p_sale->>'profitUsd')::numeric, 0),
        COALESCE((p_sale->>'paidAmount')::numeric, 0),
        COALESCE((p_sale->>'paidAmountUsd')::numeric, 0),
        v_debt_total, v_debt_total_usd, 0, 0, (v_debt_total <= 0),
        COALESCE(NULLIF(p_sale->>'paymentMethod', ''), 'cash'),
        p_sale->'paymentBreakdown',
        COALESCE(NULLIF(p_sale->>'seller', ''), 'Kassir'),
        auth.uid(),
        COALESCE(p_sale->>'notes', ''),
        'completed'
    )
    RETURNING * INTO v_inserted_sale;

    IF v_customer_id IS NOT NULL THEN
        UPDATE public.customers
        SET total_spent = COALESCE(total_spent, 0) + v_total_amount,
            orders_count = COALESCE(orders_count, 0) + 1,
            debt = GREATEST(0, COALESCE(debt, 0) + v_debt_total),
            debt_usd = GREATEST(0, COALESCE(debt_usd, 0) + v_debt_total_usd),
            last_purchase = v_sale_date,
            updated_at = now()
        WHERE store_id = p_store_id AND client_id = v_customer_id;
    END IF;

    RETURN jsonb_build_object(
        'sale', to_jsonb(v_inserted_sale),
        'receipt_counter', v_seq
    );
END;
$$;

REVOKE ALL ON FUNCTION public.create_sale_transaction(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_sale_transaction(uuid, jsonb) TO authenticated;

-- ============================================================================
-- SUPABASE STORAGE BUCKET & POLICIES (Rasmlar uchun)
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'bazzar-media',
    'bazzar-media',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "bazzar_media_public_read" ON storage.objects;
CREATE POLICY "bazzar_media_public_read"
ON storage.objects FOR SELECT
USING (bucket_id = 'bazzar-media');

DROP POLICY IF EXISTS "bazzar_media_member_insert" ON storage.objects;
CREATE POLICY "bazzar_media_member_insert"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'bazzar-media'
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_store_member((split_part(name, '/', 1))::uuid)
);

DROP POLICY IF EXISTS "bazzar_media_member_update" ON storage.objects;
CREATE POLICY "bazzar_media_member_update"
ON storage.objects FOR UPDATE TO authenticated
USING (
    bucket_id = 'bazzar-media'
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_store_member((split_part(name, '/', 1))::uuid)
)
WITH CHECK (
    bucket_id = 'bazzar-media'
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_store_member((split_part(name, '/', 1))::uuid)
);

DROP POLICY IF EXISTS "bazzar_media_member_delete" ON storage.objects;
CREATE POLICY "bazzar_media_member_delete"
ON storage.objects FOR DELETE TO authenticated
USING (
    bucket_id = 'bazzar-media'
    AND split_part(name, '/', 1) ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_store_member((split_part(name, '/', 1))::uuid)
);
