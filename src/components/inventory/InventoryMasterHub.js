import React, { useState, useEffect, useMemo, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import {
  Package, Search, Sparkles, Plus, AlertTriangle, MessageCircle, EyeOff,
  FileBarChart2, History, Flame, RefreshCw, X, CheckCircle2, ArrowDownUp
} from 'lucide-react';
import { API_URL } from '../../config/api';
import SmartInwardModal from './SmartInwardModal';
import BlindAuditModal from './BlindAuditModal';
import SubRecipeBatchHub from './SubRecipeBatchHub';
import DayEndZReportModal from './DayEndZReportModal';
import './InventorySuite.css';

const CATEGORIES = ['All', 'Dairy', 'Coffee & Beverages', 'Bakery', 'Packaging', 'Grocery & Sauces', 'Produce', 'Semi-Finished', 'Other'];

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
  defaultSupplierId: ''
};

/**
 * Screen 1: Dineviq Master Inventory & Recipe Suite Hub.
 * Strictly Light Theme SaaS layout matching Figma blueprint.
 */
export default function InventoryMasterHub({ onNavigateToKhata }) {
  const [subView, setSubView] = useState('master'); // 'master' | 'batches' | 'movements'
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({});
  const [suppliers, setSuppliers] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeCategory, setActiveCategory] = useState('All');
  const [statusTab, setStatusTab] = useState('all'); // 'all' | 'low' | 'out'
  const [searchQuery, setSearchQuery] = useState('');
  const [globalAuto86, setGlobalAuto86] = useState(true);

  // Modals
  const [inwardModal, setInwardModal] = useState({ open: false, mode: 'ocr', item: null });
  const [showBlindAudit, setShowBlindAudit] = useState(false);
  const [showZReport, setShowZReport] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [adjustTarget, setAdjustTarget] = useState(null);

  // Add / Edit Item Form State
  const [newItem, setNewItem] = useState(INITIAL_ITEM_FORM);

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

  useEffect(() => {
    fetchInventory();
  }, [fetchInventory]);

  useEffect(() => {
    if (subView === 'movements' && isSupervisor) {
      fetchMovements();
    }
  }, [subView, isSupervisor]);

  const filteredItems = useMemo(() => {
    return items.filter(it => {
      if (activeCategory !== 'All' && it.category !== activeCategory) return false;
      if (statusTab === 'low' && it.stockStatus !== 'low_stock') return false;
      if (statusTab === 'out' && it.stockStatus !== 'out_of_stock') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${it.itemName} ${it.category} ${it.defaultSupplierId?.name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeCategory, statusTab, searchQuery]);

  const urgentItems = useMemo(
    () => items.filter(i => i.stockStatus === 'out_of_stock' || i.stockStatus === 'low_stock'),
    [items]
  );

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
    setNewItem({ ...INITIAL_ITEM_FORM });
    setShowAddItem(true);
  };

  const openEditItemModal = (item) => {
    setEditingItemId(item._id);
    setNewItem({
      itemName: item.itemName || '',
      category: item.category || 'Other',
      baseUnit: item.baseUnit || 'pcs',
      purchaseUnit: item.purchaseUnit || 'pcs',
      conversionFactor: String(item.conversionFactor ?? 1),
      currentStock: String(item.currentStock ?? 0),
      threshold: String(item.threshold ?? 0),
      maxCapacity: String(item.maxCapacity ?? 0),
      avgCostPerBaseUnit: String(Math.round((Number(item.avgCostPerBaseUnit) || 0) * 1000) / 1000),
      defaultShelfLifeHours: String(item.defaultShelfLifeHours ?? 0),
      isSemiFinished: Boolean(item.isSemiFinished),
      defaultSupplierId: item.defaultSupplierId?._id || item.defaultSupplierId || ''
    });
    setShowAddItem(true);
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
        defaultShelfLifeHours: Number(newItem.defaultShelfLifeHours) || 0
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

  return (
    <div className="inv-page">
      {/* Top Bar */}
      <div className="inv-topbar">
        <div className="inv-brand">
          <div className="inv-brand-icon"><Package size={19} /></div>
          <div>
            <h2 className="inv-title">Inventory & Recipe Suite</h2>
            <p className="inv-subtitle">Real-time dual-unit stock, FIFO expiry & Smart BOM engine</p>
          </div>
        </div>

        <div className="inv-search-box">
          <Search size={15} color="#64748b" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="inv-search-input"
            placeholder="Search raw materials, suppliers, categories..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="inv-actions-row">
          {isSupervisor && (
            <>
              <button type="button" className="inv-btn inv-btn-ai" onClick={() => setInwardModal({ open: true, mode: 'ocr', item: null })}>
                <Sparkles size={15} /> Scan Vendor Bill (AI OCR)
              </button>
              <button type="button" className="inv-btn inv-btn-primary" onClick={() => setInwardModal({ open: true, mode: 'manual', item: null })}>
                <Plus size={15} /> Manual Purchase Inward
              </button>
            </>
          )}
          <button type="button" className="inv-btn" onClick={() => setShowBlindAudit(true)}>
            <EyeOff size={15} color="#2563eb" /> Blind Audit
          </button>
          {isSupervisor && (
            <button type="button" className="inv-btn" onClick={() => setShowZReport(true)}>
              <FileBarChart2 size={15} color="#059669" /> Z-Report
            </button>
          )}
        </div>
      </div>

      {/* Top 4 KPI Cards (Financial cards shown to Admin/Manager only) */}
      <div className="inv-kpi-grid">
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Total Inventory Value</div>
          <div className="inv-kpi-value">
            {isSupervisor ? `₹${Number(summary.totalInventoryValue || 0).toLocaleString('en-IN')}` : `${summary.totalMaterials || 0} Items`}
          </div>
          <div className="inv-kpi-sub">
            <span>{summary.totalMaterials || 0} Materials Tracked</span>
            {isSupervisor && <span className="inv-pill inv-pill-blue">Live Valuation</span>}
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Live Food Cost (7d)</div>
          <div className="inv-kpi-value">
            {isSupervisor ? `${summary.liveFoodCostPct || 0}%` : 'Hidden'}
          </div>
          <div className="inv-kpi-sub">
            <span style={{ color: (summary.liveFoodCostPct || 0) <= 32 ? '#059669' : '#d97706', fontWeight: 600 }}>
              {(summary.liveFoodCostPct || 0) <= 32 ? 'Optimal (<32%)' : 'High Cost Alert'}
            </span>
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Low & Out-of-Stock</div>
          <div className="inv-kpi-value" style={{ color: (summary.lowStockCount || 0) + (summary.outOfStockCount || 0) > 0 ? '#d97706' : '#059669' }}>
            {(summary.lowStockCount || 0) + (summary.outOfStockCount || 0)} Items
          </div>
          <div className="inv-kpi-sub">
            <span>{summary.outOfStockCount || 0} Out of Stock • {summary.lowStockCount || 0} Low</span>
          </div>
        </div>

        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Vendor Khata Due</div>
          <div className="inv-kpi-value" style={{ color: (summary.vendorKhataDue || 0) > 0 ? '#dc2626' : '#0f172a' }}>
            {isSupervisor ? `₹${Number(summary.vendorKhataDue || 0).toLocaleString('en-IN')}` : 'Restricted'}
          </div>
          <div className="inv-kpi-sub">
            <span>Supplier Udhari</span>
            {onNavigateToKhata && isSupervisor && (
              <button
                type="button"
                onClick={onNavigateToKhata}
                style={{ background: '#eff6ff', color: '#2563eb', border: '1px solid #bfdbfe', borderRadius: 6, padding: '2px 8px', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
              >
                Khata Ledger →
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Urgent Attention Banner */}
      {urgentItems.length > 0 && (
        <div className="inv-alert-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 13, color: '#92400e', display: 'flex', alignItems: 'center', gap: 5 }}>
              <AlertTriangle size={15} color="#d97706" /> Urgent Attention:
            </span>
            {urgentItems.slice(0, 4).map(ui => (
              <span key={ui._id} className={`inv-pill ${ui.stockStatus === 'out_of_stock' ? 'inv-pill-red' : 'inv-pill-amber'}`}>
                {ui.itemName} ({ui.dualUnit?.purchaseLabel || `${ui.currentStock} ${ui.baseUnit}`})
              </span>
            ))}
            {urgentItems.length > 4 && <span style={{ fontSize: 12, color: '#92400e' }}>+{urgentItems.length - 4} more</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600, color: '#334155', cursor: 'pointer' }}>
              Auto 86-ing:
              <input type="checkbox" checked={globalAuto86} onChange={e => setGlobalAuto86(e.target.checked)} />
              <span>{globalAuto86 ? 'ON' : 'OFF'}</span>
            </label>
            <button type="button" className="inv-btn inv-btn-whatsapp" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => sendWhatsappReorder(urgentItems)}>
              <MessageCircle size={14} /> Reorder via WhatsApp
            </button>
          </div>
        </div>
      )}

      {/* Sub-module Switcher */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div className="inv-tabs">
          <button type="button" className={`inv-tab ${subView === 'master' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('master')}>
            <Package size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Master Stock ({items.length})
          </button>
          <button type="button" className={`inv-tab ${subView === 'batches' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('batches')}>
            <Flame size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Pre-Batches & Night Reconcile
          </button>
          {isSupervisor && (
            <button type="button" className={`inv-tab ${subView === 'movements' ? 'inv-tab-active' : ''}`} onClick={() => setSubView('movements')}>
              <History size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Immutable Stock Ledger
            </button>
          )}
        </div>

        {isSupervisor && subView === 'master' && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="inv-btn" onClick={openAddItemModal}>
              <Plus size={15} /> Add Raw / Prep Item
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
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`inv-tab ${activeCategory === cat ? 'inv-tab-active' : ''}`}
                  onClick={() => { setActiveCategory(cat); setStatusTab('all'); }}
                >
                  {cat}
                </button>
              ))}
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
            </div>
            <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Dual-Unit Conversion Engine Active</span>
          </div>

          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Ingredient / Material</th>
                  <th>Live Stock & Dual Units</th>
                  <th>Status Tag</th>
                  {isSupervisor && <th>Unit Cost</th>}
                  <th>Menu Links</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={isSupervisor ? 6 : 5} style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>Loading live inventory...</td></tr>
                ) : filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={isSupervisor ? 6 : 5} style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>
                      No inventory items match your filter. Click <strong>"+ Add Raw / Prep Item"</strong> to start!
                    </td>
                  </tr>
                ) : filteredItems.map(item => {
                  const barColor = item.stockStatus === 'out_of_stock'
                    ? '#dc2626'
                    : (item.stockStatus === 'low_stock' ? '#f59e0b' : '#10b981');
                  return (
                    <tr key={item._id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>
                          {item.itemName}
                          {item.isSemiFinished && <span className="inv-pill inv-pill-blue" style={{ marginLeft: 6, fontSize: 10.5 }}>Pre-Batch</span>}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                          {item.category}
                          {item.defaultSupplierId?.name ? ` • ${item.defaultSupplierId.name}` : ''}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                          <div>
                            <div style={{ fontWeight: 700, color: barColor }}>{item.dualUnit?.baseLabel}</div>
                            <div className="inv-progress-track">
                              <div className="inv-progress-fill" style={{ width: `${item.progressPct}%`, background: barColor }} />
                            </div>
                          </div>
                          <div style={{ fontSize: 11.5, color: '#64748b' }}>
                            <div>{item.dualUnit?.purchaseLabel}</div>
                            <div>1 {item.purchaseUnit} = {item.conversionFactor} {item.baseUnit}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {item.stockStatus === 'out_of_stock' ? (
                          <span className="inv-pill inv-pill-red">Out of Stock{item.auto86Enabled ? ' - Auto 86' : ''}</span>
                        ) : item.stockStatus === 'low_stock' ? (
                          <span className="inv-pill inv-pill-amber">Low Stock</span>
                        ) : (
                          <span className="inv-pill inv-pill-green">Healthy</span>
                        )}
                      </td>
                      {isSupervisor && (
                        <td style={{ fontWeight: 600 }}>
                          ₹{Number(item.avgCostPerBaseUnit || 0).toFixed(3)} / {item.baseUnit}
                        </td>
                      )}
                      <td style={{ color: '#475569', fontWeight: 600 }}>{item.menuLinksCount} dish(es)</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => setAdjustTarget(item)}>
                            Adjust
                          </button>
                          {isSupervisor && (
                            <button type="button" className="inv-btn" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => openEditItemModal(item)}>
                              Edit
                            </button>
                          )}
                          {isSupervisor && (
                            <button
                              type="button"
                              className="inv-btn inv-btn-whatsapp"
                              style={{ padding: '5px 10px', fontSize: 12 }}
                              onClick={() => sendWhatsappReorder(item)}
                            >
                              Reorder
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
        </div>
      )}

      {/* View 2: Pre-Batches & Night Reconcile */}
      {subView === 'batches' && (
        <SubRecipeBatchHub inventoryItems={items} onRefreshInventory={fetchInventory} />
      )}

      {/* View 3: Immutable Stock Movements */}
      {subView === 'movements' && isSupervisor && (
        <div className="inv-card">
          <div className="inv-tabs-bar">
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <ArrowDownUp size={16} color="#2563eb" /> Immutable Stock Movement Trail
            </h3>
            <button type="button" className="inv-btn" onClick={fetchMovements}><RefreshCw size={14} /> Refresh</button>
          </div>
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Ingredient</th>
                  <th>Type</th>
                  <th>Delta</th>
                  <th>Balance After</th>
                  <th>Staff / Note</th>
                </tr>
              </thead>
              <tbody>
                {movements.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>No stock movements logged yet.</td></tr>
                ) : movements.map(m => (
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
        </div>
      )}

      {/* Add Inventory Item Modal */}
      {showAddItem && (
        <div className="inv-modal-backdrop" onClick={() => setShowAddItem(false)}>
          <div className="inv-modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{editingItemId ? 'Edit Inventory Item' : 'Add Raw Material / Semi-Finished Item'}</h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => { setShowAddItem(false); setEditingItemId(null); }}><X size={16} /></button>
            </div>
            <form onSubmit={handleCreateItem}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">Item Name *</label>
                    <input className="inv-input" placeholder="e.g. Amul Full Cream Milk" value={newItem.itemName} onChange={e => setNewItem(p => ({ ...p, itemName: e.target.value }))} />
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
                    <label className="inv-label">Base Unit (Recipe)</label>
                    <select className="inv-input" disabled={Boolean(editingItemId)} value={newItem.baseUnit} onChange={e => setNewItem(p => ({ ...p, baseUnit: e.target.value }))}>
                      <option value="ml">ml</option>
                      <option value="g">g</option>
                      <option value="pcs">pcs</option>
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">Purchase Unit</label>
                    <select className="inv-input" value={newItem.purchaseUnit} onChange={e => setNewItem(p => ({ ...p, purchaseUnit: e.target.value }))}>
                      {['Ltr', 'Kg', 'Box', 'Tray', 'Crate', 'Packet', 'packs', 'Tin', 'pcs'].map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">1 Purchase Unit = ? Base</label>
                    <input type="number" step="0.01" className="inv-input" value={newItem.conversionFactor} onChange={e => setNewItem(p => ({ ...p, conversionFactor: e.target.value }))} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">{editingItemId ? 'Current Stock (Read-only — use Adjust)' : `Opening Stock (${newItem.baseUnit})`}</label>
                    <input type="number" step="0.01" disabled={Boolean(editingItemId)} className="inv-input" value={newItem.currentStock} onChange={e => setNewItem(p => ({ ...p, currentStock: e.target.value }))} />
                  </div>
                  <div>
                    <label className="inv-label">Low Alert Threshold ({newItem.baseUnit})</label>
                    <input type="number" step="0.01" className="inv-input" value={newItem.threshold} onChange={e => setNewItem(p => ({ ...p, threshold: e.target.value }))} />
                  </div>
                  <div>
                    <label className="inv-label">Cost / {newItem.baseUnit} (₹)</label>
                    <input type="number" step="0.001" className="inv-input" value={newItem.avgCostPerBaseUnit} onChange={e => setNewItem(p => ({ ...p, avgCostPerBaseUnit: e.target.value }))} />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label className="inv-label">Default Supplier (Optional)</label>
                    <select className="inv-input" value={newItem.defaultSupplierId} onChange={e => setNewItem(p => ({ ...p, defaultSupplierId: e.target.value }))}>
                      <option value="">Any Supplier</option>
                      {suppliers.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="inv-label">Default Shelf Life (Hours, 0 = none)</label>
                    <input type="number" min="0" className="inv-input" value={newItem.defaultShelfLifeHours} onChange={e => setNewItem(p => ({ ...p, defaultShelfLifeHours: e.target.value }))} />
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                  <input type="checkbox" checked={newItem.isSemiFinished} onChange={e => setNewItem(p => ({ ...p, isSemiFinished: e.target.checked }))} />
                  Mark as Pre-Batch / Semi-Finished item (e.g. Pizza Dough Base, House Sauce)
                </label>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => { setShowAddItem(false); setEditingItemId(null); }}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-primary"><CheckCircle2 size={15} /> {editingItemId ? 'Save Changes' : 'Create Item'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Adjust / Wastage Modal */}
      {adjustTarget && (
        <div className="inv-modal-backdrop" onClick={() => setAdjustTarget(null)}>
          <div className="inv-modal" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Adjust Stock: {adjustTarget.itemName}</h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setAdjustTarget(null)}><X size={16} /></button>
            </div>
            <form onSubmit={handleAdjustSubmit}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="button" className={`inv-tab ${adjustMode === 'wastage' ? 'inv-tab-active' : ''}`} onClick={() => setAdjustMode('wastage')}>Log Wastage / Spoilage (-)</button>
                  {isSupervisor && (
                    <button type="button" className={`inv-tab ${adjustMode === 'add' ? 'inv-tab-active' : ''}`} onClick={() => setAdjustMode('add')}>Add Stock (+)</button>
                  )}
                </div>
                {adjustMode === 'wastage' && (
                  <div>
                    <label className="inv-label">Wastage Type</label>
                    <select className="inv-input" value={adjustSource} onChange={e => setAdjustSource(e.target.value)}>
                      <option value="kitchen_accident">Kitchen Accident (Burnt / Spilled)</option>
                      <option value="shelf_expiry">Shelf Expiry</option>
                      <option value="prep_leftover">Prep Leftover</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="inv-label">Quantity ({adjustTarget.baseUnit})</label>
                  <input type="number" step="0.01" min="0.01" className="inv-input" value={adjustQty} onChange={e => setAdjustQty(e.target.value)} required />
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
        onSuccess={fetchInventory}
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
