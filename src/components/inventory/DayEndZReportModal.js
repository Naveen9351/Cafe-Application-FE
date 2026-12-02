import React, { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { X, FileBarChart2, MessageCircle, AlertTriangle, TrendingUp } from 'lucide-react';
import { API_URL } from '../../config/api';
import './InventorySuite.css';

/**
 * Day-Close Z-Report Modal (Night Audit + Next-Day Mandi Reorder List).
 */
export default function DayEndZReportModal({ isOpen, onClose }) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadReport = async (targetDate) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/inventory/z-report?date=${targetDate}`, {
        headers: { 'x-auth-token': token }
      });
      setReport(res.data);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to load Z-Report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) loadReport(date);
  }, [isOpen, date]);

  if (!isOpen) return null;

  const openWhatsappMandiList = () => {
    const items = report?.mandiReorderList || [];
    if (items.length === 0) {
      toast.success('All inventory items are well stocked!');
      return;
    }
    const text = `Morning Mandi Reorder List (${date}):\n` +
      items.map((i, idx) => `${idx + 1}. ${i.itemName} (Current: ${i.dual?.purchaseLabel || i.currentStock})`).join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="inv-modal-backdrop" onClick={onClose}>
      <div className="inv-modal" style={{ maxWidth: '880px' }} onClick={e => e.stopPropagation()}>
        <div className="inv-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileBarChart2 size={20} color="#2563eb" />
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Day-Close Z-Report & Next-Day Mandi List</h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>Complete nightly financial, COGS, wastage & replenishment audit</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input type="date" className="inv-input" style={{ width: 150 }} value={date} onChange={e => setDate(e.target.value)} />
            <button type="button" className="inv-btn" style={{ padding: '6px' }} onClick={onClose}><X size={16} /></button>
          </div>
        </div>

        <div className="inv-modal-body">
          {loading || !report ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>Generating Z-Report...</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="inv-kpi-grid">
                <div className="inv-kpi-card">
                  <div className="inv-kpi-label">Net Sales ({report.salesSummary.validOrdersCount} orders)</div>
                  <div className="inv-kpi-value">₹{report.salesSummary.netSales.toLocaleString('en-IN')}</div>
                  <div className="inv-kpi-sub">Refunds: ₹{report.salesSummary.refundedAmount.toLocaleString('en-IN')}</div>
                </div>
                <div className="inv-kpi-card">
                  <div className="inv-kpi-label">Food Cost (COGS)</div>
                  <div className="inv-kpi-value">{report.salesSummary.foodCostPct}%</div>
                  <div className="inv-kpi-sub">₹{report.salesSummary.totalCogs.toLocaleString('en-IN')} consumed</div>
                </div>
                <div className="inv-kpi-card" style={{ borderColor: '#fecaca', background: '#fef2f2' }}>
                  <div className="inv-kpi-label" style={{ color: '#b91c1c' }}>Today's Wastage Loss</div>
                  <div className="inv-kpi-value" style={{ color: '#dc2626' }}>₹{report.wastageSummary.totalWastageLoss.toLocaleString('en-IN')}</div>
                  <div className="inv-kpi-sub">{report.wastageSummary.incidentsCount} incident(s)</div>
                </div>
                <div className="inv-kpi-card" style={{ borderColor: '#a7f3d0', background: '#ecfdf5' }}>
                  <div className="inv-kpi-label" style={{ color: '#047857' }}>Est. Gross Profit</div>
                  <div className="inv-kpi-value" style={{ color: '#059669' }}>₹{report.salesSummary.estimatedGrossProfit.toLocaleString('en-IN')}</div>
                  <div className="inv-kpi-sub">After COGS & Wastage</div>
                </div>
              </div>

              {/* Depleted & Low Stock Mandi List */}
              <div className="inv-card">
                <div className="inv-tabs-bar">
                  <div style={{ fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={16} color="#d97706" />
                    Tomorrow Morning Mandi Reorder List ({report.mandiReorderList.length} items)
                  </div>
                  <button type="button" className="inv-btn inv-btn-whatsapp" style={{ fontSize: 12 }} onClick={openWhatsappMandiList}>
                    <MessageCircle size={14} /> Send List on WhatsApp
                  </button>
                </div>
                <div className="inv-table-wrap">
                  <table className="inv-table">
                    <thead>
                      <tr>
                        <th>Ingredient</th>
                        <th>Remaining</th>
                        <th>Min Threshold</th>
                        <th>Default Supplier</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.mandiReorderList.length === 0 ? (
                        <tr><td colSpan={4} style={{ textAlign: 'center', color: '#059669', fontWeight: 600 }}>All items above threshold!</td></tr>
                      ) : report.mandiReorderList.map(m => (
                        <tr key={m._id}>
                          <td style={{ fontWeight: 600 }}>{m.itemName}</td>
                          <td style={{ color: '#dc2626', fontWeight: 700 }}>{m.dual?.purchaseLabel} ({m.dual?.baseLabel})</td>
                          <td>{m.threshold} {m.baseUnit}</td>
                          <td>{m.supplierName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* High Velocity Dishes */}
              {report.topMovingDishes.length > 0 && (
                <div className="inv-card" style={{ padding: 14 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <TrendingUp size={15} color="#2563eb" /> High-Velocity Items Today
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {report.topMovingDishes.map((d, i) => (
                      <span key={i} className="inv-pill inv-pill-blue">{d.name} • {d.qty} sold</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="inv-modal-footer">
          <button type="button" className="inv-btn inv-btn-primary" onClick={onClose}>Close Z-Report</button>
        </div>
      </div>
    </div>
  );
}
