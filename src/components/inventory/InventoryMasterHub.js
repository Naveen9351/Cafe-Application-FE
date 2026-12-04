import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Package, Search, Sparkles, Plus, AlertTriangle, MessageCircle, EyeOff,
  FileBarChart2, History, Flame, RefreshCw, X, CheckCircle2, ArrowDownUp,
  Receipt, ArrowUpDown, Clock, Power, ChevronDown, FileEdit
} from 'lucide-react';
import { API_URL } from '../../config/api';
import SmartInwardModal from './SmartInwardModal';
import BlindAuditModal from './BlindAuditModal';
import SubRecipeBatchHub from './SubRecipeBatchHub';
import DayEndZReportModal from './DayEndZReportModal';
import InvPagination from './InvPagination';
import './InventorySuite.css';

const CATEGORIES = ['All', 'Dairy', 'Coffee & Beverages', 'Bakery', 'Packaging', 'Grocery & Sauces', 'Produce', 'Semi-Finished', 'Other'];

const SUGGESTED_FACTORS = {
  'ml:Ltr': 1000,
  'ml:ml': 1,
  'g:Kg': 1000,
  'g:g': 1,
  'pcs:pcs': 1,
  'pcs:Tray': 30,
  'pcs:Box': 12,
  'pcs:Crate': 24,
  'pcs:Packet': 10
};

const INITIAL_ITEM_FORM = {
  itemName: '',
  category: 'Dairy',
  baseUnit: 'ml',
  purchaseUnit: 'Ltr',
  conversionFactor: '1000',
  currentStock: '0',
  threshold: '5000',
  maxCapacity: '30000',
  avgCostPerBaseUnit: '0',
  defaultShelfLifeHours: '0',
  isSemiFinished: false,
  auto86Enabled: true,
  defaultSupplierId: ''
};

/**
 * Screen 1: Master Inventory & Stock Hub.
 * Preserves 100% of dual-unit, FIFO batch, Auto-86, OCR, Blind Audit, and Z-Report functionality
 * with plain-language labels, purchase-unit-first inputs, and Purchase Bills visibility.
 */
