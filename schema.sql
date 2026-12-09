-- ========================================================
-- KENZO Inventory & Sales Management System
-- Database Schema & Atomic RPC Functions for Supabase
-- ========================================================

-- 1. Create Items Table (with Sizes 1 to 26 tracking)
CREATE TABLE IF NOT EXISTS kenzo_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    category TEXT DEFAULT 'عام',
    sizes JSONB NOT NULL DEFAULT '{"1":0,"2":0,"4":0,"6":0,"8":0,"10":0,"12":0,"14":0,"16":0,"18":0,"20":0,"22":0,"24":0,"26":0}'::jsonb,
    size_prices JSONB NOT NULL DEFAULT '{}'::jsonb,
    quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (price >= 0),
    cost_price NUMERIC(10, 2) DEFAULT 0.00,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure size_prices column exists on existing deployments
ALTER TABLE kenzo_items ADD COLUMN IF NOT EXISTS size_prices JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 2. Create Transactions Ledger Table (Immutable Double-Entry Ledger)
CREATE TABLE IF NOT EXISTS kenzo_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID REFERENCES kenzo_items(id) ON DELETE SET NULL,
    item_name TEXT NOT NULL,
    size TEXT DEFAULT NULL,
    type TEXT NOT NULL CHECK (type IN ('SALE', 'PURCHASE', 'ADJUSTMENT')),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
    total_amount NUMERIC(10, 2) NOT NULL CHECK (total_amount >= 0),
    note TEXT,
    date_day DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for lightning-fast queries by date and item
CREATE INDEX IF NOT EXISTS idx_kenzo_tx_date ON kenzo_transactions(date_day);
CREATE INDEX IF NOT EXISTS idx_kenzo_tx_type ON kenzo_transactions(type);
CREATE INDEX IF NOT EXISTS idx_kenzo_tx_created ON kenzo_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_kenzo_items_name ON kenzo_items(name);

-- 3. Pre-seed KENZO Default Items with sizes 1 to 26
INSERT INTO kenzo_items (name, category, sizes, quantity, price)
VALUES 
    ('بنطلون', 'ملابس سفلية', '{"1":3,"2":3,"4":3,"6":3,"8":3,"10":3,"12":3,"14":3,"16":3,"18":3,"20":3,"22":3,"24":3,"26":3}', 42, 450.00),
    ('جاكيت', 'ملابس شتوية', '{"1":2,"2":2,"4":2,"6":2,"8":2,"10":2,"12":2,"14":2,"16":2,"18":2,"20":2,"22":2,"24":2,"26":2}', 28, 850.00),
    ('تيشيرت بولو', 'ملابس علوية', '{"1":4,"2":4,"4":4,"6":4,"8":4,"10":4,"12":4,"14":4,"16":4,"18":4,"20":4,"22":4,"24":4,"26":4}', 56, 320.00),
    ('تيشيرت بولو كم', 'ملابس علوية', '{"1":3,"2":3,"4":3,"6":3,"8":3,"10":3,"12":3,"14":3,"16":3,"18":3,"20":3,"22":3,"24":3,"26":3}', 42, 380.00),
    ('تيشيرت PE نص', 'ملابس رياضية', '{"1":5,"2":5,"4":5,"6":5,"8":5,"10":5,"12":5,"14":5,"16":5,"18":5,"20":5,"22":5,"24":5,"26":5}', 70, 220.00),
    ('تيشيرت PE كم', 'ملابس رياضية', '{"1":4,"2":4,"4":4,"6":4,"8":4,"10":4,"12":4,"14":4,"16":4,"18":4,"20":4,"22":4,"24":4,"26":4}', 56, 260.00),
    ('شورت', 'ملابس سفلية', '{"1":5,"2":5,"4":5,"6":5,"8":5,"10":5,"12":5,"14":5,"16":5,"18":5,"20":5,"22":5,"24":5,"26":5}', 70, 190.00)
ON CONFLICT (name) DO UPDATE 
SET price = EXCLUDED.price;

-- 4. Atomic RPC Function: Record Sale (Prevents Race Conditions and Negative Stock)
CREATE OR REPLACE FUNCTION record_sale(
    p_item_id UUID,
    p_qty INTEGER,
    p_unit_price NUMERIC DEFAULT NULL,
    p_note TEXT DEFAULT 'عملية بيع سريعة'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item RECORD;
    v_price NUMERIC(10, 2);
    v_total NUMERIC(10, 2);
    v_tx_id UUID;
BEGIN
    IF p_qty <= 0 THEN
        RAISE EXCEPTION 'الكمية المباعة يجب أن تكون أكبر من صفر';
    END IF;

    -- Lock the row exclusively to prevent race conditions
    SELECT * INTO v_item 
    FROM kenzo_items 
    WHERE id = p_item_id 
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'الصنف غير موجود في المخزن';
    END IF;

    IF v_item.quantity < p_qty THEN
        RAISE EXCEPTION 'الكمية غير كافية بالمخزن! الرصيد المتوفر: % فقط', v_item.quantity;
    END IF;

    -- Determine unit price
    v_price := COALESCE(p_unit_price, v_item.price);
    v_total := v_price * p_qty;

    -- Deduct stock
    UPDATE kenzo_items
    SET quantity = quantity - p_qty,
        updated_at = NOW()
    WHERE id = p_item_id;

    -- Insert into immutable ledger
    INSERT INTO kenzo_transactions (
        item_id, item_name, type, quantity, unit_price, total_amount, note, date_day, created_at
    ) VALUES (
        p_item_id, v_item.name, 'SALE', p_qty, v_price, v_total, p_note, CURRENT_DATE, NOW()
    ) RETURNING id INTO v_tx_id;

    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', v_tx_id,
        'item_id', p_item_id,
        'item_name', v_item.name,
        'sold_quantity', p_qty,
        'remaining_stock', v_item.quantity - p_qty,
        'unit_price', v_price,
        'total_amount', v_total
    );
