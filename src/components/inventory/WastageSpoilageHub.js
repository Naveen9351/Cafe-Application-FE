import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { Trash2, Sparkles, Download, Plus, X, AlertTriangle } from 'lucide-react';
import { API_URL } from '../../config/api';
import './InventorySuite.css';

const SOURCE_LABELS = {
  cancelled_order: { label: 'Cancelled Order', cls: 'inv-pill-blue' },
  prep_leftover: { label: 'Day-End Batch Leftover', cls: 'inv-pill-amber' },
  kitchen_accident: { label: 'Kitchen Cooking Error', cls: 'inv-pill-red' },
  shelf_expiry: { label: 'Expired Raw Material', cls: 'inv-pill-red' }
};

/**
 * Screen 5: Dedicated Kitchen Wastage & Food Loss Hub.
 */
export default function WastageSpoilageHub() {
  const [period, setPeriod] = useState('this_week');
  const [sourceTag, setSourceTag] = useState('all');
  const [search, setSearch] = useState('');
  const [data, setData] = useState(null);
  const [inventoryItems, setInventoryItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ inventoryId: '', quantity: '', sourceTag: 'kitchen_accident', reason: '' });

  const loadWastage = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'x-auth-token': token };
      const [wRes, iRes] = await Promise.all([
        axios.get(`${API_URL}/wastage?period=${period}&sourceTag=${sourceTag}&search=${encodeURIComponent(search)}`, { headers }),
        axios.get(`${API_URL}/inventory`, { headers })
      ]);
      setData(wRes.data);
      const list = iRes.data?.items || [];
      setInventoryItems(list);
      if (list.length > 0 && !form.inventoryId) {
        setForm(f => ({ ...f, inventoryId: list[0]._id }));
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load wastage hub');
    } finally {
      setLoading(false);
    }
  }, [period, sourceTag, search]);

  useEffect(() => {
    loadWastage();
  }, [loadWastage]);

  const handleRecordIncident = async (e) => {
    e.preventDefault();
    if (!form.inventoryId || !Number(form.quantity) || !form.reason.trim()) {
      toast.error('Please fill item, quantity, and operational reason');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/wastage`, {
        inventoryId: form.inventoryId,
        quantity: Number(form.quantity),
        sourceTag: form.sourceTag,
        reason: form.reason.trim()
      }, { headers: { 'x-auth-token': token } });
      toast.success('Wastage incident logged & stock deducted!');
      setShowAdd(false);
      setForm(f => ({ ...f, quantity: '', reason: '' }));
      loadWastage();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to log wastage');
    }
  };

  const handleExportCsv = () => {
    const rows = data?.records || [];
    if (rows.length === 0) return toast('No records to export');
    const csv = [
      'Date,Staff,Item,Source,Qty,Unit,CostLost,Reason',
      ...rows.map(r => [
        new Date(r.createdAt).toLocaleString('en-IN').replace(/,/g, ''),
        `"${r.loggedBy || 'Staff'}"`,
        `"${r.inventoryId?.itemName || ''}"`,
        r.sourceTag,
        r.quantity,
        r.unit,
        r.costLost,
        `"${(r.reason || '').replace(/"/g, '""')}"`
      ].join(','))
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dineviq-wastage-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = data?.kpis || {};
  const bySource = kpis.bySource || {};

  return (
    <div className="inv-page">
      <div className="inv-topbar">
        <div className="inv-brand">
          <div className="inv-brand-icon" style={{ background: '#dc2626' }}><Trash2 size={18} /></div>
          <div>
            <h2 className="inv-title">Kitchen Wastage & Food Loss Hub</h2>
            <p className="inv-subtitle">Track cancelled losses, prep leftovers, accidents & AI cost-saving alerts</p>
          </div>
        </div>

        <div className="inv-search-box">
          <input
            type="text"
            className="inv-search-input"
            style={{ paddingLeft: 14 }}
            placeholder="Search items, order IDs, chefs, notes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="inv-actions-row">
          <button type="button" className="inv-btn" onClick={handleExportCsv}>
            <Download size={15} /> Export Audit CSV
          </button>
          <button type="button" className="inv-btn inv-btn-primary" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Record Wastage Incident
          </button>
        </div>
      </div>

      {/* Period Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div className="inv-tabs">
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'this_week', label: 'This Week' },
            { id: 'this_month', label: 'This Month' }
          ].map(p => (
            <button key={p.id} type="button" className={`inv-tab ${period === p.id ? 'inv-tab-active' : ''}`} onClick={() => setPeriod(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12.5, color: '#475569', fontWeight: 600 }}>
          Total Purchases in Period: <strong>₹{Number(kpis.totalPurchases || 0).toLocaleString('en-IN')}</strong>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="inv-kpi-grid-6">
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Total Wastage Loss</div>
          <div className="inv-kpi-value" style={{ color: '#dc2626' }}>₹{Number(kpis.totalWastageLoss || 0).toLocaleString('en-IN')}</div>
          <div className="inv-kpi-sub"><span>{kpis.totalIncidents || 0} Incidents</span></div>
        </div>
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Wastage %</div>
          <div className="inv-kpi-value">{kpis.wastagePct || 0}%</div>
          <div className="inv-kpi-sub"><span>Target &lt;{kpis.targetPct || 2}%</span></div>
        </div>
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Cancelled Orders</div>
          <div className="inv-kpi-value">₹{Number(bySource.cancelled_order?.cost || 0).toLocaleString('en-IN')}</div>
          <div className="inv-kpi-sub"><span>{bySource.cancelled_order?.count || 0} Post-Prep</span></div>
        </div>
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Prep Leftovers</div>
          <div className="inv-kpi-value">₹{Number(bySource.prep_leftover?.cost || 0).toLocaleString('en-IN')}</div>
          <div className="inv-kpi-sub"><span>{bySource.prep_leftover?.count || 0} Closing</span></div>
        </div>
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Kitchen Accidents</div>
          <div className="inv-kpi-value">₹{Number(bySource.kitchen_accident?.cost || 0).toLocaleString('en-IN')}</div>
          <div className="inv-kpi-sub"><span>{bySource.kitchen_accident?.count || 0} Burnt/Spill</span></div>
        </div>
        <div className="inv-kpi-card">
          <div className="inv-kpi-label">Shelf Expiry</div>
          <div className="inv-kpi-value">₹{Number(bySource.shelf_expiry?.cost || 0).toLocaleString('en-IN')}</div>
          <div className="inv-kpi-sub"><span>{bySource.shelf_expiry?.count || 0} Perishables</span></div>
        </div>
      </div>

      {/* Top 3 Waste Drivers + AI Wastage Radar */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 16, marginBottom: 16 }}>
        <div className="inv-card" style={{ padding: 18 }}>
          <h4 style={{ margin: '0 0 12px', fontSize: 14, fontWeight: 700 }}>Top 3 Financial Waste Drivers</h4>
          {(data?.topDrivers || []).length === 0 ? (
            <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>No wastage losses recorded in this period.</p>
          ) : data.topDrivers.map((d, idx) => (
            <div key={idx} style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
                <span>{idx + 1}. {d.itemName}</span>
                <span style={{ color: '#dc2626' }}>₹{d.totalCost.toLocaleString('en-IN')} ({d.sharePct}%)</span>
              </div>
              <div className="inv-progress-track" style={{ width: '100%' }}>
                <div className="inv-progress-fill" style={{ width: `${d.sharePct}%`, background: idx === 0 ? '#dc2626' : (idx === 1 ? '#f59e0b' : '#3b82f6') }} />
              </div>
            </div>
          ))}
        </div>

        <div className="inv-card" style={{ padding: 18, background: '#f0fdf4', borderColor: '#bbf7d0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Sparkles size={17} color="#059669" />
            <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#065f46' }}>AI WASTAGE RADAR • ACTIONABLE INSIGHTS</h4>
          </div>
          {(data?.radarRecommendations || []).length === 0 ? (
            <div style={{ fontSize: 13, color: '#047857' }}>
              Your kitchen wastage is within healthy thresholds. Keep logging incidents to unlock AI batch sizing recommendations!
            </div>
          ) : data.radarRecommendations.map((rec, i) => (
            <div key={i} style={{ background: '#ffffff', border: '1px solid #d1fae5', borderRadius: 10, padding: 12, marginBottom: 8 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{rec.title}</div>
              <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>{rec.detail}</div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#059669', marginTop: 6 }}>
                Est. Savings: ₹{rec.estimatedWeeklySavings.toLocaleString('en-IN')}/week
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Table */}
      <div className="inv-card">
        <div className="inv-tabs-bar">
          <div className="inv-tabs">
            {[
              { id: 'all', label: 'All Records' },
              { id: 'cancelled_order', label: 'Cancelled Order Losses' },
              { id: 'prep_leftover', label: 'Prep Batch Leftovers' },
              { id: 'kitchen_accident', label: 'Kitchen Prep Spoilage' },
              { id: 'shelf_expiry', label: 'Expired Raw Materials' }
            ].map(tab => (
              <button key={tab.id} type="button" className={`inv-tab ${sourceTag === tab.id ? 'inv-tab-active' : ''}`} onClick={() => setSourceTag(tab.id)}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="inv-table-wrap">
          <table className="inv-table">
            <thead>
              <tr>
                <th>Date & Staff</th>
                <th>Item & Category</th>
                <th>Source Tag</th>
                <th>Qty Wasted</th>
                <th>Operational Reason / Note</th>
                <th>Financial Loss</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: '#64748b' }}>Loading wastage records...</td></tr>
              ) : (data?.records || []).length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>No wastage incidents in this filter.</td></tr>
              ) : data.records.map(rec => {
                const badge = SOURCE_LABELS[rec.sourceTag] || { label: rec.sourceTag, cls: 'inv-pill-blue' };
                return (
                  <tr key={rec._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{new Date(rec.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{rec.loggedBy || 'Staff'}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{rec.inventoryId?.itemName || 'Ingredient'}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{rec.inventoryId?.isSemiFinished ? 'Semi-Finished Pre-Batch' : 'Raw Ingredient'}</div>
                    </td>
                    <td><span className={`inv-pill ${badge.cls}`}>{badge.label}</span></td>
                    <td style={{ fontWeight: 600 }}>{rec.quantity} {rec.unit}</td>
                    <td style={{ fontSize: 12.5, color: '#475569', maxWidth: 280 }}>{rec.reason}</td>
                    <td style={{ fontWeight: 800, color: '#dc2626' }}>₹{Number(rec.costLost || 0).toLocaleString('en-IN')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Wastage Incident Modal */}
      {showAdd && (
        <div className="inv-modal-backdrop" onClick={() => setShowAdd(false)}>
          <div className="inv-modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="inv-modal-header">
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertTriangle size={17} color="#dc2626" /> Record Wastage Incident
              </h3>
              <button type="button" className="inv-btn" style={{ padding: 6 }} onClick={() => setShowAdd(false)}><X size={16} /></button>
            </div>
            <form onSubmit={handleRecordIncident}>
              <div className="inv-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <label className="inv-label">Ingredient / Pre-Batch *</label>
                  <select className="inv-input" value={form.inventoryId} onChange={e => setForm(f => ({ ...f, inventoryId: e.target.value }))}>
                    {inventoryItems.map(i => (
                      <option key={i._id} value={i._id}>{i.itemName} (Avail: {i.currentStock} {i.baseUnit})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="inv-label">Source Tag</label>
                  <select className="inv-input" value={form.sourceTag} onChange={e => setForm(f => ({ ...f, sourceTag: e.target.value }))}>
                    <option value="kitchen_accident">Kitchen Accident (Burnt / Spilled)</option>
                    <option value="shelf_expiry">Shelf Expiry</option>
                    <option value="prep_leftover">Prep Batch Leftover</option>
                  </select>
                </div>
                <div>
                  <label className="inv-label">Quantity Wasted (in base unit) *</label>
                  <input type="number" step="0.01" min="0.01" className="inv-input" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} required />
                </div>
                <div>
                  <label className="inv-label">Operational Reason *</label>
                  <input type="text" className="inv-input" placeholder="e.g. Milk pot overheated during rush" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} required />
                </div>
              </div>
              <div className="inv-modal-footer">
                <button type="button" className="inv-btn" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="inv-btn inv-btn-danger">Log Wastage & Deduct Stock</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