export default function InventoryMasterHub({ onNavigateToKhata, onNavigateToVendorKhata }) {
  const [subView, setSubView] = useState('master'); // 'master' | 'batches' | 'invoices' | 'movements'
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [suppliers, setSuppliers] = useState([]);
  const [movements, setMovements] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [invoicesLoading, setInvoicesLoading] = useState(false);

  const [activeCategory, setActiveCategory] = useState('All');
  const [statusTab, setStatusTab] = useState('all'); // 'all' | 'low' | 'out' | 'attention' | 'expiring'
  const [sortBy, setSortBy] = useState('name_asc'); // 'name_asc' | 'stock_asc' | 'value_desc' | 'expiry_asc'
  const [searchQuery, setSearchQuery] = useState('');
  const [movementTypeFilter, setMovementTypeFilter] = useState('all');

  // Pagination States
  const [stockPage, setStockPage] = useState(1);
  const [stockPageSize, setStockPageSize] = useState(8);
  const [invoicePage, setInvoicePage] = useState(1);
  const [invoicePageSize, setInvoicePageSize] = useState(8);
  const [movementPage, setMovementPage] = useState(1);
  const [movementPageSize, setMovementPageSize] = useState(10);

  // Modals & Bill Menu
  const [inwardModal, setInwardModal] = useState({ open: false, mode: 'ocr', item: null });
  const [showBillMenu, setShowBillMenu] = useState(false);
  const billMenuRef = useRef(null);
  const [showBlindAudit, setShowBlindAudit] = useState(false);
  const [showZReport, setShowZReport] = useState(false);

  useEffect(() => {
    if (!showBillMenu) return;
    const handleOutside = (e) => {
      if (billMenuRef.current && !billMenuRef.current.contains(e.target)) {
        setShowBillMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showBillMenu]);
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [adjustTarget, setAdjustTarget] = useState(null);

  // Add / Edit Item Form State
  const [newItem, setNewItem] = useState(INITIAL_ITEM_FORM);
  const [inputMode, setInputMode] = useState('purchase'); // 'purchase' | 'base'

  // Adjust Modal Form State
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustMode, setAdjustMode] = useState('wastage');
  const [adjustSource, setAdjustSource] = useState('kitchen_accident');
  const [adjustReason, setAdjustReason] = useState('');

  const userRole = useMemo(() => {
    try {
      return String(JSON.parse(localStorage.getItem('user') || '{}')?.role || 'admin').toLowerCase();
    } catch { return 'admin'; }
  }, []);
  const isSupervisor = ['super_admin', 'admin', 'manager'].includes(userRole);

  const openVendorKhata = onNavigateToVendorKhata || onNavigateToKhata;

  const fetchInventory = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'x-auth-token': token };
      const [invRes, supRes] = await Promise.all([
        axios.get(`${API_URL}/inventory`, { headers }),
        isSupervisor ? axios.get(`${API_URL}/khata/suppliers`, { headers }).catch(() => ({ data: { suppliers: [] } })) : Promise.resolve({ data: { suppliers: [] } })
      ]);
      setItems(invRes.data?.items || []);
      setSummary(invRes.data?.summary || {});
      setSuppliers(supRes.data?.suppliers || []);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [isSupervisor]);

  const fetchMovements = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/inventory/movements`, {
        headers: { 'x-auth-token': token }
      });
      setMovements(res.data?.movements || []);
    } catch {
      toast.error('Failed to load stock movements');
    }
  };

  const fetchInvoices = async () => {
    setInvoicesLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/inventory/invoices`, {
        headers: { 'x-auth-token': token }
      });
      setInvoices(res.data?.invoices || []);
    } catch {
      toast.error('Failed to load purchase bills');
    } finally {
      setInvoicesLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    if (subView === 'movements' && isSupervisor) {
      fetchMovements();
    }
    if (subView === 'invoices' && isSupervisor) {
      fetchInvoices();
    }
  }, [subView, isSupervisor]);

  const expiringItemsCount = useMemo(() => {
    const cutoff = Date.now() + 48 * 60 * 60 * 1000;
    return items.filter(i => i.earliestExpiry && new Date(i.earliestExpiry).getTime() <= cutoff).length;
  }, [items]);

  const filteredItems = useMemo(() => {
    const cutoff48 = Date.now() + 48 * 60 * 60 * 1000;
    const list = items.filter(it => {
      if (activeCategory !== 'All' && it.category !== activeCategory) return false;
      if (statusTab === 'low' && it.stockStatus !== 'low_stock') return false;
      if (statusTab === 'out' && it.stockStatus !== 'out_of_stock') return false;
      if (statusTab === 'attention' && it.stockStatus === 'healthy') return false;
      if (statusTab === 'expiring' && (!it.earliestExpiry || new Date(it.earliestExpiry).getTime() > cutoff48)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${it.itemName} ${it.category} ${it.defaultSupplierId?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'stock_asc') return (a.progressPct || 0) - (b.progressPct || 0);
      if (sortBy === 'value_desc') return (Number(b.inventoryValue) || 0) - (Number(a.inventoryValue) || 0);
      if (sortBy === 'expiry_asc') {
        const ea = a.earliestExpiry ? new Date(a.earliestExpiry).getTime() : Number.MAX_SAFE_INTEGER;
        const eb = b.earliestExpiry ? new Date(b.earliestExpiry).getTime() : Number.MAX_SAFE_INTEGER;
        return ea - eb;
      }
      return String(a.itemName || '').localeCompare(String(b.itemName || ''));
    });
  }, [items, activeCategory, statusTab, searchQuery, sortBy]);

  const urgentItems = useMemo(
    () => items.filter(i => i.stockStatus === 'out_of_stock' || i.stockStatus === 'low_stock'),
    [items]
  );

  const filteredMovements = useMemo(() => {
    return movements.filter(m => {
      if (movementTypeFilter !== 'all' && m.movementType !== movementTypeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${m.inventoryId?.itemName || ''} ${m.movementType} ${m.performedBy || ''} ${m.notes || ''} ${m.orderNumber || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [movements, movementTypeFilter, searchQuery]);

  const filteredInvoices = useMemo(() => {
    if (!searchQuery.trim()) return invoices;
    const q = searchQuery.trim().toLowerCase();
    return invoices.filter(inv => {
      const hay = `${inv.supplierId?.name || ''} ${inv.billNumber || ''} ${inv.paymentMode || ''} ${(inv.items || []).map(i => i.itemName).join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [invoices, searchQuery]);

  // Reset pagination when filters/search change
  useEffect(() => { setStockPage(1); }, [activeCategory, statusTab, searchQuery, sortBy, stockPageSize]);
  useEffect(() => { setInvoicePage(1); }, [searchQuery, invoicePageSize]);
  useEffect(() => { setMovementPage(1); }, [movementTypeFilter, searchQuery, movementPageSize]);

  const paginatedItems = useMemo(() => {
    const start = (stockPage - 1) * stockPageSize;
    return filteredItems.slice(start, start + stockPageSize);
  }, [filteredItems, stockPage, stockPageSize]);

  const paginatedInvoices = useMemo(() => {
    const start = (invoicePage - 1) * invoicePageSize;
    return filteredInvoices.slice(start, start + invoicePageSize);
  }, [filteredInvoices, invoicePage, invoicePageSize]);

  const paginatedMovements = useMemo(() => {
    const start = (movementPage - 1) * movementPageSize;
    return filteredMovements.slice(start, start + movementPageSize);
  }, [filteredMovements, movementPage, movementPageSize]);

  const sendWhatsappReorder = (targetItems) => {
    const list = Array.isArray(targetItems) ? targetItems : [targetItems];
    if (list.length === 0) return;
    const text = `Namaste! Cafe Reorder Request:\n` +
      list.map((i, idx) => `${idx + 1}. ${i.itemName} (Current: ${i.dualUnit?.purchaseLabel || i.currentStock}) — Please send fresh stock.`).join('\n');
    const phone = list.length === 1 && list[0].defaultSupplierId?.phone
      ? String(list[0].defaultSupplierId.phone).replace(/\D/g, '')
      : '';
    const url = phone
      ? `https://wa.me/${phone.length === 10 ? `91${phone}` : phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const openAddItemModal = () => {
    setEditingItemId(null);
    setInputMode('purchase');
    setNewItem({ ...INITIAL_ITEM_FORM });
    setShowAddItem(true);
  };

  const openEditItemModal = (item) => {
    setEditingItemId(item._id);
    setInputMode('purchase');
    setNewItem({
      itemName: item.itemName || '',
      category: item.category || 'Other',
      baseUnit: item.baseUnit || 'pcs',
      purchaseUnit: item.purchaseUnit || 'pcs',
      conversionFactor: String(item.conversionFactor ?? 1),
      currentStock: String(item.currentStock ?? 0),
      threshold: String(item.threshold ?? 0),
      maxCapacity: String(item.maxCapacity ?? 0),
      avgCostPerBaseUnit: String(Math.round((Number(item.avgCostPerBaseUnit) || 0) * 10000) / 10000),
      defaultShelfLifeHours: String(item.defaultShelfLifeHours ?? 0),
      isSemiFinished: Boolean(item.isSemiFinished),
      auto86Enabled: item.auto86Enabled !== false,
      defaultSupplierId: item.defaultSupplierId?._id || item.defaultSupplierId || ''
    });
    setShowAddItem(true);
  };

  const handleToggleAuto86 = async (item) => {
    if (!isSupervisor) return;
    const nextVal = item.auto86Enabled === false;
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_URL}/inventory/${item._id}`, {
        auto86Enabled: nextVal
      }, { headers: { 'x-auth-token': token } });
      toast.success(`Auto-86 ${nextVal ? 'enabled' : 'disabled'} for ${item.itemName}`);
      fetchInventory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update Auto-86');
    }
  };

  const handleUnitChange = (field, val) => {
    setNewItem(prev => {
      const next = { ...prev, [field]: val };
      const key = `${field === 'baseUnit' ? val : prev.baseUnit}:${field === 'purchaseUnit' ? val : prev.purchaseUnit}`;
      if (SUGGESTED_FACTORS[key]) {
        next.conversionFactor = String(SUGGESTED_FACTORS[key]);
      } else if (field === 'baseUnit' && val === 'pcs' && (prev.purchaseUnit === 'Ltr' || prev.purchaseUnit === 'Kg')) {
        next.purchaseUnit = 'pcs';
        next.conversionFactor = '1';
      } else if (field === 'baseUnit' && val === 'ml' && prev.purchaseUnit !== 'Ltr') {
        next.purchaseUnit = 'Ltr';
        next.conversionFactor = '1000';
      } else if (field === 'baseUnit' && val === 'g' && prev.purchaseUnit !== 'Kg') {
        next.purchaseUnit = 'Kg';
        next.conversionFactor = '1000';
      }
      return next;
    });
  };

  const handleCreateItem = async (e) => {
    e.preventDefault();
    if (!newItem.itemName.trim()) return toast.error('Item name is required');
    try {
      const token = localStorage.getItem('token');
      const payload = {
        ...newItem,
        conversionFactor: Number(newItem.conversionFactor) || 1,
        currentStock: Number(newItem.currentStock) || 0,
        threshold: Number(newItem.threshold) || 0,
        maxCapacity: Number(newItem.maxCapacity) || 0,
        avgCostPerBaseUnit: Number(newItem.avgCostPerBaseUnit) || 0,
        defaultShelfLifeHours: Number(newItem.defaultShelfLifeHours) || 0,
        auto86Enabled: Boolean(newItem.auto86Enabled)
      };
      if (editingItemId) {
        await axios.put(`${API_URL}/inventory/${editingItemId}`, payload, {
          headers: { 'x-auth-token': token }
        });
        toast.success(`${newItem.itemName} updated!`);
      } else {
        await axios.post(`${API_URL}/inventory`, payload, {
          headers: { 'x-auth-token': token }
        });
        toast.success(`${newItem.itemName} added to inventory!`);
      }
      setShowAddItem(false);
      setEditingItemId(null);
      setNewItem({ ...INITIAL_ITEM_FORM });
      fetchInventory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save item');
    }
  };

  const handleAdjustSubmit = async (e) => {
    e.preventDefault();
    if (!adjustTarget || !Number(adjustQty)) return;
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/inventory/adjust`, {
        inventoryId: adjustTarget._id,
        quantity: Number(adjustQty),
        mode: adjustMode,
        sourceTag: adjustSource,
        reason: adjustReason || (adjustMode === 'add' ? 'Manual stock add' : 'Manual wastage')
      }, { headers: { 'x-auth-token': token } });
      toast.success('Inventory adjusted!');
      setAdjustTarget(null);
      setAdjustQty('');
      setAdjustReason('');
      fetchInventory();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Adjustment failed');
    }
  };

  const factorNum = Math.max(0.0001, Number(newItem.conversionFactor) || 1);
  const purchaseStockDisplay = Math.round(((Number(newItem.currentStock) || 0) / factorNum) * 1000) / 1000;
  const purchaseThreshDisplay = Math.round(((Number(newItem.threshold) || 0) / factorNum) * 1000) / 1000;
  const purchaseCostDisplay = Math.round(((Number(newItem.avgCostPerBaseUnit) || 0) * factorNum) * 100) / 100;

  return (
    <div className="inv-page">
      {/* Top Bar — Clean Single Row */}
      <div className="inv-topbar">
        <div className="inv-brand">
          <div className="inv-brand-icon"><Package size={18} /></div>
          <h2 className="inv-title">Inventory</h2>
        </div>

        <div className="inv-search-box">
          <Search size={15} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="inv-search-input"
            placeholder="Search item or vendor..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="inv-actions-row">
          {isSupervisor && (
            <div ref={billMenuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="inv-btn inv-btn-primary"
                onClick={() => setShowBillMenu(s => !s)}
              >
                <Receipt size={15} /> Bill <ChevronDown size={14} />
              </button>
              {showBillMenu && (
                <div
                  style={{
                    position: 'absolute',
                    top: 'calc(100% + 6px)',
                    right: 0,
                    width: 220,
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 12,
                    boxShadow: '0 12px 30px rgba(15, 23, 42, 0.14)',
                    padding: 6,
                    zIndex: 1200,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowBillMenu(false);
                      setInwardModal({ open: true, mode: 'ocr', item: null });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      padding: '9px 10px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#f0fdf4',
                      color: '#047857',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <Sparkles size={15} />
                    <div>
                      <div>Scan Bill (AI OCR)</div>
                      <div style={{ fontSize: 11, fontWeight: 500, color: '#059669' }}>Upload photo / PDF</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBillMenu(false);
                      setInwardModal({ open: true, mode: 'manual', item: null });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      width: '100%',
                      padding: '9px 10px',
                      borderRadius: 8,
                      border: 'none',
                      background: '#eff6ff',
                      color: '#1d4ed8',
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    <FileEdit size={15} />
                    <div>
                      <div>Manual Entry</div>
                      <div style={{ fontSize: 11, fontWeight: 500, color: '#2563eb' }}>Type items yourself</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}
          <button type="button" className="inv-btn" onClick={() => setShowBlindAudit(true)} title="Count physical shelf stock and match with app">
            <EyeOff size={15} color="#2563eb" /> Stock Check
          </button>
          {isSupervisor && (
            <button type="button" className="inv-btn" onClick={() => setShowZReport(true)} title="Today's sales, food cost, wastage & shopping list">
              <FileBarChart2 size={15} color="#059669" /> Daily Report
            </button>
          )}
        </div>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="inv-kpi-grid">
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Stock Value</div>
          <div className="inv-kpi-value">
            {isSupervisor ? `₹${Number(summary.totalInventoryValue || 0).toLocaleString('en-IN')}` : `${summary.totalMaterials || 0} Items`}
          </div>
          <div className="inv-kpi-sub">
            <span>{summary.totalMaterials || 0} Items</span>
            {isSupervisor && <span className="inv-pill inv-pill-blue">Live</span>}
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Food Cost (7d)</div>
          <div className="inv-kpi-value">
            {isSupervisor ? `${summary.liveFoodCostPct || 0}%` : 'Hidden'}
          </div>
          <div className="inv-kpi-sub">
            <span style={{ color: (summary.liveFoodCostPct || 0) <= 32 ? '#059669' : '#d97706', fontWeight: 600 }}>
              {(summary.liveFoodCostPct || 0) <= 32 ? 'Good (<32%)' : 'High (>32%)'}
            </span>
          </div>
        </div>

        <div
          className="inv-kpi-card"
          style={{ cursor: 'pointer' }}
          onClick={() => {
            setSubView('master');
            setStatusTab(s => s === 'attention' ? 'all' : 'attention');
          }}
          title="Click to view Low & Out-of-Stock items"
        >
          <div className="inv-kpi-label">Low / Out of Stock</div>
          <div className="inv-kpi-value" style={{ color: (summary.lowStockCount || 0) + (summary.outOfStockCount || 0) > 0 ? '#d97706' : '#059669' }}>
            {(summary.lowStockCount || 0) + (summary.outOfStockCount || 0)} Items
          </div>
          <div className="inv-kpi-sub">
            <span>{summary.outOfStockCount || 0} Out • {summary.lowStockCount || 0} Low</span>
            <span style={{ color: '#2563eb', fontWeight: 700, fontSize: 11 }}>View →</span>
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Vendor Due</div>
          <div className="inv-kpi-value" style={{ color: (summary.vendorKhataDue || 0) > 0 ? '#dc2626' : '#0f172a' }}>
            {isSupervisor ? `₹${Number(summary.vendorKhataDue || 0).toLocaleString('en-IN')}` : 'Restricted'}
          </div>
          <div className="inv-kpi-sub">
            <span>To Pay</span>
            {openVendorKhata && isSupervisor && (
              <button
                type="button"
                onClick={openVendorKhata}
                style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca', borderRadius: 6, padding: '2px 8px', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
              >
                Vendor Khata →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Urgent Attention Banner */}
      {(urgentItems.length > 0 || expiringItemsCount > 0) && (
        <div className="inv-alert-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 13, color: '#92400e', display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertTriangle size={15} color="#d97706" /> Low Stock:
            </span>
            {urgentItems.slice(0, 4).map(ui => (
              <span key={ui._id} className={`inv-pill ${ui.stockStatus === 'out_of_stock' ? 'inv-pill-red' : 'inv-pill-amber'}`}>
                {ui.itemName} ({ui.dualUnit?.purchaseLabel || `${ui.currentStock} ${ui.baseUnit}`})
              </span>
            ))}
            {urgentItems.length > 4 && <span style={{ fontSize: 12, color: '#92400e' }}>+{urgentItems.length - 4} more</span>}
            {expiringItemsCount > 0 && (
              <button
                type="button"
                className="inv-pill inv-pill-red"
                style={{ cursor: 'pointer' }}
                onClick={() => { setSubView('master'); setStatusTab('expiring'); }}
              >
                <Clock size={12} /> {expiringItemsCount} Expiring Soon
              </button>
            )}
          </div>
          {urgentItems.length > 0 && (
            <button type="button" className="inv-btn inv-btn-whatsapp" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => sendWhatsappReorder(urgentItems)}>
              <MessageCircle size={14} /> WhatsApp Reorder
            </button>
          )}
        </div>
      )}

      {/* Sub-module Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'nowrap', gap: 10 }}>
        <div className="inv-tabs">
          <button type="button" className={`inv-tab ${subView === 'master' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('master')}>
            <Package size={14} /> <span>All Stock ({items.length})</span>
          </button>
          <button type="button" className={`inv-tab ${subView === 'batches' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('batches')}>
            <Flame size={14} /> <span>Kitchen Prep</span>
          </button>
          {isSupervisor && (
            <button type="button" className={`inv-tab ${subView === 'invoices' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('invoices')}>
              <Receipt size={14} /> <span>Purchase Bills</span>
            </button>
          )}
          {isSupervisor && (
            <button type="button" className={`inv-tab ${subView === 'movements' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('movements')}>
              <History size={14} /> <span>Stock History</span>
            </button>
          )}
        </div>

        {isSupervisor && subView === 'master' && (
          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
            <button type="button" className="inv-btn inv-btn-primary" onClick={openAddItemModal}>
              <Plus size={15} /> Add Item
            </button>
            <button type="button" className="inv-btn" onClick={fetchInventory}>
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        )}
      </div>

      {/* View 1: Master Stock Table */}
      {subView === 'master' && (
        <div className="inv-card">
          <div className="inv-tabs-bar">
            <div className="inv-tabs">
              <button
                type="button"
                className={`inv-tab ${statusTab === 'all' ? 'inv-tab-active' : ''}`}
                onClick={() => setStatusTab('all')}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                className={`inv-tab ${statusTab === 'low' ? 'inv-tab-active' : ''}`}
                style={statusTab !== 'low' ? { background: '#fffbeb', color: '#b45309', borderColor: '#fde68a' } : {}}
                onClick={() => setStatusTab(s => s === 'low' ? 'all' : 'low')}
              >
                Low Stock ({summary.lowStockCount || 0})
              </button>
              <button
                type="button"
                className={`inv-tab ${statusTab === 'out' ? 'inv-tab-active' : ''}`}
                style={statusTab !== 'out' ? { background: '#fef2f2', color: '#dc2626', borderColor: '#fecaca' } : {}}
                onClick={() => setStatusTab(s => s === 'out' ? 'all' : 'out')}
              >
                Out of Stock ({summary.outOfStockCount || 0})
              </button>
              {expiringItemsCount > 0 && (
                <button
                  type="button"
                  className={`inv-tab ${statusTab === 'expiring' ? 'inv-tab-active' : ''}`}
                  style={statusTab !== 'expiring' ? { background: '#fef2f2', color: '#b91c1c', borderColor: '#fecaca' } : {}}
                  onClick={() => setStatusTab(s => s === 'expiring' ? 'all' : 'expiring')}
                >
                  Expiring ({expiringItemsCount})
                </button>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <select
                className="inv-input"
                style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
                value={activeCategory}
                onChange={e => setActiveCategory(e.target.value)}
                title="Filter by Category"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat === 'All' ? 'Category: All' : cat}</option>
                ))}
              </select>
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <ArrowUpDown size={13} color="#64748b" />
                <select
                  className="inv-input"
                  style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                >
                  <option value="name_asc">Name (A → Z)</option>
                  <option value="stock_asc">Lowest Stock</option>
                  {isSupervisor && <option value="value_desc">Highest Value</option>}
                  <option value="expiry_asc">Expiring Soon</option>
                </select>
              </div>
            </div>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Stock Left</th>
                  <th>Status</th>
                  {isSupervisor && <th>Price</th>}
                  <th>Menu Link</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={isSupervisor ? 6 : 5} style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>Loading live inventory...</td></tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={isSupervisor ? 6 : 5} style={{ padding: 36 }}>
                      <div style={{ maxWidth: 620, margin: '0 auto', textAlign: 'center' }}>
                        <Package size={36} color="#2563eb" style={{ marginBottom: 8 }} />
                        <h4 style={{ margin: '0 0 6px', fontSize: 16, fontWeight: 700 }}>Set Up Your Kitchen Inventory in 3 Easy Steps</h4>
                        <p style={{ margin: '0 0 16px', fontSize: 13, color: '#64748b' }}>
                          Track raw materials in Kg/Ltr while recipes deduct automatically in g/ml on every sale.
                        </p>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, textAlign: 'left', marginBottom: 16 }}>
                          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                            <div style={{ fontWeight: 700, fontSize: 12.5, color: '#2563eb' }}>1. Add Raw Materials</div>
                            <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>Add Milk, Coffee Beans, Packaging, etc.</div>
                          </div>
                          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                            <div style={{ fontWeight: 700, fontSize: 12.5, color: '#2563eb' }}>2. Link in Menu</div>
                            <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>Attach recipe grams/ml inside each Menu Dish.</div>
                          </div>
                          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                            <div style={{ fontWeight: 700, fontSize: 12.5, color: '#2563eb' }}>3. Scan Bills</div>
                            <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>Upload vendor parchi to restock &amp; sync Vendor Khata.</div>
                          </div>
                        </div>
                        {isSupervisor && (
                          <button type="button" className="inv-btn inv-btn-primary" onClick={openAddItemModal}>
                            <Plus size={15} /> Add First Material
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={isSupervisor ? 6 : 5} style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
                      No materials match your search or filter.
                    </td>
                  </tr>
                ) : paginatedItems.map(item => {
                  const barColor = item.stockStatus === 'out_of_stock'
                    ? '#dc2626'
                    : (item.stockStatus === 'low_stock' ? '#f59e0b' : '#10b981');
                  const expTime = item.earliestExpiry ? new Date(item.earliestExpiry).getTime() : null;
                  const isExpired = expTime && expTime < Date.now();
                  const isExpSoon = expTime && !isExpired && expTime - Date.now() <= 48 * 3600000;
                  const costPerPurchase = Math.round((Number(item.avgCostPerBaseUnit) || 0) * (Number(item.conversionFactor) || 1) * 100) / 100;

                  return (
                    <tr key={item._id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                          {item.itemName}
                          {item.isSemiFinished && <span className="inv-pill inv-pill-blue" style={{ marginLeft: 6, fontSize: 10, padding: '2px 7px' }}>Prep</span>}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                          {item.category}{item.defaultSupplierId?.name ? ` • ${item.defaultSupplierId.name}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 800, color: barColor, fontSize: 13.5, whiteSpace: 'nowrap' }}>
                          {item.dualUnit?.purchaseLabel || `${item.currentStock} ${item.baseUnit}`}
                        </div>
                        <div className="inv-progress-track">
                          <div className="inv-progress-fill" style={{ width: `${item.progressPct}%`, background: barColor }} />
                        </div>
                        <div style={{ fontSize: 11, color: '#64748b', marginTop: 3, whiteSpace: 'nowrap' }}>
                          {item.dualUnit?.baseLabel}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                          {item.stockStatus === 'out_of_stock' ? (
                            <span className="inv-pill inv-pill-red" style={{ whiteSpace: 'nowrap' }}>Out of Stock</span>
                          ) : item.stockStatus === 'low_stock' ? (
                            <span className="inv-pill inv-pill-amber" style={{ whiteSpace: 'nowrap' }}>Low Stock</span>
                          ) : (
                            <span className="inv-pill inv-pill-green" style={{ whiteSpace: 'nowrap' }}>In Stock</span>
                          )}
                          {item.earliestExpiry && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                fontSize: 11,
                                fontWeight: 600,
                                whiteSpace: 'nowrap',
                                color: isExpired ? '#dc2626' : isExpSoon ? '#b45309' : '#64748b'
                              }}
                            >
                              <Clock size={11} />
                              {isExpired ? 'Expired ' : 'Exp '}
                              {new Date(item.earliestExpiry).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                            </span>
                          )}
                        </div>
                      </td>
                      {isSupervisor && (
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 700, color: '#0f172a' }}>
                            ₹{costPerPurchase.toLocaleString('en-IN')} / {item.purchaseUnit}
                          </div>
                          <div style={{ fontSize: 11, color: '#64748b' }}>
                            ₹{Number(item.avgCostPerBaseUnit || 0).toFixed(3)} / {item.baseUnit}
                          </div>
                        </td>
                      )}
                      <td style={{ whiteSpace: 'nowrap' }}>
                        <div style={{ color: '#475569', fontWeight: 600, fontSize: 12 }}>
                          {item.menuLinksCount} {item.menuLinksCount === 1 ? 'dish' : 'dishes'}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleAuto86(item)}
                          disabled={!isSupervisor}
                          title="Auto-hide linked dishes on POS & QR menu when stock reaches 0"
                          style={{
                            marginTop: 4,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '2px 8px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                            cursor: isSupervisor ? 'pointer' : 'default',
                            border: item.auto86Enabled !== false ? '1px solid #a7f3d0' : '1px solid #e2e8f0',
                            background: item.auto86Enabled !== false ? '#ecfdf5' : '#f8fafc',
                            color: item.auto86Enabled !== false ? '#047857' : '#64748b'
                          }}
                        >
                          <Power size={10} /> Auto-Hide: {item.auto86Enabled !== false ? 'ON' : 'OFF'}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'nowrap', alignItems: 'center' }}>
                          {isSupervisor && (
                            <button
                              type="button"
                              className="inv-btn inv-btn-primary"
                              style={{ padding: '5px 9px', fontSize: 12 }}
                              onClick={() => setInwardModal({ open: true, mode: 'manual', item })}
                            >
                              + Restock
                            </button>
                          )}
                          <button
                            type="button"
                            className="inv-btn"
                            style={{ padding: '5px 9px', fontSize: 12 }}
                            onClick={() => {
                              setAdjustTarget(item);
                              setAdjustMode('wastage');
                              setAdjustQty('');
                              setAdjustReason('');
                            }}
                          >
                            Waste
                          </button>
                          {isSupervisor && (
                            <button type="button" className="inv-btn" style={{ padding: '5px 9px', fontSize: 12 }} onClick={() => openEditItemModal(item)}>
                              Edit
                            </button>
                          )}
                          {isSupervisor && (
                            <button
                              type="button"
                              className="inv-btn inv-btn-whatsapp"
                              style={{ padding: '5px 8px' }}
                              title="Reorder on WhatsApp"
                              onClick={() => sendWhatsappReorder(item)}
                            >
                              <MessageCircle size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <InvPagination
            totalItems={filteredItems.length}
            currentPage={stockPage}
            pageSize={stockPageSize}
            onPageChange={setStockPage}
            onPageSizeChange={setStockPageSize}
          />
        </div>
      )}

      {/* View 2: Pre-Batches & Prep */}
      {subView === 'batches' && (
        <SubRecipeBatchHub inventoryItems={items} onRefreshInventory={fetchInventory} />
      )}

      {/* View 3: Purchase Bills & Vendor Invoices */}
      {subView === 'invoices' && isSupervisor && (
        <div className="inv-card">
          <div className="inv-tabs-bar">
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Receipt size={16} color="#2563eb" /> Purchase Bills
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                All scanned &amp; added vendor bills
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" className="inv-btn inv-btn-ai" onClick={() => setInwardModal({ open: true, mode: 'ocr', item: null })}>
                <Sparkles size={14} /> Scan New Bill
              </button>
              <button type="button" className="inv-btn" onClick={fetchInvoices}>
                <RefreshCw size={14} /> Refresh
              </button>
            </div>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Date &amp; Bill No.</th>
                  <th>Vendor</th>
                  <th>Items Purchased</th>
                  <th>Payment &amp; Mode</th>
                  <th>Total Bill</th>
                  <th>Bill Photo / Alerts</th>
                </tr>
              </thead>
              <tbody>
                {invoicesLoading ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>Loading purchase bills...</td></tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 34, color: '#64748b' }}>No purchase bills recorded yet. Click "Scan New Bill" or "Add Purchase / Stock".</td></tr>
                ) : paginatedInvoices.map(inv => (
                  <tr key={inv._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>#{inv.billNumber || inv._id.slice(-6)}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        {new Date(inv.invoiceDate || inv.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{inv.supplierId?.name || 'Vendor'}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{inv.supplierId?.phone || ''}</div>
                    </td>
                    <td style={{ fontSize: 12, color: '#334155', maxWidth: 280 }}>
                      {(inv.items || []).map((it, idx) => (
                        <div key={idx}>
                          • {it.itemName}: {it.purchaseQty} {it.purchaseUnit} @ ₹{it.ratePerPurchaseUnit}
                          {it.priceSpikeDetected && <span style={{ color: '#dc2626', fontWeight: 700 }}> (+{it.priceSpikePercent}%)</span>}
                        </div>
                      ))}
                    </td>
                    <td>
                      <span className={`inv-pill ${inv.paymentMode === 'Khata' ? 'inv-pill-red' : 'inv-pill-blue'}`}>
                        {inv.paymentMode}
                      </span>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3 }}>
                        Paid: ₹{Number(inv.paidAmount || 0).toLocaleString('en-IN')}
                      </div>
                    </td>
                    <td style={{ fontWeight: 800, color: '#0f172a' }}>
                      ₹{Number(inv.totalAmount || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                        {inv.hasPriceSpike && (
                          <span className="inv-pill inv-pill-red" style={{ fontSize: 11 }}>
                            <AlertTriangle size={11} /> Rate Spike
                          </span>
                        )}
                        {inv.billImageUrl ? (
                          <a href={inv.billImageUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>
                            View Photo →
                          </a>
                        ) : (
                          <span style={{ fontSize: 11.5, color: '#94a3b8' }}>Manual entry</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <InvPagination
            totalItems={filteredInvoices.length}
            currentPage={invoicePage}
            pageSize={invoicePageSize}
            onPageChange={setInvoicePage}
            onPageSizeChange={setInvoicePageSize}
          />
        </div>
      )}

      {/* View 4: Stock History (Immutable Movements) */}
      {subView === 'movements' && isSupervisor && (
        <div className="inv-card">
          <div className="inv-tabs-bar">
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ArrowDownUp size={16} color="#2563eb" /> Stock History
            </h3>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <select
                className="inv-input"
                style={{ width: 'auto', padding: '6px 10px', fontSize: 12.5 }}
                value={movementTypeFilter}
                onChange={e => setMovementTypeFilter(e.target.value)}
              >
                <option value="all">All Updates</option>
                <option value="INWARD">Stock Added (Bills)</option>
                <option value="ORDER_DEDUCTION">Used in Orders</option>
                <option value="WASTAGE_SPOILED">Wastage / Spoiled</option>
                <option value="SHELF_EXPIRY_WASTE">Expired</option>
                <option value="MANUAL_AUDIT_ADJUST">Stock Check / Manual</option>
              </select>
              <button type="button" className="inv-btn" onClick={fetchMovements}><RefreshCw size={14} /> Refresh</button>
            </div>
          </div>
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Ingredient</th>
                  <th>Type</th>
                  <th>Change</th>
                  <th>Balance After</th>
                  <th>Staff / Note</th>
                </tr>
              </thead>
              <tbody>
                {filteredMovements.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>No stock movements match this filter.</td></tr>
                ) : paginatedMovements.map(m => (
                  <tr key={m._id}>
                    <td style={{ fontSize: 12, color: '#64748b' }}>{new Date(m.createdAt).toLocaleString('en-IN')}</td>
                    <td style={{ fontWeight: 600 }}>{m.inventoryId?.itemName || 'Item'}</td>
                    <td><span className="inv-pill inv-pill-blue">{m.movementType}</span></td>
                    <td style={{ fontWeight: 700, color: m.quantityDelta >= 0 ? '#059669' : '#dc2626' }}>
                      {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta} {m.inventoryId?.baseUnit || ''}
                    </td>
                    <td>{m.balanceAfter} {m.inventoryId?.baseUnit || ''}</td>
                    <td style={{ fontSize: 12, color: '#475569' }}>
                      <strong>{m.performedBy}</strong> — {m.notes || m.orderNumber || ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <InvPagination
            totalItems={filteredMovements.length}
            currentPage={movementPage}
            pageSize={movementPageSize}
            onPageChange={setMovementPage}
            onPageSizeChange={setMovementPageSize}
            pageSizeOptions={[10, 20, 50]}
          />
        </div>
      )}

      {/* Add / Edit Inventory Item Modal */}
      {showAddItem && (
        <div className="inv-modal-backdrop" onClick={() => setShowAddItem(false)}>
          <div className="inv-modal" style={{ maxWidth: 520 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header" style={{ padding: '14px 20px' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                {editingItemId ? 'Edit Item' : 'Add Item'}
              </h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => { setShowAddItem(false); setEditingItemId(null); }}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateItem}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">Item Name *</label>
                    <input className="inv-input" placeholder="e.g. Milk" value={newItem.itemName} onChange={e => setNewItem(p => ({ ...p, itemName: e.target.value }))} />
                  </div>
                  <div>
                    <label className="inv-label">Category</label>
                    <select className="inv-input" value={newItem.category} onChange={e => setNewItem(p => ({ ...p, category: e.target.value }))}>
                      {CATEGORIES.filter(c => c !== 'All').map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">Recipe Unit</label>
                    <select className="inv-input" disabled={Boolean(editingItemId)} value={newItem.baseUnit} onChange={e => handleUnitChange('baseUnit', e.target.value)}>
                      <option value="ml">ml</option>
                      <option value="g">g</option>
                      <option value="pcs">pcs</option>
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">Buy Unit</label>
                    <select className="inv-input" value={newItem.purchaseUnit} onChange={e => handleUnitChange('purchaseUnit', e.target.value)}>
                      {['Ltr', 'Kg', 'Box', 'Tray', 'Crate', 'Packet', 'packs', 'Tin', 'pcs'].map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">1 {newItem.purchaseUnit} = ? {newItem.baseUnit}</label>
                    <input type="number" step="0.01" className="inv-input" value={newItem.conversionFactor} onChange={e => setNewItem(p => ({ ...p, conversionFactor: e.target.value }))} />
                  </div>
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12 }}>
                  {inputMode === 'purchase' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                      <div>
                        <label className="inv-label">
                          {editingItemId ? `Stock (${newItem.purchaseUnit})` : `Opening Stock (${newItem.purchaseUnit})`}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          disabled={Boolean(editingItemId)}
                          className="inv-input"
                          value={purchaseStockDisplay}
                          onChange={e => setNewItem(p => ({ ...p, currentStock: String((Number(e.target.value) || 0) * factorNum) }))}
                        />
                      </div>
                      <div>
                        <label className="inv-label">Low Alert ({newItem.purchaseUnit})</label>
                        <input
                          type="number"
                          step="0.01"
                          className="inv-input"
                          value={purchaseThreshDisplay}
                          onChange={e => setNewItem(p => ({ ...p, threshold: String((Number(e.target.value) || 0) * factorNum) }))}
                        />
                      </div>
                      <div>
                        <label className="inv-label">Price / {newItem.purchaseUnit} (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          className="inv-input"
                          value={purchaseCostDisplay}
                          onChange={e => setNewItem(p => ({ ...p, avgCostPerBaseUnit: String((Number(e.target.value) || 0) / factorNum) }))}
                        />
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                      <div>
                        <label className="inv-label">{editingItemId ? `Stock (${newItem.baseUnit})` : `Opening Stock (${newItem.baseUnit})`}</label>
                        <input type="number" step="0.01" disabled={Boolean(editingItemId)} className="inv-input" value={newItem.currentStock} onChange={e => setNewItem(p => ({ ...p, currentStock: e.target.value }))} />
                      </div>
                      <div>
                        <label className="inv-label">Low Alert ({newItem.baseUnit})</label>
                        <input type="number" step="0.01" className="inv-input" value={newItem.threshold} onChange={e => setNewItem(p => ({ ...p, threshold: e.target.value }))} />
                      </div>
                      <div>
                        <label className="inv-label">Price / {newItem.baseUnit} (₹)</label>
                        <input type="number" step="0.001" className="inv-input" value={newItem.avgCostPerBaseUnit} onChange={e => setNewItem(p => ({ ...p, avgCostPerBaseUnit: e.target.value }))} />
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: '#64748b' }}>
                    <span>
                      = {Number(newItem.currentStock || 0).toLocaleString('en-IN')} {newItem.baseUnit} • ₹{Number(newItem.avgCostPerBaseUnit || 0).toFixed(3)}/{newItem.baseUnit}
                    </span>
                    <button
                      type="button"
                      onClick={() => setInputMode(m => m === 'purchase' ? 'base' : 'purchase')}
                      style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: 600, fontSize: 11.5, cursor: 'pointer', padding: 0 }}
                    >
                      Enter in {inputMode === 'purchase' ? newItem.baseUnit : newItem.purchaseUnit}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">Vendor</label>
                    <select className="inv-input" value={newItem.defaultSupplierId} onChange={e => setNewItem(p => ({ ...p, defaultSupplierId: e.target.value }))}>
                      <option value="">Any Vendor</option>
                      {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">Expiry (Hours, 0 = None)</label>
                    <input type="number" min="0" className="inv-input" value={newItem.defaultShelfLifeHours} onChange={e => setNewItem(p => ({ ...p, defaultShelfLifeHours: e.target.value }))} />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                    <input type="checkbox" checked={newItem.auto86Enabled} onChange={e => setNewItem(p => ({ ...p, auto86Enabled: e.target.checked }))} />
                    <span>Auto-hide menu dishes when stock is 0</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
                    <input type="checkbox" checked={newItem.isSemiFinished} onChange={e => setNewItem(p => ({ ...p, isSemiFinished: e.target.checked }))} />
                    <span>Kitchen Prep item (e.g. Dough, Sauce)</span>
                  </label>
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => { setShowAddItem(false); setEditingItemId(null); }}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary"><CheckCircle2 size={15} /> {editingItemId ? 'Save' : 'Add Item'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Adjust / Wastage Modal with Live Balance Preview */}
      {adjustTarget && (
        <div className="inv-modal-backdrop" onClick={() => setAdjustTarget(null)}>
          <div className="inv-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Adjust Stock: {adjustTarget.itemName}</h3>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                  Current: {adjustTarget.dualUnit?.purchaseLabel} ({adjustTarget.dualUnit?.baseLabel})
                </p>
              </div>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setAdjustTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAdjustSubmit}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className={`inv-tab ${adjustMode === 'wastage' ? 'inv-tab-active' : ''}`} onClick={() => setAdjustMode('wastage')}>Log Wastage / Spoilage (−)</button>
                  {isSupervisor && (
                    <button type="button" className={`inv-tab ${adjustMode === 'add' ? 'inv-tab-active' : ''}`} onClick={() => setAdjustMode('add')}>Add Stock (+)</button>
                  )}
                </div>
                {adjustMode === 'wastage' && (
                  <div>
                    <label className="inv-label">Wastage Reason Type</label>
                    <select className="inv-input" value={adjustSource} onChange={e => setAdjustSource(e.target.value)}>
                      <option value="kitchen_accident">Kitchen Accident (Burnt / Spilled)</option>
                      <option value="shelf_expiry">Shelf Expiry</option>
                      <option value="prep_leftover">Prep Leftover</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="inv-label">Quantity in {adjustTarget.baseUnit} *</label>
                  <input type="number" step="0.01" min="0.01" className="inv-input" placeholder={`e.g. 500 ${adjustTarget.baseUnit}`} value={adjustQty} onChange={e => setAdjustQty(e.target.value)} required />
                  {Number(adjustQty) > 0 && (
                    <div style={{ marginTop: 6, fontSize: 12, color: '#475569', background: '#f8fafc', padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                      {(() => {
                        const cur = Number(adjustTarget.currentStock) || 0;
                        const delta = Number(adjustQty) || 0;
                        const next = adjustMode === 'add' ? cur + delta : Math.max(0, cur - delta);
                        const cf = Number(adjustTarget.conversionFactor) || 1;
                        return (
                          <>
                            New Stock After Adjustment: <strong>{next.toLocaleString('en-IN')} {adjustTarget.baseUnit}</strong> ({(next / cf).toFixed(2)} {adjustTarget.purchaseUnit})
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
                <div>
                  <label className="inv-label">Operational Reason *</label>
                  <input type="text" className="inv-input" placeholder="e.g. Milk curdled during evening rush" value={adjustReason} onChange={e => setAdjustReason(e.target.value)} required />
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => setAdjustTarget(null)}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary">Confirm Adjustment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modals */}
      <SmartInwardModal
        isOpen={inwardModal.open}
        initialMode={inwardModal.mode}
        inventoryItems={items}
        suppliers={suppliers}
        preselectedInventory={inwardModal.item}
        onClose={() => setInwardModal({ open: false, mode: 'ocr', item: null })}
        onSuccess={() => {
          fetchInventory();
          if (subView === 'invoices') fetchInvoices();
        }}
      />

      <BlindAuditModal
        isOpen={showBlindAudit}
        onClose={() => setShowBlindAudit(false)}
        onCompleted={fetchInventory}
      />

      <DayEndZReportModal
        isOpen={showZReport}
        onClose={() => setShowZReport(false)}
      />
    </div>
  );
}