END;
$$;

-- 5. Atomic RPC Function: Record Purchase / Restock
CREATE OR REPLACE FUNCTION record_purchase(
    p_item_id UUID,
    p_qty INTEGER,
    p_unit_price NUMERIC DEFAULT NULL,
    p_note TEXT DEFAULT 'توريد بضاعة جديدة'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item RECORD;
    v_price NUMERIC(10, 2);
    v_total NUMERIC(10, 2);
    v_tx_id UUID;
BEGIN
    IF p_qty <= 0 THEN
        RAISE EXCEPTION 'الكمية المشتراة يجب أن تكون أكبر من صفر';
    END IF;

    SELECT * INTO v_item 
    FROM kenzo_items 
    WHERE id = p_item_id 
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'الصنف غير موجود في المخزن';
    END IF;

    v_price := COALESCE(p_unit_price, v_item.price);
    v_total := v_price * p_qty;

    -- Increase stock
    UPDATE kenzo_items
    SET quantity = quantity + p_qty,
        updated_at = NOW()
    WHERE id = p_item_id;

    -- Record transaction
    INSERT INTO kenzo_transactions (
        item_id, item_name, type, quantity, unit_price, total_amount, note, date_day, created_at
    ) VALUES (
        p_item_id, v_item.name, 'PURCHASE', p_qty, v_price, v_total, p_note, CURRENT_DATE, NOW()
    ) RETURNING id INTO v_tx_id;

    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', v_tx_id,
        'item_id', p_item_id,
        'item_name', v_item.name,
        'added_quantity', p_qty,
        'new_stock', v_item.quantity + p_qty,
        'total_amount', v_total
    );
END;
$$;

-- 6. RPC Function: Query Daily Sales Summary for Any Specific Date
CREATE OR REPLACE FUNCTION get_sales_by_date(p_target_date DATE)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_total_pieces INTEGER := 0;
    v_total_revenue NUMERIC(10, 2) := 0.00;
    v_tx_count INTEGER := 0;
    v_breakdown JSONB;
BEGIN
    -- Aggregated metrics for sales on target date
    SELECT 
        COALESCE(SUM(quantity), 0),
        COALESCE(SUM(total_amount), 0.00),
        COUNT(*)
    INTO 
        v_total_pieces,
        v_total_revenue,
        v_tx_count
    FROM kenzo_transactions
    WHERE date_day = p_target_date AND type = 'SALE';

    -- Item breakdown
    SELECT COALESCE(jsonb_agg(sub), '[]'::jsonb) INTO v_breakdown
    FROM (
        SELECT 
            item_name,
            SUM(quantity) AS total_pieces,
            SUM(total_amount) AS revenue,
            COUNT(*) AS transactions_count
        FROM kenzo_transactions
        WHERE date_day = p_target_date AND type = 'SALE'
        GROUP BY item_name
        ORDER BY revenue DESC
    ) sub;

    RETURN jsonb_build_object(
        'date', p_target_date,
        'total_sold_pieces', v_total_pieces,
        'total_revenue', v_total_revenue,
        'transactions_count', v_tx_count,
        'items_breakdown', v_breakdown
    );
END;
$$;

-- 7. Row Level Security (RLS) - Open access for client app with Anon Key
ALTER TABLE kenzo_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE kenzo_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to kenzo_items" ON kenzo_items FOR SELECT USING (true);
CREATE POLICY "Allow public insert to kenzo_items" ON kenzo_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to kenzo_items" ON kenzo_items FOR UPDATE USING (true);
CREATE POLICY "Allow public delete from kenzo_items" ON kenzo_items FOR DELETE USING (true);

CREATE POLICY "Allow public read access to kenzo_transactions" ON kenzo_transactions FOR SELECT USING (true);
CREATE POLICY "Allow public insert to kenzo_transactions" ON kenzo_transactions FOR INSERT WITH CHECK (true);

