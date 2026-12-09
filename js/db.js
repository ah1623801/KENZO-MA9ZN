/**
 * KENZO Data Management Engine
 * Dual-Mode: Supabase Cloud PostgreSQL with Atomic Ledger + Resilient Local Storage
 */

// ==============================================================================
// ⚙️ إعدادات الاتصال بالسحابة (Supabase Configuration)
// ضع هنا رابط الـ URL ومفتاح الـ API الخاصين بك للربط المباشر من الكود.
// إذا تركت القيم فارغة ''، سيتم قطع الاتصال بالسحابة نهائياً والعمل محلياً 100%.
// ==============================================================================
// ⚙️ إعدادات الاتصال بالسحابة (Supabase Configuration)
// ==============================================================================
const SUPABASE_CONFIG = {
  url: 'https://hbkwsztjbjafekxsaluj.supabase.co',     // 👈 رابط المشروع (Project URL بدون /rest/v1/)
  apiKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhia3dzenRqYmphZmVreHNhbHVqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyMDA5NjEsImV4cCI6MjExMDc3Njk2MX0.xNE9IWcAZ_2vaaLh95JnnCGXW0SP0P5IizXMdyGZ5ao'   // 👈 Anon Public API Key
};

function cleanSupabaseUrl(rawUrl) {
  if (!rawUrl) return '';
  return rawUrl.trim().replace(/\/+$/, '').replace(/\/rest\/v1\/?$/i, '').trim();
}

const STANDARD_SIZES = ['1', '2', '4', '6', '8', '10', '12', '14', '16', '18', '20', '22', '24', '26'];
window.KENZO_STANDARD_SIZES = STANDARD_SIZES;

function createDefaultSizes(defaultQty = 3) {
  const map = {};
  STANDARD_SIZES.forEach(sz => {
    map[sz] = defaultQty;
  });
  return map;
}

const DEFAULT_ITEMS = [
  { id: '1faccac6-9455-4e80-a997-005fbdd05cf6', name: 'بنطلون', category: 'ملابس سفلية', sizes: createDefaultSizes(3), quantity: 42, price: 450.00 },
  { id: 'e1622712-f8a0-4f98-878d-408a2cf5723d', name: 'جاكيت', category: 'ملابس شتوية', sizes: createDefaultSizes(2), quantity: 28, price: 850.00 },
  { id: '813b4555-26d8-492f-a65b-4a19069d00b9', name: 'تيشيرت بولو', category: 'ملابس علوية', sizes: createDefaultSizes(4), quantity: 56, price: 320.00 },
  { id: 'a0674dfe-c820-448b-a0fe-fd856c970266', name: 'تيشيرت بولو كم', category: 'ملابس علوية', sizes: createDefaultSizes(3), quantity: 42, price: 380.00 },
  { id: 'b49687ea-c8b2-4052-886b-2ca06cfb487a', name: 'تيشيرت PE نص', category: 'ملابس رياضية', sizes: createDefaultSizes(5), quantity: 70, price: 220.00 },
  { id: 'b45f35c5-3429-402e-b57f-922b0c438ddc', name: 'تيشيرت PE كم', category: 'ملابس رياضية', sizes: createDefaultSizes(4), quantity: 56, price: 260.00 },
  { id: '758c1590-b61c-4b7a-a530-3dbbbdd2bae2', name: 'شورت', category: 'ملابس سفلية', sizes: createDefaultSizes(5), quantity: 70, price: 190.00 }
];

