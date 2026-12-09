/**
 * DINEVIQ FINANCIAL & TELEMETRY METRICS ENGINE
 * Single Source of Truth for Financials, Taxes, Tenders, and Order Analytics
 * Guaranteed Mathematical Invariants across all Dashboards & DB Pipelines
 */

/**
 * Checks if an order is financially paid / settled
 * @param {Object} order
 * @returns {boolean}
 */
export function isOrderPaid(order) {
  if (!order) return false;
  const payStatus = String(order.paymentStatus || '').toLowerCase().trim();
  if (payStatus === 'paid' || order.isPaid === true) return true;
  if (order.status === 'completed' && !['pending', 'unpaid', 'failed'].includes(payStatus)) {
    return true;
  }
  return false;
}

/**
 * Checks if an order is cancelled or voided
 * @param {Object} order
 * @returns {boolean}
 */
export function isOrderCancelled(order) {
  if (!order) return false;
  const status = String(order.status || '').toLowerCase().trim();
  return status === 'cancelled' || status === 'voided';
}

/**
 * Checks if an order is active / in kitchen / in progress
 * @param {Object} order
 * @returns {boolean}
 */
export function isOrderActive(order) {
  if (!order) return false;
  return !isOrderCancelled(order) && !isOrderPaid(order);
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

/**
 * Returns YYYY-MM-DD in IST (Asia/Kolkata, 12:00 AM - 11:59:59 PM IST)
 */
export function getIstDateKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return '';
  const ist = new Date(d.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Returns IST hour (0-23) for a date/timestamp
 */
export function getIstHours(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(d.getTime())) return 0;
  return new Date(d.getTime() + IST_OFFSET_MS).getUTCHours();
}

/**
 * Parses a YYYY-MM-DD string into a local Date without UTC midnight shift
 */
export function parseYmdLocal(ymd) {
  if (!ymd) return null;
  const m = String(ymd).trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const parsed = new Date(ymd);
  return isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Returns the effective financial amount of an order
 * Respects discountAmount even if legacy settledAmount was saved as pre-discount total.
 * @param {Object} order
 * @returns {number}
 */
export function getOrderEffectiveAmount(order) {
  if (!order) return 0;
  const discount = Number(order.discountAmount) || 0;
  const itemsSum = Array.isArray(order.items) && order.items.length > 0
    ? order.items.reduce((sum, it) => sum + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0)
    : 0;
  const rawBase =
    (typeof order.finalAmount === 'number' && !isNaN(order.finalAmount)) ? order.finalAmount :
    (typeof order.total === 'number' && !isNaN(order.total)) ? order.total :
    (typeof order.totalAmount === 'number' && !isNaN(order.totalAmount)) ? order.totalAmount :
    (typeof order.subTotal === 'number' && !isNaN(order.subTotal)) ? order.subTotal :
    itemsSum;

  if (discount > 0) {
    const baseForDisc = itemsSum > 0 && rawBase === 0 ? itemsSum : rawBase;
    const expectedAfterDiscount = Math.max(0, baseForDisc - discount);
    if (
      typeof order.settledAmount === 'number' &&
      !isNaN(order.settledAmount) &&
      order.settledAmount >= 0 &&
      order.settledAmount <= expectedAfterDiscount + 1
    ) {
      return order.settledAmount;
    }
    return expectedAfterDiscount;
  }

  if (typeof order.settledAmount === 'number' && !isNaN(order.settledAmount) && order.settledAmount > 0) {
    return order.settledAmount;
  }
  return rawBase || itemsSum;
}

/**
 * Main Centralized Metric Computation Engine
 * 
 * Computes all financial and volume metrics from an array of orders,
 * guaranteeing zero mismatch between breakdown components and summary totals.
 * 
 * @param {Array} orders - Array of order objects (typically filtered by date range or tenant)
 * @param {Object} settings - Restaurant settings containing tax and operational configuration
 * @returns {Object} Verified telemetry object
 */
export function computeFinancialTelemetry(orders = [], settings = {}) {
  const allOrders = Array.isArray(orders) ? orders : [];

  // 1. Mutually Exclusive & Collectively Exhaustive Partitioning
  const completedOrders = [];
  const activeOrders = [];
  const cancelledOrders = [];
  const otherOrders = [];

  for (const o of allOrders) {
    if (isOrderCancelled(o)) {
      cancelledOrders.push(o);
    } else if (isOrderPaid(o)) {
      completedOrders.push(o);
    } else if (isOrderActive(o)) {
      activeOrders.push(o);
    } else {
      otherOrders.push(o);
    }
  }

  // Exact Sums (Invariant: completed + active + cancelled + other === totalRegisteredCount)
  const totalRegisteredCount = completedOrders.length + activeOrders.length + cancelledOrders.length + otherOrders.length;
  const validOrdersCount = completedOrders.length + activeOrders.length;

  // 2. Realized Revenue (ONLY from settled & completed paid orders)
  const grossSales = completedOrders.reduce((sum, o) => sum + getOrderEffectiveAmount(o), 0);
  const activePipelineSales = activeOrders.reduce((sum, o) => sum + getOrderEffectiveAmount(o), 0);
  const cancelledLossValue = cancelledOrders.reduce((sum, o) => sum + getOrderEffectiveAmount(o), 0);

  // 3. Dynamic Tax / GST Engine (Only deduct GST when orders actually carry tax or GST is explicitly enabled)
  const actualOrderTax = completedOrders.reduce((sum, o) => sum + Math.max(0, Number(o.taxAmount) || 0), 0);
  const rawRate = settings?.gstRate ?? settings?.taxRate ?? settings?.taxPercentage;
  const explicitTaxEnabled = settings?.enableTax === true || settings?.gstEnabled === true || settings?.enableGst === true;
  const gstRate = (rawRate !== undefined && rawRate !== null) ? Number(rawRate) : 0;
  const isTaxEnabled = actualOrderTax > 0 || (explicitTaxEnabled && gstRate > 0);
  const isInclusive = settings?.taxType === 'exclusive' ? false : true;

  let taxAmount = 0;
  let netSales = grossSales;

  if (actualOrderTax > 0) {
    taxAmount = Math.round(actualOrderTax);
    netSales = Math.max(0, grossSales - taxAmount);
  } else if (isTaxEnabled && grossSales > 0 && gstRate > 0) {
    if (isInclusive) {
      // Inclusive formula: Gross * (rate / (100 + rate))
      taxAmount = Math.round(grossSales * (gstRate / (100 + gstRate)));
      netSales = grossSales - taxAmount;
    } else {
      // Exclusive formula: Gross was already subtotal, tax is added
      taxAmount = Math.round(grossSales * (gstRate / 100));
      netSales = grossSales;
    }
  }

  // 4. Average Order Value (AOV) on Paid Orders
  const avgTicket = completedOrders.length > 0 ? Math.round(grossSales / completedOrders.length) : 0;

  // Estimated Margin (Default 40% cafe benchmark)
  const marginPercent = Number(settings?.marginPercent ?? 40);
  const estMargin = Math.round((netSales * marginPercent) / 100);

  // 5. Payment Tender Breakdown (Strict reconciliation with grossSales)
  let cash = 0;
  let upi = 0;
  let card = 0;
  let khata = 0;
  let unclassified = 0;

  for (const o of completedOrders) {
    const amt = getOrderEffectiveAmount(o);
    const pm = String(o.paymentMethod || o.tender || o.paymentMode || '').trim().toLowerCase();

    if (pm.includes('cash')) {
      cash += amt;
    } else if (pm.includes('upi') || pm.includes('qr') || pm.includes('gpay') || pm.includes('phonepe') || pm.includes('paytm')) {
      upi += amt;
    } else if (pm.includes('card') || pm.includes('pos') || pm.includes('debit') || pm.includes('credit')) {
      card += amt;
    } else if (pm.includes('khata') || pm.includes('borrow') || pm.includes('udhar') || pm.includes('credit_ledger')) {
      khata += amt;
    } else {
      if (pm) {
        upi += amt;
      } else {
        unclassified += amt;
      }
    }
  }

  // If there are unclassified tenders due to missing paymentMethod in legacy data, attribute to UPI / predominant
  if (unclassified > 0) {
    upi += unclassified;
    unclassified = 0;
  }

  const tendersSum = cash + upi + card + khata;

  return {
    // Order Counts & Arrays
    totalRegisteredCount,
    totalOrdersCount: totalRegisteredCount,
    validOrdersCount,
    completedOrders,
    activeOrders,
    cancelledOrders,
    otherOrders,
    completedCount: completedOrders.length,
    activeCount: activeOrders.length,
    cancelledCount: cancelledOrders.length,
    otherCount: otherOrders.length,

    // Financial Values
    grossSales,
    netSales,
    taxAmount,
    gstRate,
    isTaxEnabled,
    isInclusive,
    activePipelineSales,
    cancelledLossValue,
    avgTicket,
    estMargin,
    marginPercent,

    // Tenders
    tenders: {
      cash,
      upi,
      card,
      khata,
      total: tendersSum
    }
  };
}