-- ========================================================
-- 8. Invoicing System: kenzo_invoices & Atomic Invoice Creation
-- ========================================================
CREATE TABLE IF NOT EXISTS kenzo_invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number TEXT NOT NULL UNIQUE,
    customer_name TEXT DEFAULT 'عميل نقدي',
    customer_phone TEXT,
    payment_method TEXT DEFAULT 'كاش' CHECK (payment_method IN ('كاش', 'فيزا / بطاقة', 'تحويل بنكي / محفظة')),
    items_data JSONB NOT NULL DEFAULT '[]'::jsonb,
    subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    discount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    returned_items JSONB NOT NULL DEFAULT '[]'::jsonb,
    return_status TEXT NOT NULL DEFAULT 'NONE',
    notes TEXT,
    date_day DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ensure return columns and update policy exist on existing deployments
ALTER TABLE kenzo_invoices ADD COLUMN IF NOT EXISTS returned_items JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE kenzo_invoices ADD COLUMN IF NOT EXISTS return_status TEXT NOT NULL DEFAULT 'NONE';

CREATE INDEX IF NOT EXISTS idx_kenzo_inv_date ON kenzo_invoices(date_day);
CREATE INDEX IF NOT EXISTS idx_kenzo_inv_num ON kenzo_invoices(invoice_number);

ALTER TABLE kenzo_invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read access to kenzo_invoices" ON kenzo_invoices FOR SELECT USING (true);
CREATE POLICY "Allow public insert to kenzo_invoices" ON kenzo_invoices FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update to kenzo_invoices" ON kenzo_invoices FOR UPDATE USING (true) WITH CHECK (true);

-- Atomic RPC Function: Create Multi-item Invoice and deduct inventory
CREATE OR REPLACE FUNCTION create_invoice(
    p_invoice_number TEXT,
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_payment_method TEXT,
    p_items JSONB, -- Array of [{ item_id, quantity, unit_price, item_name }]
    p_discount NUMERIC DEFAULT 0.00,
    p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_item RECORD;
    v_line JSONB;
    v_item_id UUID;
    v_qty INTEGER;
    v_price NUMERIC(10, 2);
    v_line_total NUMERIC(10, 2);
    v_subtotal NUMERIC(10, 2) := 0.00;
    v_final_total NUMERIC(10, 2);
    v_invoice_id UUID;
BEGIN
    IF jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'لا يمكن إنشاء فاتورة فارغة بدون أصناف';
    END IF;

    -- 1. Validate all items and stock
    FOR v_line IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_item_id := (v_line->>'item_id')::UUID;
        v_qty := (v_line->>'quantity')::INTEGER;
        v_price := (v_line->>'unit_price')::NUMERIC;

        IF v_qty <= 0 THEN
            RAISE EXCEPTION 'الكمية يجب أن تكون أكبر من صفر للصنف %', (v_line->>'item_name');
        END IF;

        SELECT * INTO v_item FROM kenzo_items WHERE id = v_item_id FOR UPDATE;
        IF NOT FOUND THEN
            RAISE EXCEPTION 'الصنف % غير موجود في المخزن', (v_line->>'item_name');
        END IF;

        IF v_item.quantity < v_qty THEN
            RAISE EXCEPTION 'الرصيد غير كافٍ للصنف "%"! الرصيد المتوفر: % فقط', v_item.name, v_item.quantity;
        END IF;

        v_line_total := v_qty * v_price;
        v_subtotal := v_subtotal + v_line_total;
    END LOOP;

    -- Calculate total
    v_final_total := GREATEST(0.00, v_subtotal - COALESCE(p_discount, 0.00));

    -- 2. Deduct inventory & record individual transactions
    FOR v_line IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_item_id := (v_line->>'item_id')::UUID;
        v_qty := (v_line->>'quantity')::INTEGER;
        v_price := (v_line->>'unit_price')::NUMERIC;
        v_line_total := v_qty * v_price;

        UPDATE kenzo_items
        SET quantity = quantity - v_qty, updated_at = NOW()
        WHERE id = v_item_id;

        INSERT INTO kenzo_transactions (
            item_id, item_name, type, quantity, unit_price, total_amount, note, date_day, created_at
        ) VALUES (
            v_item_id,
            v_line->>'item_name',
            'SALE',
            v_qty,
            v_price,
            v_line_total,
            'فاتورة رقم: ' || p_invoice_number,
            CURRENT_DATE,
            NOW()
        );
    END LOOP;

    -- 3. Insert invoice record
    INSERT INTO kenzo_invoices (
        invoice_number, customer_name, customer_phone, payment_method,
        items_data, subtotal, discount, total_amount, notes, date_day, created_at
    ) VALUES (
        p_invoice_number,
        COALESCE(NULLIF(p_customer_name, ''), 'عميل نقدي'),
        p_customer_phone,
        COALESCE(p_payment_method, 'كاش'),
        p_items,
        v_subtotal,
        COALESCE(p_discount, 0.00),
        v_final_total,
        p_notes,
        CURRENT_DATE,
        NOW()
    ) RETURNING id INTO v_invoice_id;

    RETURN jsonb_build_object(
        'success', true,
        'invoice_id', v_invoice_id,
        'invoice_number', p_invoice_number,
        'subtotal', v_subtotal,
        'discount', COALESCE(p_discount, 0.00),
        'total_amount', v_final_total
    );
END;
$$;