class KenzoDB {
  _generateUUID() {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      try { return crypto.randomUUID(); } catch (e) {}
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
  constructor() {
    this.supabase = null;
    this.isCloudConnected = false;
    
    // الأولوية للقيم المكتوبة بالكود أعلاه في SUPABASE_CONFIG
    const rawUrl = (typeof SUPABASE_CONFIG !== 'undefined' && SUPABASE_CONFIG.url) ? SUPABASE_CONFIG.url : '';
    const codeUrl = cleanSupabaseUrl(rawUrl);
    const codeKey = (typeof SUPABASE_CONFIG !== 'undefined' && (SUPABASE_CONFIG.apiKey || SUPABASE_CONFIG.anonKey)) ? (SUPABASE_CONFIG.apiKey || SUPABASE_CONFIG.anonKey).trim() : '';

    this.config = {
      url: codeUrl,
      anonKey: codeKey
    };
    this.init();
  }

  init() {
    // Check if local storage items exist; if not or empty, seed defaults
    let localItems = [];
    try {
      localItems = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    } catch (e) {
      localItems = [];
    }

    if (!localItems || localItems.length === 0) {
      localStorage.setItem('kenzo_local_items', JSON.stringify(DEFAULT_ITEMS));
      localItems = DEFAULT_ITEMS;
    } else {
      // Migration: ensure all stored items have sizes object with sizes 1 to 26
      try {
        let modified = false;
        localItems.forEach(item => {
          if (!item.sizes || typeof item.sizes !== 'object') {
            item.sizes = {};
            const baseCount = Math.max(1, Math.round((item.quantity || 14) / STANDARD_SIZES.length));
            STANDARD_SIZES.forEach(sz => {
              item.sizes[sz] = baseCount;
            });
            item.quantity = Object.values(item.sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
            modified = true;
          } else {
            STANDARD_SIZES.forEach(sz => {
              if (item.sizes[sz] === undefined) {
                item.sizes[sz] = 0;
                modified = true;
              }
            });
            item.quantity = Object.values(item.sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
          }
        });
        if (modified) {
          localStorage.setItem('kenzo_local_items', JSON.stringify(localItems));
        }
      } catch (e) {
        console.warn('Migration error:', e);
      }
    }
    if (!localStorage.getItem('kenzo_local_txs')) {
      localStorage.setItem('kenzo_local_txs', JSON.stringify([]));
    }
    if (!localStorage.getItem('kenzo_local_invoices')) {
      localStorage.setItem('kenzo_local_invoices', JSON.stringify([]));
    }

    // Try initializing Supabase client
    if (this.config.url && this.config.anonKey && window.supabase) {
      try {
        this.supabase = window.supabase.createClient(this.config.url, this.config.anonKey);
        this.isCloudConnected = true;
      } catch (err) {
        console.warn('Supabase initialization failed, falling back to local mode:', err);
        this.isCloudConnected = false;
      }
    } else {
      this.supabase = null;
      this.isCloudConnected = false;
    }
  }

  async testSupabaseConnection(url, anonKey) {
    if (!window.supabase) {
      throw new Error('مكتبة Supabase SDK لم يتم تحميلها بشكل صحيح');
    }
    const cleanUrl = cleanSupabaseUrl(url);
    const testClient = window.supabase.createClient(cleanUrl, anonKey);
    const { data, error } = await testClient.from('kenzo_items').select('id').limit(1);
    if (error && error.code !== 'PGRST116') {
      if (error.message && error.message.includes('relation "kenzo_items" does not exist')) {
        return { success: true, needsSchema: true };
      }
      throw new Error(error.message || 'فشل الاتصال بقاعدة بيانات Supabase');
    }
    return { success: true, needsSchema: false };
  }

  setCredentials(url, anonKey) {
    this.config.url = cleanSupabaseUrl(url);
    this.config.anonKey = anonKey.trim();
    localStorage.setItem('kenzo_supabase_url', this.config.url);
    localStorage.setItem('kenzo_supabase_key', this.config.anonKey);
    this.init();
  }

  clearCredentials() {
    this.config.url = '';
    this.config.anonKey = '';
    localStorage.removeItem('kenzo_supabase_url');
    localStorage.removeItem('kenzo_supabase_key');
    this.supabase = null;
    this.isCloudConnected = false;
  }

  // --- Items Management ---

  async getItems() {
    if (this.isCloudConnected && this.supabase) {
      try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud timeout')), 2500));
        const fetchPromise = this.supabase.from('kenzo_items').select('*').order('name');
        const { data, error } = await Promise.race([fetchPromise, timeoutPromise]);
        
        if (!error && Array.isArray(data) && data.length > 0) {
          // Preserve local size_prices if cloud schema hasn't added size_prices column yet
          let localMap = {};
          try {
            const cached = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
            cached.forEach(ci => { if (ci && ci.id) localMap[ci.id] = ci; });
          } catch (e) {}
          const merged = data.map(row => {
            if (row.size_prices === undefined && localMap[row.id] && localMap[row.id].size_prices) {
              return { ...row, size_prices: localMap[row.id].size_prices };
            }
            return row;
          });
          localStorage.setItem('kenzo_local_items', JSON.stringify(merged));
          return merged;
        }
      } catch (e) {
        console.warn('Cloud fetch failed or timed out, using local cache:', e);
        this.isCloudConnected = false; // Disconnect to avoid blocking future calls
      }
    }
    
    // Resilient Local Storage fallback
    let local = [];
    try {
      local = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    } catch (e) {
      local = [];
    }
    if (!local || local.length === 0) {
      localStorage.setItem('kenzo_local_items', JSON.stringify(DEFAULT_ITEMS));
      return DEFAULT_ITEMS;
    }
    return local;
  }

  async getItemById(id) {
    const items = await this.getItems();
    return items.find(i => String(i.id) === String(id));
  }

  async addItem(item) {
    const sizes = item.sizes || createDefaultSizes(1);
    const totalQty = Object.values(sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);

    const isUuid = item.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item.id);
    const localId = isUuid ? item.id : this._generateUUID();

    const sizePrices = (item.size_prices && typeof item.size_prices === 'object') ? item.size_prices : {};

    const cloudPayload = {
      name: item.name.trim(),
      category: item.category ? item.category.trim() : 'عام',
      sizes: sizes,
      size_prices: sizePrices,
      quantity: totalQty,
      price: Math.max(0, parseFloat(item.price) || 0)
    };
    if (isUuid) {
      cloudPayload.id = item.id;
    }

    if (this.isCloudConnected && this.supabase) {
      try {
        let { data, error } = await this.supabase
          .from('kenzo_items')
          .insert([cloudPayload])
          .select()
          .single();

        if (error && String(error.message || '').includes('size_prices')) {
          const fallbackPayload = { ...cloudPayload };
          delete fallbackPayload.size_prices;
          const retry = await this.supabase
            .from('kenzo_items')
            .insert([fallbackPayload])
            .select()
            .single();
          data = retry.data ? { ...retry.data, size_prices: sizePrices } : retry.data;
          error = retry.error;
        }
        if (error) throw error;
        
        // Also update local storage cache
        const local = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
        local.push(data);
        localStorage.setItem('kenzo_local_items', JSON.stringify(local));
        return data;
      } catch (err) {
        console.error('Failed to add to cloud:', err);
        throw new Error(err.message || 'فشلت إضافة الصنف في السحابة');
      }
    }

    // Local Mode
    const newItem = {
      id: localId,
      name: item.name.trim(),
      category: item.category ? item.category.trim() : 'عام',
      sizes: sizes,
      size_prices: sizePrices,
      quantity: totalQty,
      price: Math.max(0, parseFloat(item.price) || 0),
      created_at: new Date().toISOString()
    };
    const local = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    if (local.some(i => i.name.toLowerCase() === newItem.name.toLowerCase())) {
      throw new Error(`الصنف "${newItem.name}" موجود بالفعل بالمخزن`);
    }
    local.push(newItem);
    localStorage.setItem('kenzo_local_items', JSON.stringify(local));
    return newItem;
  }

  async updateItem(id, updates) {
    if (updates.sizes && typeof updates.sizes === 'object') {
      updates.quantity = Object.values(updates.sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
    }
    if (this.isCloudConnected && this.supabase) {
      try {
        const payload = { ...updates, updated_at: new Date().toISOString() };
        let { data, error } = await this.supabase
          .from('kenzo_items')
          .update(payload)
          .eq('id', id)
          .select()
          .single();

        if (error && String(error.message || '').includes('size_prices')) {
          const fallbackPayload = { ...payload };
          delete fallbackPayload.size_prices;
          const retry = await this.supabase
            .from('kenzo_items')
            .update(fallbackPayload)
            .eq('id', id)
            .select()
            .single();
          data = retry.data ? { ...retry.data, size_prices: updates.size_prices } : retry.data;
          error = retry.error;
        }
        if (error) throw error;
        
        // Update local cache
        const local = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
        const idx = local.findIndex(i => String(i.id) === String(id));
        if (idx !== -1) {
          local[idx] = { ...local[idx], ...updates };
          localStorage.setItem('kenzo_local_items', JSON.stringify(local));
        }
        return data || local[idx];
      } catch (err) {
        console.error('Failed to update cloud item:', err);
        throw err;
      }
    }

    // Local Mode
    const local = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    const idx = local.findIndex(i => String(i.id) === String(id));
    if (idx === -1) throw new Error('الصنف غير موجود');
    local[idx] = {
      ...local[idx],
      ...updates,
      updated_at: new Date().toISOString()
    };
    localStorage.setItem('kenzo_local_items', JSON.stringify(local));
    return local[idx];
  }

  async deleteItem(id) {
    if (this.isCloudConnected && this.supabase) {
      try {
        const { error } = await this.supabase
          .from('kenzo_items')
          .delete()
          .eq('id', id);
        if (error) throw error;
      } catch (err) {
        console.error('Failed to delete cloud item:', err);
        throw err;
      }
    }

    const local = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    const filtered = local.filter(i => String(i.id) !== String(id));
    localStorage.setItem('kenzo_local_items', JSON.stringify(filtered));
    return true;
  }

  // --- Granular Size Management (Add, Edit Qty, Delete Size) ---

  async updateItemSizeQty(itemId, size, newQty) {
    const item = await this.getItemById(itemId);
    if (!item) throw new Error('الصنف غير موجود');
    const sizes = item.sizes ? { ...item.sizes } : {};
    sizes[size] = Math.max(0, parseInt(newQty) || 0);
    const newTotal = Object.values(sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
    return await this.updateItem(itemId, { sizes, quantity: newTotal });
  }

  async updateItemSizePrice(itemId, size, newPrice) {
    const item = await this.getItemById(itemId);
    if (!item) throw new Error('الصنف غير موجود');
    const sizePrices = item.size_prices ? { ...item.size_prices } : {};
    if (newPrice === '' || newPrice === null || newPrice === undefined) {
      delete sizePrices[size];
    } else {
      const parsed = parseFloat(newPrice);
      if (isNaN(parsed) || parsed < 0) {
        throw new Error('يرجى إدخال سعر صحيح');
      }
      sizePrices[size] = parsed;
    }
    return await this.updateItem(itemId, { size_prices: sizePrices });
  }

  async deleteItemSize(itemId, size) {
    const item = await this.getItemById(itemId);
    if (!item) throw new Error('الصنف غير موجود');
    const sizes = item.sizes ? { ...item.sizes } : {};
    delete sizes[size];
    const sizePrices = item.size_prices ? { ...item.size_prices } : {};
    delete sizePrices[size];
    const newTotal = Object.values(sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
    return await this.updateItem(itemId, { sizes, size_prices: sizePrices, quantity: newTotal });
  }

  async addItemSize(itemId, size, initialQty = 0, initialPrice = null) {
    const item = await this.getItemById(itemId);
    if (!item) throw new Error('الصنف غير موجود');
    const sizeClean = String(size).trim();
    if (!sizeClean) throw new Error('يرجى تحديد اسم أو رقم المقاس');
    const sizes = item.sizes ? { ...item.sizes } : {};
    if (sizes[sizeClean] !== undefined) {
      throw new Error(`المقاس (${sizeClean}) موجود بالفعل لهذا الصنف`);
    }
    sizes[sizeClean] = Math.max(0, parseInt(initialQty) || 0);
    const sizePrices = item.size_prices ? { ...item.size_prices } : {};
    if (initialPrice !== null && initialPrice !== '' && !isNaN(parseFloat(initialPrice))) {
      sizePrices[sizeClean] = Math.max(0, parseFloat(initialPrice));
    }
    const newTotal = Object.values(sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
    return await this.updateItem(itemId, { sizes, size_prices: sizePrices, quantity: newTotal });
  }

  // --- Transactions (Sale & Purchase) ---

  async recordSale(itemId, quantity, customUnitPrice = null, note = 'بيع', size = null) {
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      throw new Error('الكمية المباعة يجب أن تكون أكبر من صفر');
    }

    // Cloud Mode with Atomic RPC
    if (this.isCloudConnected && this.supabase) {
      try {
        const { data, error } = await this.supabase.rpc('record_sale', {
          p_item_id: itemId,
          p_qty: qty,
          p_unit_price: customUnitPrice,
          p_note: size ? `${note} (مقاس ${size})` : note
        });

        if (error) {
          // Fallback to direct update
          return await this._recordSaleDirectCloud(itemId, qty, customUnitPrice, note, size);
        }

        await this.getItems();
        return data;
      } catch (err) {
        throw new Error(err.message || 'فشلت عملية البيع في السحابة');
      }
    }

    // Local Mode
    const localItems = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    const item = localItems.find(i => String(i.id) === String(itemId));
    if (!item) throw new Error('الصنف غير موجود في المخزن');

    if (item.quantity < qty) {
      throw new Error(`الكمية غير كافية بالمخزن! المتبقي: ${item.quantity} قطعة فقط`);
    }

    // Size-specific inventory deduction
    if (size) {
      if (!item.sizes || item.sizes[size] === undefined) {
        throw new Error(`المقاس (${size}) غير متوفر`);
      }
      if (item.sizes[size] < qty) {
        throw new Error(`الرصيد غير كافٍ للمقاس (${size})! المتوفر: ${item.sizes[size]} قطعة فقط`);
      }
      item.sizes[size] -= qty;
      item.quantity = Object.values(item.sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
    } else {
      // If no size specified, deduct from available sizes sequentially
      if (item.sizes) {
        let remaining = qty;
        for (const sz of STANDARD_SIZES) {
          if (item.sizes[sz] > 0) {
            const take = Math.min(item.sizes[sz], remaining);
            item.sizes[sz] -= take;
            remaining -= take;
            if (remaining <= 0) break;
          }
        }
      }
      item.quantity -= qty;
    }

    const unitPrice = customUnitPrice !== null && customUnitPrice !== undefined ? parseFloat(customUnitPrice) : parseFloat(item.price);
    const totalAmount = unitPrice * qty;

    item.updated_at = new Date().toISOString();
    localStorage.setItem('kenzo_local_items', JSON.stringify(localItems));

    // Append to transactions ledger
    const now = new Date();
    const todayStr = this._formatDateDay(now);
    const displayName = size ? `${item.name} (مقاس ${size})` : item.name;

    const tx = {
      id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      item_id: item.id,
      item_name: displayName,
      size: size || null,
      type: 'SALE',
      quantity: qty,
      unit_price: unitPrice,
      total_amount: totalAmount,
      note: note,
      date_day: todayStr,
      created_at: now.toISOString()
    };

    const localTxs = JSON.parse(localStorage.getItem('kenzo_local_txs') || '[]');
    localTxs.unshift(tx);
    localStorage.setItem('kenzo_local_txs', JSON.stringify(localTxs));

    return {
      success: true,
      item_name: displayName,
      sold_quantity: qty,
      size: size,
      remaining_stock: item.quantity,
      size_remaining_stock: size && item.sizes ? item.sizes[size] : null,
      unit_price: unitPrice,
      total_amount: totalAmount,
      transaction_id: tx.id
    };
  }

  async _recordSaleDirectCloud(itemId, qty, customUnitPrice, note, size = null) {
    const item = await this.getItemById(itemId);
    if (!item) throw new Error('الصنف غير موجود');
    if (item.quantity < qty) throw new Error(`الرصيد المتوفر (${item.quantity}) غير كافٍ لبيع (${qty})`);

    const unitPrice = customUnitPrice !== null ? parseFloat(customUnitPrice) : parseFloat(item.price);
    const totalAmount = unitPrice * qty;
    const newQty = item.quantity - qty;
    const displayName = size ? `${item.name} (مقاس ${size})` : item.name;

    let updatedSizes = item.sizes ? { ...item.sizes } : null;
    if (updatedSizes && size && updatedSizes[size] !== undefined) {
      if (updatedSizes[size] < qty) throw new Error(`المقاس (${size}) رصيده ${updatedSizes[size]} فقط`);
      updatedSizes[size] -= qty;
    }

    // 1. Update item quantity and sizes
    const updatePayload = { quantity: newQty, updated_at: new Date().toISOString() };
    if (updatedSizes) updatePayload.sizes = updatedSizes;

    const { error: upErr } = await this.supabase
      .from('kenzo_items')
      .update(updatePayload)
      .eq('id', itemId);
    if (upErr) throw upErr;

    // 2. Insert transaction
    const todayStr = this._formatDateDay(new Date());
    const { data: tx, error: txErr } = await this.supabase
      .from('kenzo_transactions')
      .insert([{
        item_id: itemId,
        item_name: displayName,
        type: 'SALE',
        quantity: qty,
        unit_price: unitPrice,
        total_amount: totalAmount,
        note: note,
        date_day: todayStr
      }])
      .select()
      .single();
    if (txErr) console.warn('Transaction record warning:', txErr);

    return {
      success: true,
      item_name: displayName,
      sold_quantity: qty,
      remaining_stock: newQty,
      unit_price: unitPrice,
      total_amount: totalAmount
    };
  }

  async recordPurchase(itemId, quantity, customUnitPrice = null, note = 'توريد بضاعة', size = null) {
    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      throw new Error('الكمية المشتراة يجب أن تكون أكبر من صفر');
    }

    if (this.isCloudConnected && this.supabase) {
      try {
        const { data, error } = await this.supabase.rpc('record_purchase', {
          p_item_id: itemId,
          p_qty: qty,
          p_unit_price: customUnitPrice,
          p_note: size ? `${note} (مقاس ${size})` : note
        });
        if (error) {
          return await this._recordPurchaseDirectCloud(itemId, qty, customUnitPrice, note, size);
        }
        await this.getItems();
        return data;
      } catch (err) {
        throw new Error(err.message || 'فشلت عملية تسجيل الشراء');
      }
    }

    // Local Mode
    const localItems = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    const item = localItems.find(i => String(i.id) === String(itemId));
    if (!item) throw new Error('الصنف غير موجود في المخزن');

    if (size) {
      if (!item.sizes) item.sizes = createDefaultSizes(0);
      item.sizes[size] = (parseInt(item.sizes[size]) || 0) + qty;
      item.quantity = Object.values(item.sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
    } else {
      if (item.sizes) {
        // Distribute added quantity evenly across sizes or add to quantity
        const perSize = Math.floor(qty / STANDARD_SIZES.length);
        const remainder = qty % STANDARD_SIZES.length;
        STANDARD_SIZES.forEach((sz, idx) => {
          item.sizes[sz] = (item.sizes[sz] || 0) + perSize + (idx < remainder ? 1 : 0);
        });
      }
      item.quantity += qty;
    }

    const unitPrice = customUnitPrice !== null && customUnitPrice !== undefined ? parseFloat(customUnitPrice) : parseFloat(item.price);
    const totalAmount = unitPrice * qty;

    item.updated_at = new Date().toISOString();
    localStorage.setItem('kenzo_local_items', JSON.stringify(localItems));

    const now = new Date();
    const todayStr = this._formatDateDay(now);
    const displayName = size ? `${item.name} (مقاس ${size})` : item.name;

    const tx = {
      id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      item_id: item.id,
      item_name: displayName,
      size: size || null,
      type: 'PURCHASE',
      quantity: qty,
      unit_price: unitPrice,
      total_amount: totalAmount,
      note: note,
      date_day: todayStr,
      created_at: now.toISOString()
    };

    const localTxs = JSON.parse(localStorage.getItem('kenzo_local_txs') || '[]');
    localTxs.unshift(tx);
    localStorage.setItem('kenzo_local_txs', JSON.stringify(localTxs));

    return {
      success: true,
      item_name: displayName,
      added_quantity: qty,
      new_stock: item.quantity,
      size: size,
      size_stock: size && item.sizes ? item.sizes[size] : null,
      total_amount: totalAmount,
      transaction_id: tx.id
    };
  }

  async _recordPurchaseDirectCloud(itemId, qty, customUnitPrice, note, size = null) {
    const item = await this.getItemById(itemId);
    if (!item) throw new Error('الصنف غير موجود');

    const unitPrice = customUnitPrice !== null ? parseFloat(customUnitPrice) : parseFloat(item.price);
    const totalAmount = unitPrice * qty;
    const newQty = item.quantity + qty;
    const displayName = size ? `${item.name} (مقاس ${size})` : item.name;

    let updatedSizes = item.sizes ? { ...item.sizes } : null;
    if (updatedSizes && size) {
      updatedSizes[size] = (parseInt(updatedSizes[size]) || 0) + qty;
    }

    const updatePayload = { quantity: newQty, updated_at: new Date().toISOString() };
    if (updatedSizes) updatePayload.sizes = updatedSizes;

    const { error: upErr } = await this.supabase
      .from('kenzo_items')
      .update(updatePayload)
      .eq('id', itemId);
    if (upErr) throw upErr;

    const todayStr = this._formatDateDay(new Date());
    await this.supabase
      .from('kenzo_transactions')
      .insert([{
        item_id: itemId,
        item_name: displayName,
        type: 'PURCHASE',
        quantity: qty,
        unit_price: unitPrice,
        total_amount: totalAmount,
        note: note,
        date_day: todayStr
      }]);

    return {
      success: true,
      item_name: displayName,
      added_quantity: qty,
      new_stock: newQty,
      total_amount: totalAmount
    };
  }

  // --- Transactions & Analytics By Date ---

  async getTransactions(limit = 100) {
    if (this.isCloudConnected && this.supabase) {
      try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud timeout')), 2000));
        const fetchPromise = this.supabase
          .from('kenzo_transactions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);
        const { data, error } = await Promise.race([fetchPromise, timeoutPromise]);
        if (!error && data) {
          return data;
        }
      } catch (err) {
        console.warn('Could not fetch cloud transactions, using local:', err);
      }
    }
    const local = JSON.parse(localStorage.getItem('kenzo_local_txs') || '[]');
    return local.slice(0, limit);
  }

  async getSalesByDate(targetDateStr) {
    // targetDateStr format: 'YYYY-MM-DD'
    if (this.isCloudConnected && this.supabase) {
      try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud timeout')), 2000));
        const rpcPromise = this.supabase.rpc('get_sales_by_date', {
          p_target_date: targetDateStr
        });
        const { data, error } = await Promise.race([rpcPromise, timeoutPromise]);
        if (!error && data) {
          return data;
        }
        
        // Fallback to direct query on Supabase table
        const queryPromise = this.supabase
          .from('kenzo_transactions')
          .select('*')
          .eq('date_day', targetDateStr)
          .eq('type', 'SALE');
        const { data: txs, error: txErr } = await Promise.race([queryPromise, timeoutPromise]);
        if (!txErr && txs) {
          return this._aggregateSales(txs, targetDateStr);
        }
      } catch (err) {
        console.warn('Cloud date analytics error, calculating locally:', err);
      }
    }

    // Local Mode aggregation
    const localTxs = JSON.parse(localStorage.getItem('kenzo_local_txs') || '[]');
    const matchingSales = localTxs.filter(tx => tx.type === 'SALE' && tx.date_day === targetDateStr);
    return this._aggregateSales(matchingSales, targetDateStr);
  }

  _aggregateSales(salesTxs, dateStr) {
    let totalPieces = 0;
    let totalRevenue = 0;
    const map = {};

    salesTxs.forEach(tx => {
      const q = parseInt(tx.quantity) || 0;
      const amt = parseFloat(tx.total_amount) || 0;
      totalPieces += q;
      totalRevenue += amt;

      const name = tx.item_name || 'غير معروف';
      if (!map[name]) {
        map[name] = { item_name: name, total_pieces: 0, revenue: 0, transactions_count: 0 };
      }
      map[name].total_pieces += q;
      map[name].revenue += amt;
      map[name].transactions_count += 1;
    });

    const breakdown = Object.values(map).sort((a, b) => b.revenue - a.revenue);

    return {
      date: dateStr,
      total_sold_pieces: totalPieces,
      total_revenue: totalRevenue,
      transactions_count: salesTxs.length,
      items_breakdown: breakdown,
      transactions: salesTxs
    };
  }

  // --- Invoicing System ---

  generateInvoiceNumber() {
    const today = new Date();
    const dateStr = this._formatDateDay(today).replace(/-/g, '');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `INV-${dateStr}-${rand}`;
  }

  async createInvoice({ customerName, customerPhone, paymentMethod, items, discount = 0, notes = '' }) {
    if (!items || !items.length) {
      throw new Error('يجب اختيار صنف واحد على الأقل لإنشاء الفاتورة');
    }

    const invNumber = this.generateInvoiceNumber();
    const disc = Math.max(0, parseFloat(discount) || 0);

    // 1. Cloud Mode
    if (this.isCloudConnected && this.supabase) {
      try {
        const allItems = await this.getItems();
        const mappedItems = items.map(line => {
          let id = line.item_id;
          const isUuid = id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
          if (!isUuid) {
            const match = allItems.find(i => i.name.trim().toLowerCase() === (line.base_name || line.item_name).trim().toLowerCase());
            if (match && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(match.id)) {
              id = match.id;
            }
          }
          return {
            ...line,
            item_id: id
          };
        });

        const { data, error } = await this.supabase.rpc('create_invoice', {
          p_invoice_number: invNumber,
          p_customer_name: customerName || 'عميل نقدي',
          p_customer_phone: customerPhone || null,
          p_payment_method: paymentMethod || 'كاش',
          p_items: mappedItems,
          p_discount: disc,
          p_notes: notes || null
        });

        if (error) {
          console.warn('RPC create_invoice error, falling back to local/direct:', error);
          return await this._createInvoiceDirectCloud({ invNumber, customerName, customerPhone, paymentMethod, items: mappedItems, discount: disc, notes });
        }

        await this.getItems();
        return {
          ...data,
          invoice_number: invNumber,
          customer_name: customerName || 'عميل نقدي',
          customer_phone: customerPhone,
          payment_method: paymentMethod || 'كاش',
          items: mappedItems,
          discount: disc,
          notes,
          created_at: new Date().toISOString()
        };
      } catch (err) {
        console.error('Cloud invoice error:', err);
        throw new Error(err.message || 'فشل حفظ الفاتورة سحابياً');
      }
    }

    // 2. Local Mode
    const localItems = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    const localTxs = JSON.parse(localStorage.getItem('kenzo_local_txs') || '[]');
    const localInvoices = JSON.parse(localStorage.getItem('kenzo_local_invoices') || '[]');

    // Validate stocks first
    let subtotal = 0;
    for (const line of items) {
      const dbItem = localItems.find(i => String(i.id) === String(line.item_id));
      if (!dbItem) throw new Error(`الصنف "${line.item_name}" غير متوفر في المخزن`);
      if (line.size && dbItem.sizes && dbItem.sizes[line.size] !== undefined) {
        if (dbItem.sizes[line.size] < line.quantity) {
          throw new Error(`الكمية غير كافية للصنف "${dbItem.name}" مقاس (${line.size})! المتوفر: ${dbItem.sizes[line.size]} فقط`);
        }
      } else if (dbItem.quantity < line.quantity) {
        throw new Error(`الكمية غير كافية للصنف "${dbItem.name}"! المتوفر: ${dbItem.quantity} فقط`);
      }
      subtotal += line.quantity * line.unit_price;
    }

    const totalAmount = Math.max(0, subtotal - disc);
    const now = new Date();
    const todayStr = this._formatDateDay(now);

    // Deduct stock and record transactions
    for (const line of items) {
      const dbItem = localItems.find(i => String(i.id) === String(line.item_id));
      if (line.size && dbItem.sizes && dbItem.sizes[line.size] !== undefined) {
        dbItem.sizes[line.size] -= line.quantity;
        dbItem.quantity = Object.values(dbItem.sizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0);
      } else {
        dbItem.quantity -= line.quantity;
      }
      dbItem.updated_at = now.toISOString();

      const itemDisplayName = line.size ? `${dbItem.name} (مقاس ${line.size})` : dbItem.name;

      localTxs.unshift({
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        item_id: dbItem.id,
        item_name: itemDisplayName,
        size: line.size || null,
        type: 'SALE',
        quantity: line.quantity,
        unit_price: line.unit_price,
        total_amount: line.quantity * line.unit_price,
        note: `فاتورة رقم: ${invNumber}`,
        date_day: todayStr,
        created_at: now.toISOString()
      });
    }

    const invoiceObj = {
      id: 'inv_' + Date.now(),
      invoice_number: invNumber,
      customer_name: customerName || 'عميل نقدي',
      customer_phone: customerPhone || '',
      payment_method: paymentMethod || 'كاش',
      items_data: items,
      subtotal: subtotal,
      discount: disc,
      total_amount: totalAmount,
      notes: notes || '',
      date_day: todayStr,
      created_at: now.toISOString()
    };

    localInvoices.unshift(invoiceObj);
    localStorage.setItem('kenzo_local_items', JSON.stringify(localItems));
    localStorage.setItem('kenzo_local_txs', JSON.stringify(localTxs));
    localStorage.setItem('kenzo_local_invoices', JSON.stringify(localInvoices));

    return invoiceObj;
  }

  async _createInvoiceDirectCloud({ invNumber, customerName, customerPhone, paymentMethod, items, discount, notes }) {
    let subtotal = 0;
    const todayStr = this._formatDateDay(new Date());

    // Deduct stock per item
    for (const line of items) {
      const item = await this.getItemById(line.item_id);
      if (!item) throw new Error(`الصنف ${line.item_name} غير موجود`);
      if (item.quantity < line.quantity) throw new Error(`الرصيد غير كافٍ للصنف ${item.name}`);

      const newQty = item.quantity - line.quantity;
      await this.supabase.from('kenzo_items').update({ quantity: newQty }).eq('id', line.item_id);

      await this.supabase.from('kenzo_transactions').insert([{
        item_id: line.item_id,
        item_name: line.item_name,
        type: 'SALE',
        quantity: line.quantity,
        unit_price: line.unit_price,
        total_amount: line.quantity * line.unit_price,
        note: `فاتورة رقم: ${invNumber}`,
        date_day: todayStr
      }]);

      subtotal += line.quantity * line.unit_price;
    }

    const totalAmount = Math.max(0, subtotal - discount);

    const { data: invData, error: invErr } = await this.supabase
      .from('kenzo_invoices')
      .insert([{
        invoice_number: invNumber,
        customer_name: customerName || 'عميل نقدي',
        customer_phone: customerPhone,
        payment_method: paymentMethod,
        items_data: items,
        subtotal: subtotal,
        discount: discount,
        total_amount: totalAmount,
        notes: notes,
        date_day: todayStr
      }])
      .select()
      .single();

    if (invErr) throw invErr;
    return invData;
  }

  async getInvoices(limit = 100) {
    const local = JSON.parse(localStorage.getItem('kenzo_local_invoices') || '[]');
    if (this.isCloudConnected && this.supabase) {
      try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud timeout')), 2000));
        const fetchPromise = this.supabase
          .from('kenzo_invoices')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(limit);
        const { data, error } = await Promise.race([fetchPromise, timeoutPromise]);
        if (!error && data) {
          const localMap = {};
          local.forEach(li => { if (li && li.invoice_number) localMap[li.invoice_number] = li; });
          return data.map(row => {
            const loc = localMap[row.invoice_number];
            if (row.returned_items === undefined && loc && loc.returned_items) {
              return {
                ...row,
                returned_items: loc.returned_items,
                return_status: loc.return_status || 'NONE'
              };
            }
            return row;
          });
        }
      } catch (e) {
        console.warn('Cloud fetch invoices failed, using local:', e);
      }
    }
    return local.slice(0, limit);
  }

  async returnInvoice(invoiceNumber, returnLines, note = '') {
    const invoice = await this.getInvoiceById(invoiceNumber);
    if (!invoice) throw new Error('الفاتورة غير موجودة');

    const validLines = (returnLines || []).filter(l => (parseInt(l.quantity) || 0) > 0);
    if (validLines.length === 0) {
      throw new Error('يرجى تحديد كمية واحدة على الأقل للمرتجع');
    }

    const soldItems = Array.isArray(invoice.items_data) ? invoice.items_data : [];
    const existingReturns = Array.isArray(invoice.returned_items) ? [...invoice.returned_items] : [];
    const now = new Date();
    const todayStr = this._formatDateDay(now);
    const cleanNote = (note || '').trim() || `مرتجع فاتورة رقم: ${invoice.invoice_number}`;

    // Validate quantities against remaining returnable qty
    const returnedQtyByKey = {};
    existingReturns.forEach(r => {
      const k = `${r.item_id}_${r.size || 'std'}`;
      returnedQtyByKey[k] = (returnedQtyByKey[k] || 0) + (parseInt(r.quantity) || 0);
    });

    const soldQtyByKey = {};
    soldItems.forEach(s => {
      const k = `${s.item_id}_${s.size || 'std'}`;
      soldQtyByKey[k] = (soldQtyByKey[k] || 0) + (parseInt(s.quantity) || 0);
    });

    for (const line of validLines) {
      const k = `${line.item_id}_${line.size || 'std'}`;
      const remaining = (soldQtyByKey[k] || 0) - (returnedQtyByKey[k] || 0);
      if (line.quantity > remaining) {
        throw new Error(`الكمية المرتجعة لـ "${line.item_name}" تتجاوز المتبقي القابل للإرجاع (${remaining})`);
      }
    }

    // 1. Restore stock for each returned item/size and record transaction
    const localTxs = JSON.parse(localStorage.getItem('kenzo_local_txs') || '[]');
    const newReturnEntries = [];

    for (const line of validLines) {
      const retQty = parseInt(line.quantity);
      const unitPrice = parseFloat(line.unit_price) || 0;
      const retTotal = retQty * unitPrice;

      const item = await this.getItemById(line.item_id);
      if (item) {
        const updatedSizes = item.sizes ? { ...item.sizes } : {};
        if (line.size) {
          updatedSizes[line.size] = (parseInt(updatedSizes[line.size]) || 0) + retQty;
        }
        const newTotalQty = line.size
          ? Object.values(updatedSizes).reduce((acc, q) => acc + (parseInt(q) || 0), 0)
          : (parseInt(item.quantity) || 0) + retQty;

        await this.updateItem(item.id, { sizes: updatedSizes, quantity: newTotalQty });
      }

      const txEntry = {
        item_id: line.item_id,
        item_name: line.item_name,
        size: line.size || null,
        type: 'ADJUSTMENT',
        quantity: retQty,
        unit_price: unitPrice,
        total_amount: retTotal,
        note: cleanNote,
        date_day: todayStr
      };

      if (this.isCloudConnected && this.supabase) {
        try {
          await this.supabase.from('kenzo_transactions').insert([txEntry]);
        } catch (err) {
          console.warn('Cloud return transaction insert warning:', err);
        }
      }

      localTxs.unshift({
        id: 'tx_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        ...txEntry,
        created_at: now.toISOString()
      });

      newReturnEntries.push({
        item_id: line.item_id,
        item_name: line.item_name,
        size: line.size || null,
        quantity: retQty,
        unit_price: unitPrice,
        total_amount: retTotal,
        note: cleanNote,
        returned_at: now.toISOString()
      });
    }

    localStorage.setItem('kenzo_local_txs', JSON.stringify(localTxs));

    // 2. Compute new return status on invoice
    const updatedReturns = [...existingReturns, ...newReturnEntries];
    const totalSoldQty = Object.values(soldQtyByKey).reduce((a, b) => a + b, 0);
    const totalReturnedQty = updatedReturns.reduce((a, r) => a + (parseInt(r.quantity) || 0), 0);
    const returnStatus = totalReturnedQty >= totalSoldQty ? 'FULL' : 'PARTIAL';

    // Update local invoices cache
    const localInvoices = JSON.parse(localStorage.getItem('kenzo_local_invoices') || '[]');
    const invIdx = localInvoices.findIndex(inv => inv.invoice_number === invoice.invoice_number);
    if (invIdx !== -1) {
      localInvoices[invIdx] = {
        ...localInvoices[invIdx],
        returned_items: updatedReturns,
        return_status: returnStatus
      };
    } else {
      localInvoices.unshift({
        ...invoice,
        returned_items: updatedReturns,
        return_status: returnStatus
      });
    }
    localStorage.setItem('kenzo_local_invoices', JSON.stringify(localInvoices));

    // Update cloud invoice if connected and column exists
    if (this.isCloudConnected && this.supabase && !invoice.is_quick_sale) {
      try {
        await this.supabase
          .from('kenzo_invoices')
          .update({ returned_items: updatedReturns, return_status: returnStatus })
          .eq('invoice_number', invoice.invoice_number);
      } catch (err) {
        console.warn('Cloud invoice return metadata update skipped:', err);
      }
    }

    return {
      invoice_number: invoice.invoice_number,
      returned_items: updatedReturns,
      return_status: returnStatus,
      refund_amount: newReturnEntries.reduce((s, e) => s + e.total_amount, 0)
    };
  }

  async getInvoicesByDate(targetDateStr) {
    let invoices = [];
    if (this.isCloudConnected && this.supabase) {
      try {
        const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Cloud timeout')), 2000));
        const fetchPromise = this.supabase
          .from('kenzo_invoices')
          .select('*')
          .eq('date_day', targetDateStr)
          .order('created_at', { ascending: false });
        const { data, error } = await Promise.race([fetchPromise, timeoutPromise]);
        if (!error && data && data.length > 0) {
          invoices = data;
        }
      } catch (e) {
        console.warn('Cloud fetch date invoices failed, using local:', e);
      }
    }

    if (!invoices || invoices.length === 0) {
      const local = JSON.parse(localStorage.getItem('kenzo_local_invoices') || '[]');
      invoices = local.filter(inv => inv.date_day === targetDateStr);
    }

    // Include standalone sales transactions as synthetic invoices so clicking them also opens full details
    const salesReport = await this.getSalesByDate(targetDateStr);
    const dateTxs = (salesReport && salesReport.transactions) || [];
    const invoiceNumbers = new Set(invoices.map(inv => inv.invoice_number));

    dateTxs.forEach(tx => {
      const match = tx.note && tx.note.match(/INV-[\w-]+/);
      const isAlreadyInInvoice = match && invoiceNumbers.has(match[0]);

      if (!isAlreadyInInvoice) {
        const synNum = tx.id.startsWith('tx_') ? tx.id.replace('tx_', 'SALE-') : `SALE-${tx.id}`;
        invoices.push({
          id: tx.id,
          invoice_number: synNum,
          customer_name: 'عميل نقدي (بيع مباشر)',
          customer_phone: '',
          payment_method: 'كاش',
          items_data: [{
            item_id: tx.item_id,
            item_name: tx.item_name,
            quantity: tx.quantity,
            unit_price: tx.unit_price,
            total_amount: tx.total_amount,
            size: tx.size
          }],
          subtotal: tx.total_amount,
          discount: 0,
          total_amount: tx.total_amount,
          notes: tx.note || 'عملية بيع سريعة',
          date_day: tx.date_day,
          created_at: tx.created_at,
          is_quick_sale: true
        });
      }
    });

    return invoices;
  }

  async getInvoiceById(idOrNumber) {
    const list = await this.getInvoices(500);
    let found = list.find(inv => String(inv.id) === String(idOrNumber) || inv.invoice_number === String(idOrNumber));
    if (!found) {
      const txs = await this.getTransactions(500);
      const tx = txs.find(t => t.id === idOrNumber || `SALE-${t.id}` === idOrNumber || (t.id.startsWith('tx_') && t.id.replace('tx_', 'SALE-') === idOrNumber));
      if (tx) {
        found = {
          id: tx.id,
          invoice_number: tx.id.startsWith('tx_') ? tx.id.replace('tx_', 'SALE-') : `SALE-${tx.id}`,
          customer_name: 'عميل نقدي (بيع مباشر)',
          customer_phone: '',
          payment_method: 'كاش',
          items_data: [{
            item_id: tx.item_id,
            item_name: tx.item_name,
            quantity: tx.quantity,
            unit_price: tx.unit_price,
            total_amount: tx.total_amount,
            size: tx.size
          }],
          subtotal: tx.total_amount,
          discount: 0,
          total_amount: tx.total_amount,
          notes: tx.note || 'عملية بيع سريعة',
          date_day: tx.date_day,
          created_at: tx.created_at,
          is_quick_sale: true
        };
      }
    }
    return found;
  }

  async getAllInvoices(limit = 1000) {
    let invoices = await this.getInvoices(limit);
    if (!Array.isArray(invoices)) invoices = [];

    // Also include standalone quick sales
    const txs = await this.getTransactions(limit);
    const invoiceNumbers = new Set(invoices.map(inv => inv.invoice_number));

    txs.forEach(tx => {
      if (tx.type === 'SALE') {
        const match = tx.note && tx.note.match(/INV-[\w-]+/);
        const isAlreadyInInvoice = match && invoiceNumbers.has(match[0]);
        if (!isAlreadyInInvoice) {
          const synNum = tx.id.startsWith('tx_') ? tx.id.replace('tx_', 'SALE-') : `SALE-${tx.id}`;
          invoices.push({
            id: tx.id,
            invoice_number: synNum,
            customer_name: 'عميل نقدي (بيع مباشر)',
            customer_phone: '',
            payment_method: 'كاش',
            items_data: [{
              item_id: tx.item_id,
              item_name: tx.item_name,
              quantity: tx.quantity,
              unit_price: tx.unit_price,
              total_amount: tx.total_amount,
              size: tx.size
            }],
            subtotal: tx.total_amount,
            discount: 0,
            total_amount: tx.total_amount,
            notes: tx.note || 'عملية بيع سريعة',
            date_day: tx.date_day,
            created_at: tx.created_at,
            is_quick_sale: true
          });
        }
      }
    });

    return invoices.sort((a, b) => new Date(b.created_at || b.date_day) - new Date(a.created_at || a.date_day));
  }

  async getSalesAllTime() {
    const allInvs = await this.getAllInvoices(1000);
    let totalPieces = 0;
    let totalRevenue = 0;
    const map = {};

    allInvs.forEach(inv => {
      totalRevenue += parseFloat(inv.total_amount) || 0;
      const items = Array.isArray(inv.items_data) ? inv.items_data : (inv.items || []);
      items.forEach(it => {
        const q = parseInt(it.quantity) || 1;
        totalPieces += q;
        const name = it.item_name || 'غير معروف';
        if (!map[name]) {
          map[name] = { item_name: name, total_pieces: 0, revenue: 0, transactions_count: 0 };
        }
        map[name].total_pieces += q;
        map[name].revenue += (parseFloat(it.unit_price) || 0) * q;
        map[name].transactions_count += 1;
      });
    });

    const breakdown = Object.values(map).sort((a, b) => b.revenue - a.revenue);

    return {
      date: 'all',
      total_sold_pieces: totalPieces,
      total_revenue: totalRevenue,
      transactions_count: allInvs.length,
      items_breakdown: breakdown,
      invoices: allInvs
    };
  }

  // Helper for formatting YYYY-MM-DD in local time
  _formatDateDay(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  getTodayString() {
    return this._formatDateDay(new Date());
  }

  // --- Seed / Sync Helper ---
  async syncLocalToCloud() {
    if (!this.isCloudConnected || !this.supabase) {
      throw new Error('Supabase غير متصل حالياً');
    }

    const localItems = JSON.parse(localStorage.getItem('kenzo_local_items') || '[]');
    for (const item of localItems) {
      const { error } = await this.supabase
        .from('kenzo_items')
        .upsert({
          name: item.name,
          category: item.category,
          quantity: item.quantity,
          price: item.price
        }, { onConflict: 'name' });
      if (error) console.error('Sync item error:', item.name, error);
    }
    return true;
  }
}

// Global instance
window.kenzoDB = new KenzoDB();
