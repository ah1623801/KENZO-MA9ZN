/**
 * KENZO Inventory & Sales Application Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  // Elements Cache
  const el = {
    // Metrics
    metricTodaySales: document.getElementById('metricTodaySales'),
    metricTodayPieces: document.getElementById('metricTodayPieces'),
    metricTotalPieces: document.getElementById('metricTotalPieces'),
    metricTotalValue: document.getElementById('metricTotalValue'),

    // Inventory View
    itemsGrid: document.getElementById('itemsGrid'),
    searchInput: document.getElementById('searchInput'),
    categoryPills: document.getElementById('categoryPills'),
    btnAddItem: document.getElementById('btnAddItem'),

    // Date Reports View
    reportDateInput: document.getElementById('reportDateInput'),
    btnReportToday: document.getElementById('btnReportToday'),
    btnReportYesterday: document.getElementById('btnReportYesterday'),
    btnReportAll: document.getElementById('btnReportAll'),
    reportSummaryPieces: document.getElementById('reportSummaryPieces'),
    reportSummaryRevenue: document.getElementById('reportSummaryRevenue'),
    reportSummaryTxCount: document.getElementById('reportSummaryTxCount'),
    reportBreakdownTableBody: document.getElementById('reportBreakdownTableBody'),
    reportTableHeader: document.getElementById('reportTableHeader'),
    reportTableTitle: document.getElementById('reportTableTitle'),
    reportTableSubtitle: document.getElementById('reportTableSubtitle'),
    btnViewReportInvoices: document.getElementById('btnViewReportInvoices'),
    btnViewReportItems: document.getElementById('btnViewReportItems'),

    // Ledger / Transactions
    transactionsTableBody: document.getElementById('transactionsTableBody'),

    // Modals
    modalAddItem: document.getElementById('modalAddItem'),
    formAddItem: document.getElementById('formAddItem'),
    modalEditItem: document.getElementById('modalEditItem'),
    formEditItem: document.getElementById('formEditItem'),
    modalQuickSell: document.getElementById('modalQuickSell'),
    formQuickSell: document.getElementById('formQuickSell'),
    modalRestock: document.getElementById('modalRestock'),
    formRestock: document.getElementById('formRestock'),
    modalSettings: document.getElementById('modalSettings'),
    formSettings: document.getElementById('formSettings'),

    // Cloud Status
    cloudStatusBadge: document.getElementById('cloudStatusBadge'),
    btnSyncToCloud: document.getElementById('btnSyncToCloud'),
    btnDisconnectCloud: document.getElementById('btnDisconnectCloud'),

    // Invoicing Elements
    posSearchInput: document.getElementById('posSearchInput'),
    posCatalogGrid: document.getElementById('posCatalogGrid'),
    cartItemsList: document.getElementById('cartItemsList'),
    cartCountBadge: document.getElementById('cartCountBadge'),
    invCustomerName: document.getElementById('invCustomerName'),
    invCustomerPhone: document.getElementById('invCustomerPhone'),
    invPaymentMethod: document.getElementById('invPaymentMethod'),
    invDiscount: document.getElementById('invDiscount'),
    cartSubtotal: document.getElementById('cartSubtotal'),
    cartDiscountDisplay: document.getElementById('cartDiscountDisplay'),
    cartGrandTotal: document.getElementById('cartGrandTotal'),
    btnSubmitInvoice: document.getElementById('btnSubmitInvoice'),
    btnClearCart: document.getElementById('btnClearCart'),
    invoicesArchiveTableBody: document.getElementById('invoicesArchiveTableBody'),
    modalInvoiceReceipt: document.getElementById('modalInvoiceReceipt'),
    btnPrintReceipt: document.getElementById('btnPrintReceipt'),
    receiptPrintContainer: document.getElementById('receiptPrintContainer'),

    // Sizes Elements (1 to 26)
    addItemSizesGrid: document.getElementById('addItemSizesGrid'),
    editItemSizesGrid: document.getElementById('editItemSizesGrid'),
    qsSize: document.getElementById('qsSize'),
    restockSize: document.getElementById('restockSize'),
    modalQuickSizePicker: document.getElementById('modalQuickSizePicker'),
    qspItemTitle: document.getElementById('qspItemTitle'),
    qspSubTitle: document.getElementById('qspSubTitle'),
    qspActionHint: document.getElementById('qspActionHint'),
    qspGrid: document.getElementById('qspGrid'),

    // Item Details & Granular Sizes Management Modal
    modalItemDetails: document.getElementById('modalItemDetails'),
    detItemName: document.getElementById('detItemName'),
    detItemCategory: document.getElementById('detItemCategory'),
    detItemPrice: document.getElementById('detItemPrice'),
    detItemTotalQty: document.getElementById('detItemTotalQty'),
    detItemTotalVal: document.getElementById('detItemTotalVal'),
    detSizesCountBadge: document.getElementById('detSizesCountBadge'),
    detSizesList: document.getElementById('detSizesList'),
    formAddNewSize: document.getElementById('formAddNewSize'),
    newSizeNameInput: document.getElementById('newSizeNameInput'),
    newSizeQtyInput: document.getElementById('newSizeQtyInput'),
    newSizePriceInput: document.getElementById('newSizePriceInput'),
    btnDetQuickSell: document.getElementById('btnDetQuickSell'),
    btnDetRestock: document.getElementById('btnDetRestock'),

    // Admin Auth Elements
    btnAdminToggle: document.getElementById('btnAdminToggle'),
    modalAdminAuth: document.getElementById('modalAdminAuth'),
    adminModalTitle: document.getElementById('adminModalTitle'),
    formAdminLogin: document.getElementById('formAdminLogin'),
    adminPasswordInput: document.getElementById('adminPasswordInput'),
    adminUnlockedPanel: document.getElementById('adminUnlockedPanel'),
    formAdminChangePassword: document.getElementById('formAdminChangePassword'),
    adminNewPasswordInput: document.getElementById('adminNewPasswordInput'),
    btnAdminLogout: document.getElementById('btnAdminLogout'),

    // Invoice Return Elements
    modalInvoiceReturn: document.getElementById('modalInvoiceReturn'),
    returnInvSubtitle: document.getElementById('returnInvSubtitle'),
    returnItemsList: document.getElementById('returnItemsList'),
    returnNoteInput: document.getElementById('returnNoteInput'),
    returnTotalRefund: document.getElementById('returnTotalRefund'),
    btnReturnAllItems: document.getElementById('btnReturnAllItems'),
    formInvoiceReturn: document.getElementById('formInvoiceReturn'),

    // Toast Container
    toastContainer: document.getElementById('toastContainer')
  };

  // State
  let currentItems = [];
  let currentCategory = 'all';
  let activeItemForAction = null;
  let activeDetailItem = null;
  let activeInvoiceForReturn = null;
  let cart = [];
  let currentReportMode = 'invoices';
  let isAdminMode = sessionStorage.getItem('kenzo_admin_unlocked') === '1';

  function getAdminPassword() {
    return localStorage.getItem('kenzo_admin_password') || 'kenzo2026';
  }

  function requireAdmin() {
    if (isAdminMode) return true;
    showToast('🔒 هذه الصلاحية للمشرف فقط — اضغط على أيقونة القفل بالأعلى للدخول كمشرف', 'error');
    return false;
  }

  function updateAdminUI() {
    if (el.btnAdminToggle) {
      if (isAdminMode) {
        el.btnAdminToggle.classList.add('unlocked');
        el.btnAdminToggle.innerHTML = '🔓 <span>مشرف</span>';
        el.btnAdminToggle.title = 'وضع المشرف مفعّل — اضغط لإدارة الصلاحية أو الخروج';
      } else {
        el.btnAdminToggle.classList.remove('unlocked');
        el.btnAdminToggle.innerHTML = '🔒';
        el.btnAdminToggle.title = 'دخول كمشرف';
      }
    }
    if (el.btnAddItem) {
      el.btnAddItem.style.display = isAdminMode ? 'inline-flex' : 'none';
    }
  }

  async function initApp() {
    setupTabs();
    setupModals();
    setupEventListeners();
    updateAdminUI();
    updateCloudStatusUI();

    // Set default date for report to Today
    if (el.reportDateInput) {
      el.reportDateInput.value = window.kenzoDB.getTodayString();
    }

    await reloadAllData();
  }

  async function reloadAllData() {
    try {
      currentItems = await window.kenzoDB.getItems();
      renderInventory();
      renderPOSCatalog();
      await updateDashboardMetrics();
      await loadDateReport(el.reportDateInput ? el.reportDateInput.value : window.kenzoDB.getTodayString());
      await loadTransactionsTable();
      await loadInvoicesArchive();
    } catch (err) {
      console.error('Error reloading data:', err);
      showToast('حدث خطأ في تحميل البيانات: ' + err.message, 'error');
    }
  }

  // --- Per-Size Price Helpers ---
  function getItemSizePrice(item, size = null) {
    if (!item) return 0;
    if (size && item.size_prices && item.size_prices[size] !== undefined && item.size_prices[size] !== null && item.size_prices[size] !== '') {
      const sp = parseFloat(item.size_prices[size]);
      if (!isNaN(sp) && sp >= 0) return sp;
    }
    return parseFloat(item.price) || 0;
  }

  function getItemTotalValue(item) {
    if (!item) return 0;
    if (item.sizes && typeof item.sizes === 'object' && Object.keys(item.sizes).length > 0) {
      return Object.entries(item.sizes).reduce((sum, [sz, qty]) => {
        return sum + ((parseInt(qty) || 0) * getItemSizePrice(item, sz));
      }, 0);
    }
    return (parseInt(item.quantity) || 0) * (parseFloat(item.price) || 0);
  }

  function getItemPriceRangeText(item) {
    const basePrice = parseFloat(item.price) || 0;
    const sizePrices = item.size_prices && typeof item.size_prices === 'object' ? item.size_prices : {};
    const prices = Object.keys(item.sizes || {}).map(sz => getItemSizePrice(item, sz));
    if (prices.length === 0) return formatNumber(basePrice);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    if (minP !== maxP) {
      return `${formatNumber(minP)} - ${formatNumber(maxP)}`;
    }
    return formatNumber(prices[0]);
  }

  // --- Dashboard Metrics ---
  async function updateDashboardMetrics() {
    const todayStr = window.kenzoDB.getTodayString();
    const todaySummary = await window.kenzoDB.getSalesByDate(todayStr);

    let totalStockPieces = 0;
    let totalStockValue = 0;

    currentItems.forEach(item => {
      const q = parseInt(item.quantity) || 0;
      totalStockPieces += q;
      totalStockValue += getItemTotalValue(item);
    });

    if (el.metricTodaySales) el.metricTodaySales.textContent = formatCurrency(todaySummary.total_revenue || 0);
    if (el.metricTodayPieces) el.metricTodayPieces.textContent = (todaySummary.total_sold_pieces || 0) + ' قطعة';
    if (el.metricTotalPieces) el.metricTotalPieces.textContent = totalStockPieces + ' قطعة';
    if (el.metricTotalValue) el.metricTotalValue.textContent = formatCurrency(totalStockValue);
  }

  // --- Inventory Grid Rendering ---
  function renderInventory() {
    if (!el.itemsGrid) return;

    const searchTerm = (el.searchInput ? el.searchInput.value.trim().toLowerCase() : '');
    
    const filtered = currentItems.filter(item => {
      const matchSearch = item.name.toLowerCase().includes(searchTerm) || 
                          (item.category && item.category.toLowerCase().includes(searchTerm));
      const matchCategory = currentCategory === 'all' || item.category === currentCategory;
      return matchSearch && matchCategory;
    });

    if (filtered.length === 0) {
      el.itemsGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 16px; color: var(--text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 12px;">📦</div>
          <h3 style="color: var(--text-secondary); margin-bottom: 6px;">لا توجد أصناف مطابقة</h3>
          <p style="font-size: 0.9rem;">يمكنك إضافة أصناف جديدة عبر زر "إضافة صنف جديد"</p>
        </div>
      `;
      return;
    }

    el.itemsGrid.innerHTML = filtered.map(item => {
      const isOutOfStock = item.quantity <= 0;
      const isLowStock = item.quantity > 0 && item.quantity <= 5;
      const stockClass = isOutOfStock ? 'stock-low' : (isLowStock ? 'stock-low' : 'stock-ok');
      const sizesCount = item.sizes ? Object.keys(item.sizes).length : 0;

      return `
        <div class="glass item-card" data-id="${item.id}">
          <div class="btn-open-details" data-id="${item.id}" style="cursor: pointer;">
            <div class="item-card-top">
              <span class="item-category-tag">${escapeHtml(item.category || 'عام')}</span>
              <span style="font-size: 0.8rem; color: var(--text-muted);">كود #${String(item.id).substring(0, 5)}</span>
            </div>
            <h3 class="item-title" style="cursor: pointer; display: flex; justify-content: space-between; align-items: center;">
              <span>${escapeHtml(item.name)}</span>
              <span style="font-size: 0.75rem; color: var(--gold-400); font-weight: 600;">🔍 تفاصيل</span>
            </h3>
          </div>

          <div class="item-stats-row btn-open-details" data-id="${item.id}" style="cursor: pointer;">
            <div class="stat-item">
              <span class="stat-label">إجمالي المخزن</span>
              <span class="stat-value ${stockClass}">${item.quantity} <small style="font-size: 0.75rem; color: var(--text-muted);">قطعة</small></span>
            </div>
            <div class="stat-item">
              <span class="stat-label">سعر البيع</span>
              <span class="stat-value" style="color: var(--gold-400);">${getItemPriceRangeText(item)} <small style="font-size: 0.75rem; color: var(--text-muted);">ج.م</small></span>
            </div>
          </div>

          <!-- Clean Clickable Banner to open Details & Sizes Management -->
          <div class="item-card-sizes-banner btn-open-details" data-id="${item.id}" title="اضغط لفتح تفاصيل الصنف وإدارة المقاسات بالكامل">
            <span class="sizes-banner-text">
              <span>📏 المقاسات:</span>
              <strong style="color: var(--gold-400); font-family: 'Outfit';">${sizesCount} مقاس مسجل</strong>
            </span>
            <span class="sizes-banner-cta">عرض وتعديل التفاصيل 👈</span>
          </div>

          <div>
            <div class="quick-actions-title">
              <span>تسجيل بيع سريع:</span>
              ${isOutOfStock ? '<span style="color: var(--rose-400);">نفذت الكمية</span>' : ''}
            </div>
            
            <div class="sell-btn-group">
              <button class="btn-sell-quick btn-quick-sell-1" data-id="${item.id}" ${isOutOfStock ? 'disabled' : ''}>
                بيع 1
              </button>
              <button class="btn-sell-quick btn-quick-sell-2" data-id="${item.id}" ${item.quantity < 2 ? 'disabled' : ''}>
                بيع 2
              </button>
              <button class="btn-sell-quick btn-quick-sell-custom" data-id="${item.id}" ${isOutOfStock ? 'disabled' : ''} style="background: rgba(56, 189, 248, 0.12); color: var(--cyan-400); border-color: rgba(56, 189, 248, 0.25);">
                كمية مخصصة
              </button>
            </div>

            ${isAdminMode ? `
            <div class="card-secondary-actions">
              <button class="btn-card-tool restock btn-open-restock" data-id="${item.id}">
                ➕ توريد / شراء
              </button>
              <button class="btn-card-tool edit btn-open-edit" data-id="${item.id}">
                ✏️ تعديل
              </button>
              <button class="btn-card-tool delete btn-open-delete" data-id="${item.id}">
                🗑️ حذف
              </button>
            </div>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Attach Dynamic Item Buttons
    el.itemsGrid.querySelectorAll('.btn-open-details').forEach(b => {
      b.addEventListener('click', () => openItemDetailsModal(b.dataset.id));
    });
    el.itemsGrid.querySelectorAll('.btn-quick-sell-1').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openQuickSizePickerForSale(b.dataset.id, 1); });
    });
    el.itemsGrid.querySelectorAll('.btn-quick-sell-2').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openQuickSizePickerForSale(b.dataset.id, 2); });
    });
    el.itemsGrid.querySelectorAll('.btn-quick-sell-custom').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openQuickSellModal(b.dataset.id); });
    });
    el.itemsGrid.querySelectorAll('.btn-open-restock').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openRestockModal(b.dataset.id); });
    });
    el.itemsGrid.querySelectorAll('.btn-open-edit').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); openEditModal(b.dataset.id); });
    });
    el.itemsGrid.querySelectorAll('.btn-open-delete').forEach(b => {
      b.addEventListener('click', (e) => { e.stopPropagation(); handleDeleteItem(b.dataset.id); });
    });
  }

  // --- Item Details & Granular Sizes Management Modal ---
  async function openItemDetailsModal(itemId) {
    const item = await window.kenzoDB.getItemById(itemId);
    if (!item) return;
    activeDetailItem = item;

    if (el.detItemName) el.detItemName.textContent = item.name;
    if (el.detItemCategory) el.detItemCategory.textContent = item.category || 'عام';
    if (el.detItemPrice) el.detItemPrice.textContent = formatCurrency(item.price);
    if (el.formAddNewSize) el.formAddNewSize.style.display = isAdminMode ? 'flex' : 'none';
    if (el.btnDetRestock) el.btnDetRestock.style.display = isAdminMode ? 'inline-flex' : 'none';
    
    updateDetailsModalMetrics(item);
    renderDetailsSizesList(item);

    openModal(el.modalItemDetails);
  }

  function updateDetailsModalMetrics(item) {
    const totalQty = item.sizes ? Object.values(item.sizes).reduce((a, b) => a + (parseInt(b) || 0), 0) : item.quantity;
    const totalVal = getItemTotalValue(item);
    const countSizes = item.sizes ? Object.keys(item.sizes).length : 0;

    if (el.detItemTotalQty) el.detItemTotalQty.textContent = totalQty + ' قطعة';
    if (el.detItemTotalVal) el.detItemTotalVal.textContent = formatCurrency(totalVal);
    if (el.detSizesCountBadge) el.detSizesCountBadge.textContent = `(${countSizes} مقاس مسجل)`;
  }

  function renderDetailsSizesList(item) {
    if (!el.detSizesList) return;
    const sizes = item.sizes || {};
    const sizeKeys = Object.keys(sizes);

    if (sizeKeys.length === 0) {
      el.detSizesList.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
          لا توجد مقاسات مسجلة لهذا الصنف بعد. يمكنك إضافة مقاس جديد من النموذج بالأعلى.
        </div>
      `;
      return;
    }

    // Sort keys numerically if numbers, else alphabetically
    sizeKeys.sort((a, b) => {
      const numA = parseInt(a), numB = parseInt(b);
      if (!isNaN(numA) && !isNaN(numB)) return numA - numB;
      return String(a).localeCompare(String(b));
    });

    el.detSizesList.innerHTML = sizeKeys.map(sz => {
      const count = parseInt(sizes[sz]) || 0;
      const isOk = count > 0;
      const customPrice = (item.size_prices && item.size_prices[sz] !== undefined && item.size_prices[sz] !== null) ? item.size_prices[sz] : '';
      return `
        <div class="size-mgmt-row" data-size="${sz}">
          <div class="size-info-side">
            <span class="size-badge-large">مـ ${escapeHtml(sz)}</span>
            <span class="size-status-tag ${isOk ? 'ok' : 'out'}">
              ${isOk ? `متوفر (${count} قطعة)` : 'نفذت الكمية'}
            </span>
          </div>

          <div class="size-controls-side">
            <div class="size-price-inline-wrap" title="سعر هذا المقاس (اتركه فارغاً لاستخدام السعر الافتراضي)">
              <span>السعر:</span>
              <input type="number" min="0" step="0.5" value="${customPrice}" placeholder="${item.price}" class="size-price-input-live inp-live-size-price" data-size="${sz}" ${isAdminMode ? '' : 'disabled'}>
              <span>ج.م</span>
            </div>

            ${isAdminMode ? `
            <div class="size-stepper-ctrl">
              <button type="button" class="btn-stepper btn-size-dec" data-size="${sz}" title="إنقاص قطعة">-</button>
              <input type="number" min="0" value="${count}" class="size-qty-input-live inp-live-size" data-size="${sz}">
              <button type="button" class="btn-stepper btn-size-inc" data-size="${sz}" title="زيادة قطعة">+</button>
            </div>

            <button type="button" class="btn-delete-size btn-delete-size-action" data-size="${sz}" title="حذف هذا المقاس">
              🗑️ حذف المقاس
            </button>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');

    // Attach inline edit events
    el.detSizesList.querySelectorAll('.btn-size-dec').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sz = btn.dataset.size;
        const currentVal = parseInt(sizes[sz]) || 0;
        if (currentVal <= 0) return;
        await handleSizeQtyChange(item.id, sz, currentVal - 1);
      });
    });

    el.detSizesList.querySelectorAll('.btn-size-inc').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sz = btn.dataset.size;
        const currentVal = parseInt(sizes[sz]) || 0;
        await handleSizeQtyChange(item.id, sz, currentVal + 1);
      });
    });

    el.detSizesList.querySelectorAll('.inp-live-size').forEach(inp => {
      inp.addEventListener('change', async () => {
        const sz = inp.dataset.size;
        const newVal = Math.max(0, parseInt(inp.value) || 0);
        await handleSizeQtyChange(item.id, sz, newVal);
      });
    });

    el.detSizesList.querySelectorAll('.inp-live-size-price').forEach(inp => {
      inp.addEventListener('change', async () => {
        const sz = inp.dataset.size;
        await handleSizePriceChange(item.id, sz, inp.value.trim());
      });
    });

    el.detSizesList.querySelectorAll('.btn-delete-size-action').forEach(btn => {
      btn.addEventListener('click', async () => {
        const sz = btn.dataset.size;
        if (confirm(`هل أنت متأكد من رغبتك في حذف مقاس (${sz}) نهائياً من الصنف "${item.name}"؟`)) {
          try {
            await window.kenzoDB.deleteItemSize(item.id, sz);
            showToast(`🗑️ تم حذف مقاس (${sz})`, 'info');
            const updatedItem = await window.kenzoDB.getItemById(item.id);
            activeDetailItem = updatedItem;
            updateDetailsModalMetrics(updatedItem);
            renderDetailsSizesList(updatedItem);
            await reloadAllDataSilently();
          } catch (err) {
            showToast(err.message, 'error');
          }
        }
      });
    });
  }

  async function handleSizeQtyChange(itemId, size, newQty) {
    if (!requireAdmin()) return;
    try {
      await window.kenzoDB.updateItemSizeQty(itemId, size, newQty);
      const updatedItem = await window.kenzoDB.getItemById(itemId);
      activeDetailItem = updatedItem;
      updateDetailsModalMetrics(updatedItem);
      renderDetailsSizesList(updatedItem);
      await reloadAllDataSilently();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleSizePriceChange(itemId, size, newPrice) {
    if (!requireAdmin()) return;
    try {
      await window.kenzoDB.updateItemSizePrice(itemId, size, newPrice);
      const updatedItem = await window.kenzoDB.getItemById(itemId);
      activeDetailItem = updatedItem;
      updateDetailsModalMetrics(updatedItem);
      renderDetailsSizesList(updatedItem);
      await reloadAllDataSilently();
      showToast(`💰 تم تحديث سعر مقاس (${size})`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function reloadAllDataSilently() {
    currentItems = await window.kenzoDB.getItems();
    renderInventory();
    renderPOSCatalog();
    await updateDashboardMetrics();
  }

  // Handle Add New Size Form inside Modal
  if (el.formAddNewSize) {
    el.formAddNewSize.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!requireAdmin()) return;
      if (!activeDetailItem) return;

      const sizeName = el.newSizeNameInput.value.trim();
      const initialQty = parseInt(el.newSizeQtyInput.value) || 0;
      const initialPrice = el.newSizePriceInput ? el.newSizePriceInput.value.trim() : '';

      if (!sizeName) {
        showToast('يرجى كتابة رقم أو اسم المقاس', 'error');
        return;
      }

      try {
        await window.kenzoDB.addItemSize(activeDetailItem.id, sizeName, initialQty, initialPrice === '' ? null : initialPrice);
        showToast(`✅ تم إضافة مقاس (${sizeName}) برصيد ${initialQty} قطعة بنجاح`, 'success');
        el.newSizeNameInput.value = '';
        el.newSizeQtyInput.value = '5';
        if (el.newSizePriceInput) el.newSizePriceInput.value = '';
        const updatedItem = await window.kenzoDB.getItemById(activeDetailItem.id);
        activeDetailItem = updatedItem;
        updateDetailsModalMetrics(updatedItem);
        renderDetailsSizesList(updatedItem);
        await reloadAllDataSilently();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  if (el.btnDetQuickSell) {
    el.btnDetQuickSell.addEventListener('click', () => {
      if (!activeDetailItem) return;
      closeModal(el.modalItemDetails);
      openQuickSellModal(activeDetailItem.id);
    });
  }

  if (el.btnDetRestock) {
    el.btnDetRestock.addEventListener('click', () => {
      if (!activeDetailItem) return;
      closeModal(el.modalItemDetails);
      openRestockModal(activeDetailItem.id);
    });
  }

  // --- Quick Size Picker for Direct Sale (1 or 2 pieces) ---
  function openQuickSizePickerForSale(itemId, qty) {
    const item = currentItems.find(i => String(i.id) === String(itemId));
    if (!item) return;

    if (!el.modalQuickSizePicker) {
      handleQuickSellDirect(itemId, qty, null);
      return;
    }

    el.qspItemTitle.textContent = `${item.name} - بيع سريع (${qty} قطعة)`;
    el.qspSubTitle.textContent = `اختر المقاس المراد بيعه (المتوفر بالمخزن من 1 إلى 26)`;
    el.qspActionHint.textContent = `اضغط على المقاس لإتمام عملية البيع فوراً:`;

    el.qspGrid.innerHTML = window.KENZO_STANDARD_SIZES.map(sz => {
      const stock = (item.sizes && item.sizes[sz] !== undefined) ? parseInt(item.sizes[sz]) : 0;
      const canSell = stock >= qty;
      const szPrice = getItemSizePrice(item, sz);
      return `
        <button type="button" class="btn-select-size-chip ${canSell ? '' : 'disabled'}" data-size="${sz}">
          <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700;">مقاس</span>
          <span style="font-size: 1.15rem; font-weight: 900; color: #fff; font-family: 'Outfit';">${sz}</span>
          <span style="font-size: 0.7rem; color: var(--gold-400); font-weight: 700;">${formatNumber(szPrice)} ج.م</span>
          <span style="font-size: 0.72rem; color: ${canSell ? 'var(--emerald-400)' : 'var(--rose-400)'}; font-weight: 700;">
            ${stock > 0 ? stock + ' متاح' : 'نفذ'}
          </span>
        </button>
      `;
    }).join('');

    el.qspGrid.querySelectorAll('.btn-select-size-chip:not(.disabled)').forEach(btn => {
      btn.addEventListener('click', async () => {
        const selectedSize = btn.dataset.size;
        closeModal(el.modalQuickSizePicker);
        await handleQuickSellDirect(itemId, qty, selectedSize);
      });
    });

    openModal(el.modalQuickSizePicker);
  }

  // --- Quick Sell Handlers ---
  async function handleQuickSellDirect(itemId, qty, size = null) {
    const item = currentItems.find(i => String(i.id) === String(itemId));
    if (!item) return;

    try {
      const unitPrice = getItemSizePrice(item, size);
      const res = await window.kenzoDB.recordSale(itemId, qty, unitPrice, `بيع سريع (${qty} قطعة)`, size);
      const sizeNote = size ? ` [مقاس ${size}]` : '';
      showToast(`✅ تم بيع ${qty} قطعة من "${item.name}"${sizeNote} بإجمالي ${formatCurrency(res.total_amount)}`, 'success');
      await reloadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function openQuickSellModal(itemId) {
    const item = currentItems.find(i => String(i.id) === String(itemId));
    if (!item) return;
    activeItemForAction = item;

    document.getElementById('qsItemName').textContent = item.name;
    document.getElementById('qsCurrentStock').textContent = item.quantity;
    document.getElementById('qsQuantity').value = '1';
    const qsPriceEl = document.getElementById('qsPrice');
    qsPriceEl.value = item.price;
    qsPriceEl.readOnly = !isAdminMode;
    qsPriceEl.style.opacity = isAdminMode ? '1' : '0.75';

    // Populate Size Select
    if (el.qsSize) {
      const sizes = item.sizes || {};
      el.qsSize.innerHTML = window.KENZO_STANDARD_SIZES.map(sz => {
        const count = sizes[sz] !== undefined ? sizes[sz] : 0;
        return `<option value="${sz}" ${count === 0 ? 'disabled' : ''}>مقاس ${sz} (المتوفر: ${count} قطعة)</option>`;
      }).join('');

      // Auto pick first available size
      const firstAvailable = window.KENZO_STANDARD_SIZES.find(sz => (sizes[sz] || 0) > 0);
      if (firstAvailable) {
        el.qsSize.value = firstAvailable;
        document.getElementById('qsQuantity').max = sizes[firstAvailable] || 1;
        document.getElementById('qsPrice').value = getItemSizePrice(item, firstAvailable);
      }

      el.qsSize.onchange = () => {
        const pickedSize = el.qsSize.value;
        const currentSizeStock = sizes[pickedSize] || 0;
        document.getElementById('qsCurrentStock').textContent = `${currentSizeStock} (مقاس ${pickedSize})`;
        document.getElementById('qsQuantity').max = currentSizeStock;
        document.getElementById('qsPrice').value = getItemSizePrice(item, pickedSize);
        updateQuickSellTotal();
      };
    }

    updateQuickSellTotal();
    openModal(el.modalQuickSell);
  }

  function updateQuickSellTotal() {
    const q = parseInt(document.getElementById('qsQuantity').value) || 0;
    const p = parseFloat(document.getElementById('qsPrice').value) || 0;
    document.getElementById('qsTotalCalc').textContent = formatCurrency(q * p);
  }

  document.getElementById('qsQuantity').addEventListener('input', updateQuickSellTotal);
  document.getElementById('qsPrice').addEventListener('input', updateQuickSellTotal);

  el.formQuickSell.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeItemForAction) return;

    const size = el.qsSize ? el.qsSize.value : null;
    const qty = parseInt(document.getElementById('qsQuantity').value);
    const price = isAdminMode ? parseFloat(document.getElementById('qsPrice').value) : getItemSizePrice(activeItemForAction, size);
    const note = document.getElementById('qsNote').value.trim() || 'بيع مخصص';

    try {
      const res = await window.kenzoDB.recordSale(activeItemForAction.id, qty, price, note, size);
      closeModal(el.modalQuickSell);
      const sizeNote = size ? ` [مقاس ${size}]` : '';
      showToast(`✅ تم بيع ${qty} قطعة من "${activeItemForAction.name}"${sizeNote} بإجمالي ${formatCurrency(res.total_amount)}`, 'success');
      await reloadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // --- Restock / Purchase Handlers ---
  function openRestockModal(itemId) {
    if (!requireAdmin()) return;
    const item = currentItems.find(i => String(i.id) === String(itemId));
    if (!item) return;
    activeItemForAction = item;

    document.getElementById('restockItemName').textContent = item.name;
    document.getElementById('restockCurrentStock').textContent = item.quantity;
    document.getElementById('restockQuantity').value = '14';
    document.getElementById('restockPrice').value = item.price;
    document.getElementById('restockNote').value = 'توريد بضاعة جديدة للمخزن';

    // Populate Size Select
    if (el.restockSize) {
      const sizes = item.sizes || {};
      el.restockSize.innerHTML = `
        <option value="ALL">توزيع على جميع المقاسات (1 إلى 26)</option>
        ${window.KENZO_STANDARD_SIZES.map(sz => {
          const currentCount = sizes[sz] !== undefined ? sizes[sz] : 0;
          return `<option value="${sz}">مقاس ${sz} (الرصيد الحالي: ${currentCount} قطعة)</option>`;
        }).join('')}
      `;
      el.restockSize.onchange = () => {
        const pickedSize = el.restockSize.value;
        document.getElementById('restockPrice').value = pickedSize === 'ALL' ? item.price : getItemSizePrice(item, pickedSize);
      };
    }

    openModal(el.modalRestock);
  }

  el.formRestock.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!activeItemForAction) return;

    const sizeVal = el.restockSize ? el.restockSize.value : 'ALL';
    const targetSize = sizeVal === 'ALL' ? null : sizeVal;
    const qty = parseInt(document.getElementById('restockQuantity').value);
    const price = parseFloat(document.getElementById('restockPrice').value);
    const note = document.getElementById('restockNote').value.trim();

    try {
      await window.kenzoDB.recordPurchase(activeItemForAction.id, qty, price, note, targetSize);
      closeModal(el.modalRestock);
      const sizeInfo = targetSize ? ` [مقاس ${targetSize}]` : ` [موزعة على المقاسات]`;
      showToast(`📦 تم توريد ${qty} قطعة للصنف "${activeItemForAction.name}"${sizeInfo}`, 'success');
      await reloadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // --- Sizes Grid Inputs Generator (1 to 26) ---
  function renderSizesEditor(container, existingSizes = {}, existingSizePrices = {}, onTotalChange = null) {
    if (!container) return;
    container.innerHTML = window.KENZO_STANDARD_SIZES.map(sz => {
      const val = existingSizes[sz] !== undefined ? existingSizes[sz] : 2;
      const priceVal = (existingSizePrices && existingSizePrices[sz] !== undefined && existingSizePrices[sz] !== null) ? existingSizePrices[sz] : '';
      return `
        <div class="size-input-block">
          <label>مـ${sz}</label>
          <input type="number" min="0" step="1" value="${val}" data-size="${sz}" class="size-count-input" title="كمية مقاس ${sz}">
          <input type="number" min="0" step="0.5" value="${priceVal}" placeholder="السعر" data-size="${sz}" class="size-price-input" title="سعر مقاس ${sz} (اختياري)">
        </div>
      `;
    }).join('');

    const calculateSum = () => {
      let sum = 0;
      container.querySelectorAll('.size-count-input').forEach(inp => {
        sum += Math.max(0, parseInt(inp.value) || 0);
      });
      if (onTotalChange) onTotalChange(sum);
      return sum;
    };

    container.querySelectorAll('.size-count-input').forEach(inp => {
      inp.addEventListener('input', calculateSum);
    });

    calculateSum();
  }

  function getSizesFromEditor(container) {
    const sizes = {};
    if (!container) return sizes;
    container.querySelectorAll('.size-count-input').forEach(inp => {
      const sz = inp.dataset.size;
      sizes[sz] = Math.max(0, parseInt(inp.value) || 0);
    });
    return sizes;
  }

  function getSizePricesFromEditor(container) {
    const sizePrices = {};
    if (!container) return sizePrices;
    container.querySelectorAll('.size-price-input').forEach(inp => {
      const raw = inp.value.trim();
      if (raw !== '') {
        const parsed = parseFloat(raw);
        if (!isNaN(parsed) && parsed >= 0) {
          sizePrices[inp.dataset.size] = parsed;
        }
      }
    });
    return sizePrices;
  }

  // --- Add Item Modal ---
  el.btnAddItem.addEventListener('click', () => {
    if (!requireAdmin()) return;
    el.formAddItem.reset();
    renderSizesEditor(el.addItemSizesGrid, {}, {}, (total) => {
      document.getElementById('addItemQuantity').value = total;
    });
    openModal(el.modalAddItem);
  });

  el.formAddItem.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    const name = document.getElementById('addItemName').value.trim();
    const category = document.getElementById('addItemCategory').value.trim() || 'عام';
    const price = parseFloat(document.getElementById('addItemPrice').value) || 0;
    const sizes = getSizesFromEditor(el.addItemSizesGrid);
    const size_prices = getSizePricesFromEditor(el.addItemSizesGrid);

    try {
      await window.kenzoDB.addItem({ name, category, sizes, size_prices, price });
      closeModal(el.modalAddItem);
      showToast(`✅ تمت إضافة الصنف "${name}" وتوزيع مقاساته من 1 إلى 26 بنجاح`, 'success');
      await reloadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // --- Edit Item Modal ---
  function openEditModal(itemId) {
    if (!requireAdmin()) return;
    const item = currentItems.find(i => String(i.id) === String(itemId));
    if (!item) return;
    activeItemForAction = item;

    document.getElementById('editItemId').value = item.id;
    document.getElementById('editItemName').value = item.name;
    document.getElementById('editItemCategory').value = item.category || 'عام';
    document.getElementById('editItemPrice').value = item.price;

    renderSizesEditor(el.editItemSizesGrid, item.sizes || {}, item.size_prices || {}, (total) => {
      document.getElementById('editItemQuantity').value = total;
    });

    openModal(el.modalEditItem);
  }

  el.formEditItem.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!requireAdmin()) return;
    if (!activeItemForAction) return;

    const name = document.getElementById('editItemName').value.trim();
    const category = document.getElementById('editItemCategory').value.trim();
    const price = parseFloat(document.getElementById('editItemPrice').value);
    const sizes = getSizesFromEditor(el.editItemSizesGrid);
    const size_prices = getSizePricesFromEditor(el.editItemSizesGrid);

    try {
      await window.kenzoDB.updateItem(activeItemForAction.id, {
        name,
        category,
        sizes,
        size_prices,
        price
      });
      closeModal(el.modalEditItem);
      showToast(`✏️ تم تحديث بيانات ومقاسات الصنف "${name}" بنجاح`, 'success');
      await reloadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  // --- Delete Item Handler ---
  async function handleDeleteItem(itemId) {
    if (!requireAdmin()) return;
    const item = currentItems.find(i => String(i.id) === String(itemId));
    if (!item) return;

    if (!confirm(`هل أنت متأكد من رغبتك في حذف الصنف "${item.name}" نهائياً من المخزن؟`)) {
      return;
    }

    try {
      await window.kenzoDB.deleteItem(itemId);
      showToast(`🗑️ تم حذف الصنف "${item.name}"`, 'info');
      await reloadAllData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  // --- Date Reports View & Invoices by Date ---

  function updateReportViewHeaders() {
    if (currentReportMode === 'invoices') {
      if (el.reportTableTitle) el.reportTableTitle.textContent = '🧾 فواتير مبيعات هذا اليوم:';
      if (el.reportTableSubtitle) el.reportTableSubtitle.textContent = '💡 اضغط على أي فاتورة لفتح وطباعة كافة التفاصيل والمعلومات بالكامل';
      if (el.reportTableHeader) {
        el.reportTableHeader.innerHTML = `
          <tr>
            <th>رقم الفاتورة</th>
            <th>الوقت</th>
            <th>اسم العميل</th>
            <th>طريقة الدفع</th>
            <th>الأصناف والقطع</th>
            <th>الإجمالي الصافي</th>
            <th>التفاصيل</th>
          </tr>
        `;
      }
      if (el.btnViewReportInvoices) el.btnViewReportInvoices.className = 'btn btn-primary btn-sm';
      if (el.btnViewReportItems) el.btnViewReportItems.className = 'btn btn-secondary btn-sm';
    } else {
      if (el.reportTableTitle) el.reportTableTitle.textContent = '📊 تفاصيل الأصناف المباعة في هذا اليوم:';
      if (el.reportTableSubtitle) el.reportTableSubtitle.textContent = 'إحصائية إجمالي القطع والمبالغ المجمعة لكل صنف مباع';
      if (el.reportTableHeader) {
        el.reportTableHeader.innerHTML = `
          <tr>
            <th>اسم الصنف</th>
            <th>إجمالي القطع المباعة</th>
            <th>إجمالي المبلغ المحصل</th>
            <th>عدد مرات البيع</th>
          </tr>
        `;
      }
      if (el.btnViewReportInvoices) el.btnViewReportInvoices.className = 'btn btn-secondary btn-sm';
      if (el.btnViewReportItems) el.btnViewReportItems.className = 'btn btn-primary btn-sm';
    }
  }

  function updateDateShortcutsActiveState(selectedDate) {
    const today = window.kenzoDB.getTodayString();
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const yesterday = window.kenzoDB._formatDateDay(d);

    const allButtons = document.querySelectorAll('#dateShortcutsContainer .btn, .date-shortcuts .btn');
    allButtons.forEach(btn => btn.classList.remove('active'));

    if (selectedDate === 'all' && el.btnReportAll) {
      el.btnReportAll.classList.add('active');
    } else if (selectedDate === today && el.btnReportToday) {
      el.btnReportToday.classList.add('active');
    } else if (selectedDate === yesterday && el.btnReportYesterday) {
      el.btnReportYesterday.classList.add('active');
    }
  }

  async function loadDateReport(targetDate) {
    if (!targetDate) return;
    updateDateShortcutsActiveState(targetDate);
    updateReportViewHeaders();

    try {
      const isAllTime = targetDate === 'all';
      const summary = isAllTime 
        ? await window.kenzoDB.getSalesAllTime() 
        : await window.kenzoDB.getSalesByDate(targetDate);

      if (el.reportSummaryPieces) el.reportSummaryPieces.textContent = (summary.total_sold_pieces || 0) + ' قطعة';
      if (el.reportSummaryRevenue) el.reportSummaryRevenue.textContent = formatCurrency(summary.total_revenue || 0);
      if (el.reportSummaryTxCount) el.reportSummaryTxCount.textContent = (summary.transactions_count || 0) + ' عملية بيع';

      if (!el.reportBreakdownTableBody) return;

      const dateLabel = isAllTime ? 'كامل السجل من البداية' : `تاريخ (${targetDate})`;

      if (currentReportMode === 'invoices') {
        const invoices = isAllTime
          ? (summary.invoices || await window.kenzoDB.getAllInvoices(1000))
          : await window.kenzoDB.getInvoicesByDate(targetDate);

        if (!invoices || invoices.length === 0) {
          el.reportBreakdownTableBody.innerHTML = `
            <tr>
              <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 36px 16px;">
                <div style="font-size: 1.6rem; margin-bottom: 8px;">🧾</div>
                لم يتم تسجيل أي فواتير أو مبيعات في ${dateLabel}
              </td>
            </tr>
          `;
          return;
        }

        el.reportBreakdownTableBody.innerHTML = invoices.map(inv => {
          const d = new Date(inv.created_at || inv.date_day);
          const timeStr = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
          const dateStr = inv.date_day || d.toLocaleDateString('ar-EG');
          const dateTimeDisplay = isAllTime 
            ? `<div style="font-weight: 600;">${dateStr}</div><div style="font-size: 0.75rem; color: var(--text-muted);">${timeStr}</div>`
            : timeStr;

          const itemsArr = Array.isArray(inv.items_data) ? inv.items_data : (inv.items || []);
          const totalPieces = itemsArr.reduce((acc, curr) => acc + (parseInt(curr.quantity) || 1), 0);
          const itemsSummaryStr = itemsArr.map(i => `${escapeHtml(i.item_name)} (${i.quantity || 1} ق)`).join('، ');

          return `
            <tr class="invoice-report-row" data-num="${escapeHtml(inv.invoice_number)}" title="انقر لفتح كافة تفاصيل الفاتورة وطباعتها" style="cursor: pointer;">
              <td style="font-weight: 800; color: var(--gold-400); font-family: 'Outfit';">
                📄 ${escapeHtml(inv.invoice_number)}
              </td>
              <td style="color: var(--text-secondary); font-size: 0.85rem;">
                ${dateTimeDisplay}
              </td>
              <td style="font-weight: 700;">
                ${escapeHtml(inv.customer_name || 'عميل نقدي')}
              </td>
              <td>
                <span class="status-badge" style="font-size: 0.75rem;">${escapeHtml(inv.payment_method || 'كاش')}</span>
              </td>
              <td>
                <div><strong>${totalPieces}</strong> قطعة</div>
                <div style="font-size: 0.75rem; color: var(--text-muted); max-width: 200px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${itemsSummaryStr}">
                  ${itemsSummaryStr}
                </div>
              </td>
              <td style="font-weight: 800; color: var(--emerald-400); font-size: 1rem;">
                ${formatCurrency(inv.total_amount)}
              </td>
              <td>
                <button type="button" class="btn btn-secondary btn-sm btn-open-report-receipt" data-num="${escapeHtml(inv.invoice_number)}" style="padding: 4px 10px; font-size: 0.8rem;">
                  👁️ فتح الفاتورة
                </button>
              </td>
            </tr>
          `;
        }).join('');

        el.reportBreakdownTableBody.querySelectorAll('.invoice-report-row').forEach(row => {
          row.addEventListener('click', async () => {
            const num = row.dataset.num;
            if (num) {
              const inv = await window.kenzoDB.getInvoiceById(num);
              if (inv) openInvoiceReceipt(inv);
            }
          });
        });
      } else {
        // Items mode
        if (!summary.items_breakdown || summary.items_breakdown.length === 0) {
          el.reportBreakdownTableBody.innerHTML = `
            <tr>
              <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 36px 16px;">
                لم يتم تسجيل أي مبيعات أصناف في ${dateLabel}
              </td>
            </tr>
          `;
          return;
        }

        el.reportBreakdownTableBody.innerHTML = summary.items_breakdown.map((row) => `
          <tr>
            <td style="font-weight: 700;">${escapeHtml(row.item_name)}</td>
            <td><span class="tx-badge sale">${row.total_pieces} قطعة</span></td>
            <td style="font-weight: 800; color: var(--gold-400);">${formatCurrency(row.revenue)}</td>
            <td style="color: var(--text-secondary);">${row.transactions_count} عملية</td>
          </tr>
        `).join('');
      }
    } catch (err) {
      console.error('Error loading date report:', err);
    }
  }

  if (el.reportDateInput) {
    el.reportDateInput.addEventListener('change', () => {
      loadDateReport(el.reportDateInput.value);
    });
  }

  if (el.btnReportToday) {
    el.btnReportToday.addEventListener('click', () => {
      const today = window.kenzoDB.getTodayString();
      if (el.reportDateInput) el.reportDateInput.value = today;
      loadDateReport(today);
    });
  }

  if (el.btnReportYesterday) {
    el.btnReportYesterday.addEventListener('click', () => {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const yesterday = window.kenzoDB._formatDateDay(d);
      if (el.reportDateInput) el.reportDateInput.value = yesterday;
      loadDateReport(yesterday);
    });
  }

  if (el.btnReportAll) {
    el.btnReportAll.addEventListener('click', () => {
      if (el.reportDateInput) el.reportDateInput.value = '';
      loadDateReport('all');
    });
  }

  if (el.btnViewReportInvoices) {
    el.btnViewReportInvoices.addEventListener('click', () => {
      currentReportMode = 'invoices';
      const dateVal = el.reportDateInput && el.reportDateInput.value ? el.reportDateInput.value : 'all';
      loadDateReport(dateVal);
    });
  }

  if (el.btnViewReportItems) {
    el.btnViewReportItems.addEventListener('click', () => {
      currentReportMode = 'items';
      const dateVal = el.reportDateInput && el.reportDateInput.value ? el.reportDateInput.value : 'all';
      loadDateReport(dateVal);
    });
  }

  // --- Complete Invoices Ledger Table ---
  async function loadTransactionsTable() {
    if (!el.transactionsTableBody) return;

    try {
      const invoices = await window.kenzoDB.getAllInvoices(1000);
      if (!invoices || invoices.length === 0) {
        el.transactionsTableBody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
              لا توجد فواتير مسجلة حتى الآن
            </td>
          </tr>
        `;
        return;
      }

      el.transactionsTableBody.innerHTML = invoices.map(inv => {
        const d = new Date(inv.created_at || inv.date_day);
        const timeFormatted = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        const dateFormatted = inv.date_day || d.toLocaleDateString('ar-EG');
        const itemsArr = Array.isArray(inv.items_data) ? inv.items_data : (inv.items || []);
        const totalPieces = itemsArr.reduce((acc, curr) => acc + (parseInt(curr.quantity) || 1), 0);
        const itemsSummaryStr = itemsArr.map(i => `${escapeHtml(i.item_name)} (${i.quantity || 1} ق)`).join('، ');

        return `
          <tr class="ledger-invoice-row" data-num="${escapeHtml(inv.invoice_number)}" title="انقر لفتح كافة تفاصيل الفاتورة وطباعتها" style="cursor: pointer;">
            <td style="font-weight: 800; color: var(--gold-400); font-family: 'Outfit';">
              📄 ${escapeHtml(inv.invoice_number)}
            </td>
            <td>
              <div style="font-weight: 600;">${dateFormatted}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">${timeFormatted}</div>
            </td>
            <td style="font-weight: 700;">
              ${escapeHtml(inv.customer_name || 'عميل نقدي')}
            </td>
            <td>
              <span class="status-badge" style="font-size: 0.75rem;">${escapeHtml(inv.payment_method || 'كاش')}</span>
            </td>
            <td>
              <div><strong>${totalPieces}</strong> قطعة</div>
              <div style="font-size: 0.75rem; color: var(--text-muted); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${itemsSummaryStr}">
                ${itemsSummaryStr}
              </div>
            </td>
            <td style="font-weight: 800; color: var(--emerald-400); font-size: 1rem;">
              ${formatCurrency(inv.total_amount)}
            </td>
            <td>
              <button type="button" class="btn btn-secondary btn-sm btn-open-ledger-invoice" data-num="${escapeHtml(inv.invoice_number)}" style="padding: 4px 10px; font-size: 0.8rem;">
                👁️ فتح الفاتورة
              </button>
            </td>
          </tr>
        `;
      }).join('');

      el.transactionsTableBody.querySelectorAll('.ledger-invoice-row').forEach(row => {
        row.addEventListener('click', async () => {
          const num = row.dataset.num;
          if (num) {
            const inv = await window.kenzoDB.getInvoiceById(num);
            if (inv) openInvoiceReceipt(inv);
          }
        });
      });
    } catch (err) {
      console.error('Error loading invoices in ledger table:', err);
    }
  }

  // --- Category Filter Pills & Search ---
  if (el.categoryPills) {
    el.categoryPills.querySelectorAll('.pill-btn').forEach(pill => {
      pill.addEventListener('click', () => {
        el.categoryPills.querySelectorAll('.pill-btn').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
        currentCategory = pill.dataset.category;
        renderInventory();
      });
    });
  }

  if (el.searchInput) {
    el.searchInput.addEventListener('input', () => {
      renderInventory();
    });
  }

  // --- Cloud Settings & Supabase Connection ---
  function updateCloudStatusUI() {
    const isConnected = window.kenzoDB.isCloudConnected;
    if (el.cloudStatusBadge) {
      if (isConnected) {
        el.cloudStatusBadge.innerHTML = '<span class="status-dot online"></span> سحابة Supabase متصلة';
        el.cloudStatusBadge.className = 'status-badge online cloud-badge';
      } else {
        el.cloudStatusBadge.innerHTML = '<span class="status-dot offline"></span> وضع محلي (Local Mode)';
        el.cloudStatusBadge.className = 'status-badge offline cloud-badge';
      }
    }

    const currentUrl = (window.kenzoDB && window.kenzoDB.config.url) || localStorage.getItem('kenzo_supabase_url') || '';
    const currentKey = (window.kenzoDB && window.kenzoDB.config.anonKey) || localStorage.getItem('kenzo_supabase_key') || '';
    const inputUrl = document.getElementById('cfgSupabaseUrl');
    const inputKey = document.getElementById('cfgSupabaseKey');
    const inputUrlTab = document.getElementById('cfgSupabaseUrlTab');
    const inputKeyTab = document.getElementById('cfgSupabaseKeyTab');
    if (inputUrl) inputUrl.value = currentUrl;
    if (inputKey) inputKey.value = currentKey;
    if (inputUrlTab) inputUrlTab.value = currentUrl;
    if (inputKeyTab) inputKeyTab.value = currentKey;

    if (el.btnDisconnectCloud) {
      el.btnDisconnectCloud.style.display = isConnected ? 'inline-flex' : 'none';
    }
  }

  if (el.cloudStatusBadge) {
    el.cloudStatusBadge.addEventListener('click', () => {
      openModal(el.modalSettings);
    });
  }

  if (el.formSettings) {
    el.formSettings.addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = document.getElementById('cfgSupabaseUrl').value.trim();
      const key = document.getElementById('cfgSupabaseKey').value.trim();

      if (!url || !key) {
        showToast('يرجى كتابة Project URL و Anon Key', 'error');
        return;
      }

      showToast('جاري اختبار الاتصال بسحابة Supabase...', 'info');

      try {
        const testRes = await window.kenzoDB.testSupabaseConnection(url, key);
        window.kenzoDB.setCredentials(url, key);
        updateCloudStatusUI();
        closeModal(el.modalSettings);

        if (testRes.needsSchema) {
          showToast('تم الاتصال ولكن الجداول غير موجودة! يرجى تنفيذ ملف schema.sql في Supabase SQL Editor', 'info');
        } else {
          showToast('🎉 تم الاتصال بنجاح بقاعدة بيانات Supabase!', 'success');
        }

        await reloadAllData();
      } catch (err) {
        showToast('فشل الاتصال: ' + err.message, 'error');
      }
    });
  }

  if (el.btnSyncToCloud) {
    el.btnSyncToCloud.addEventListener('click', async () => {
      if (!window.kenzoDB.isCloudConnected) {
        showToast('يجب ربط Supabase أولاً لتتمكن من المزامنة', 'error');
        return;
      }

      try {
        showToast('جاري رفع ومزامنة الأصناف المحلية إلى السحابة...', 'info');
        await window.kenzoDB.syncLocalToCloud();
        showToast('✅ تمت مزامنة جميع الأصناف مع قاعدة بيانات Supabase بنجاح', 'success');
        await reloadAllData();
      } catch (err) {
        showToast('خطأ في المزامنة: ' + err.message, 'error');
      }
    });
  }

  if (el.btnDisconnectCloud) {
    el.btnDisconnectCloud.addEventListener('click', async () => {
      if (confirm('هل تريد إلغاء الاتصال بـ Supabase والعودة إلى التخزين المحلي فقط؟')) {
        window.kenzoDB.clearCredentials();
        updateCloudStatusUI();
        closeModal(el.modalSettings);
        showToast('تم التحويل إلى وضع التخزين المحلي', 'info');
        await reloadAllData();
      }
    });
  }

  // --- Invoicing & POS Cart System ---

  function renderPOSCatalog() {
    if (!el.posCatalogGrid) return;
    const query = el.posSearchInput ? el.posSearchInput.value.trim().toLowerCase() : '';

    const availableItems = currentItems.filter(i => {
      return i.name.toLowerCase().includes(query) || (i.category && i.category.toLowerCase().includes(query));
    });

    if (availableItems.length === 0) {
      el.posCatalogGrid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; color: var(--text-muted); padding: 24px;">
          لا توجد أصناف مطابقة
        </div>
      `;
      return;
    }

    el.posCatalogGrid.innerHTML = availableItems.map(item => {
      const isOut = item.quantity <= 0;
      return `
        <div class="pos-item-chip ${isOut ? 'out-of-stock' : ''}" data-id="${item.id}">
          <div>
            <div style="font-weight: 700; color: #fff; font-size: 0.95rem; margin-bottom: 2px;">
              ${escapeHtml(item.name)}
            </div>
            <div style="font-size: 0.75rem; color: var(--text-muted);">
              ${escapeHtml(item.category || 'عام')}
            </div>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
            <span style="font-weight: 800; color: var(--gold-400); font-family: 'Outfit';">
              ${getItemPriceRangeText(item)} ج.م
            </span>
            <span style="font-size: 0.78rem; font-weight: 600; color: ${isOut ? 'var(--rose-400)' : 'var(--emerald-400)'};">
              ${isOut ? 'نفذ' : item.quantity + ' متاح'}
            </span>
          </div>
        </div>
      `;
    }).join('');

    el.posCatalogGrid.querySelectorAll('.pos-item-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const item = currentItems.find(i => String(i.id) === String(chip.dataset.id));
        if (item && item.quantity > 0) {
          openQuickSizePickerForCart(item);
        }
      });
    });
  }

  function openQuickSizePickerForCart(item) {
    if (!el.modalQuickSizePicker) {
      addToCart(item, null);
      return;
    }

    el.qspItemTitle.textContent = `${item.name} - إضافة للفاتورة`;
    el.qspSubTitle.textContent = `اختر المقاس المطلوب لإدراجه في الفاتورة (من 1 إلى 26)`;
    el.qspActionHint.textContent = `المقاسات المتوفرة في المخزن:`;

    el.qspGrid.innerHTML = window.KENZO_STANDARD_SIZES.map(sz => {
      const stock = (item.sizes && item.sizes[sz] !== undefined) ? parseInt(item.sizes[sz]) : 0;
      const canPick = stock > 0;
      const szPrice = getItemSizePrice(item, sz);
      return `
        <button type="button" class="btn-select-size-chip ${canPick ? '' : 'disabled'}" data-size="${sz}">
          <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700;">مقاس</span>
          <span style="font-size: 1.15rem; font-weight: 900; color: #fff; font-family: 'Outfit';">${sz}</span>
          <span style="font-size: 0.7rem; color: var(--gold-400); font-weight: 700;">${formatNumber(szPrice)} ج.م</span>
          <span style="font-size: 0.72rem; color: ${canPick ? 'var(--emerald-400)' : 'var(--rose-400)'}; font-weight: 700;">
            ${stock > 0 ? stock + ' متاح' : 'نفذ'}
          </span>
        </button>
      `;
    }).join('');

    el.qspGrid.querySelectorAll('.btn-select-size-chip:not(.disabled)').forEach(btn => {
      btn.addEventListener('click', () => {
        const chosenSize = btn.dataset.size;
        closeModal(el.modalQuickSizePicker);
        addToCart(item, chosenSize);
      });
    });

    openModal(el.modalQuickSizePicker);
  }

  function addToCart(item, size = null) {
    const cartKey = `${item.id}_${size || 'std'}`;
    const sizeStock = (size && item.sizes && item.sizes[size] !== undefined) ? item.sizes[size] : item.quantity;
    const existing = cart.find(c => c.cart_key === cartKey);

    if (existing) {
      if (existing.quantity + 1 > sizeStock) {
        showToast(`الرصيد المتاح لهذا المقاس (${sizeStock}) فقط`, 'error');
        return;
      }
      existing.quantity += 1;
    } else {
      const displayName = size ? `${item.name} (مقاس ${size})` : item.name;
      cart.push({
        cart_key: cartKey,
        item_id: item.id,
        item_name: displayName,
        base_name: item.name,
        size: size,
        unit_price: getItemSizePrice(item, size),
        quantity: 1,
        max_stock: sizeStock
      });
    }
    renderCart();
  }

  function removeFromCart(cartKey) {
    cart = cart.filter(c => c.cart_key !== cartKey);
    renderCart();
  }

  function changeCartQty(cartKey, delta) {
    const line = cart.find(c => c.cart_key === cartKey);
    if (!line) return;
    const newQty = line.quantity + delta;
    if (newQty <= 0) {
      removeFromCart(cartKey);
      return;
    }
    if (newQty > line.max_stock) {
      showToast(`الرصيد المتاح بالمخزن لهذا المقاس: ${line.max_stock} فقط`, 'error');
      return;
    }
    line.quantity = newQty;
    renderCart();
  }

  function renderCart() {
    if (!el.cartItemsList) return;

    if (cart.length === 0) {
      el.cartItemsList.innerHTML = `
        <div style="text-align: center; color: var(--text-muted); padding: 36px 0;">
          السلة فارغة. اضغط على أي صنف من القائمة لإضافته.
        </div>
      `;
      if (el.cartCountBadge) el.cartCountBadge.textContent = '(0 أصناف)';
      if (el.cartSubtotal) el.cartSubtotal.textContent = formatCurrency(0);
      if (el.cartDiscountDisplay) el.cartDiscountDisplay.textContent = '- ' + formatCurrency(0);
      if (el.cartGrandTotal) el.cartGrandTotal.textContent = formatCurrency(0);
      return;
    }

    let subtotal = 0;
    let totalPieces = 0;

    el.cartItemsList.innerHTML = cart.map(line => {
      const lineTotal = line.quantity * line.unit_price;
      subtotal += lineTotal;
      totalPieces += line.quantity;

      return `
        <div class="cart-item-row" data-key="${line.cart_key}">
          <div class="cart-item-info">
            <div class="cart-item-name">${escapeHtml(line.item_name)}</div>
            <div class="cart-item-sub">${formatCurrency(line.unit_price)} × ${line.quantity} = <strong style="color: var(--gold-400);">${formatCurrency(lineTotal)}</strong></div>
          </div>
          <div class="cart-item-controls">
            <button class="btn-cart-qty btn-cart-dec" data-key="${line.cart_key}">-</button>
            <span style="font-weight: 800; min-width: 24px; text-align: center;">${line.quantity}</span>
            <button class="btn-cart-qty btn-cart-inc" data-key="${line.cart_key}">+</button>
            <button class="btn-cart-del" data-key="${line.cart_key}" title="حذف">🗑️</button>
          </div>
        </div>
      `;
    }).join('');

    // Attach cart row events
    el.cartItemsList.querySelectorAll('.btn-cart-dec').forEach(b => {
      b.addEventListener('click', () => changeCartQty(b.dataset.key, -1));
    });
    el.cartItemsList.querySelectorAll('.btn-cart-inc').forEach(b => {
      b.addEventListener('click', () => changeCartQty(b.dataset.key, 1));
    });
    el.cartItemsList.querySelectorAll('.btn-cart-del').forEach(b => {
      b.addEventListener('click', () => removeFromCart(b.dataset.key));
    });

    const discountVal = Math.max(0, parseFloat(el.invDiscount ? el.invDiscount.value : 0) || 0);
    const grandTotal = Math.max(0, subtotal - discountVal);

    if (el.cartCountBadge) el.cartCountBadge.textContent = `(${totalPieces} قطع)`;
    if (el.cartSubtotal) el.cartSubtotal.textContent = formatCurrency(subtotal);
    if (el.cartDiscountDisplay) el.cartDiscountDisplay.textContent = '- ' + formatCurrency(discountVal);
    if (el.cartGrandTotal) el.cartGrandTotal.textContent = formatCurrency(grandTotal);
  }

  function clearCart() {
    cart = [];
    if (el.invDiscount) el.invDiscount.value = '0';
    if (el.invCustomerName) el.invCustomerName.value = '';
    if (el.invCustomerPhone) el.invCustomerPhone.value = '';
    renderCart();
  }

  if (el.btnClearCart) {
    el.btnClearCart.addEventListener('click', () => {
      if (cart.length > 0 && confirm('هل تريد إفراغ سلة الفاتورة؟')) {
        clearCart();
      }
    });
  }

  if (el.posSearchInput) {
    el.posSearchInput.addEventListener('input', renderPOSCatalog);
  }

  if (el.invDiscount) {
    el.invDiscount.addEventListener('input', renderCart);
  }

  if (el.btnSubmitInvoice) {
    el.btnSubmitInvoice.addEventListener('click', async () => {
      if (cart.length === 0) {
        showToast('يرجى إضافة صنف واحد على الأقل للسلة لإنشاء الفاتورة', 'error');
        return;
      }

      const customerName = el.invCustomerName ? el.invCustomerName.value.trim() : '';
      const customerPhone = el.invCustomerPhone ? el.invCustomerPhone.value.trim() : '';
      const paymentMethod = el.invPaymentMethod ? el.invPaymentMethod.value : 'كاش';
      const discount = el.invDiscount ? parseFloat(el.invDiscount.value) || 0 : 0;

      try {
        showToast('جاري إصدار الفاتورة وتحديث المخزن...', 'info');
        const invoice = await window.kenzoDB.createInvoice({
          customerName,
          customerPhone,
          paymentMethod,
          items: cart,
          discount
        });

        clearCart();
        showToast(`🎉 تم إصدار الفاتورة رقم ${invoice.invoice_number} بنجاح!`, 'success');
        await reloadAllData();

        // Open Printable Receipt
        openInvoiceReceipt(invoice);
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // --- Invoices Archive Table ---
  async function loadInvoicesArchive() {
    if (!el.invoicesArchiveTableBody) return;

    try {
      const invoices = await window.kenzoDB.getInvoices(50);
      if (invoices.length === 0) {
        el.invoicesArchiveTableBody.innerHTML = `
          <tr>
            <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 32px 16px;">
              لم يتم إنشاء أي فواتير حتى الآن
            </td>
          </tr>
        `;
        return;
      }

      el.invoicesArchiveTableBody.innerHTML = invoices.map(inv => {
        const d = new Date(inv.created_at || inv.date_day);
        const timeStr = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
        const dateStr = inv.date_day || d.toLocaleDateString('ar-EG');
        const itemsArr = Array.isArray(inv.items_data) ? inv.items_data : [];
        const itemsCount = itemsArr.reduce((acc, curr) => acc + (parseInt(curr.quantity) || 1), 0);
        const retStatus = inv.return_status || 'NONE';
        const retBadge = retStatus === 'FULL'
          ? '<span class="return-badge full">مرتجع كلي</span>'
          : (retStatus === 'PARTIAL' ? '<span class="return-badge partial">مرتجع جزئي</span>' : '');

        return `
          <tr>
            <td style="font-weight: 800; color: var(--gold-400); font-family: 'Outfit';">
              ${escapeHtml(inv.invoice_number)} ${retBadge}
            </td>
            <td>
              <div>${dateStr}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">${timeStr}</div>
            </td>
            <td style="font-weight: 700;">${escapeHtml(inv.customer_name || 'عميل نقدي')}</td>
            <td><span class="status-badge" style="font-size: 0.75rem;">${escapeHtml(inv.payment_method || 'كاش')}</span></td>
            <td><strong>${itemsCount}</strong> قطعة</td>
            <td style="font-weight: 800; color: var(--emerald-400);">
              ${formatCurrency(inv.total_amount)}
            </td>
            <td style="display: flex; gap: 6px; flex-wrap: wrap;">
              <button class="btn btn-secondary btn-icon btn-view-invoice" data-num="${inv.invoice_number}" style="padding: 4px 10px; font-size: 0.8rem;">
                🖨️ عرض وطباعة
              </button>
              ${retStatus !== 'FULL' ? `
              <button class="btn btn-secondary btn-icon btn-return-invoice" data-num="${inv.invoice_number}" style="padding: 4px 10px; font-size: 0.8rem; color: var(--rose-400); border-color: rgba(239, 68, 68, 0.35);">
                ↩️ مرتجع
              </button>
              ` : ''}
            </td>
          </tr>
        `;
      }).join('');

      el.invoicesArchiveTableBody.querySelectorAll('.btn-view-invoice').forEach(btn => {
        btn.addEventListener('click', async () => {
          const inv = await window.kenzoDB.getInvoiceById(btn.dataset.num);
          if (inv) openInvoiceReceipt(inv);
        });
      });

      el.invoicesArchiveTableBody.querySelectorAll('.btn-return-invoice').forEach(btn => {
        btn.addEventListener('click', async () => {
          const inv = await window.kenzoDB.getInvoiceById(btn.dataset.num);
          if (inv) openInvoiceReturnModal(inv);
        });
      });
    } catch (err) {
      console.error('Error loading invoices archive:', err);
    }
  }

  // --- Printable Receipt Rendering ---
  function openInvoiceReceipt(invoice) {
    if (!el.receiptPrintContainer || !el.modalInvoiceReceipt) return;

    const d = new Date(invoice.created_at || Date.now());
    const dateFormatted = d.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    const timeFormatted = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    const items = Array.isArray(invoice.items_data) ? invoice.items_data : (invoice.items || []);

    const itemsRowsHtml = items.map((item, idx) => {
      const q = parseInt(item.quantity) || 1;
      const p = parseFloat(item.unit_price) || 0;
      const t = q * p;
      return `
        <tr>
          <td>${idx + 1}. ${escapeHtml(item.item_name)}</td>
          <td style="text-align: center;">${q}</td>
          <td style="text-align: center;">${formatNumber(p)}</td>
          <td style="text-align: left; font-weight: 700;">${formatNumber(t)}</td>
        </tr>
      `;
    }).join('');

    el.receiptPrintContainer.innerHTML = `
      <div class="receipt-wrapper">
        <div class="receipt-header">
          <h2>KENZO</h2>
          <p>فاتورة مبيعات ضريبية مبسطة</p>
        </div>

        <div class="receipt-meta-grid">
          <div><strong>رقم الفاتورة:</strong> <span style="font-family: 'Outfit'; font-weight: 700;">${escapeHtml(invoice.invoice_number)}</span></div>
          <div><strong>التاريخ:</strong> ${dateFormatted}</div>
          <div><strong>العميل:</strong> ${escapeHtml(invoice.customer_name || 'عميل نقدي')}</div>
          <div><strong>الوقت:</strong> ${timeFormatted}</div>
          <div><strong>طريقة الدفع:</strong> ${escapeHtml(invoice.payment_method || 'كاش')}</div>
          ${invoice.customer_phone ? `<div><strong>الهاتف:</strong> ${escapeHtml(invoice.customer_phone)}</div>` : '<div></div>'}
        </div>

        <table class="receipt-table">
          <thead>
            <tr>
              <th>الصنف</th>
              <th style="text-align: center;">الكمية</th>
              <th style="text-align: center;">السعر</th>
              <th style="text-align: left;">الإجمالي</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRowsHtml}
          </tbody>
        </table>

        <div class="receipt-totals">
          <div class="row">
            <span>المجموع الفرعي:</span>
            <span>${formatCurrency(invoice.subtotal)}</span>
          </div>
          ${parseFloat(invoice.discount) > 0 ? `
            <div class="row" style="color: #ef4444;">
              <span>الخصم:</span>
              <span>- ${formatCurrency(invoice.discount)}</span>
            </div>
          ` : ''}
          <div class="row final">
            <span>الصافي المطلوب سداده:</span>
            <span>${formatCurrency(invoice.total_amount)}</span>
          </div>
        </div>

        <div class="receipt-footer">
          <p style="font-weight: 700; margin-bottom: 4px;">شكراً لاختياركم KENZO ✨</p>
          <p style="font-size: 0.75rem;">البضاعة المباعة ترد وتستبدل خلال 14 يوماً مع إحضار الفاتورة الأصلية</p>
        </div>
      </div>
    `;

    openModal(el.modalInvoiceReceipt);
  }

  if (el.btnPrintReceipt) {
    el.btnPrintReceipt.addEventListener('click', () => {
      window.print();
    });
  }

  // --- Tabs Navigation ---
  function setupTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        tabButtons.forEach(b => b.classList.remove('active'));
        tabPanels.forEach(p => p.classList.remove('active'));

        btn.classList.add('active');
        const targetId = btn.dataset.target;
        const targetPanel = document.getElementById(targetId);
        if (targetPanel) {
          targetPanel.classList.add('active');
          if (targetId === 'tabLedger') {
            loadTransactionsTable();
          } else if (targetId === 'tabReports') {
            loadDateReport(el.reportDateInput && el.reportDateInput.value ? el.reportDateInput.value : 'all');
          }
        }
      });
    });
  }

  // --- Modal Helpers ---
  function setupModals() {
    document.querySelectorAll('.btn-close-modal').forEach(btn => {
      btn.addEventListener('click', () => {
        const overlay = btn.closest('.modal-overlay');
        if (overlay) closeModal(overlay);
      });
    });

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          closeModal(overlay);
        }
      });
    });
  }

  function openModal(modalEl) {
    if (modalEl) modalEl.classList.add('active');
  }

  function closeModal(modalEl) {
    if (modalEl) modalEl.classList.remove('active');
  }

  function setupEventListeners() {
    // Escape key to close modals
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.active').forEach(m => closeModal(m));
      }
    });

    // Admin Toggle Icon
    if (el.btnAdminToggle) {
      el.btnAdminToggle.addEventListener('click', () => {
        if (isAdminMode) {
          if (el.adminModalTitle) el.adminModalTitle.textContent = '🔓 إدارة وضع المشرف';
          if (el.formAdminLogin) el.formAdminLogin.style.display = 'none';
          if (el.adminUnlockedPanel) el.adminUnlockedPanel.style.display = 'block';
        } else {
          if (el.adminModalTitle) el.adminModalTitle.textContent = '🔐 دخول المشرف';
          if (el.formAdminLogin) {
            el.formAdminLogin.reset();
            el.formAdminLogin.style.display = 'block';
          }
          if (el.adminUnlockedPanel) el.adminUnlockedPanel.style.display = 'none';
        }
        openModal(el.modalAdminAuth);
        if (!isAdminMode && el.adminPasswordInput) {
          setTimeout(() => el.adminPasswordInput.focus(), 80);
        }
      });
    }

    if (el.formAdminLogin) {
      el.formAdminLogin.addEventListener('submit', (e) => {
        e.preventDefault();
        const entered = el.adminPasswordInput ? el.adminPasswordInput.value : '';
        if (entered === getAdminPassword()) {
          isAdminMode = true;
          sessionStorage.setItem('kenzo_admin_unlocked', '1');
          updateAdminUI();
          renderInventory();
          closeModal(el.modalAdminAuth);
          showToast('🔓 تم تفعيل وضع المشرف بنجاح', 'success');
        } else {
          showToast('❌ كلمة المرور غير صحيحة', 'error');
        }
      });
    }

    if (el.formAdminChangePassword) {
      el.formAdminChangePassword.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!requireAdmin()) return;
        const nextPass = el.adminNewPasswordInput ? el.adminNewPasswordInput.value.trim() : '';
        if (nextPass.length < 4) {
          showToast('كلمة المرور يجب أن لا تقل عن 4 أحرف', 'error');
          return;
        }
        localStorage.setItem('kenzo_admin_password', nextPass);
        el.formAdminChangePassword.reset();
        showToast('🔑 تم تحديث كلمة مرور المشرف بنجاح', 'success');
      });
    }

    if (el.btnAdminLogout) {
      el.btnAdminLogout.addEventListener('click', () => {
        isAdminMode = false;
        sessionStorage.removeItem('kenzo_admin_unlocked');
        updateAdminUI();
        renderInventory();
        closeModal(el.modalAdminAuth);
        showToast('🔒 تم الخروج من وضع المشرف', 'info');
      });
    }

    if (el.btnReturnAllItems) {
      el.btnReturnAllItems.addEventListener('click', () => {
        if (!el.returnItemsList) return;
        el.returnItemsList.querySelectorAll('.inp-return-qty').forEach(inp => {
          inp.value = inp.max || 0;
        });
        updateReturnRefundTotal();
      });
    }

    if (el.formInvoiceReturn) {
      el.formInvoiceReturn.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!activeInvoiceForReturn || !el.returnItemsList) return;

        const returnLines = [];
        el.returnItemsList.querySelectorAll('.inp-return-qty').forEach(inp => {
          const qty = Math.max(0, parseInt(inp.value) || 0);
          if (qty > 0) {
            returnLines.push({
              item_id: inp.dataset.itemId,
              item_name: inp.dataset.itemName,
              size: inp.dataset.size || null,
              unit_price: parseFloat(inp.dataset.unitPrice) || 0,
              quantity: qty
            });
          }
        });

        const note = el.returnNoteInput ? el.returnNoteInput.value.trim() : '';
        try {
          const res = await window.kenzoDB.returnInvoice(activeInvoiceForReturn.invoice_number, returnLines, note);
          closeModal(el.modalInvoiceReturn);
          showToast(`↩️ تم تسجيل مرتجع الفاتورة ${res.invoice_number} بقيمة ${formatCurrency(res.refund_amount)} وإرجاع القطع للمخزن`, 'success');
          await reloadAllData();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    }
  }

  // --- Invoice Return Modal Helpers ---
  function openInvoiceReturnModal(invoice) {
    if (!el.modalInvoiceReturn || !el.returnItemsList) return;
    activeInvoiceForReturn = invoice;

    if (el.returnInvSubtitle) {
      el.returnInvSubtitle.textContent = `فاتورة: ${invoice.invoice_number} — العميل: ${invoice.customer_name || 'عميل نقدي'}`;
    }
    if (el.returnNoteInput) {
      el.returnNoteInput.value = `مرتجع فاتورة رقم: ${invoice.invoice_number}`;
    }

    const soldItems = Array.isArray(invoice.items_data) ? invoice.items_data : [];
    const existingReturns = Array.isArray(invoice.returned_items) ? invoice.returned_items : [];
    const returnedByKey = {};
    existingReturns.forEach(r => {
      const k = `${r.item_id}_${r.size || 'std'}`;
      returnedByKey[k] = (returnedByKey[k] || 0) + (parseInt(r.quantity) || 0);
    });

    el.returnItemsList.innerHTML = soldItems.map(line => {
      const key = `${line.item_id}_${line.size || 'std'}`;
      const soldQty = parseInt(line.quantity) || 0;
      const alreadyRet = returnedByKey[key] || 0;
      const remaining = Math.max(0, soldQty - alreadyRet);
      const unitPrice = parseFloat(line.unit_price) || 0;

      return `
        <div class="return-line-row">
          <div>
            <div style="font-weight: 700; color: #fff; font-size: 0.92rem;">${escapeHtml(line.item_name)}</div>
            <div style="font-size: 0.78rem; color: var(--text-muted);">
              المباع: ${soldQty} | المتبقي للإرجاع: <strong style="color: var(--gold-400);">${remaining}</strong> | السعر: ${formatCurrency(unitPrice)}
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <input
              type="number"
              min="0"
              max="${remaining}"
              value="0"
              class="form-control inp-return-qty"
              style="width: 72px; text-align: center; padding: 6px;"
              data-item-id="${escapeHtml(String(line.item_id))}"
              data-item-name="${escapeHtml(line.item_name)}"
              data-size="${escapeHtml(line.size || '')}"
              data-unit-price="${unitPrice}"
              ${remaining === 0 ? 'disabled' : ''}
            >
          </div>
        </div>
      `;
    }).join('');

    el.returnItemsList.querySelectorAll('.inp-return-qty').forEach(inp => {
      inp.addEventListener('input', updateReturnRefundTotal);
    });

    updateReturnRefundTotal();
    openModal(el.modalInvoiceReturn);
  }

  function updateReturnRefundTotal() {
    if (!el.returnItemsList || !el.returnTotalRefund) return;
    let total = 0;
    el.returnItemsList.querySelectorAll('.inp-return-qty').forEach(inp => {
      const maxVal = parseInt(inp.max) || 0;
      let q = Math.max(0, parseInt(inp.value) || 0);
      if (q > maxVal) {
        q = maxVal;
        inp.value = maxVal;
      }
      const p = parseFloat(inp.dataset.unitPrice) || 0;
      total += q * p;
    });
    el.returnTotalRefund.textContent = formatCurrency(total);
  }

  // --- Utility Functions ---
  function formatCurrency(num) {
    const n = parseFloat(num) || 0;
    return n.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ج.م';
  }

  function formatNumber(num) {
    const n = parseFloat(num) || 0;
    return n.toLocaleString('ar-EG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Toast Functionality
  function showToast(message, type = 'info') {
    if (!el.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '⚠️';

    toast.innerHTML = `<span>${icon}</span> <span>${escapeHtml(message)}</span>`;
    el.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }
  window.showToast = showToast;

  // Initialize Application (Safe Startup after all bindings)
  try {
    await initApp();
  } catch (err) {
    console.error('Fatal initialization error:', err);
  }
});
